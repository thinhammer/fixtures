#!/usr/bin/env bash
# Render a wallpaper after some seconds of animation, so it can be looked at.
# Usage: render-wallpaper.sh flame|flame-demon|life|matrix-rain|plasma|starfield|warp [seconds] [out.png]
# Needs OpenGL. For warp, "seconds" counts from just before the jump.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
name=${1:?usage: render-wallpaper.sh <theme> [seconds] [out.png]}
seconds=${2:-5}
out=$(realpath -m "${3:-${TMPDIR:-/tmp}/$name.png}")
[[ $seconds =~ ^[0-9]+$ ]] || { echo "seconds must be a whole number" >&2; exit 2; }
case $name in
  flame) type=FlameView dir_name=flame props="style: 0" ;;
  flame-demon) type=FlameView dir_name=flame props="style: 1" ;;
  life) type=LifeView dir_name=life props="" ;;
  matrix-rain) type=MatrixView dir_name=matrix-rain props="" ;;
  plasma) type=PlasmaView dir_name=plasma props="" ;;
  starfield) type=StarfieldView dir_name=starfield props="" ;;
  warp) type=WarpScene dir_name=pixel-voyage props="time: 62 + $seconds" ;;
  *) echo "unknown theme: $name" >&2; exit 2 ;;
esac
dir=$(mktemp -d)
trap 'rm -rf "${dir:?}"' EXIT
cat > "$dir/tst_shot.qml" <<QML
import QtQuick
import QtTest
import "file://$repo/wallpapers/$dir_name/contents/ui"
Item {
  width: 1280; height: 800
  $type { id: v; anchors.fill: parent; $props }
  TestCase { name: "Shot"; when: windowShown
    function test_shot() { wait($seconds * 1000); grabImage(v).save("$out") } }
}
QML
runner=$(command -v qmltestrunner || echo /usr/lib/qt6/bin/qmltestrunner)
QSG_RHI_BACKEND=opengl QT_QUICK_BACKEND=rhi QT_QPA_PLATFORM=offscreen "$runner" -input "$dir/tst_shot.qml" >"$dir/log" 2>&1 \
  || { cat "$dir/log" >&2; exit 1; }
echo "$out"
