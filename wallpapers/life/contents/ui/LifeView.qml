// Conway's Game of Life.
import QtQuick

Item {
    id: view

    // The animation stops and the screen goes dark after this long.
    property real limit: 300
    property int frame: 0
    readonly property int interval: 130
    readonly property real time: frame * interval / 1000
    readonly property bool running: time < limit

    Rectangle {
        anchors.fill: parent
        color: "#000000"
    }

    readonly property size grid: Qt.size(Math.max(16, Math.min(200, Math.round(width / 12))),
                                         Math.max(12, Math.min(130, Math.round(height / 12))))

    function advance() {
        cells.scheduleUpdate()
    }

    ShaderEffect {
        id: next
        width: view.grid.width
        height: view.grid.height
        blending: false
        property variant previous: cells
        property real generation: view.frame
        property size grid: view.grid
        fragmentShader: "../shaders/step.frag.qsb"
    }

    ShaderEffectSource {
        id: cells
        sourceItem: next
        textureSize: view.grid
        recursive: true
        live: false
        hideSource: true
        smooth: false
        visible: false
    }

    ShaderEffect {
        anchors.fill: parent
        visible: view.running
        property variant board: cells
        property size grid: view.grid
        fragmentShader: "../shaders/show.frag.qsb"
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
