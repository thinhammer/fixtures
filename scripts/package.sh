#!/bin/bash
# Build a .plasmoid file per widget into dist/, for a GitHub release or the KDE Store.
#   scripts/package.sh           every widget plus the installer bundle
#   scripts/package.sh agents    only the named widget(s)
set -euo pipefail
cd "$(dirname "$0")/.."

names=("$@")
((${#names[@]})) || mapfile -t names < <(ls plasmoids)
mkdir -p dist
for name in "${names[@]}"; do
  version=$(jq -r .KPlugin.Version "plasmoids/$name/metadata.json")
  out="$PWD/dist/$name-$version.plasmoid"
  rm -f "$out"
  # Only files git tracks, so nothing untracked in the checkout (caches, scratch files) ships. The repository's
  # LICENSE goes at the archive's root too: a standalone .plasmoid is a redistribution of this MIT code.
  # -X: no extra attributes, so the builder's user and group ids aren't stored.
  stage=$(mktemp -d); trap 'rm -rf "$stage"' EXIT
  mkdir -p "$stage/pkg"
  cp LICENSE "$stage/pkg/LICENSE"
  git ls-files -z -- "plasmoids/$name/metadata.json" "plasmoids/$name/contents" |
    tar --null -T - -cf - | tar -xf - -C "$stage" --strip-components=2
  mv "$stage/metadata.json" "$stage/contents" "$stage/pkg/"
  (cd "$stage/pkg" && zip -qXr "$out" metadata.json contents LICENSE)
  rm -rf "$stage"; trap - EXIT
  echo "$out"
done

# Include the source packages the installer discovers from metadata.
if (($# == 0)); then
  bundle="$PWD/dist/widgets-installer.tar.gz"
  # User-facing files only: docs/STATE.md is the maintainers' development log and stays out.
  git ls-files -- README.md LICENSE docs/PACKAGING.md docs/screenshots scripts/install.sh plasmoids wallpapers |
    tar --sort=name --owner=0 --group=0 --numeric-owner -czf "$bundle" --transform 's,^,widgets-installer/,' -T -
  echo "$bundle"
fi
