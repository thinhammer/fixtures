#!/bin/sh
# Rebuild Pixel Voyage's small pictures from what Scene.js draws.
set -eu
repo=$(cd "$(dirname "$0")/.." && pwd)
ui=$repo/wallpapers/pixel-voyage/contents/ui
dir=$(mktemp -d)
trap 'rm -rf "${dir:?}"' EXIT
cat > "$dir/tst_sprites.qml" <<QML
import QtQuick
import QtTest
import "file://$ui"
Item {
  width: 640; height: 400
  VoyageView { id: v; anchors.fill: parent; duration: 100000 }
  TestCase { name: "Sprites"; when: windowShown
    function test_collect() {
      v.painter.record = {}
      for (let t = 0; t < 288; t += 0.05) { v.elapsed = t; v.render() }
      for (const name in v.painter.record)
        console.log("SPRITE " + name + " " + v.painter.record[name])
    } }
}
QML
runner=$(command -v qmltestrunner || echo /usr/lib/qt6/bin/qmltestrunner)
QT_FORCE_STDERR_LOGGING=1 QT_QPA_PLATFORM=offscreen "$runner" -maxwarnings 0 -input "$dir/tst_sprites.qml" >"$dir/log" 2>&1 || true
grep -q "SPRITE " "$dir/log" || { cat "$dir/log" >&2; exit 1; }
rm -rf "${ui:?}/sprites"
mkdir "$ui/sprites"
sed -n 's/^.*SPRITE \([^ ]*\) \(<svg.*<\/svg>\).*$/\1 \2/p' "$dir/log" | while read -r name body; do
  printf '%s' "$body" > "$ui/sprites/$name.svg"
done
echo "$(ls "$ui/sprites" | wc -l) sprites"
