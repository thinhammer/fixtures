import QtQuick
import QtQuick.Layouts
import QtQuick.Controls as QQC2
import org.kde.kirigami as Kirigami

Kirigami.FormLayout {
    property string cfg_Mode: "space"
    property alias cfg_Word: word.text

    readonly property var modes: [
        { id: "space",     label: i18n("Space — Pixel Voyage") },
        { id: "matrix",    label: i18n("Matrix rain") },
        { id: "starfield", label: i18n("Starfield warp") },
        { id: "flame",     label: i18n("Flame") },
        { id: "life",      label: i18n("Game of Life") },
        { id: "plasma",    label: i18n("Plasma") }
    ]

    function indexOfMode(mode) {
        for (var i = 0; i < modes.length; i++)
            if (modes[i].id === mode)
                return i
        return 0
    }

    QQC2.ComboBox {
        id: mode
        Kirigami.FormData.label: i18n("Theme:")
        Layout.preferredWidth: Kirigami.Units.gridUnit * 14
        model: modes
        textRole: "label"
        currentIndex: indexOfMode(cfg_Mode)
        onActivated: cfg_Mode = modes[currentIndex].id
    }

    // The Word setting only applies to the Space theme.
    QQC2.TextField {
        id: word
        Kirigami.FormData.label: i18n("Word:")
        placeholderText: i18n("Your OS name and the time")
        maxLength: 24
        visible: modes[mode.currentIndex].id === "space"
    }

    QQC2.Label {
        wrapMode: Text.Wrap
        opacity: 0.7
        Layout.maximumWidth: Kirigami.Units.gridUnit * 20
        text: modes[mode.currentIndex].id === "space"
            ? i18n("Letters, digits, spaces and : - . / ' ! ? Leave empty to show your OS name and the current time.")
            : i18n("The Space theme shows your word as a constellation; the other themes are classic screensavers.")
    }
}