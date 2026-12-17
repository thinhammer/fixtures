pragma ComponentBehavior: Bound
import QtQuick

Item {
    id: visit
    required property real t
    required property real waterline
    readonly property real u: Math.min(height / 1000, width / 1000)
    function ease(a, b) {
        const v = Math.max(0, Math.min(1, (t-a)/(b-a)))
        return v*v*(3-2*v)
    }

    // The same character approaches the camera twice, in air and underwater.
    readonly property bool end: t > 75
    readonly property real water: 0.826 * height + 5 * u * Math.sin(t*3)
    readonly property real rise: ease(5.4, 6.85) - ease(9.14, 10.06)
    readonly property real surface: ease(83.34, 84.58)
    readonly property real closeUp: ease(80.25, 82.27)
    readonly property real cx: width * 0.46 + 15 * u * Math.sin(t * 1.7)
    Item {
        width: parent.width
        height: visit.end ? visit.height : visit.water
        clip: true
        visible: visit.end ? (visit.t > 80 && visit.t < 84.6) : visit.rise > 0
        Item {
            id: portrait
            width: 600; height: 600
            x: visit.cx - 300 + 112 * visit.u * visit.surface
            y: (visit.end ? visit.height * (1.27 - 0.76 * visit.closeUp - 1.18 * visit.surface)
                         : visit.water + visit.u * (322 - 546 * visit.rise)) - 300 + 11 * visit.u * Math.sin(visit.t*3.7)
            rotation: 4 * Math.sin(visit.t*1.8) + visit.surface * 17
            scale: visit.u * (visit.end ? 0.44 + 0.88 * visit.closeUp - 0.57 * visit.surface : 1.06)
            Repeater {
                model: 2
                Image {
                    required property int index
                    id: flipper
                    source: "art/dolphin-fin.svg"
                    x: index ? 365 : 5
                    y: 367
                    mirror: index === 1
                    transform: Rotation {
                        origin.x: flipper.index ? 18 : 212
                        origin.y: 24
                        angle: (flipper.index ? -1 : 1) * (13 + 17 * Math.sin(visit.t * 3))
                    }
                }
            }
            Swimmer {
                name: "dolphin-face"
                artWidth: 600; artHeight: 980
                upright: true
                tailLength: 0.55
                rasterScale: Math.max(1, 1.4 * visit.u)
                phase: visit.t * 4
                amount: 0.068
                waves: 0.53
            }
            Repeater {
                model: 2
                Item {
                    required property int index
                    x: index ? 416 : 133
                    y: 212
                    width: 51; height: 60
                    Rectangle {
                        width: 51; height: 60; radius: 26
                        color: "#0c2039"
                        Rectangle {x: 9; y: 32; width: 33; height: 22; radius: 13; color: "#286690"}
                        Rectangle {x: 7; y: 6; width: 34; height: 39; radius: 18; color: "#050f29"}
                        Rectangle {x: 22; y: 9; width: 18; height: 18; radius: 9; color: "white"}
                        Rectangle {x: 9; y: 29; width: 8; height: 8; radius: 4; color: "white"}
                    }
                }
            }
        }
    }
    Image {
        visible: visit.rise > 0
        source: "art/foam.svg"
        width: 610 * visit.u; height: width / 10
        x: visit.cx - width / 2
        y: visit.water - 0.45 * height
        opacity: Math.min(1, visit.rise * 3)
    }

    // The camera overtakes the sinking dolphin, then trails it into the reef.
    // Its distance below the moving surface increases throughout the descent.
    Dolphin {
        readonly property real glide: visit.ease(10, 17.95)
        readonly property real level: visit.ease(10.42, 13.82)
        readonly property real drift: (visit.t - 10) * 0.019 + 0.34 * glide
        width: visit.u * (680 - 370 * glide)
        x: visit.width * (0.55 + drift) - width/2
        y: visit.height * (visit.waterline + 0.415 + 0.275 * level + 0.35 * glide)
            - height/2 + visit.u * 16 * Math.sin(beat - 0.8)
        rotation: 66 - 46 * level + 5 * Math.sin(beat)
        beat: 3.25 * (visit.t - 10)
        opacity: visit.ease(9.94, 10.32) * (1 - visit.ease(15.3, 17.92))
        visible: opacity > 0
    }

    // Two distant breaches and the farewell leap.
    Repeater {
        model: [[0.7, 2.04, 0.055, 0.22, 0.59, 190, 128],
                [2.65, 4.97, 0.205, 0.431, 0.69, 365, 248],
                [85.28, 87.98, 0.39, 0.78, 0.817, 770, 590]]
        Item {
            id: arc
            required property var modelData
            required property int index
            anchors.fill: parent
            readonly property real p: (visit.t - modelData[0]) / (modelData[1] - modelData[0])
            readonly property bool farewell: modelData[0] > 80
            readonly property real wave: farewell ? visit.ease(87.73,88.1) - visit.ease(89.03,89.5) : 0
            readonly property real waterY: height * modelData[4]
            readonly property real jumpWidth: modelData[5] * visit.u
            readonly property real progress: Math.max(0, Math.min(1, p))
            readonly property real run: farewell ? progress * (1.28 - 0.28 * progress) : progress
            readonly property real cx: width * (modelData[2] + (modelData[3] - modelData[2]) * run)
            readonly property real depth: farewell ? 0.66 - 0.41 * visit.ease(87.36, 87.99) * (1 - visit.ease(89.03, 89.5)) : 0.66
            visible: p >= 0 && (p < 1 || (farewell && visit.t < 89.85))
            Item {
                clip: true
                width: parent.width; height: arc.waterY
                Dolphin {
                    width: arc.jumpWidth
                    x: arc.cx - width/2
                    y: arc.waterY - height/2 + width * arc.depth
                       - (arc.modelData[6]*visit.u + 0.66*width) * 4 * arc.progress * (1 - arc.progress)
                    rotation: -64 + 148 * arc.progress + 8 * arc.wave
                    beat: visit.t * 4
                    spread: arc.wave
                    wave: arc.wave * 23 * Math.sin(visit.t*7.8)
                }
            }
            Repeater {
                model: 2
                Item {
                    id: splash
                    required property int index
                    readonly property real age: index ? (arc.p - 0.83) * 3 : arc.p * 3
                    x: arc.width * arc.modelData[index + 2]
                    y: arc.waterY
                    opacity: Math.max(0, Math.min(1, age * 5, 1 - age)) + (index ? arc.wave : 0)
                    visible: opacity > 0
                    Image {
                        source: "art/ripple.svg"
                        width: arc.jumpWidth * (0.36 + 0.48 * Math.max(0, splash.age))
                        height: width / 10
                        anchors.centerIn: parent
                        sourceSize: Qt.size(900,90)
                    }
                    Repeater {
                        model: 14
                        Rectangle {
                            required property int index
                            readonly property real q: splash.age * (1.15 + 0.3 * Math.sin(index * 17))
                            visible: q > 0 && q < 1
                            width: Math.max(2, arc.jumpWidth * (0.005 + 0.003 * (index%3)))
                            height: width * 1.6; radius: width
                            color: "#d5faff"
                            x: (index - 6.5) * arc.jumpWidth * (0.018 + 0.039*q)
                            y: -q * (1 - q) * arc.jumpWidth * (0.5 + 0.3 * Math.sin(index * 4))
                            rotation: index*37 + q*130
                        }
                    }
                }
            }
        }
    }
}
