import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#4ade80"
    clip: true

    MatrixView {
        anchors.fill: parent
    }
}
