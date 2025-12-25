import {
  API,
  DynamicPlatformPlugin,
  Logger,
  PlatformAccessory,
  PlatformConfig,
  Service,
  Characteristic,
  Categories,
} from 'homebridge';

import { PLATFORM_NAME, PLUGIN_NAME } from './settings';
import { TuyaIRRemoteConfig, ACDeviceConfig, TVDeviceConfig } from './types';
import { TuyaCloudAPI } from './tuyaCloud';
import { TuyaIRACAccessory } from './acAccessory';
import { TuyaIRTVAccessory } from './tvAccessory';

/**
 * Tuya IR Remote Platform
 * This platform allows control of IR devices through Tuya IR blasters
 */
export class TuyaIRRemotePlatform implements DynamicPlatformPlugin {
  public readonly Service: typeof Service;
  public readonly Characteristic: typeof Characteristic;

  public readonly accessories: PlatformAccessory[] = [];
  public readonly tuyaCloud: TuyaCloudAPI;

  constructor(
    public readonly log: Logger,
    public readonly config: PlatformConfig,
    public readonly api: API,
  ) {
    this.Service = api.hap.Service;
    this.Characteristic = api.hap.Characteristic;

    const pluginConfig = config as TuyaIRRemoteConfig;

    // Initialize Tuya Cloud API
    this.tuyaCloud = new TuyaCloudAPI(
      log,
      pluginConfig.apiRegion || 'eu',
      pluginConfig.apiKey || '',
      pluginConfig.apiSecret || '',
      pluginConfig.irDevices || {},
    );

    this.log.debug('Finished initializing platform:', config.name);

    // Wait for Homebridge to finish launching
    this.api.on('didFinishLaunching', () => {
      this.log.debug('Executed didFinishLaunching callback');
      this.discoverDevices();
    });
  }

  /**
   * Called when cached accessories are restored
   */
  configureAccessory(accessory: PlatformAccessory): void {
    this.log.info('Loading accessory from cache:', accessory.displayName);
    this.accessories.push(accessory);
  }

  /**
   * Discover and register devices
   */
  discoverDevices(): void {
    const pluginConfig = this.config as TuyaIRRemoteConfig;

    // Register AC devices
    const acDevices: ACDeviceConfig[] = pluginConfig.acDevices || [];
    for (const device of acDevices) {
      this.addACAccessory(device);
    }

    // Register TV/Apple TV devices as external accessories
    const tvDevices: TVDeviceConfig[] = pluginConfig.tvDevices || [];
    for (const device of tvDevices) {
      this.addTVAccessory(device);
    }
  }

  /**
   * Add an AC accessory
   */
  private addACAccessory(device: ACDeviceConfig): void {
    const uuid = this.api.hap.uuid.generate(`ac-${device.name}-${device.room}`);
    const existingAccessory = this.accessories.find((acc) => acc.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring existing AC accessory from cache:', existingAccessory.displayName);
      new TuyaIRACAccessory(this, existingAccessory, device);
    } else {
      this.log.info('Adding new AC accessory:', device.name);
      const accessory = new this.api.platformAccessory(device.name, uuid);
      new TuyaIRACAccessory(this, accessory, device);
      this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    }
  }

  /**
   * Add a TV accessory as external accessory (required for Television service)
   */
  private addTVAccessory(device: TVDeviceConfig): void {
    const uuid = this.api.hap.uuid.generate(`tv-${device.name}-${device.room}`);
    const existingAccessory = this.accessories.find((acc) => acc.UUID === uuid);

    if (existingAccessory) {
      this.log.info('Restoring existing TV accessory from cache:', existingAccessory.displayName);
      new TuyaIRTVAccessory(this, existingAccessory, device);
    } else {
      this.log.info('Adding new TV accessory:', device.name);
      const accessory = new this.api.platformAccessory(device.name, uuid, Categories.TELEVISION);
      new TuyaIRTVAccessory(this, accessory, device);
      this.api.publishExternalAccessories(PLUGIN_NAME, [accessory]);
    }
  }
}
