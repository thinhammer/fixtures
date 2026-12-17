// Screensavers: the Fixtures lock screens one click from the tray. Choose one, preview it, start it
// now, and set when it starts and when the screen turns off, in an order that lets it be seen.
import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.components as PlasmaComponents3
import org.kde.plasma.plasma5support as P5Support
import org.kde.kirigami as Kirigami

PlasmoidItem {
    id: root

    readonly property string codeDir: Qt.resolvedUrl("../code/").toString().replace("file://", "")
    readonly property string stateCmd: "'" + codeDir + "state.sh'"
    readonly property string actionSh: "'" + codeDir + "action.sh' "
    property var info: ({ screensavers: [], current: "", autolock: true, lockMinutes: 5, offMinutes: 0 })
    property string message: ""
    property int runCount: 0

    function sq(x) { return "'" + String(x).replace(/'/g, "'\\''") + "'" }
    function act(args) {
        message = ""
        exec.connectSource(actionSh + args + " ; : " + (++runCount))
    }
    function reload() { exec.connectSource(stateCmd) }
    // Keeps the screen on at least two minutes past the screensaver's start.
    function setTimes(lock, off) { act("times " + lock + " " + Math.max(off, lock + 2)) }

    Plasmoid.icon: "preferences-desktop-screensaver"
    Plasmoid.status: PlasmaCore.Types.ActiveStatus
    toolTipMainText: i18n("Screensavers")
    toolTipSubText: {
        const chosen = info.screensavers.find(s => s.id === info.current)
        return chosen ? chosen.name : i18n("None chosen")
    }
    onExpandedChanged: if (root.expanded) reload()
    Component.onCompleted: reload()

    P5Support.DataSource {
        id: exec
        engine: "executable"
        connectedSources: []
        onNewData: (source, data) => {
            disconnectSource(source)
            if (source === root.stateCmd) {
                try { root.info = JSON.parse(data.stdout) }
                catch (e) { root.message = String(data.stderr).split("\n")[0] }
                return
            }
            if (data["exit code"] !== 0)
                root.message = String(data.stderr).split("\n")[0]
            root.reload()
        }
    }

    fullRepresentation: ColumnLayout {
        Layout.minimumWidth: Kirigami.Units.gridUnit * 22
        Layout.minimumHeight: Kirigami.Units.gridUnit * 24
        spacing: Kirigami.Units.smallSpacing

        PlasmaComponents3.ScrollView {
            Layout.fillWidth: true
            Layout.fillHeight: true

            ListView {
                clip: true
                model: root.info.screensavers
                delegate: RowLayout {
                    id: row
                    required property var modelData
                    width: ListView.view.width

                    PlasmaComponents3.RadioButton {
                        checked: root.info.current === row.modelData.id
                        onClicked: root.act("set " + root.sq(row.modelData.id))
                        Accessible.name: row.modelData.name
                    }
                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 0
                        PlasmaComponents3.Label { text: row.modelData.name; font.bold: true }
                        PlasmaComponents3.Label {
                            Layout.fillWidth: true
                            text: row.modelData.description
                            wrapMode: Text.Wrap
                            maximumLineCount: 2
                            elide: Text.ElideRight
                            opacity: 0.7
                            font: Kirigami.Theme.smallFont
                        }
                    }
                    PlasmaComponents3.ToolButton {
                        icon.name: "media-playback-start"
                        onClicked: root.act("preview " + root.sq(row.modelData.id))
                        Accessible.name: i18n("Preview %1", row.modelData.name)
                        PlasmaComponents3.ToolTip.text: i18n("Preview")
                        PlasmaComponents3.ToolTip.visible: hovered
                    }
                }
                PlasmaComponents3.Label {
                    anchors.centerIn: parent
                    visible: parent.count === 0
                    text: i18n("No Fixtures screensavers are installed")
                }
            }
        }

        GridLayout {
            columns: 2
            Layout.fillWidth: true

            PlasmaComponents3.Label { text: i18n("Start after (minutes)") }
            PlasmaComponents3.SpinBox {
                from: 1
                to: 120
                value: root.info.lockMinutes
                onValueModified: root.setTimes(value, root.info.offMinutes)
            }
            PlasmaComponents3.Label { text: i18n("Screen off after (minutes)") }
            PlasmaComponents3.SpinBox {
                from: root.info.lockMinutes + 2
                to: 180
                value: root.info.offMinutes
                onValueModified: root.setTimes(root.info.lockMinutes, value)
            }
        }
        PlasmaComponents3.Label {
            Layout.fillWidth: true
            wrapMode: Text.Wrap
            font: Kirigami.Theme.smallFont
            opacity: 0.7
            text: !root.info.autolock ? i18n("Automatic locking is off; changing a time turns it on.")
                                      : i18n("The times apply on mains and on battery.")
        }
        PlasmaComponents3.Label {
            Layout.fillWidth: true
            visible: root.message !== ""
            text: root.message
            wrapMode: Text.Wrap
            color: Kirigami.Theme.negativeTextColor
        }
        PlasmaComponents3.Button {
            Layout.alignment: Qt.AlignRight
            icon.name: "system-lock-screen"
            text: i18n("Start now")
            enabled: root.info.current !== ""
            onClicked: { root.expanded = false; root.act("lock") }
        }
    }
}
