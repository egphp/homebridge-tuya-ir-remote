import { Logger } from 'homebridge';
import { TuyaContext } from '@tuya/tuya-connector-nodejs';

/**
 * Remote configuration for IR devices
 */
export interface RemoteConfig {
  remoteId: string;
  categoryId: number;
  remoteIndex: string;
}

/**
 * IR Blaster device configuration
 */
export interface IRBlasterConfig {
  irId: string;
  remotes: {
    tv?: RemoteConfig;
    appletv?: RemoteConfig;
    ac?: RemoteConfig;
  };
}

/**
 * TV remote key mappings
 * These are standard Tuya IR key codes for TV remotes
 */
const TV_KEYS: Record<string, number> = {
  power: 1,
  ok: 42,
  menu: 45,
  up: 46,
  down: 47,
  left: 48,
  right: 49,
  volume_up: 50,
  volume_down: 51,
  mute: 106,
  source: 6422,
  exit: 121,
  play: 146,
  rewind: 18,
  fastforward: 19,
};

/**
 * Apple TV / Set-top box remote key mappings
 */
const APPLETV_KEYS: Record<string, number> = {
  power: 1,
  ok: 42,
  menu: 45,
  up: 46,
  down: 47,
  left: 48,
  right: 49,
  play: 146,
};

/**
 * AC mode mappings for Tuya API
 * cool=0, heat=1, auto=2, fan=3, dry=4
 */
const AC_MODES: Record<string, number> = {
  cool: 0,
  heat: 1,
  auto: 2,
  fan: 3,
  dry: 4,
};

/**
 * AC fan speed mappings for Tuya API
 * auto=0, low=1, mid=2, high=3
 */
const AC_FAN_SPEEDS: Record<string, number> = {
  auto: 0,
  low: 1,
  mid: 2,
  high: 3,
};

/**
 * Tuya API region base URLs
 */
const TUYA_REGIONS: Record<string, string> = {
  eu: 'https://openapi.tuyaeu.com',
  us: 'https://openapi.tuyaus.com',
  'us-e': 'https://openapi-ueaz.tuyaus.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
};

/**
 * Tuya Cloud API wrapper for IR remote control
 *
 * This class handles communication with Tuya Cloud API to send
 * IR commands to TV, Apple TV, and Air Conditioner devices
 * through Tuya IR blasters.
 */
export class TuyaCloudAPI {
  private tuya: TuyaContext;
  private irBlasters: Record<string, IRBlasterConfig>;

  /**
   * Create a new TuyaCloudAPI instance
   *
   * @param log - Homebridge logger instance
   * @param region - Tuya API region (eu, us, us-e, cn, in)
   * @param accessId - Tuya Cloud Access ID (from iot.tuya.com)
   * @param accessKey - Tuya Cloud Access Secret (from iot.tuya.com)
   * @param irBlasters - IR blaster configurations by room name
   */
  constructor(
    private readonly log: Logger,
    region: string,
    accessId: string,
    accessKey: string,
    irBlasters: Record<string, IRBlasterConfig>,
  ) {
    const baseUrl = TUYA_REGIONS[region] || TUYA_REGIONS['eu'];

    this.tuya = new TuyaContext({
      baseUrl: baseUrl,
      accessKey: accessId,
      secretKey: accessKey,
    });

    this.irBlasters = irBlasters;
    this.log.debug('TuyaCloudAPI initialized with region:', region);
  }

  /**
   * Get IR blaster configuration for a specific room
   */
  private getBlasterConfig(room: string): IRBlasterConfig | undefined {
    return this.irBlasters[room.toLowerCase()];
  }

  /**
   * Send a TV command
   *
   * @param keyName - Key to send (power, ok, menu, up, down, etc.)
   * @param room - Room name matching IR blaster config
   */
  async sendTVCommand(keyName: string, room: string): Promise<boolean> {
    const keyId = TV_KEYS[keyName.toLowerCase()];
    if (keyId === undefined) {
      this.log.warn(`Unknown TV key: ${keyName}`);
      return false;
    }

    const config = this.getBlasterConfig(room);
    if (!config) {
      this.log.warn(`No IR blaster configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.tv;
    if (!remote) {
      this.log.warn(`No TV remote configured for room: ${room}`);
      return false;
    }

    return this.sendRemoteCommand(config.irId, remote, keyId, room, 'TV', keyName);
  }

  /**
   * Send an Apple TV / Set-top box command
   *
   * @param keyName - Key to send (ok, menu, up, down, play, etc.)
   * @param room - Room name matching IR blaster config
   */
  async sendAppleTVCommand(keyName: string, room: string): Promise<boolean> {
    const keyId = APPLETV_KEYS[keyName.toLowerCase()];
    if (keyId === undefined) {
      this.log.warn(`Unknown AppleTV key: ${keyName}`);
      return false;
    }

    const config = this.getBlasterConfig(room);
    if (!config) {
      this.log.warn(`No IR blaster configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.appletv;
    if (!remote) {
      this.log.warn(`No AppleTV remote configured for room: ${room}`);
      return false;
    }

    return this.sendRemoteCommand(config.irId, remote, keyId, room, 'AppleTV', keyName);
  }

  /**
   * Send a generic IR remote command to Tuya Cloud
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
      const result = await this.tuya.request({
        path: `/v2.0/infrareds/${irId}/remotes/${remote.remoteId}/raw/command`,
        method: 'POST',
        body: {
          category_id: remote.categoryId,
          key_id: keyId,
          remote_index: remote.remoteIndex,
        },
      });

      if (result.success) {
        this.log.debug(`[${room}] ${deviceType} -> ${keyName}: OK`);
        return true;
      } else {
        this.log.error(`[${room}] ${deviceType} -> ${keyName}: Error - ${result.msg}`);
        return false;
      }
    } catch (error) {
      this.log.error(`[${room}] ${deviceType} command error:`, error);
      return false;
    }
  }

  /**
   * Send an AC command
   *
   * @param power - true = on, false = off
   * @param room - Room name matching IR blaster config
   * @param temp - Temperature (16-30)
   * @param mode - Mode: cool, heat, auto, fan, dry
   * @param fan - Fan speed: auto, low, mid, high
   */
  async sendACCommand(
    power: boolean,
    room: string,
    temp = 24,
    mode = 'cool',
    fan = 'auto',
  ): Promise<boolean> {
    const config = this.getBlasterConfig(room);
    if (!config) {
      this.log.warn(`No IR blaster configured for room: ${room}`);
      return false;
    }

    const remote = config.remotes.ac;
    if (!remote) {
      this.log.warn(`No AC remote configured for room: ${room}`);
      return false;
    }

    const modeVal = AC_MODES[mode.toLowerCase()] ?? 0;
    const fanVal = AC_FAN_SPEEDS[fan.toLowerCase()] ?? 0;

    try {
      const result = await this.tuya.request({
        path: `/v2.0/infrareds/${config.irId}/air-conditioners/${remote.remoteId}/scenes/command`,
        method: 'POST',
        body: {
          power: power ? 1 : 0,
          mode: modeVal,
          temp: Math.round(temp),
          wind: fanVal,
        },
      });

      if (result.success && result.result) {
        if (power) {
          this.log.debug(`[${room}] AC -> ON (${temp}°C, ${mode}, fan: ${fan})`);
        } else {
          this.log.debug(`[${room}] AC -> OFF`);
        }
        return true;
      } else {
        this.log.error(`[${room}] AC command error: ${result.msg}`);
        return false;
      }
    } catch (error) {
      this.log.error(`[${room}] AC command error:`, error);
      return false;
    }
  }
}
