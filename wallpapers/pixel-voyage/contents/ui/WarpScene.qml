// The fleet's jump, drawn on the GPU over the title scene.
import QtQuick
import "Fleet.js" as Fleet

Item {
    id: scene

    // Scene time in seconds, on the same clock as Scene.js.
    property real time: 0
    // 0 shows the angular fleet, 1 the rounded one.
    property int style: 1
    // Where the home world is, in the shader's units: centre x, y and radius.
    property vector3d world: Qt.vector3d(wide / 2, .64, .29)
    // The black hole, in the shader's units: centre x, y and horizon radius.
    property vector3d hole: Qt.vector3d(-1, -1, 0)
    // Rises to 1 as the fleet and its new world are left behind.
    property real leaving: 0
    readonly property var fleet: Fleet.styles[style]
    function ramp(from, to) {
        const t = Math.max(0, Math.min(1, (time - from) / (to - from)))
        return t * t * (3 - 2 * t)
    }
    // Screen places in the shader's units, where the screen is 1 high.
    readonly property real wide: width / Math.max(1, height)
    readonly property real fit: Math.min(1, wide / 1.6)
    // Ships jump a second apart and come out of warp in the same order.
    function home(i) {
        const s = fleet.ships[i]
        return Qt.vector4d(s.x * wide, s.y, s.size * fit, 66.4 + s.turn * 0.9)
    }
    function goal(i) {
        const s = fleet.ships[i]
        return Qt.vector4d(s.toX * wide, s.toY, s.toSize * fit, 77.9 + s.turn * 0.45)
    }
    function engine(i) {
        const s = fleet.ships[i]
        return Qt.vector4d(s.u, s.v, s.cell, s.turn)
    }
    opacity: ramp(58.4, 58.6) * (1 - leaving)
    visible: opacity > 0

    Image {
        id: atlas
        source: "Fleet" + scene.style + ".png"
        visible: false
        mipmap: true
    }

    ShaderEffect {
        anchors.fill: parent
        property variant fleet: atlas
        property real time: scene.time
        property size area: Qt.size(width, height)
        property vector4d world: Qt.vector4d(scene.world.x, scene.world.y, scene.world.z, 0)
        property vector4d hole: Qt.vector4d(scene.hole.x, scene.hole.y, scene.hole.z, 0)
        property point heading: Qt.point(Fleet.heading[0], Fleet.heading[1])
        property vector4d home0: scene.home(0)
        property vector4d goal0: scene.goal(0)
        property vector4d engine0: scene.engine(0)
        property vector4d home1: scene.home(1)
        property vector4d goal1: scene.goal(1)
        property vector4d engine1: scene.engine(1)
        property vector4d home2: scene.home(2)
        property vector4d goal2: scene.goal(2)
        property vector4d engine2: scene.engine(2)
        property vector4d home3: scene.home(3)
        property vector4d goal3: scene.goal(3)
        property vector4d engine3: scene.engine(3)
        property vector4d home4: scene.home(4)
        property vector4d goal4: scene.goal(4)
        property vector4d engine4: scene.engine(4)
        fragmentShader: "../shaders/warp.frag.qsb"
    }
}
