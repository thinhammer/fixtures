import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#ff5f8f"
    clip: true

    LavaView {
        anchors.fill: parent
    }
}
