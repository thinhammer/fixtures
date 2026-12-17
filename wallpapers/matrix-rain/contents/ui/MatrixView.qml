// Falling green glyphs.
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

    Canvas {
        id: sheet
        readonly property string latin: "0123456789ABCDEFXZ<>+-=*$"
        // Japanese glyphs need a font that not every distro installs.
        property bool kana: true
        readonly property string glyphs: (kana ? "アイウエオカキクケコサシスセソタチツテトナニヌネノ" : "") + latin
        width: glyphs.length * 32
        height: 32
        visible: false
        function sameCells(a, b) {
            for (let i = 3; i < a.data.length; i += 4)
                if (a.data[i] !== b.data[i])
                    return false
            return true
        }
        onPaint: {
            const ctx = getContext("2d")
            ctx.clearRect(0, 0, width, height)
            ctx.fillStyle = "#ffffff"
            ctx.font = "26px monospace"
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"
            for (let i = 0; i < glyphs.length; i++)
                ctx.fillText(glyphs.charAt(i), i * 32 + 16, 17)
            // Missing glyphs all draw as the same empty box (or as nothing).
            if (kana && sameCells(ctx.getImageData(0, 0, 32, 32), ctx.getImageData(32, 0, 32, 32))) {
                kana = false
                Qt.callLater(requestPaint)
                return
            }
            inkTexture.scheduleUpdate()
        }
    }

    ShaderEffectSource {
        id: inkTexture
        sourceItem: sheet
        hideSource: true
        live: true
        smooth: true
        visible: false
    }

    ShaderEffect {
        anchors.fill: parent
        visible: view.running
        property variant atlas: inkTexture
        property real time: view.time
        property real glyphs: sheet.glyphs.length
        property size area: Qt.size(width, height)
        fragmentShader: "../shaders/matrix-rain.frag.qsb"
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
