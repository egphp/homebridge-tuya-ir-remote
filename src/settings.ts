/**
 * Platform name used to register the plugin
 */
export const PLATFORM_NAME = 'TuyaIRRemote';

/**
 * Plugin identifier used in Homebridge
 */
export const PLUGIN_NAME = 'homebridge-tuya-ir-remote';

/**
 * TV key mappings for Tuya IR commands
 */
export const TV_KEYS: Record<string, number> = {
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
  rewind: 18,
  fastforward: 19,
  play: 146,
};

/**
 * Apple TV key mappings for Tuya IR commands
 */
export const APPLETV_KEYS: Record<string, number> = {
  ok: 42,
  menu: 45,
  play: 146,
  up: 46,
  down: 47,
  left: 48,
  right: 49,
  power: 1,
};

/**
 * AC mode mappings
 */
export const AC_MODES: Record<string, number> = {
  cold: 0,
  cool: 0,
  heat: 1,
  auto: 2,
  fan: 3,
  wind_dry: 3,
  dry: 4,
  dehumidification: 4,
};

/**
 * AC fan speed mappings
 */
export const AC_FAN_SPEEDS: Record<string, number> = {
  auto: 0,
  low: 1,
  mid: 2,
  high: 3,
};
