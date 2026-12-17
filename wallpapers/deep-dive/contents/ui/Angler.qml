pragma ComponentBehavior: Bound
import QtQuick

// A deep-sea lantern. Everything, including the glow, shares the same
// moving frame. The body turns from a three-quarter view, pauses, then passes.
Item {
    id: sea
    required property real t
    readonly property real u: Math.min(height/1000, width/1120)
    function ease(a, b) {
        const v = Math.max(0, Math.min(1, (t-a)/(b-a)))
        return v*v*(3-2*v)
    }
    readonly property real roam: 1 - ease(61, 64.3)
    readonly property real lit: ease(63.2, 65.8)
    readonly property real leave: ease(69.6, 73.8)
    readonly property real turn: ease(65.2, 68.7) - ease(69.6, 71.7)
    readonly property real swim: ease(63.3, 68.45)
    readonly property real finBeat: t * 3.1 + 1.3 * Math.sin(t * 1.1) + 10 * leave
    opacity: ease(56.4, 58) * (1 - ease(72, 73.9))
    visible: opacity > 0
    Item {
        id: fish
        width: 800; height: 600
        x: sea.width * (-0.052 + 0.552 * sea.swim + 0.96 * sea.leave
            + sea.roam * (0.353 + 0.324 * Math.sin((sea.t - 57.5)*0.91))) - width/2
        y: sea.height * (0.545 + sea.roam * (0.204 * Math.sin((sea.t - 57)*1.72) + 0.044 * Math.cos(sea.t*3.4))
            - 0.17 * sea.leave) + sea.u*22*Math.sin(sea.t*1.65) - height/2
        scale: sea.u * (0.76 + 0.29 * sea.swim + 0.29 * sea.turn - 0.17 * sea.leave)
        rotation: -6 + 4 * Math.sin(sea.t*1.58) + sea.turn*9 - 15*sea.leave

        component Plate: Image {
            required property string art
            source: "art/" + art + ".svg"
            sourceSize: Qt.size(Math.max(4, width * sea.u * 1.5), Math.max(4, height * sea.u * 1.5))
        }
        Item {
            x: -200; y: -20
            width: 1100; height: 680
            opacity: sea.lit
            visible: opacity > 0
            // A single composited fade keeps the far fin from showing through.
            layer.enabled: sea.lit < 1
            layer.textureSize: Qt.size(1320, 816)
            Item {
                x: 200; y: 20
                width: 800; height: 600
                Plate {
                    art: "lantern-fan"
                    width: 182; height: 138
                    x: 451 + 124 * sea.turn; y: 345
                    mirror: true
                    transform: Rotation { origin.x: 8; origin.y: 65; angle: 17 + 23 * Math.sin(sea.finBeat) }
                }
                // Shorten the flank and tail together as the fish turns.
                // The front of the artwork stays fixed under the eyes and lure.
                Swimmer {
                    name: "lantern"
                    x: -200
                    artWidth: 1000; artHeight: 600
                    tailLength: 0.49
                    rooted: true
                    waves: 0.66
                    phase: -sea.finBeat
                    amount: 0.085
                    shorten: 0.59 * sea.turn
                    rasterScale: Math.max(1, 1.4 * sea.u)
                }
                Plate {
                    art: "lantern-fan"
                    width: 190; height: 150
                    x: 129 - 35*sea.turn; y: 276
                    transform: Rotation {origin.x: 180; origin.y: 79; angle: -23 + 20*Math.sin(sea.finBeat - 0.7)}
                }
                Plate {
                    art: "lantern-eye"
                    width: 127; height: 132
                    x: 325 - 65 * sea.turn; y: 148 + 7 * sea.turn
                    scale: 1 - 0.07 * sea.turn
                }
                Plate {
                    art: "lantern-eye"
                    width: 116; height: 120
                    x: 511 - 46 * sea.turn; y: 159
                    mirror: true
                    transform: Scale { origin.x: 57; xScale: 0.47 + 0.45 * sea.turn }
                }
                Plate {
                    art: "lantern-mouth"
                    width: 360; height: 220
                    x: 315 - 76 * sea.turn
                    y: 280 + 9 * sea.turn
                    transform: [
                        Scale {
                            origin.x: 179; origin.y: 24
                            xScale: 0.86 + 0.14 * sea.turn
                            yScale: 0.68 + 0.29 * sea.turn + 0.05 * Math.sin(sea.t * 2.95)
                        },
                        Rotation { origin.x: 180; origin.y: 108; angle: -9 + 15 * sea.turn }
                    ]
                }
            }
        }
        // Lure rotates about its root with a delayed bob at the tip.
        Item {
            x: 433 - 50*sea.turn; y: -16 - 7 * sea.turn
            width: 360; height: 250
            transform: [
                Scale { origin.x: 15; xScale: 1 - 0.57*sea.turn },
                Rotation { origin.x: 15; origin.y: 172; angle: 5 * Math.sin(sea.t*2.35) - 53*sea.turn }
            ]
            Plate {
                art: "lantern-stem"; width: 360; height: 250
                opacity: sea.lit
            }
            Image {
                source: "art/firefly.svg"
                width: 400; height: 400
                x: 292 - 200; y: 207 - 200
                sourceSize: Qt.size(640,640)
                scale: 0.97 + 0.072 * Math.cos(sea.t * 4.7)
                transform: Scale { origin.x: 200; xScale: 1 / (1 - 0.57*sea.turn) }
            }
        }
    }
}
