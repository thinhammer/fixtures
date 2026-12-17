#!/bin/sh
# Render both fleets: one 1024x640 cell per ship, stacked into Fleet0.png (angular) and Fleet1.png (rounded).
set -eu
here=$(cd "$(dirname "$0")" && pwd)
ui=$here/../../wallpapers/pixel-voyage/contents/ui
qsb=$(command -v qsb || echo /usr/lib/qt6/bin/qsb)
qml=$(command -v qml || echo /usr/lib/qt6/bin/qml)
dir=$(mktemp -d)
trap 'rm -rf "${dir:?}"' EXIT
"$qsb" --qt6 -o "$dir/ship.frag.qsb" "$here/ship.frag"
# Each draw covers one sixteenth of a ship, so no single draw holds the graphics chip for long.
for style in 0 1; do
for ship in 0 1 2 3 4; do
cat > "$dir/render.qml" <<QML
import QtQuick
import QtQuick.Window
Window {
  width: 256; height: 160; visible: true
  ShaderEffect { id: tile; width: 256; height: 160
    property real ship: $ship + $style * 5
    property int n: 0
    property point origin: Qt.point((n % 4) / 4, Math.floor(n / 4) / 4)
    property size extent: Qt.size(0.25, 0.25)
    fragmentShader: "file://$dir/ship.frag.qsb" }
  // One grab at a time: the next tile is set only after this one is saved.
  Timer { id: next; interval: 250; running: true
    onTriggered: tile.grabToImage(function(r) {
      r.saveToFile("$dir/t-$style-$ship-" + tile.n + ".png")
      if (++tile.n === 16) Qt.quit()
      else next.restart() }) }
}
QML
QSG_RHI_BACKEND=opengl QT_QUICK_BACKEND=rhi QT_QPA_PLATFORM=offscreen timeout 120 "$qml" "$dir/render.qml"
done
cat > "$dir/join.qml" <<QML
import QtQuick
import QtQuick.Window
Window {
  width: 512; height: 1600; visible: true
  Item { id: sheet; width: 1024; height: 3200
    Repeater { model: 80; Image {
      x: (index % 4) * 256; y: Math.floor(index / 16) * 640 + Math.floor((index % 16) / 4) * 160
      source: "file://$dir/t-$style-" + Math.floor(index / 16) + "-" + (index % 16) + ".png" } } }
  Timer { interval: 1200; running: true
    onTriggered: sheet.grabToImage(function(r) { r.saveToFile("$ui/Fleet$style.png"); Qt.quit() }) }
}
QML
QSG_RHI_BACKEND=opengl QT_QUICK_BACKEND=rhi QT_QPA_PLATFORM=offscreen timeout 120 "$qml" "$dir/join.qml"
done
python3 -I "$here/fleet.py"
