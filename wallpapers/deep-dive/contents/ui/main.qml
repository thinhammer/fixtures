import org.kde.plasma.plasmoid
import QtQuick

WallpaperItem {
    id: root
    accentColor: "#2f8f7f"
    clip: true

    Rectangle {
        anchors.fill: parent
        color: "#000000"
    }

    DeepDiveView {
        anchors.fill: parent
        chapter: root.configuration.Scene
    }
}
