import { PlatformConfig } from 'homebridge';

/**
 * Remote configuration for a specific device type
 */
export interface RemoteConfig {
  remote_id: string;
  category_id: number;
  remote_index: string;
}

/**
 * IR device configuration for a room
 */
export interface IRDeviceConfig {
  ir_id: string;
  remotes: {
    TV?: RemoteConfig;
    AppleTV?: RemoteConfig;
    AC?: RemoteConfig;
  };
}

/**
 * AC device configuration
 */
export interface ACDeviceConfig {
  name: string;
  room: string;
}

/**
 * TV/Apple TV device configuration
 */
export interface TVDeviceConfig {
  name: string;
  type: 'tv' | 'appletv';
  room: string;
}

/**
 * Plugin configuration
 */
export interface TuyaIRRemoteConfig extends PlatformConfig {
  name: string;
  apiRegion: string;
  apiKey: string;
  apiSecret: string;
  irDevices: Record<string, IRDeviceConfig>;
  acDevices?: ACDeviceConfig[];
  tvDevices?: TVDeviceConfig[];
}

/**
 * AC state tracking
 */
export interface ACState {
  active: boolean;
  mode: number;
  temperature: number;
  fanSpeed: number;
}

/**
 * TV state tracking
 */
export interface TVState {
  power: boolean;
}

/**
 * Tuya Cloud API response
 */
export interface TuyaCloudResponse {
  success: boolean;
  result?: boolean | Record<string, unknown>;
  msg?: string;
}
