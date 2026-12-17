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

    property alias cfg_Style: style.currentIndex

    QQC2.ComboBox {
        id: style
        Kirigami.FormData.label: i18n("Style:")
        model: [i18n("Classic flame"), i18n("Faint demon")]
    }
}
