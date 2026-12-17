import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#7fe7ff"
    clip: true

    LifeView {
        anchors.fill: parent
    }
}
