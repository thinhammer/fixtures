// The whole animation: the title scenes, then the ship's jump over them.
import QtQuick
import "Scene.js" as Scene

Item {
    id: view

    // 0 tells the whole story; the rest repeat one chapter of it.
    property int chapter: 0
    // 0 is the angular fleet, 1 the rounded one.
    property int fleet: 1
    // The animation stops at the destination after this long.
    property real duration: 300
    property real elapsed: 0
    property real phase: 0
    property double lastFrame: 0
    property bool ready: false
    property alias painter: painter

    // Birth of the universe, a world's ages, the exodus, the end.
    readonly property var chapters: [[0, Scene.cycleLength], [0, 21.5], [21.5, 54], [54, 80],
                                     [80, Scene.cycleLength]]
    // The fleet's own clock runs while the story is at the exodus.
    readonly property real fleetTime: phase >= 54 && phase < 88.5 ? phase + 4.4 : 0
    readonly property var plates: ({
        hole: Qt.resolvedUrl("BlackHole.jpg").toString(),
        nebula: Qt.resolvedUrl("Nebula.png").toString()
    })
    readonly property real minute: 60000

    function render() {
        if (!ready || width < 3 || height < 3)
            return
        const span = chapters[chapter] || chapters[0]
        const length = span[1] - span[0]
        phase = elapsed >= duration ? Scene.restPhase : span[0] + elapsed % length
        // The jump scene covers this whole stretch.
        const covered = phase > 63.2 && phase < 80
        painter.visible = !covered
        if (covered)
            return
        painter.begin()
        Scene.draw(painter, width, height, phase, Math.floor(elapsed / length), plates)
        painter.end()
    }

    onFleetChanged: render()
    onChapterChanged: { elapsed = 0; render() }
    onWidthChanged: render()
    onHeightChanged: render()
    Component.onCompleted: {
        ready = true
        render()
    }

    Painter {
        id: painter
        anchors.fill: parent
    }

    WarpScene {
        anchors.fill: parent
        time: view.fleetTime
        style: view.fleet
        // Scene.js draws the home world low and centred, sinking away as the fleet leaves.
        world: {
            const t = Math.max(0, Math.min(1, (view.phase - 57.5) / 5))
            const gone = t * t * (3 - 2 * t)
            const scale = Math.min(width / 880, height / 630) / Math.max(1, height)
            return Qt.vector3d(width / Math.max(1, height) / 2, .62 + (10 + 190 * gone) * scale,
                               181 * (1 - .45 * gone) * scale)
        }
        hole: {
            const h = Scene.holeAt(view.phase)
            const scale = Math.min(width / 880, height / 630) / Math.max(1, height)
            return Qt.vector3d(width / Math.max(1, height) / 2 + h.x * scale, .5 + h.y * scale,
                               h.horizon * scale)
        }
        // Everything has fallen in by now.
        leaving: Math.max(0, Math.min(1, (view.phase - 87.6) / .8))
    }

    Timer {
        interval: 33
        repeat: true
        running: view.visible && view.elapsed < view.duration
        onRunningChanged: view.lastFrame = 0
        onTriggered: {
            const now = Date.now()
            if (view.lastFrame)
                view.elapsed = Math.min(view.duration, view.elapsed + Math.max(0, now - view.lastFrame) / 1000)
            view.lastFrame = now
            view.render()
        }
    }
}
