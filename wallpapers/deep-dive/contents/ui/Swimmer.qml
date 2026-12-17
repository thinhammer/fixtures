// A piece of artwork that can ripple. `source` is an SVG in art/.
import QtQuick

Item {
    id: swimmer
    property string name
    property real artWidth: 100
    property real artHeight: 100
    property real phase: 0
    property real amount: 0.04
    property real waves: 1
    // Optional tail-only motion, measured from the free end of the texture.
    property real tailLength: 0
    property real shorten: 0
    property real roll: 0
    property real rasterScale: 1
    property bool upright: false
    property bool rooted: false

    Image {
        id: picture
        anchors.fill: parent
        source: "art/" + swimmer.name + ".svg"
        // Drawn from the vector at the size it is shown, so it stays sharp.
        sourceSize.width: Math.max(8, Math.round(swimmer.artWidth * swimmer.rasterScale))
        sourceSize.height: Math.max(8, Math.round(swimmer.artHeight * swimmer.rasterScale))
        visible: false
    }
    width: artWidth
    height: artHeight

    ShaderEffect {
        anchors.fill: parent
        property variant source: picture
        property real phase: swimmer.phase
        property real amount: swimmer.amount
        property real waves: swimmer.waves
        property real upright: swimmer.upright ? 1 : 0
        property real rooted: swimmer.rooted ? 1 : 0
        property real tailLength: swimmer.tailLength
        property real shorten: swimmer.shorten
        property real roll: swimmer.roll
        fragmentShader: "../shaders/swim.frag.qsb"
    }
}
