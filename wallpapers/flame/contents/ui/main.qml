import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#ff8a3d"
    clip: true

    FlameView {
        anchors.fill: parent
        style: root.configuration.Style
    }
}
