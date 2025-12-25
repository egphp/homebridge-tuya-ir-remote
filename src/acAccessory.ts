import {
  Service,
  PlatformAccessory,
  CharacteristicValue,
  Logger,
} from 'homebridge';
import { TuyaIRRemotePlatform } from './platform';
import { ACState, ACDeviceConfig } from './types';

/**
 * AC Accessory - HeaterCooler with Fan speed control
 */
export class TuyaIRACAccessory {
  private service: Service;
  private fanService: Service;
  private state: ACState = {
    active: false,
    mode: 2, // 0=auto, 1=heat, 2=cool
    temperature: 24,
    fanSpeed: 0, // 0=auto, 1=low, 2=mid, 3=high
  };

  private pendingCommand: ReturnType<typeof setTimeout> | null = null;
  private readonly log: Logger;
  private readonly room: string;
  private readonly name: string;

  constructor(
    private readonly platform: TuyaIRRemotePlatform,
    private readonly accessory: PlatformAccessory,
    config: ACDeviceConfig,
  ) {
    this.log = platform.log;
    this.name = config.name;
    this.room = config.room;

    // Set accessory information
    this.accessory
      .getService(this.platform.Service.AccessoryInformation)!
      .setCharacteristic(this.platform.Characteristic.Manufacturer, 'Tuya IR')
      .setCharacteristic(this.platform.Characteristic.Model, 'IR Air Conditioner')
      .setCharacteristic(this.platform.Characteristic.SerialNumber, `AC-${this.room}`);

    // HeaterCooler Service
    this.service =
      this.accessory.getService(this.platform.Service.HeaterCooler) ||
      this.accessory.addService(this.platform.Service.HeaterCooler, this.name);

    this.service.setCharacteristic(this.platform.Characteristic.Name, this.name);

    // Active (On/Off)
    this.service
      .getCharacteristic(this.platform.Characteristic.Active)
      .onGet(this.getActive.bind(this))
      .onSet(this.setActive.bind(this));

    // Current Heater Cooler State (readonly)
    this.service
      .getCharacteristic(this.platform.Characteristic.CurrentHeaterCoolerState)
      .onGet(this.getCurrentState.bind(this));

    // Target Heater Cooler State (Auto/Heat/Cool)
    this.service
      .getCharacteristic(this.platform.Characteristic.TargetHeaterCoolerState)
      .onGet(this.getTargetState.bind(this))
      .onSet(this.setTargetState.bind(this));

    // Current Temperature
    this.service
      .getCharacteristic(this.platform.Characteristic.CurrentTemperature)
      .onGet(this.getCurrentTemperature.bind(this));

    // Cooling Threshold Temperature
    this.service
      .getCharacteristic(this.platform.Characteristic.CoolingThresholdTemperature)
      .setProps({ minValue: 16, maxValue: 30, minStep: 1 })
      .onGet(this.getTargetTemperature.bind(this))
      .onSet(this.setTargetTemperature.bind(this));

    // Heating Threshold Temperature
    this.service
      .getCharacteristic(this.platform.Characteristic.HeatingThresholdTemperature)
      .setProps({ minValue: 16, maxValue: 30, minStep: 1 })
      .onGet(this.getTargetTemperature.bind(this))
      .onSet(this.setTargetTemperature.bind(this));

    // Fanv2 Service for Fan Speed Control
    this.fanService =
      this.accessory.getService(this.platform.Service.Fanv2) ||
      this.accessory.addService(this.platform.Service.Fanv2, this.name + ' Fan');

    this.fanService
      .getCharacteristic(this.platform.Characteristic.Active)
      .onGet(this.getActive.bind(this))
      .onSet(this.setFanActive.bind(this));

    this.fanService
      .getCharacteristic(this.platform.Characteristic.RotationSpeed)
      .setProps({ minValue: 0, maxValue: 100, minStep: 25 })
      .onGet(this.getFanSpeed.bind(this))
      .onSet(this.setFanSpeed.bind(this));
  }

