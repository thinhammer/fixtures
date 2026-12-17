import QtQuick
import QtQuick.Layouts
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

    property alias cfg_Scene: scene.currentIndex
    property alias cfg_Fleet: fleet.currentIndex

    QQC2.ComboBox {
        id: fleet
        Kirigami.FormData.label: i18n("Ships:")
        model: [i18n("Angular"), i18n("Rounded")]
    }

    QQC2.ComboBox {
        id: scene
        Kirigami.FormData.label: i18n("Scene:")
        model: [i18n("The whole story"), i18n("Birth of the universe"), i18n("A world's ages"),
                i18n("Exodus"), i18n("The end")]
    }

    QQC2.Label {
        wrapMode: Text.Wrap
        opacity: 0.7
        Layout.maximumWidth: Kirigami.Units.gridUnit * 20
        text: i18n("The whole story lasts 92 seconds. If your screen turns off sooner, pick one scene, or raise the locked screen timeout in Power Management.")
    }
}
