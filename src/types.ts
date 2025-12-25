import { PlatformConfig } from 'homebridge';

/**
 * Remote configuration for a specific device type (TV, AppleTV, AC)
 *
 * You can find these values in the Tuya IoT Platform:
 * 1. Go to https://iot.tuya.com
 * 2. Navigate to Cloud -> Development -> Your Project
 * 3. Go to Devices and find your IR blaster
 * 4. Use the API Explorer to list remotes
 */
export interface RemoteConfig {
  /** Tuya remote ID - obtained from Tuya API */
  remoteId: string;
  /** Tuya category ID: 2=TV, 3=SetTopBox/AppleTV, 5=AC */
  categoryId: number;
  /** Tuya remote index - obtained from Tuya API */
  remoteIndex: string;
}

/**
 * IR Blaster device configuration for a room
 */
export interface IRBlasterConfig {
  /** Tuya IR blaster device ID */
  irId: string;
  /** Configured remotes for this blaster */
  remotes: {
    /** TV remote configuration */
    tv?: RemoteConfig;
    /** Apple TV / Set-top box remote configuration */
    appletv?: RemoteConfig;
    /** Air Conditioner remote configuration */
    ac?: RemoteConfig;
  };
}

/**
 * AC device configuration for HomeKit
 */
export interface ACDeviceConfig {
  /** Display name in HomeKit */
  name: string;
  /** Room name - must match a key in irBlasters config */
  room: string;
}

/**
 * TV/Apple TV device configuration for HomeKit
 */
export interface TVDeviceConfig {
  /** Display name in HomeKit */
  name: string;
  /** Device type: 'tv' for television, 'appletv' for Apple TV/set-top box */
  type: 'tv' | 'appletv';
  /** Room name - must match a key in irBlasters config */
  room: string;
}

/**
 * Main plugin configuration
 *
 * All Tuya credentials are obtained from https://iot.tuya.com
 */
export interface TuyaIRRemoteConfig extends PlatformConfig {
  /** Platform identifier (always 'TuyaIRRemote') */
  platform: string;
  /** Display name for this platform */
  name: string;

  /**
   * Tuya API Region
   * - eu: Europe (https://openapi.tuyaeu.com)
   * - us: United States West (https://openapi.tuyaus.com)
   * - us-e: United States East (https://openapi-ueaz.tuyaus.com)
   * - cn: China (https://openapi.tuyacn.com)
   * - in: India (https://openapi.tuyain.com)
   */
  region: string;

  /**
   * Tuya Access ID (also called Client ID)
   * Found at: iot.tuya.com -> Cloud -> Development -> Project -> Overview
   */
  accessId: string;

  /**
   * Tuya Access Secret (also called Client Secret)
   * Found at: iot.tuya.com -> Cloud -> Development -> Project -> Overview
   */
  accessSecret: string;

  /**
   * IR Blaster configurations organized by room name
   *
   * Example:
   * {
   *   "bedroom": {
   *     "irId": "your_ir_blaster_device_id",
   *     "remotes": {
   *       "tv": { "remoteId": "...", "categoryId": 2, "remoteIndex": "..." },
   *       "ac": { "remoteId": "...", "categoryId": 5, "remoteIndex": "..." }
   *     }
   *   }
   * }
   */
  irBlasters: Record<string, IRBlasterConfig>;

  /** Air Conditioner devices to expose in HomeKit */
  acDevices?: ACDeviceConfig[];

  /** TV and Apple TV devices to expose in HomeKit */
  tvDevices?: TVDeviceConfig[];
}

/**
 * AC state tracking for HomeKit
 */
export interface ACState {
  active: boolean;
  /** HomeKit mode: 0=auto, 1=heat, 2=cool */
  mode: number;
  /** Target temperature in Celsius */
  temperature: number;
  /** Fan speed: 0=auto, 1=low, 2=mid, 3=high */
  fanSpeed: number;
}

/**
 * TV state tracking for HomeKit
 */
export interface TVState {
  power: boolean;
}
