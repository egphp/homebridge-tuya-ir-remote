import { Logger } from 'homebridge';
import { IRDeviceConfig, RemoteConfig, TuyaCloudResponse } from './types';
import { TV_KEYS, APPLETV_KEYS, AC_MODES, AC_FAN_SPEEDS } from './settings';
import { TuyaContext } from '@tuya/tuya-connector-nodejs';

/**
 * Tuya Cloud API wrapper for IR remote control
 */
export class TuyaCloudAPI {
  private tuya: TuyaContext;

  constructor(
    private readonly log: Logger,
    private readonly apiRegion: string,
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly irDevices: Record<string, IRDeviceConfig>,
  ) {
    // Map region codes to Tuya base URLs
    const regionMap: Record<string, string> = {
      'eu': 'https://openapi.tuyaeu.com',
      'us': 'https://openapi.tuyaus.com',
      'us-e': 'https://openapi-ueaz.tuyaus.com',
      'cn': 'https://openapi.tuyacn.com',
      'in': 'https://openapi.tuyain.com',
    };

    const baseUrl = regionMap[this.apiRegion] || regionMap['eu'];

    this.tuya = new TuyaContext({
      baseUrl: baseUrl,
      accessKey: this.apiKey,
      secretKey: this.apiSecret,
    });
  }

  /**
   * Get IR device configuration for a room
   */
  private getRoomConfig(room: string): IRDeviceConfig | undefined {
    const roomLower = room.toLowerCase();
    return this.irDevices[roomLower];
  }

  /**
   * Send a TV command
   */
  async sendTVCommand(keyName: string, room: string): Promise<boolean> {
    const keyId = TV_KEYS[keyName];
    if (keyId === undefined) {
      this.log.warn(`Unknown TV key: ${keyName}`);
      return false;
    }

    const config = this.getRoomConfig(room);
    if (!config) {
      this.log.warn(`No IR device configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.TV;
    if (!remote) {
      this.log.warn(`No TV configured for room: ${room}`);
      return false;
    }

    return this.sendRemoteCommand(config.ir_id, remote, keyId, room, 'TV', keyName);
  }

  /**
   * Send an Apple TV command
   */
  async sendAppleTVCommand(keyName: string, room: string): Promise<boolean> {
    const keyId = APPLETV_KEYS[keyName];
    if (keyId === undefined) {
      this.log.warn(`Unknown AppleTV key: ${keyName}`);
      return false;
    }

    const config = this.getRoomConfig(room);
    if (!config) {
      this.log.warn(`No IR device configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.AppleTV;
    if (!remote) {
      this.log.warn(`No AppleTV configured for room: ${room}`);
      return false;
    }

    return this.sendRemoteCommand(config.ir_id, remote, keyId, room, 'AppleTV', keyName);
  }

  /**
   * Send a remote command to Tuya Cloud
   */
  private async sendRemoteCommand(
    irId: string,
    remote: RemoteConfig,
    keyId: number,
    room: string,
    deviceType: string,
    keyName: string,
  ): Promise<boolean> {
    try {
      const payload = {
        category_id: remote.category_id,
        key_id: keyId,
        remote_index: remote.remote_index,
      };

      const result = await this.tuya.request({
        path: `/v2.0/infrareds/${irId}/remotes/${remote.remote_id}/raw/command`,
        method: 'POST',
        body: payload,
      }) as TuyaCloudResponse;

      if (result.success) {
        this.log.debug(`OK: ${room} ${deviceType} -> ${keyName}`);
        return true;
      } else {
        this.log.error(`Error sending ${deviceType} command: ${result.msg}`);
        return false;
      }
    } catch (error) {
      this.log.error(`Error sending ${deviceType} command:`, error);
      return false;
    }
  }

  /**
   * Send an AC command
   */
  async sendACCommand(
    power: boolean,
    room: string,
    temp = 24,
    mode = 'cool',
    fan = 'auto',
  ): Promise<boolean> {
    const config = this.getRoomConfig(room);
    if (!config) {
      this.log.warn(`No IR device configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.AC;
    if (!remote) {
      this.log.warn(`No AC configured for room: ${room}`);
      return false;
    }

    const modeVal = AC_MODES[mode] ?? 0;
    const fanVal = AC_FAN_SPEEDS[fan] ?? 0;

    try {
      const payload = {
        power: power ? 1 : 0,
        mode: modeVal,
        temp: temp,
        wind: fanVal,
      };

      const result = await this.tuya.request({
        path: `/v2.0/infrareds/${config.ir_id}/air-conditioners/${remote.remote_id}/scenes/command`,
        method: 'POST',
        body: payload,
      }) as TuyaCloudResponse;

      if (result.success && result.result) {
        const status = power ? 'ON' : 'OFF';
        if (power) {
          this.log.debug(`OK: ${room} AC -> ${status} (temp=${temp}C, mode=${mode}, fan=${fan})`);
        } else {
          this.log.debug(`OK: ${room} AC -> ${status}`);
        }
        return true;
      } else {
        this.log.error(`Error sending AC command: ${result.msg}`);
        return false;
      }
    } catch (error) {
      this.log.error('Error sending AC command:', error);
      return false;
    }
  }
}
