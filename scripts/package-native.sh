#!/bin/bash
# Build a release source archive, a submission-ready Arch recipe, or a native binary.
# Usage: scripts/package-native.sh {source|arch|deb|rpm} YYYY.MM.DD [output-directory]
set -euo pipefail
cd "$(dirname "$0")/.."
format=${1:-}
version=${2:-}
if [[ ! $format =~ ^(source|arch|deb|rpm)$ || ! $version =~ ^[0-9]{4}\.[0-9]{2}\.[0-9]{2}$ ]]; then
    sed -n '3p' "$0" >&2
    exit 2
fi
output=$(realpath -m "${3:-dist}")
mkdir -p "$output"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
package=fixtures
other_package=jc372-shrew    # the retired Shrew widget package
prefix=fixtures
description='Desktop widgets for KDE Plasma 6'
arch_depends="'plasma5support' 'jq' 'python' 'libnotify' 'upower'"
arch_optional="'tailscale: Tailscale controls'"
deb_depends='python3, jq, libnotify-bin, upower'
source_name="$prefix-$version.tar.gz"
source_archive="$work/$source_name"

# Normalize archive metadata so the AUR checksum matches the published source
# when both are built from the same checkout.
# Only files git tracks, so nothing untracked in the checkout (caches, scratch files) ships. Where
# git can't be used (a build container without it, or one that won't trust a mounted checkout),
# fall back to the files on disk minus caches and editor leftovers.
package_files() {
    if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
        git ls-files -- "$@"
    else
        find "$@" -type f ! -path '*/__pycache__/*' ! -name '*.pyc' ! -name '*~' ! -name '*.swp' \
            ! -name '*.orig' ! -name '*.rej' | sort
    fi
}
package_files LICENSE packaging/install-files.sh plasmoids |
    tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner \
        --transform "s,^,$prefix-$version/," -cf - -T - | gzip -n > "$source_archive"

if [[ $format == source || $format == arch ]]; then
    checksum=$(sha256sum "$source_archive" | cut -d' ' -f1)
    sed -e "s/@VERSION@/$version/" -e "s/@SHA256@/$checksum/" \
        -e "s/@PACKAGE@/$package/" -e "s/@CONFLICT@/$other_package/" \
        -e "s/@SOURCE@/$prefix/" \
        -e "s/@DESCRIPTION@/$description/" -e "s/@DEPENDS@/$arch_depends/" \
        -e "s/@OPTIONAL@/$arch_optional/" packaging/PKGBUILD.in > "$work/PKGBUILD"
fi

case $format in
    source)
        cp "$source_archive" "$output/$source_name"
        (cd "$work" && makepkg --printsrcinfo > .SRCINFO)
        tar --owner=0 --group=0 --numeric-owner -czf "$output/$prefix-aur-$version.tar.gz" -C "$work" PKGBUILD .SRCINFO
        printf '%s\n' "$output/$source_name" "$output/$prefix-aur-$version.tar.gz"
        ;;
    arch)
        (cd "$work" && PKGDEST="$output" makepkg --nodeps --noconfirm)
        ;;
    deb)
        # Staged from the source archive, like the Arch and RPM builds, so the .deb holds the same files.
        stage="$work/deb"
        tar -xzf "$source_archive" -C "$work"
        (cd "$work/$prefix-$version" && bash packaging/install-files.sh "$stage" &&
            install -Dm644 LICENSE "$stage/usr/share/doc/$package/copyright")
        mkdir -p "$stage/DEBIAN"
        cat > "$stage/DEBIAN/control" <<CONTROL
Package: $package
Version: $version-1
Section: kde
Priority: optional
Architecture: all
Maintainer: thinhammer <jc372@users.noreply.github.com>
Depends: plasma-workspace, qml6-module-org-kde-plasma-plasma5support, $deb_depends
Conflicts: $other_package
Replaces: jc372-widgets, $other_package
Breaks: jc372-widgets
Provides: jc372-widgets
Homepage: https://github.com/thinhammer/fixtures
Description: $description
 Includes KDE Plasma widget files for system-wide installation.
CONTROL
        dpkg-deb --root-owner-group --build "$stage" "$output/${package}_${version}-1_all.deb"
        ;;
    rpm)
        mkdir -p "$work/rpm/SOURCES"
        cp "$source_archive" "$work/rpm/SOURCES/"
        rpmbuild -bb --define "_topdir $work/rpm" --define "_rpmdir $work/rpm/RPMS" \
            --define "widgets_version $version" --define "source_prefix $prefix" \
            --define "package_name $package" --define "other_package $other_package" \
            --define "package_description $description" \
            packaging/fixtures.spec
        cp "$work"/rpm/RPMS/noarch/*.rpm "$output/"
        ;;
esac
