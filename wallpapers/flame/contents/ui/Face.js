.pragma library

// The demon face in the flames: original artwork as polygons. It is painted
// once into two small textures, the fuel it feeds the fire and a faint glow.

// Right half of the face in head-radius units (x right, y down); mirrored in x.
var HEAD = [[0, -0.95], [0.45, -0.88], [0.76, -0.62], [0.84, -0.24], [1.26, -0.44],
            [0.88, 0.16], [0.7, 0.36], [0.5, 0.78], [0.22, 1.06], [0, 1.2]]
var HORN = [[0.36, -0.88], [0.76, -1.0], [0.98, -1.3], [0.96, -1.78], [1.3, -1.42],
            [1.36, -1.0], [1.14, -0.68], [0.72, -0.58]]
var BROW = [[0, -0.3], [0.2, -0.3], [0.72, -0.6], [0.76, -0.4], [0.16, -0.1], [0, -0.14]]
var EYE = [[0.14, -0.13], [0.64, -0.4], [0.6, -0.14], [0.42, 0.0], [0.24, 0.0]]
var PUPIL = [[0.38, -0.28], [0.43, -0.14], [0.38, 0.0], [0.33, -0.14]]
var NOSE = [[0.05, 0.22], [0.2, 0.34], [0.07, 0.36]]
var MOUTH = [[0, 0.56], [0.28, 0.56], [0.66, 0.36], [0.52, 0.68], [0.26, 0.9], [0, 0.96]]
var FANG_TOP = [[0.2, 0.55], [0.36, 0.53], [0.29, 0.8]]
var FANG_LOW = [[0.08, 0.95], [0.19, 0.91], [0.13, 0.73]]


// Gray levels of fuel, and glow colours, for each part.
var FUEL = { head: 0.48, horn: 0.62, brow: 0, eye: 1, pupil: 0, nose: 0, mouth: 0.8, fang: 0.9 }
var GLOW = { head: "#2c0603", horn: "#240806", brow: "#100302", eye: "#6a2e04", pupil: "#100302",
             nose: "#100302", mouth: "#4c1c02", fang: "#4a2a14" }

// w and h are the visible grid; the face keeps its shape on any screen.
function paint(ctx, w, h, colours) {
    var radius = Math.min(h * 0.29, w * 0.34), cx = w / 2, cy = h * 0.55
    ctx.fillStyle = "#000000"
    ctx.fillRect(0, 0, w, h)
    var parts = [["horn", HORN], ["head", HEAD], ["brow", BROW], ["eye", EYE], ["pupil", PUPIL],
                 ["nose", NOSE], ["mouth", MOUTH], ["fang", FANG_TOP], ["fang", FANG_LOW]]
    for (var n = 0; n < parts.length; n++) {
        var gray = Math.round(255 * colours[parts[n][0]] || 0)
        ctx.fillStyle = typeof colours[parts[n][0]] === "string" ? colours[parts[n][0]]
                        : "rgb(" + gray + "," + gray + "," + gray + ")"
        var poly = parts[n][1]
        for (var side = -1; side <= 1; side += 2) {
            ctx.beginPath()
            for (var i = 0; i < poly.length; i++)
                ctx.lineTo(cx + side * poly[i][0] * radius, cy + poly[i][1] * radius)
            // Close the two half outlines along the middle of the face.
            ctx.closePath()
            ctx.fill()
        }
    }
}
