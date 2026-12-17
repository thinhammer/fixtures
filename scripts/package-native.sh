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
other_package=jc372-shrew    # the retired Shrew widget package
prefix=fixtures
# `fixtures` is everything. The others each hold one item, for someone who wants only that.
packages=(fixtures fixtures-agents fixtures-power fixtures-screensavers)

# Sets what package $1 holds and needs.
describe() {
    package=$1 items='' compat=true arch_optional='' deb_optional=''
    case $1 in
        fixtures)
            description='Desktop widgets and lock screens for KDE Plasma 6'
            arch_depends="'plasma5support' 'jq' 'python' 'libnotify' 'upower'"
            arch_optional="'tailscale: Tailscale controls'"
            deb_depends='qml6-module-org-kde-plasma-plasma5support, python3, jq, libnotify-bin, upower'
            rpm_depends='plasma5support, python3, jq, libnotify, upower' ;;
        fixtures-agents)
            items=agents compat=false
            description='AI coding agent usage widget for KDE Plasma 6'
            arch_depends="'plasma5support' 'jq' 'python' 'libnotify'"
            deb_depends='qml6-module-org-kde-plasma-plasma5support, python3, jq, libnotify-bin'
            rpm_depends='plasma5support, python3, jq, libnotify' ;;
        fixtures-power)
            items=power compat=false
            description='Battery and power widget for KDE Plasma 6'
            arch_depends="'plasma5support' 'jq' 'upower'"
            deb_depends='qml6-module-org-kde-plasma-plasma5support, jq, upower'
            rpm_depends='plasma5support, jq, upower' ;;
        fixtures-screensavers)
            # Named one by one, so a screensaver ships only once it is ready.
            items='screensavers pixel-voyage deep-dive lava-lamp flame starfield plasma matrix-rain life' compat=false
            description='Screensavers for KDE Plasma 6: take a voyage through the creation of the universe or dive to the floor of the sea, and relive the classic days with modern versions of Flame, Starfield, Plasma, Lava Lamp, digital rain and the Game of Life'
            arch_depends="'plasma5support' 'jq'"
            deb_depends='qml6-module-org-kde-plasma-plasma5support, jq'
            rpm_depends='plasma5support, jq' ;;
    esac
}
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
package_files LICENSE packaging/install-files.sh plasmoids wallpapers |
    tar --sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner \
        --transform "s,^,$prefix-$version/," -cf - -T - | gzip -n > "$source_archive"

# The recipe for the package last described, in directory $1.
pkgbuild() {
    local checksum compat_lines="conflicts=(fixtures)"
    checksum=$(sha256sum "$source_archive" | cut -d' ' -f1)
    if $compat; then
        compat_lines="provides=(jc372-widgets)\nconflicts=(jc372-widgets '$other_package')\nreplaces=(jc372-widgets '$other_package')"
    fi
    sed -e "s|@VERSION@|$version|" -e "s|@SHA256@|$checksum|" -e "s|@PACKAGE@|$package|" \
        -e "s|@SOURCE@|$prefix|" -e "s|@DESCRIPTION@|$description|" -e "s|@DEPENDS@|$arch_depends|" \
        -e "s|@OPTIONAL@|$arch_optional|" -e "s|@ITEMS@|$items|" -e "s|@COMPAT@|$compat_lines|" \
        packaging/PKGBUILD.in > "$1/PKGBUILD"
}

case $format in
    source)
        # The AUR recipe is for the whole collection.
        describe fixtures
        pkgbuild "$work"
        cp "$source_archive" "$output/$source_name"
        (cd "$work" && makepkg --printsrcinfo > .SRCINFO)
        tar --owner=0 --group=0 --numeric-owner -czf "$output/$prefix-aur-$version.tar.gz" -C "$work" PKGBUILD .SRCINFO
        printf '%s\n' "$output/$source_name" "$output/$prefix-aur-$version.tar.gz"
        ;;
    arch)
        for name in "${packages[@]}"; do
            describe "$name"
            mkdir -p "$work/$name"
            cp "$source_archive" "$work/$name/"
            pkgbuild "$work/$name"
            (cd "$work/$name" && PKGDEST="$output" makepkg --nodeps --noconfirm)
        done
        ;;
    deb)
        # Staged from the source archive, like the Arch and RPM builds, so the .deb holds the same files.
        tar -xzf "$source_archive" -C "$work"
        for name in "${packages[@]}"; do
            describe "$name"
            stage="$work/deb-$name"
            (cd "$work/$prefix-$version" && bash packaging/install-files.sh "$stage" $items &&
                install -Dm644 LICENSE "$stage/usr/share/doc/$package/copyright")
            mkdir -p "$stage/DEBIAN"
            {
                echo "Package: $package"
                echo "Version: $version-1"
                echo "Section: kde"
                echo "Priority: optional"
                echo "Architecture: all"
                echo "Maintainer: thinhammer <jc372@users.noreply.github.com>"
                echo "Depends: plasma-workspace${deb_depends:+, $deb_depends}"
                if $compat; then
                    echo "Conflicts: $other_package"
                    echo "Replaces: jc372-widgets, $other_package"
                    echo "Breaks: jc372-widgets"
                    echo "Provides: jc372-widgets"
                else
                    echo "Conflicts: fixtures"
                fi
                echo "Homepage: https://github.com/thinhammer/fixtures"
                echo "Description: $description"
                echo " Includes KDE Plasma files for system-wide installation."
            } > "$stage/DEBIAN/control"
            dpkg-deb --root-owner-group --build "$stage" "$output/${package}_${version}-1_all.deb"
        done
        ;;
    rpm)
        mkdir -p "$work/rpm/SOURCES"
        cp "$source_archive" "$work/rpm/SOURCES/"
        for name in "${packages[@]}"; do
            describe "$name"
            rpmbuild -bb --define "_topdir $work/rpm" --define "_rpmdir $work/rpm/RPMS" \
                --define "widgets_version $version" --define "source_prefix $prefix" \
                --define "package_name $package" --define "other_package $other_package" \
                --define "package_description $description" ${items:+--define "package_items $items"} \
                --define "package_requires plasma-workspace >= 6${rpm_depends:+, $rpm_depends}" \
                --define "package_compat $($compat && echo 1 || echo 0)" \
                packaging/fixtures.spec
        done
        cp "$work"/rpm/RPMS/noarch/*.rpm "$output/"
        ;;
esac
