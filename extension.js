import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const SYSTEMCTL_PATH = '/usr/bin/systemctl';
const SERVICE_NAME = 'b4';
const WEB_UI_URL = 'http://localhost:7000';
const POLL_INTERVAL_SECS = 5;

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

const B4Toggle = GObject.registerClass(
class B4Toggle extends QuickSettings.QuickMenuToggle {
    _init() {
        super._init({
            title: 'B4',
            subtitle: 'Checking\u2026',
            iconName: 'network-vpn-symbolic',
            toggleMode: true,
        });

        this._isTransitioning = false;
        this._destroyed = false;

        this.menu.setHeader('network-vpn-symbolic', 'B4', 'DPI Bypass');

        this._restartItem = new PopupMenu.PopupMenuItem('Restart');
        this._restartItem.connect('activate', () => this._restart());
        this.menu.addMenuItem(this._restartItem);

        this._webUiItem = new PopupMenu.PopupMenuItem('Open Web UI');
        this._webUiItem.connect('activate', () => this._openWebUI());
        this.menu.addMenuItem(this._webUiItem);

        this.connect('clicked', () => this._onToggled());

        this._updateStatus();

        this._pollSourceId = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT, POLL_INTERVAL_SECS, () => {
                this._updateStatus();
                return GLib.SOURCE_CONTINUE;
            }
        );
    }

    async _isServiceActive() {
        try {
            const proc = Gio.Subprocess.new(
                [SYSTEMCTL_PATH, 'is-active', '--quiet', SERVICE_NAME],
                Gio.SubprocessFlags.NONE
            );
            await proc.communicate_utf8_async(null, null);
            return proc.get_successful();
        } catch (e) {
            return false;
        }
    }

    async _updateStatus() {
        if (this._destroyed) return;

        const isActive = await this._isServiceActive();
        if (this._destroyed || this._isTransitioning) return;

        this.checked = isActive;
        this.subtitle = isActive ? 'Connected' : 'Disconnected';
        this._restartItem.setSensitive(isActive);
        this._webUiItem.setSensitive(isActive);
    }

    async _runCommand(...argv) {
        try {
            const proc = Gio.Subprocess.new(
                argv,
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
            );
            await proc.communicate_utf8_async(null, null);
            if (this._destroyed) return false;
            return proc.get_successful();
        } catch (e) {
            return false;
        }
    }

    async _onToggled() {
        if (this._isTransitioning) {
            this.checked = !this.checked;
            return;
        }

        this._isTransitioning = true;
        const action = this.checked ? 'start' : 'stop';
        this.subtitle = this.checked ? 'Starting\u2026' : 'Stopping\u2026';

        await this._runCommand('pkexec', SYSTEMCTL_PATH, action, SERVICE_NAME);

        if (!this._destroyed) {
            this._isTransitioning = false;
            await this._updateStatus();
        }
    }

    async _restart() {
        if (this._isTransitioning) return;

        this._isTransitioning = true;
        this.subtitle = 'Restarting\u2026';

        await this._runCommand('pkexec', SYSTEMCTL_PATH, 'restart', SERVICE_NAME);

        if (!this._destroyed) {
            this._isTransitioning = false;
            await this._updateStatus();
        }
    }

    _openWebUI() {
        try {
            Gio.AppInfo.launch_default_for_uri(WEB_UI_URL, null);
        } catch (e) {
            console.error(`B4: Failed to open web UI: ${e.message}`);
        }
    }

    destroy() {
        this._destroyed = true;
        if (this._pollSourceId) {
            GLib.source_remove(this._pollSourceId);
            this._pollSourceId = null;
        }
        super.destroy();
    }
});

const B4Indicator = GObject.registerClass(
class B4Indicator extends QuickSettings.SystemIndicator {
    _init() {
        super._init();

        this._toggle = new B4Toggle();
        this.quickSettingsItems.push(this._toggle);
    }

    destroy() {
        this.quickSettingsItems.forEach(item => item.destroy());
        super.destroy();
    }
});

export default class B4Extension extends Extension {
    enable() {
        this._indicator = new B4Indicator();
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
    }

    disable() {
        this._indicator.destroy();
        this._indicator = null;
    }
}
