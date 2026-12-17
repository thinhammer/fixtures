# Installing native Fixtures packages

The native package version follows the release date. Each widget keeps its own version in Plasma.

The native collection is named **fixtures** in native package managers. It is architecture-independent and replaces the retired **jc372-shrew** widget package. Shrew is now [its own app](https://github.com/thinhammer/shrew).

## Installing a downloaded package

These commands take a local package from a [Fixtures release](https://github.com/thinhammer/fixtures/releases) that includes native downloads. Substitute the exact filename you downloaded.

| System | Format | Local install |
| --- | --- | --- |
| Arch, CachyOS, Omarchy with KDE Plasma | `.pkg.tar.zst` or `.pkg.tar.xz` | `sudo pacman -U ./<package-file>` |
| Debian-based KDE Plasma 6 systems | `.deb` | `sudo apt install ./<package-file>.deb` |
| Fedora KDE Plasma | `.rpm` | `sudo dnf install ./<package-file>.rpm` |
| Bazzite KDE | `.plasmoid` or the per-user bundle | Install from Plasma or run the bundle installer. Fedora RPMs can be layered with `rpm-ostree` where compatible. [Bazzite package layering](https://docs.bazzite.gg/Installing_and_Managing_Software/rpm-ostree/) |

Besides `fixtures`, which holds everything, `fixtures-agents`, `fixtures-power` each hold one widget, and `fixtures-screensavers` holds the lock screens. Install those or `fixtures`, not both.

Lock screens go under `/usr/share/plasma/wallpapers`; pick one in **System Settings → Screen Locking → Appearance**. Native packages put the widget files under `/usr/share/plasma/plasmoids`. Open **Add Widgets** or **Configure System Tray → Entries** to place a widget. New installations may need a fresh Plasma session for the picker to refresh. Native packages leave personal Plasma and KWin settings to the user. Use the per-user installer if you want automatic tray placement. An existing per-user widget copy may take precedence over a system-wide package.

The full collection includes Tailscale, which needs the `tailscale` command to do anything.
