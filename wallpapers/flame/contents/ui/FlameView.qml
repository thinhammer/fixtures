// The fire itself, in plain QtQuick so it can be tested and measured without Plasma.
import QtQuick
import "Face.js" as Face

Item {
    id: view

    // 0: after xflame. 1: faint demon.
    property int style: 0
    // The fire stops and the screen goes dark after this long.
    property real limit: 300
    property int frame: 0
    readonly property bool running: frame * interval / 1000 < limit
    readonly property int interval: 40

    readonly property size grid: Qt.size(Math.max(80, Math.min(360, Math.round(160 * width / Math.max(1, height)))), 174)
    readonly property real shown: 160 / grid.height
    readonly property point drift: Qt.point(Math.round(Math.sin(frame * 0.0052) * grid.width * 0.05),
                                            Math.round(Math.sin(frame * 0.0084) * 2))

    Rectangle {
        anchors.fill: parent
        color: "#000000"
    }

    component FacePainting: Canvas {
        property var colours
        width: view.grid.width
        height: 160
        visible: false
        onPaint: {
            Face.paint(getContext("2d"), width, height, colours)
            soft.scheduleUpdate()
        }
        onWidthChanged: requestPaint()
        property alias texture: soft
        // Drawn at half size and stretched back, which softens every edge.
        ShaderEffectSource {
            id: soft
            sourceItem: parent
            textureSize: Qt.size(parent.width / 2, parent.height / 2)
            smooth: true
            live: true
            hideSource: true
            visible: false
        }
    }

    FacePainting {
        id: fuelFace
        colours: Face.FUEL
    }

    FacePainting {
        id: glowFace
        colours: Face.GLOW
    }

    ShaderEffect {
        id: step
        width: view.grid.width
        height: view.grid.height
        blending: false
        property variant previous: field
        property variant face: fuelFace.texture
        property real frame: view.frame % 4096
        property real fuel: view.style === 0 ? 0.85 : 0
        property real cooling: view.style === 0 ? 0.85 : 0.5
        property real shown: view.shown
        property size grid: view.grid
        property point drift: view.drift
        fragmentShader: "../shaders/fire.frag.qsb"
    }

    ShaderEffectSource {
        id: field
        sourceItem: step
        textureSize: view.grid
        recursive: true
        live: false
        hideSource: true
        // Smooth for showing; the fire shader samples cell centres, so it is unaffected.
        smooth: true
        visible: false
    }

    ShaderEffect {
        anchors.fill: parent
        visible: view.running
        property variant fire: field
        property variant glow: glowFace.texture
        property real style: view.style
        property real shown: view.shown
        property point drift: view.drift
        property size grid: view.grid
        fragmentShader: "../shaders/show.frag.qsb"
    }

    Timer {
        interval: view.interval
        repeat: true
        running: view.visible && view.running
        onTriggered: {
            view.frame++
            field.scheduleUpdate()
        }
    }
}
