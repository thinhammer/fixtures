// Demoscene plasma: a few moving sine fields through one colour wheel.
import QtQuick

Item {
    id: view

    // The animation stops and the screen goes dark after this long.
    property real limit: 300
    property int frame: 0
    readonly property int interval: 40
    readonly property real time: frame * interval / 1000
    readonly property bool running: time < limit

    Rectangle {
        anchors.fill: parent
        color: "#000000"
    }

    function advance() {}

    ShaderEffect {
        anchors.fill: parent
        visible: view.running
        property real time: view.time
        property size area: Qt.size(width, height)
        fragmentShader: "../shaders/plasma.frag.qsb"
    }

    Timer {
        interval: view.interval
        repeat: true
        running: view.visible && view.running
        onTriggered: {
            view.frame++
            view.advance()
        }
    }
}
