#!/bin/bash
# Plasma may lack ~/.local/bin or inherit a widget's sign-in wrapper.
set -eo pipefail
PATH=$(tr ':' '\n' <<<"$PATH" | grep -v '/vendor/kde-bin/*$' | paste -sd:)
export PATH="$PATH:$HOME/.local/bin"
if [[ ${1:-} == --location ]]; then
  if real=$(type -P mise); then
    printf '           mise: %s (run %q ls to list tools)\n' "$real" "$real"
  else
    printf '           Agent sign-in can install mise at %s/.local/bin/mise\n' "$HOME"
  fi
  exit 0
fi
type -P mise >/dev/null || exit 0
cd "$HOME"
cache=${XDG_CACHE_HOME:-$HOME/.cache}/com.github.jc372.agents
mkdir -p "$cache"
exec 9>"$cache/upgrade.lock"
flock -n 9 || exit 0
stamp=$cache/last-upgrade
if [[ -f $stamp ]]; then
  age=$(( $(date +%s) - $(stat -c %Y "$stamp") ))
  if (( age >= 0 && age < 86400 )); then exit 0; fi
fi

# Only installed global agent CLIs tracking latest. An empty upgrade would update everything.
names=$(mise ls --global --json | jq -r '
  to_entries[] | select(.key | IN("claude","codex","grok","antigravity-cli","muse","opencode","copilot","cursor-agent"))
  | select(any(.value[]; .installed and .active and .requested_version == "latest")) | .key')
if [[ -n $names ]]; then
  mapfile -t agents <<<"$names"
  mise upgrade --yes "${agents[@]}" </dev/null
fi
touch "$stamp"
