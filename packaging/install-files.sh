#!/bin/bash
# Install the common payload into a package build root.
set -euo pipefail
cd "$(dirname "$0")/.."
root=${1:?Pass an absolute package build root}
[[ $root == /* && $root != / ]]

widgets=(plasmoids/*/metadata.json)
for widget in "${widgets[@]}"; do
    # Omarchy-only widgets (they need an omarchy-* command, e.g. Omarchy Update) stay out of
    # native packages: a package can't tell whether it lands on Omarchy, and Debian and Fedora
    # never are. Omarchy users get them from the per-user installer, which checks.
    [[ $(jq -r '."X-JC372-Requires" // ""' "$widget") == omarchy-* ]] && continue
    id=$(jq -er '.KPlugin.Id | select(test("^com\\.github\\.jc372\\.[a-z]+$"))' "$widget")
    destination="$root/usr/share/plasma/plasmoids/$id"
    install -d "$destination"
    cp -R "${widget%/metadata.json}/contents" "$widget" "$destination/"
done
