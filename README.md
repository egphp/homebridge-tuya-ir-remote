<p align="center">
  <img src="https://raw.githubusercontent.com/homebridge/branding/latest/logos/homebridge-wordmark-logo-vertical.png" width="150">
</p>

# Homebridge Tuya IR Remote

[![npm](https://img.shields.io/npm/v/homebridge-tuya-ir-remote.svg)](https://www.npmjs.com/package/homebridge-tuya-ir-remote)
[![npm](https://img.shields.io/npm/dt/homebridge-tuya-ir-remote.svg)](https://www.npmjs.com/package/homebridge-tuya-ir-remote)
[![GitHub](https://img.shields.io/github/license/michaeltawfik/homebridge-tuya-ir-remote)](https://github.com/michaeltawfik/homebridge-tuya-ir-remote/blob/main/LICENSE)

Control your IR devices (Air Conditioners, TVs, Apple TVs) through Tuya IR blasters using HomeKit.

## Features

- **Air Conditioner Control**: Full control including power, temperature, mode (cool/heat/auto), and fan speed
- **TV Control**: Power, navigation, volume control, and remote keys through iOS Control Center
- **Apple TV Control**: Power, navigation, play/pause through iOS Control Center
- **Multi-Room Support**: Configure multiple IR blasters for different rooms
- **Homebridge Config UI X**: Full GUI configuration support

## Requirements

- [Homebridge](https://homebridge.io) v1.6.0 or later
- Node.js v18 or later
- Tuya IoT Platform account with Cloud Development access
- Tuya IR Blaster device(s)

## Installation

### Using Homebridge Config UI X (Recommended)

1. Search for "Tuya IR Remote" in the Plugins tab
2. Click Install

### Manual Installation

```bash
npm install -g homebridge-tuya-ir-remote
```

## Tuya IoT Platform Setup

Before configuring the plugin, you need to set up your Tuya IoT Platform account:

### Step 1: Create a Tuya Developer Account

1. Go to [Tuya IoT Platform](https://iot.tuya.com/)
2. Create an account or sign in
3. Create a new Cloud Project
4. Note your **Access ID** and **Access Secret**

### Step 2: Link Your Devices

1. In the Tuya IoT Platform, go to **Devices** > **Link Tuya App Account**
2. Scan the QR code with your Tuya/Smart Life app
3. Your devices will appear in the device list

### Step 3: Get Device IDs

1. Go to **Devices** > **All Devices**
2. Find your IR Blaster and note its **Device ID**
3. Click on the device to find the remote configurations

### Step 4: Get Remote IDs

For each configured remote in your IR blaster:

1. Use the Tuya API to list remotes:
   ```
   GET /v2.0/infrareds/{ir_device_id}/remotes
   ```
2. Note the `remote_id`, `category_id`, and `remote_index` for each remote

## Configuration

### Using Homebridge Config UI X

1. Go to the Plugins tab
2. Find "Homebridge Tuya IR Remote"
3. Click Settings
4. Fill in your Tuya API credentials and device configurations

### Manual Configuration

Add this to your `config.json`:

```json
{
  "platforms": [
    {
      "platform": "TuyaIRRemote",
      "name": "Tuya IR Remote",
      "apiRegion": "eu",
      "apiKey": "YOUR_ACCESS_ID",
      "apiSecret": "YOUR_ACCESS_SECRET",
      "irDevices": {
        "bedroom": {
          "ir_id": "YOUR_IR_BLASTER_DEVICE_ID",
          "remotes": {
            "TV": {
              "remote_id": "YOUR_TV_REMOTE_ID",
              "category_id": 2,
              "remote_index": "692"
            },
            "AppleTV": {
              "remote_id": "YOUR_APPLETV_REMOTE_ID",
              "category_id": 3,
              "remote_index": "4990"
            },
            "AC": {
              "remote_id": "YOUR_AC_REMOTE_ID",
              "category_id": 5,
              "remote_index": "11272"
            }
          }
        },
        "living": {
          "ir_id": "YOUR_LIVING_ROOM_IR_BLASTER_ID",
          "remotes": {
            "TV": {
              "remote_id": "YOUR_LIVING_TV_REMOTE_ID",
              "category_id": 2,
              "remote_index": "692"
            },
            "AC": {
              "remote_id": "YOUR_LIVING_AC_REMOTE_ID",
              "category_id": 5,
              "remote_index": "11272"
            }
          }
        }
      },
      "acDevices": [
        {
          "name": "Bedroom AC",
          "room": "bedroom"
        },
        {
          "name": "Living Room AC",
          "room": "living"
        }
      ],
      "tvDevices": [
        {
          "name": "Bedroom TV",
          "type": "tv",
          "room": "bedroom"
        },
        {
          "name": "Bedroom Apple TV",
          "type": "appletv",
          "room": "bedroom"
        },
        {
          "name": "Living Room TV",
          "type": "tv",
          "room": "living"
        }
      ]
    }
  ]
}
```

### Configuration Options

| Parameter | Required | Description |
|-----------|----------|-------------|
| `platform` | Yes | Must be `TuyaIRRemote` |
| `name` | Yes | Platform display name |
| `apiRegion` | Yes | Tuya API region: `eu`, `us`, `us-e`, `cn`, `in` |
| `apiKey` | Yes | Your Tuya Access ID |
| `apiSecret` | Yes | Your Tuya Access Secret |
| `irDevices` | Yes | IR blaster configurations by room |
| `acDevices` | No | Array of AC device configurations |
| `tvDevices` | No | Array of TV/Apple TV device configurations |

### API Regions

| Region | Code |
|--------|------|
| Europe | `eu` |
| United States (West) | `us` |
| United States (East) | `us-e` |
| China | `cn` |
| India | `in` |

## HomeKit Features

### Air Conditioner

- **Power**: On/Off control
- **Mode**: Cool, Heat, Auto
- **Temperature**: 16-30°C
- **Fan Speed**: Auto, Low, Medium, High (via separate Fan accessory)

### TV / Apple TV

- **Power**: On/Off toggle
- **Remote Control**: Full iOS Control Center remote support
  - D-pad navigation (Up, Down, Left, Right)
  - Select/OK
  - Menu/Back
  - Play/Pause
  - Volume Up/Down (TV only)
  - Mute (TV only)

## Troubleshooting

### Device not responding

1. Check your Tuya API credentials
2. Verify the device IDs and remote IDs are correct
3. Make sure your IR blaster is online in the Tuya app
4. Check Homebridge logs for error messages

### TV not showing in Home app

TV accessories are published as "External Accessories" and need to be added separately:

1. Open the Home app
2. Tap "+" > "Add Accessory"
3. Select "More options..."
4. Your TV should appear in the list

### Remote controls not working

1. Verify the `category_id` and `remote_index` are correct
2. Test the remote in the Tuya app first
3. Check if the IR blaster has line-of-sight to the device

## Development

```bash
# Clone the repository
git clone https://github.com/michaeltawfik/homebridge-tuya-ir-remote.git
cd homebridge-tuya-ir-remote

# Install dependencies
npm install

# Build
npm run build

# Link for local testing
npm link

# Watch mode for development
npm run watch
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Homebridge](https://homebridge.io/) for the amazing platform
- [TinyTuya](https://github.com/jasonacox/tinytuya) for the Tuya API library
- The Homebridge community for inspiration and support

## Support

If you have any issues or feature requests, please [open an issue](https://github.com/michaeltawfik/homebridge-tuya-ir-remote/issues) on GitHub.
