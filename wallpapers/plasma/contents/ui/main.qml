import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#c86bff"
    clip: true

    PlasmaView {
        anchors.fill: parent
    }
}
