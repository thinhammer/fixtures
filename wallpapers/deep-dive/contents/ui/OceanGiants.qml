import QtQuick

Item {
    id: giants
    required property real t
    readonly property real u: height / 1000
    // The whale's tail drives the stroke. The near flipper follows the body's roll.
    Item {
        id: whale
        width: 1330 * giants.u
        height: width * 5 / 12
        readonly property real stroke: giants.t * 1.56
        x: (giants.width + width) * (giants.t - 37.9) / 13.2 - width
        y: giants.height * 0.12 + 47 * giants.u * Math.sin(stroke * 0.5)
        rotation: 5 * Math.cos(stroke * 0.5)
        Swimmer {
            name: "humpback"
            artWidth: whale.width
            artHeight: whale.height
            amount: 0.148
            waves: 0.49
            rooted: true
            phase: -whale.stroke
        }
        Image {
            source: "art/whale-fin.svg"
            width: whale.width / 3
            height: width * 0.475
            x: whale.width * 0.36
            y: whale.height * (0.55 - 0.048 * Math.sin(whale.stroke + 2.08))
            sourceSize: Qt.size(Math.max(8, width), Math.max(8, height))
            transform: Rotation {
                origin.x: whale.width * 0.31
                origin.y: whale.height * 0.06
                angle: 7 + 17 * Math.sin(whale.stroke - 0.6)
            }
        }
    }
    // A squid swims mantle first. Jet pulses accelerate it, then it coasts.
    Swimmer {
        id: squid
        readonly property real pulse: (giants.t - 46) * 2.62
        name: "squid"
        artWidth: 1040 * giants.u
        artHeight: artWidth * 0.4
        x: giants.width - (giants.width + width) * (giants.t - 46 - 0.16 * Math.sin(pulse)) / 9.7
        y: giants.height * (0.55 - 0.032 * (giants.t - 46)) + 12 * giants.u * Math.sin(pulse)
        rotation: 7 + 3 * Math.cos(pulse)
        transform: Scale {
            origin.x: squid.width / 2
            origin.y: squid.height / 2
            xScale: -1
            yScale: 1 + 0.066 * Math.sin(squid.pulse)
        }
        phase: -pulse
        waves: 1.26
        amount: 0.155
        rooted: true
    }
}
