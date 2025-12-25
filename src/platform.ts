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
import { TuyaIRRemoteConfig, ACDeviceConfig, TVDeviceConfig, IRBlasterConfig } from './types';
import { TuyaCloudAPI } from './tuyaCloud';
import { TuyaIRACAccessory } from './acAccessory';
import { TuyaIRTVAccessory } from './tvAccessory';

/**
 * Tuya IR Remote Platform
 *
 * This platform allows control of IR devices (AC, TV, Apple TV)
 * through Tuya IR blasters using the Tuya Cloud API.
 *
 * All configuration is done through Homebridge Config UI X
 * or the config.json file.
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

    // Validate required configuration
    if (!pluginConfig.accessId || !pluginConfig.accessSecret) {
      this.log.error('Missing required configuration: accessId and accessSecret are required');
      this.log.error('Please configure the plugin in Homebridge Config UI X');
    }

    // Convert irBlasters config to the format expected by TuyaCloudAPI
    type RemoteType = { remoteId: string; categoryId: number; remoteIndex: string };
    type BlasterType = { irId: string; remotes: { tv?: RemoteType; appletv?: RemoteType; ac?: RemoteType } };
    const irBlasters: Record<string, BlasterType> = {};

    if (pluginConfig.irBlasters) {
      for (const [room, blaster] of Object.entries(pluginConfig.irBlasters)) {
        const typedBlaster = blaster as IRBlasterConfig;
        irBlasters[room] = {
          irId: typedBlaster.irId,
          remotes: {
            tv: typedBlaster.remotes.tv ? {
              remoteId: typedBlaster.remotes.tv.remoteId,
              categoryId: typedBlaster.remotes.tv.categoryId,
              remoteIndex: typedBlaster.remotes.tv.remoteIndex,
            } : undefined,
            appletv: typedBlaster.remotes.appletv ? {
              remoteId: typedBlaster.remotes.appletv.remoteId,
              categoryId: typedBlaster.remotes.appletv.categoryId,
              remoteIndex: typedBlaster.remotes.appletv.remoteIndex,
            } : undefined,
            ac: typedBlaster.remotes.ac ? {
              remoteId: typedBlaster.remotes.ac.remoteId,
              categoryId: typedBlaster.remotes.ac.categoryId,
              remoteIndex: typedBlaster.remotes.ac.remoteIndex,
            } : undefined,
          },
        };
      }
    }

    // Initialize Tuya Cloud API
    this.tuyaCloud = new TuyaCloudAPI(
      log,
      pluginConfig.region || 'eu',
      pluginConfig.accessId || '',
      pluginConfig.accessSecret || '',
      irBlasters,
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
   * Discover and register devices from configuration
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

    this.log.info(`Discovered ${acDevices.length} AC device(s) and ${tvDevices.length} TV device(s)`);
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
   * Add a TV accessory as external accessory
   * (Television service requires external accessory for full remote support)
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
