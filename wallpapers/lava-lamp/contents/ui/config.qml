import QtQuick
import QtQuick.Controls as QQC2
import org.kde.kirigami as Kirigami

Kirigami.FormLayout {
    id: root
    // Set by the settings pages that load this file.
    property var configDialog
    property var wallpaperConfiguration
    property var parentLayout: null
    property alias formLayout: root
    twinFormLayouts: parentLayout ? [parentLayout] : []

    // This theme has no options; it is selected from the wallpaper list.
    QQC2.Label {
        wrapMode: Text.Wrap
        opacity: 0.7
        text: i18n("No settings for this screensaver. Pick it from the wallpaper list.")
    }
}
