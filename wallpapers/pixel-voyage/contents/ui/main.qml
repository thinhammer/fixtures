import QtQuick
import org.kde.plasma.plasmoid

WallpaperItem {
    id: root
    accentColor: "#9eb8ff"
    clip: true

    Rectangle {
        anchors.fill: parent
        color: "#010205"
    }

    VoyageView {
        anchors.fill: parent
        chapter: root.configuration.Scene
        fleet: root.configuration.Fleet
    }
}