  private getActive(): CharacteristicValue {
    return this.state.active ? 1 : 0;
  }

  private async setActive(value: CharacteristicValue): Promise<void> {
    const isOn = value === 1;
    if (this.state.active !== isOn) {
      this.state.active = isOn;
      this.fanService.updateCharacteristic(this.platform.Characteristic.Active, isOn ? 1 : 0);

      if (isOn) {
        await this.sendACCommand(true);
      } else {
        if (this.pendingCommand) {
          clearTimeout(this.pendingCommand);
        }
        await this.platform.tuyaCloud.sendACCommand(false, this.room);
      }
    }
  }

  private async setFanActive(value: CharacteristicValue): Promise<void> {
    const isOn = value === 1;
    if (this.state.active !== isOn) {
      this.state.active = isOn;
      this.service.updateCharacteristic(this.platform.Characteristic.Active, isOn ? 1 : 0);

      if (isOn) {
        await this.sendACCommand(true);
      } else {
        if (this.pendingCommand) {
          clearTimeout(this.pendingCommand);
        }
        await this.platform.tuyaCloud.sendACCommand(false, this.room);
      }
    }
  }

  private getCurrentState(): CharacteristicValue {
    if (!this.state.active) {
      return this.platform.Characteristic.CurrentHeaterCoolerState.INACTIVE;
    }
    if (this.state.mode === 1) {
      return this.platform.Characteristic.CurrentHeaterCoolerState.HEATING;
    }
    return this.platform.Characteristic.CurrentHeaterCoolerState.COOLING;
  }

  private getTargetState(): CharacteristicValue {
    return this.state.mode;
  }

  private async setTargetState(value: CharacteristicValue): Promise<void> {
    this.state.mode = value as number;
    if (this.state.active) {
      await this.sendACCommand(true);
    }
  }

  private getCurrentTemperature(): CharacteristicValue {
    return this.state.temperature;
  }

  private getTargetTemperature(): CharacteristicValue {
    return this.state.temperature;
  }

  private async setTargetTemperature(value: CharacteristicValue): Promise<void> {
    this.state.temperature = value as number;
    if (this.state.active) {
      await this.sendACCommand();
    }
  }

  private getFanSpeed(): CharacteristicValue {
    return this.state.fanSpeed * 25;
  }

  private async setFanSpeed(value: CharacteristicValue): Promise<void> {
    const speed = value as number;
    let fanLevel: number;

    if (speed === 0) {
      fanLevel = 0;
    } else if (speed <= 25) {
      fanLevel = 1;
    } else if (speed <= 50) {
      fanLevel = 2;
    } else {
      fanLevel = 3;
    }

    if (this.state.fanSpeed !== fanLevel) {
      this.state.fanSpeed = fanLevel;
      if (this.state.active) {
        await this.sendACCommand();
      }
    }
  }

  private async sendACCommand(immediate = false): Promise<void> {
    if (this.pendingCommand) {
      clearTimeout(this.pendingCommand);
    }

    const doSend = async () => {
      const modeMap: Record<number, string> = { 0: 'auto', 1: 'heat', 2: 'cool' };
      const fanMap: Record<number, string> = { 0: 'auto', 1: 'low', 2: 'mid', 3: 'high' };
      const mode = modeMap[this.state.mode] || 'cool';
      const fan = fanMap[this.state.fanSpeed] || 'auto';
      const temp = Math.round(this.state.temperature);

      this.log.info(`AC [${this.room}]: temp=${temp}, mode=${mode}, fan=${fan}`);
      await this.platform.tuyaCloud.sendACCommand(true, this.room, temp, mode, fan);
      this.pendingCommand = null;
    };

    if (immediate) {
      await doSend();
    } else {
      this.pendingCommand = setTimeout(doSend, 500);
    }
  }
}
