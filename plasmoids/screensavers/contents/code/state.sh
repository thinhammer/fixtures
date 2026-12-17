#!/bin/bash
# The installed Fixtures screensavers and the lock and screen-off times, as one JSON object.
set -uo pipefail
data=${XDG_DATA_HOME:-$HOME/.local/share}

# A user's copy of a screensaver wins over the system package's, as it does in Plasma.
list=$(for dir in "$data"/plasma/wallpapers /usr/share/plasma/wallpapers; do
  for file in "$dir"/com.github.jc372.*/metadata.json; do
    [[ -f $file ]] && jq -c '.KPlugin | {id: .Id, name: .Name, description: .Description}' "$file"
  done
done | jq -cs 'reduce .[] as $s ([]; if any(.[]; .id == $s.id) then . else . + [$s] end) | sort_by(.name)')

read_key() { kreadconfig6 --file "$1" "${@:2}" 2>/dev/null; }
current=$(read_key kscreenlockerrc --group Greeter --key WallpaperPlugin)
autolock=$(read_key kscreenlockerrc --group Daemon --key Autolock --default true)
lock=$(read_key kscreenlockerrc --group Daemon --key Timeout --default 5)
off=$(read_key powerdevilrc --group AC --group Display --key TurnOffDisplayIdleTimeoutSec --default 600)

jq -cn --argjson list "${list:-[]}" --arg current "$current" --arg autolock "$autolock" \
  --arg lock "$lock" --arg off "$off" \
  '{screensavers: $list, current: $current, autolock: ($autolock != "false"),
    lockMinutes: ($lock | tonumber? // 5), offMinutes: (($off | tonumber? // 0) / 60 | floor)}'
