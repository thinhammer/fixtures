import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#9ec5ff"
    clip: true

    StarfieldView {
        anchors.fill: parent
    }
}
