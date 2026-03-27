# B4 - GNOME Extension

A GNOME Shell extension that adds a Quick Settings toggle for [B4](https://github.com/DanielLavrushin/b4) DPI bypass service.

## Features

- **Quick Settings toggle** to start/stop the B4 service
- **Restart** from the dropdown menu
- **Open Web UI** to configure B4 directly from the dropdown menu (greyed out when service is stopped)
- **Status polling** via systemd service status

## Requirements

- GNOME 49
- [B4](https://github.com/DanielLavrushin/b4) installed and configured

## Installation

```bash
git clone https://github.com/alhnesn/b4-gnome.git
cd b4-gnome
make install
```

Then restart GNOME Shell (log out and back in) and enable the extension:

```bash
gnome-extensions enable b4-gnome@alhnesn
```

Or enable it through the Extensions app.

## Uninstallation

```bash
make uninstall
```

## Usage

Open the Quick Settings panel (click the system menu in the top bar):

- **Click the toggle** to start or stop B4 (requires authentication via polkit)
- **Click the arrow** to open the dropdown menu:
  - Click **Restart** to restart the service
  - Click **Open Web UI** to open the B4 web interface (default: http://localhost:7000)

## Packaging

```bash
make zip
```

Creates `b4-gnome@alhnesn.zip` for distribution.

## License

MIT
