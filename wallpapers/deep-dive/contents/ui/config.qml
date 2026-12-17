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

    QQC2.ComboBox {
        id: scene
        Kirigami.FormData.label: i18n("Scene:")
        model: [i18n("The whole dive"), i18n("Sunset surface"), i18n("Reef"),
                i18n("Twilight"), i18n("Abyss"), i18n("Vents and return")]
    }

    QQC2.Label {
        wrapMode: Text.Wrap
        opacity: 0.7
        Layout.maximumWidth: Kirigami.Units.gridUnit * 20
        text: i18n("The whole dive lasts 90 seconds. If your screen turns off sooner, pick one scene, or raise the locked screen timeout in Power Management.")
    }
}
