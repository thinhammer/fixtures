pragma ComponentBehavior: Bound
// Deep Dive: a 90-second story from a sunset down to the floor of the sea and back. The water and
// light are drawn by dive.frag; the creatures are the artwork in art/, moved here.
import QtQuick

Item {
    id: view

    // The animation stops and the screen goes dark after this long.
    property real limit: 300
    // 0 plays the whole story; 1..5 loop one scene.
    property int chapter: 0
    property real elapsed: 0
    readonly property bool running: elapsed < limit
    readonly property var chapterStart: [0, 0, 18, 38, 56, 74]
    readonly property var chapterLength: [90, 18, 20, 18, 18, 16]
    // Story time.
    readonly property real time: chapterStart[chapter] + elapsed % chapterLength[chapter]
    // Limit the step after a missed frame or unlock to avoid a sudden leap.
    FrameAnimation {
        running: view.visible && view.running
        onTriggered: view.elapsed += Math.min(frameTime, 0.05)
    }

    // One unit is a thousandth of the screen's height; art is sized in these.
    readonly property real u: height / 1000

    function ramp(a, b) {
        const x = Math.max(0, Math.min(1, (time - a) / (b - a)))
        return x * x * (3 - 2 * x)
    }
    // A repeatable random number for item i.
    function rnd(i, salt) {
        const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
        return x - Math.floor(x)
    }

    Rectangle {
        anchors.fill: parent
        color: "#000000"
    }

    // Share the camera depth between the water surface and the diving dolphin.
    readonly property real waterline: 1.08 - 1.4 * ramp(9.06, 12.88) + 1.4 * ramp(82.9, 85.45)
    ShaderEffect {
        anchors.fill: parent
        visible: view.running
        // Bound procedural noise cost on high-density panels. Keep the
        // animals native-resolution and the water target stable across scenes.
        layer.enabled: height > 1080
        layer.textureSize: Qt.size(Math.max(1, Math.round(width * 1080 / Math.max(1, height))), 1080)
        layer.smooth: true
        property real time: view.time
        property real waterline: view.waterline
        property size area: Qt.size(width, height)
        fragmentShader: "../shaders/dive.frag.qsb"
    }

    DolphinVisit {
        anchors.fill: parent
        t: view.time
        waterline: view.waterline
        visible: view.running && (t < 18 || t > 80)
    }

    // The reef: coral and kelp on the sand, a school of fish and a turtle. It rises into view as
    // we go under, and falls away upward as we sink past it.
    Item {
        id: reef
        width: view.width
        height: view.height
        readonly property real here: view.ramp(15, 19) * (1 - view.ramp(36, 39.5))
        y: (1 - view.ramp(15, 19)) * view.height * 0.45 - view.ramp(36, 39.5) * view.height * 0.45
        // Prepare the SVG textures and swimmer pipeline behind the opaque
        // sky at startup, before the camera crosses the waterline.
        readonly property bool prime: view.elapsed < 0.16 && view.chapter <= 1
        z: prime ? -1 : 0
        opacity: prime ? 1 : here
        visible: view.running && (prime || here > 0)

        Repeater {
            model: 2
            Swimmer {
                required property int index
                name: "shark"
                artWidth: (500 - 135 * index) * view.u
                artHeight: artWidth * 0.4
                x: (view.width + width) * (view.time - 16.2 - 2.2 * index) / 13.2 - width
                y: view.height * (0.085 + 0.13 * index + 0.028 * Math.sin(view.time * 0.86 + index))
                rotation: 4 * Math.cos(view.time * 0.86 + index)
                opacity: index === 0 ? 0.85 : 0.65
                phase: -view.time * 3.1 + index
                waves: 0.54
                amount: 0.032
                rooted: true
            }
        }
        Image {
            id: manta
            source: "art/ray.svg"
            width: 650 * view.u
            height: width * 350 / 600
            sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
            mirror: true
            x: view.width - (view.width + width) * (view.time - 26.5) / 11.6
            y: view.height * (0.084 + 0.048 * Math.sin(view.time * 0.87))
            rotation: -7 * Math.cos(view.time * 0.87)
            // The near wing sweeps down a moment after the body banks.
            Image {
                anchors.fill: parent
                source: "art/ray-wing.svg"
                sourceSize: manta.sourceSize
                mirror: true
                transform: Scale {
                    origin.y: manta.height / 2
                    yScale: 0.72 + 0.54 * Math.sin(view.time * 2.05 - 0.48)
                }
            }
        }

        // Kelp behind the coral: where, how tall.
        Repeater {
            model: [[0.04, 560], [0.09, 420], [0.33, 300], [0.70, 340], [0.91, 600], [0.965, 440]]
            Swimmer {
                required property var modelData
                required property int index
                name: "kelp"
                artHeight: modelData[1] * view.u
                artWidth: artHeight * 100 / 420
                x: modelData[0] * view.width - width / 2
                y: view.height * 0.945 - height
                upright: true
                rooted: true
                amount: 0.22
                waves: 0.8
                phase: view.time * 1.3 + index * 1.9
            }
        }
        // Coral: which, where, how wide, how deep in the haze.
        Repeater {
            model: [["coral-fan", 0.17, 260, 0.75], ["coral-fan", 0.79, 300, 0.75], ["coral-tube", 0.62, 150, 0.8],
                    ["coral-branch", 0.08, 300, 1], ["coral-tube", 0.22, 200, 1], ["coral-branch", 0.45, 180, 0.85],
                    ["coral-branch", 0.86, 330, 1], ["coral-tube", 0.95, 160, 1], ["coral-fan", 0.36, 150, 1]]
            Image {
                required property var modelData
                required property int index
                source: "art/" + modelData[0] + ".svg"
                width: modelData[2] * view.u
                height: width * (modelData[0] === "coral-branch" ? 260 / 240 : modelData[0] === "coral-fan" ? 230 / 240 : 1)
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                x: modelData[1] * view.width - width / 2
                y: view.height * (modelData[3] < 1 ? 0.925 : 0.975) - height
                opacity: modelData[3]
                transformOrigin: Item.Bottom
                rotation: 1.6 * Math.sin(view.time * 0.8 + index)
            }
        }
        // Thirty fish that follow one leader along a wide loop, turning together.
        Repeater {
            model: 30
            Swimmer {
                id: fish
                required property int index
                function place(t) {
                    const lag = view.rnd(index, 1) * 1.3
                    const a = (t - lag) * 0.42 + 0.6
                    return Qt.point(view.width * (0.5 + 0.34 * Math.sin(a)) + (view.rnd(index, 2) - 0.5) * 300 * view.u
                                    + Math.sin(t * 1.7 + index) * 8 * view.u,
                                    view.height * (0.42 + 0.14 * Math.sin(a * 2)) + (view.rnd(index, 3) - 0.5) * 190 * view.u
                                    + Math.sin(t * 2.3 + index * 2) * 7 * view.u)
                }
                readonly property point now: place(view.time)
                readonly property point next: place(view.time + 0.2)
                // Which way the loop is heading; the flip passes through edge-on.
                readonly property real facing: Math.max(-1, Math.min(1, Math.cos((view.time - view.rnd(index, 1) * 1.3) * 0.42 + 0.6) * 5))
                name: index % 4 === 0 ? "fish-blue" : "fish-gold"
                artWidth: (52 + 34 * view.rnd(index, 4)) * view.u
                artHeight: artWidth * 64 / 120
                x: now.x - width / 2
                y: now.y - height / 2
                amount: 0.09
                waves: 0.8
                rooted: true
                phase: -view.time * 11 + index
                transform: [
                    Scale { origin.x: fish.width / 2; xScale: fish.facing },
                    Rotation {
                        origin.x: fish.width / 2
                        origin.y: fish.height / 2
                        angle: fish.facing * Math.max(-25, Math.min(25, Math.atan2(fish.next.y - fish.now.y, Math.abs(fish.next.x - fish.now.x) + 1) * 57))
                    }
                ]
            }
        }
        // The turtle rows across, in no hurry.
        Item {
            id: turtle
            width: 400 * view.u
            height: 260 * view.u
            readonly property real progress: (view.time - 19) / 19
            x: -width + progress * (view.width + width * 1.6) - 9 * view.u * Math.cos(view.time * 1.6)
            y: view.height * (0.52 - 0.08 * Math.sin(progress * 3.14)) + 12 * view.u * Math.sin(view.time * 1.6)
            rotation: -5 + 4 * Math.sin(view.time * 1.6 + 1)
            readonly property real stroke: Math.sin(view.time * 1.6)

            // Far front flipper, darker, behind the shell.
            Image {
                source: "art/flipper-front.svg"
                width: 190 * view.u; height: 173 * view.u
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                x: 130 * view.u; y: 62 * view.u
                opacity: 0.65
                transform: Rotation { origin.x: 140 * view.u; origin.y: 34 * view.u; angle: -38 + 30 * turtle.stroke }
            }
            Image {
                anchors.fill: parent
                source: "art/turtle.svg"
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
            }
            // Near rear flipper.
            Image {
                source: "art/flipper-front.svg"
                width: 105 * view.u; height: 96 * view.u
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                x: 8 * view.u; y: 152 * view.u
                transform: Rotation { origin.x: 78 * view.u; origin.y: 18 * view.u; angle: 8 + 14 * Math.sin(view.time * 1.6 + 2) }
            }
            // Near front flipper, sweeping.
            Image {
                source: "art/flipper-front.svg"
                width: 230 * view.u; height: 209 * view.u
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                x: 90 * view.u; y: 132 * view.u
                transform: Rotation { origin.x: 170 * view.u; origin.y: 40 * view.u; angle: -16 + 34 * turtle.stroke }
            }
        }
    }

    // Twilight: a humpback and a giant squid, and jellyfish pulsing upward.
    Item {
        id: twilight
        width: view.width
        height: view.height
        readonly property real here: view.ramp(36.5, 40) * (1 - view.ramp(54, 57))
        y: (1 - view.ramp(36.5, 40)) * view.height * 0.35 - view.ramp(54, 57) * view.height * 0.45
        opacity: here
        visible: view.running && here > 0

        OceanGiants { anchors.fill: parent; t: view.time }
        // Seven jellyfish: across, start height, size, which colour.
        Repeater {
            model: [[0.10, 0.62, 1.0, "pink"], [0.24, 1.02, 0.62, "blue"], [0.36, 0.80, 0.45, "pink"],
                    [0.63, 0.92, 0.55, "blue"], [0.76, 0.55, 1.15, "blue"], [0.90, 0.95, 0.75, "pink"],
                    [0.50, 1.20, 0.82, "pink"]]
            Item {
                id: jelly
                required property var modelData
                required property int index
                readonly property real beat: view.time * (1.75 + 0.45 / modelData[2]) + index * 1.7
                // It squeezes, shoots up, then coasts.
                readonly property real squeeze: Math.pow(0.5 + 0.5 * Math.sin(beat), 2)
                width: 220 * view.u * modelData[2]
                height: width
                x: modelData[0] * view.width - width / 2 + Math.sin(view.time * 0.4 + index) * 30 * view.u
                y: view.height * modelData[1] - (view.time - 38) * view.height * 0.032 * (0.6 + 0.4 * modelData[2])
                   - 11 * view.u * modelData[2] * Math.sin(beat - 1.4)
                rotation: 7 * Math.sin(view.time * 0.3 + index * 2)

                Swimmer {
                    name: "tent-" + jelly.modelData[3]
                    artWidth: jelly.width * 0.6
                    artHeight: jelly.width * 1.25
                    x: jelly.width * 0.2
                    y: jelly.width * 0.55 - jelly.squeeze * jelly.width * 0.06
                    upright: true
                    amount: 0.13
                    waves: 1.3
                    phase: jelly.beat - 1.2
                }
                Image {
                    width: jelly.width
                    height: width * 170 / 200
                    source: "art/bell-" + jelly.modelData[3] + ".svg"
                    sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                    transform: Scale {
                        origin.x: jelly.width / 2
                        origin.y: jelly.width * 0.25
                        xScale: 1.06 - 0.18 * jelly.squeeze
                        yScale: 0.94 + 0.14 * jelly.squeeze
                    }
                }
            }
        }
    }

    Angler {
        anchors.fill: parent
        t: view.time
        visible: view.running && opacity > 0
    }

    // Vents: chimneys on the black floor, and tube worms swaying in the warmth.
    Item {
        width: view.width
        height: view.height
        readonly property real here: view.ramp(73, 76.5) * (1 - view.ramp(79.6, 82.4))
        y: (1 - view.ramp(73, 76.5)) * view.height * 0.6 + view.ramp(79.6, 82.4) * view.height * 0.6
        opacity: here
        visible: view.running && here > 0

        // Across, mouth height, matching the smoke in dive.frag.
        Repeater {
            model: [[0.20, 0.60], [0.55, 0.71], [0.81, 0.54]]
            Image {
                required property var modelData
                source: "art/chimney.svg"
                // The mouth is 40 of 360 down the picture, and the foot reaches below the floor.
                height: (0.99 - modelData[1]) * view.height * 360 / 320
                width: height * 0.5
                sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
                x: modelData[0] * view.width - width / 2
                y: modelData[1] * view.height - height * 40 / 360
            }
        }
        Repeater {
            model: [[0.09, 210], [0.31, 150], [0.67, 190], [0.92, 160], [0.45, 120]]
            Swimmer {
                required property var modelData
                required property int index
                name: "worms"
                artWidth: modelData[1] * view.u
                artHeight: artWidth
                x: modelData[0] * view.width - width / 2
                y: view.height * 0.975 - height
                upright: true
                rooted: true
                amount: 0.05
                waves: 0.6
                phase: view.time * 2 + index * 2
            }
        }
    }

}
