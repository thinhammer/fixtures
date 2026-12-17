import QtQuick

Item {
    id: dolphin
    required property real beat
    property real wave: 0
    property real spread: 0
    height: width / 2

    // The SVG has 100 extra units to the left and below the original 800x400
    // swimming frame. Keep the jump centred on the body, not the fluke tips.
    Swimmer {
        name: "dolphin"
        artWidth: dolphin.width * 900 / 800
        artHeight: dolphin.width * 500 / 800
        x: -dolphin.width / 8
        rooted: true
        tailLength: 0.64
        roll: 1 - dolphin.spread
        amount: 0.066
        waves: 0.63
        phase: -dolphin.beat
        // Rock the whole silhouette around the submerged tail stock.
        transform: Rotation {
            origin.x: dolphin.width * 0.39
            origin.y: dolphin.width * 0.31
            angle: dolphin.wave
        }
    }
}
