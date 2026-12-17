#!/bin/bash
# Install a package's payload into a package build root.
# Usage: packaging/install-files.sh ROOT [NAME...]   NAME is a folder in plasmoids/ or wallpapers/; none means all.
set -euo pipefail
cd "$(dirname "$0")/.."
root=${1:?Pass an absolute package build root}
shift
[[ $root == /* && $root != / ]]

sources=()
if (($#)); then
    for name in "$@"; do
        if [[ -f plasmoids/$name/metadata.json ]]; then sources+=("plasmoids/$name")
        elif [[ -f wallpapers/$name/metadata.json ]]; then sources+=("wallpapers/$name")
        else echo "install-files.sh: no widget or wallpaper called $name" >&2; exit 1
        fi
    done
else
    for metadata in plasmoids/*/metadata.json wallpapers/*/metadata.json; do sources+=("${metadata%/metadata.json}"); done
fi

for source in "${sources[@]}"; do
    # Omarchy-only widgets (they need an omarchy-* command) stay out of
    # native packages: a package can't tell whether it lands on Omarchy, and Debian and Fedora
    # never are. Omarchy users get them from the per-user installer, which checks.
    [[ $(jq -r '."X-JC372-Requires" // ""' "$source/metadata.json") == omarchy-* ]] && continue
    id=$(jq -er '.KPlugin.Id | select(test("^com\\.github\\.jc372\\.[a-z-]+$"))' "$source/metadata.json")
    kind=plasmoids
    [[ $source == wallpapers/* ]] && kind=wallpapers
    destination="$root/usr/share/plasma/$kind/$id"
    install -d "$destination"
    cp -R "$source/contents" "$source/metadata.json" "$destination/"
done
