import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
  Logger,
} from 'homebridge';
import { TuyaIRRemotePlatform } from './platform';
import { TVState, TVDeviceConfig } from './types';

/**
 * TV Accessory - Television service with remote control support
 */
export class TuyaIRTVAccessory {
  private tvService: Service;
  private speakerService: Service;
  private state: TVState = {
    power: false,
  };

  private readonly log: Logger;
  private readonly room: string;
  private readonly name: string;
  private readonly tvType: 'tv' | 'appletv';

  constructor(
    private readonly platform: TuyaIRRemotePlatform,
    private readonly accessory: PlatformAccessory,
    config: TVDeviceConfig,
  ) {
    this.log = platform.log;
    this.name = config.name;
    this.room = config.room;
    this.tvType = config.type;

    const manufacturer = this.tvType === 'tv' ? 'Samsung' : 'Apple';
    const model = this.tvType === 'tv' ? 'Smart TV' : 'Apple TV';

    // Set accessory information
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, manufacturer)
      .setCharacteristic(this.platform.Characteristic.Model, model)
      .setCharacteristic(this.platform.Characteristic.SerialNumber, `${this.tvType.toUpperCase()}-${this.room}`);

    // Television Service
    this.tvService =
      this.accessory.getService(this.platform.Service.Television) ||
      this.accessory.addService(this.platform.Service.Television, this.name, 'tv');

    this.tvService.setCharacteristic(this.platform.Characteristic.ConfiguredName, this.name);
    this.tvService.setCharacteristic(
      this.platform.Characteristic.SleepDiscoveryMode,
      this.platform.Characteristic.SleepDiscoveryMode.ALWAYS_DISCOVERABLE,
    );

    // Active (Power)
    this.tvService
      .getCharacteristic(this.platform.Characteristic.Active)
      .onGet(this.getActive.bind(this))
      .onSet(this.setActive.bind(this));

    // Remote Key (Control Center Remote)
    this.tvService
      .getCharacteristic(this.platform.Characteristic.RemoteKey)
      .onSet(this.setRemoteKey.bind(this));

    // Active Identifier (Input source)
    this.tvService
      .getCharacteristic(this.platform.Characteristic.ActiveIdentifier)
      .onGet(() => 1)
      .onSet(() => Promise.resolve());

    // Speaker Service for Volume
    this.speakerService =
      this.accessory.getService(this.platform.Service.TelevisionSpeaker) ||
      this.accessory.addService(
        this.platform.Service.TelevisionSpeaker,
        this.name + ' Speaker',
        'speaker',
      );

    this.speakerService.setCharacteristic(
      this.platform.Characteristic.Active,
      this.platform.Characteristic.Active.ACTIVE,
    );
    this.speakerService.setCharacteristic(
      this.platform.Characteristic.VolumeControlType,
      this.platform.Characteristic.VolumeControlType.RELATIVE,
    );

    this.speakerService
      .getCharacteristic(this.platform.Characteristic.Mute)
      .onGet(() => false)
      .onSet(this.setMute.bind(this));

    this.speakerService
      .getCharacteristic(this.platform.Characteristic.VolumeSelector)
      .onSet(this.setVolumeSelector.bind(this));

    this.tvService.addLinkedService(this.speakerService);

    // Add a single hidden input source (required by HomeKit)
    this.setupInputSource();
  }

  private setupInputSource(): void {
    const inputName = this.tvType === 'tv' ? 'TV' : 'Apple TV';

    let inputService = this.accessory.getServiceById(
      this.platform.Service.InputSource,
      'input_0',
    );

    if (!inputService) {
      inputService = this.accessory.addService(
        this.platform.Service.InputSource,
        inputName,
        'input_0',
      );
    }

    inputService
      .setCharacteristic(this.platform.Characteristic.Identifier, 1)
      .setCharacteristic(this.platform.Characteristic.ConfiguredName, inputName)
      .setCharacteristic(
        this.platform.Characteristic.IsConfigured,
        this.platform.Characteristic.IsConfigured.CONFIGURED,
      )
      .setCharacteristic(
        this.platform.Characteristic.InputSourceType,
        this.platform.Characteristic.InputSourceType.HDMI,
      )
      .setCharacteristic(
        this.platform.Characteristic.CurrentVisibilityState,
        this.platform.Characteristic.CurrentVisibilityState.HIDDEN,
      );

    this.tvService.addLinkedService(inputService);
  }

  private getActive(): CharacteristicValue {
    return this.state.power ? 1 : 0;
  }

  private async setActive(value: CharacteristicValue): Promise<void> {
    const targetState = value === 1;
    if (this.state.power !== targetState) {
      this.state.power = targetState;
      this.log.info(`${this.name} [${this.room}]: Power ${targetState ? 'ON' : 'OFF'}`);

      if (this.tvType === 'tv') {
        await this.platform.tuyaCloud.sendTVCommand('power', this.room);
      } else {
        await this.platform.tuyaCloud.sendAppleTVCommand('power', this.room);
      }
    }
  }

  private async setRemoteKey(value: CharacteristicValue): Promise<void> {
    const keyMap: Record<number, string> = {
      0: 'rewind',
      1: 'fastforward',
      4: 'up',
      5: 'down',
      6: 'left',
      7: 'right',
      8: 'ok',
      9: 'exit',
      10: 'menu',
      11: 'play',
      15: 'menu',
    };

    const key = keyMap[value as number];
    if (key) {
      this.log.info(`${this.name} [${this.room}]: Remote -> ${key}`);
      if (this.tvType === 'tv') {
        await this.platform.tuyaCloud.sendTVCommand(key, this.room);
      } else {
        await this.platform.tuyaCloud.sendAppleTVCommand(key, this.room);
      }
    }
  }

  private async setMute(_value: CharacteristicValue): Promise<void> {
    if (this.tvType === 'tv') {
      this.log.info(`${this.name} [${this.room}]: Mute`);
      await this.platform.tuyaCloud.sendTVCommand('mute', this.room);
    }
  }

  private async setVolumeSelector(value: CharacteristicValue): Promise<void> {
    if (this.tvType === 'tv') {
      const volCmd = value === 0 ? 'volume_up' : 'volume_down';
      this.log.info(`${this.name} [${this.room}]: ${volCmd}`);
      await this.platform.tuyaCloud.sendTVCommand(volCmd, this.room);
    }
  }
}
