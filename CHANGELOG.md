# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-12-25

### Added

- Initial release
- Air Conditioner control (HeaterCooler service)
  - Power on/off
  - Temperature control (16-30°C)
  - Mode selection (Cool, Heat, Auto)
  - Fan speed control via separate Fanv2 service
- TV control (Television service)
  - Power toggle
  - Navigation controls (up, down, left, right, OK)
  - Menu and exit buttons
  - Volume up/down
  - Mute
  - iOS Control Center remote support
- Apple TV control (Television service)
  - Power toggle
  - Navigation controls
  - Play/pause
  - Menu button
  - iOS Control Center remote support
- Multi-room support
  - Configure multiple IR blasters
  - Assign devices to specific rooms
- Homebridge Config UI X support
  - Full GUI configuration
  - Schema validation
- TypeScript implementation
- Comprehensive documentation

### Technical

- Built with TypeScript for type safety
- Uses TinyTuya for Tuya Cloud API communication
- Supports Homebridge v1.6.0+
- Requires Node.js v18+
