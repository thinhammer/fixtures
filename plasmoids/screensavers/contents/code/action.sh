#!/bin/bash
# action.sh set ID | preview ID | lock | times LOCK_MINUTES OFF_MINUTES
set -euo pipefail

fail() { echo "$*" >&2; exit 1; }
check_id() { [[ $1 =~ ^com\.github\.jc372\.[a-z-]+$ ]] || fail "Not a Fixtures screensaver: $1"; }
bus() { busctl --user call "$@" >/dev/null 2>&1 || true; }
reload_lock() { bus org.freedesktop.ScreenSaver /ScreenSaver org.kde.screensaver configure; }
reload_power() {
  bus org.kde.Solid.PowerManagement /org/kde/Solid/PowerManagement org.kde.Solid.PowerManagement reparseConfiguration
  bus org.kde.Solid.PowerManagement /org/kde/Solid/PowerManagement org.kde.Solid.PowerManagement refreshStatus
}

case ${1:-} in
  set)
    check_id "${2:?}"
    kwriteconfig6 --file kscreenlockerrc --group Greeter --key WallpaperPlugin "$2"
    reload_lock ;;
  preview)
    check_id "${2:?}"
    greeter=''
    for path in /usr/lib/kscreenlocker_greet /usr/libexec/kscreenlocker_greet /usr/lib/*/libexec/kscreenlocker_greet; do
      [[ -x $path ]] && { greeter=$path; break; }
    done
    [[ -n $greeter ]] || fail "The lock screen program wasn't found, so there's no preview."
    # A throwaway copy of the settings, so previewing doesn't change the chosen screensaver.
    config=${XDG_CONFIG_HOME:-$HOME/.config}
    dir=$(mktemp -d "${XDG_RUNTIME_DIR:-/tmp}/screensaver-preview.XXXXXX")
    trap 'rm -rf "${dir:?}"' EXIT
    for file in kscreenlockerrc kdeglobals plasmarc; do
      [[ -f $config/$file ]] && cp "$config/$file" "$dir/"
    done
    kwriteconfig6 --file "$dir/kscreenlockerrc" --group Greeter --key WallpaperPlugin "$2"
    # Ends by itself after the longest story, if it isn't closed first.
    XDG_CONFIG_HOME="$dir" timeout 100 "$greeter" --testing >/dev/null 2>&1 || true ;;
  lock)
    bus org.freedesktop.ScreenSaver /ScreenSaver org.freedesktop.ScreenSaver Lock ;;
  times)
    lock=${2:?} off=${3:?}
    [[ $lock =~ ^[0-9]{1,3}$ && $off =~ ^[0-9]{1,3}$ ]] || fail "Times are whole minutes."
    ((10#$lock >= 1)) || fail "The screensaver needs at least 1 minute."
    # Black before the screensaver has had its turn is never wanted.
    ((10#$off >= 10#$lock + 2)) || fail "The screen has to stay on 2 minutes longer than the start time."
    kwriteconfig6 --file kscreenlockerrc --group Daemon --key Autolock --type bool true
    kwriteconfig6 --file kscreenlockerrc --group Daemon --key Timeout "$((10#$lock))"
    for profile in AC Battery LowBattery; do
      kwriteconfig6 --file powerdevilrc --group "$profile" --group Display --key TurnOffDisplayWhenIdle --type bool true
      for key in TurnOffDisplayIdleTimeoutSec TurnOffDisplayIdleTimeoutWhenLockedSec; do
        kwriteconfig6 --file powerdevilrc --group "$profile" --group Display --key "$key" "$((10#$off * 60))"
      done
    done
    reload_lock
    reload_power ;;
  *) fail "Usage: action.sh set ID | preview ID | lock | times LOCK OFF" ;;
esac
