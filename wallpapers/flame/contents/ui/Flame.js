.pragma library

// The old "flame" screensaver, modernised: a demon face behind the fire, a heat
// field that diffuses upward from a seeded base, flames streaming from the eyes
// and mouth, mapped through a smooth fire palette, with wind drift and rising
// embers. Rendered as a coarse grid of cells (culled when cold) — no bitmaps.

var cell = 9
var gw = 0
var gh = 0
var heat = null
var lastW = 0
var lastH = 0
var lastT = 0
var wind = 0
var embers = []
var palette = buildPalette()
var paletteCss = buildPaletteCss()

// Demon face geometry, recomputed on resize.
var fx = 0
var fy = 0
var headR = 0
var eyeL = [0, 0]
var eyeR = [0, 0]
var mouth = [0, 0]
var eyeGrid = []
var mouthGrid = []

function buildPalette() {
    var stops = [
        [0, 0, 0], [24, 2, 0], [92, 8, 0], [178, 22, 0],
        [255, 84, 0], [255, 158, 0], [255, 214, 40], [255, 250, 150], [255, 255, 255]
    ]
    var n = 48
    var pal = []
    for (var i = 0; i < n; i++) {
        var f = i / (n - 1) * (stops.length - 1)
        var idx = Math.min(stops.length - 2, Math.floor(f))
        var frac = f - idx
        var a = stops[idx]
        var b = stops[idx + 1]
        pal.push([
            Math.round(a[0] + (b[0] - a[0]) * frac),
            Math.round(a[1] + (b[1] - a[1]) * frac),
            Math.round(a[2] + (b[2] - a[2]) * frac)
        ])
    }
    return pal
}

function buildPaletteCss() {
    var css = []
    for (var i = 0; i < palette.length; i++)
        css.push("rgb(" + palette[i][0] + "," + palette[i][1] + "," + palette[i][2] + ")")
    return css
}

function ensure(width, height) {
    if (width === lastW && height === lastH && heat)
        return
    lastW = width
    lastH = height
    gw = Math.max(4, Math.ceil(width / cell))
    gh = Math.max(4, Math.ceil(height / cell))
    heat = new Float32Array(gw * gh)
    embers = []
    lastT = 0
    // Demon face: centred high enough that the flames rise up into it.
    fx = width * 0.5
    fy = height * 0.44
    headR = Math.min(width, height) * 0.26
    var eyeGap = headR * 0.42
    var eyeDrop = headR * 0.12
    eyeL = [fx - eyeGap, fy - eyeDrop]
    eyeR = [fx + eyeGap, fy - eyeDrop]
    mouth = [fx, fy + headR * 0.52]
    eyeGrid = [[Math.floor(eyeL[0] / cell), Math.floor(eyeL[1] / cell)],
               [Math.floor(eyeR[0] / cell), Math.floor(eyeR[1] / cell)]]
    mouthGrid = [Math.floor(mouth[0] / cell), Math.floor(mouth[1] / cell)]
    // Pre-warm so the first frame (the chooser thumbnail) already shows a flame
    // rather than an empty field.
    seedBottom()
    for (var i = 0; i < 12; i++)
        step()
}

function seedBottom() {
    var base = (gh - 1) * gw
    for (var x = 0; x < gw; x++)
        heat[base + x] = 170 + Math.random() * 85
}

// Feed extra heat at the eyes and mouth so flames stream up from the face.
function seedFace() {
    for (var i = 0; i < eyeGrid.length; i++) {
        var ex = eyeGrid[i][0]
        var ey = eyeGrid[i][1]
        if (ex >= 0 && ex < gw && ey >= 0 && ey < gh)
            heat[ey * gw + ex] = 220 + Math.random() * 60
    }
    var mx = mouthGrid[0]
    var my = mouthGrid[1]
    if (mx >= 0 && mx < gw && my >= 0 && my < gh)
        heat[my * gw + mx] = 200 + Math.random() * 70
}

function step() {
    wind += (Math.random() - 0.5) * 0.5
    wind *= 0.94
    for (var y = gh - 2; y >= 0; y--) {
        var row = y * gw
        var below = row + gw
        for (var x = 0; x < gw; x++) {
            var l = x > 0 ? heat[below + x - 1] : 0
            var m = heat[below + x]
            var r = x < gw - 1 ? heat[below + x + 1] : 0
            var v = (l + m + r) / 3 - 2.4 - Math.random() * 2.2 + wind * m * 0.02
            heat[row + x] = v > 0 ? v : 0
        }
    }
    seedBottom()
    seedFace()
}

function spawnEmber(width, height) {
    embers.push({
        x: Math.random() * width,
        y: height - Math.random() * height * 0.2,
        vx: (Math.random() - 0.5) * 12,
        vy: -30 - Math.random() * 70,
        life: 1,
        decay: 0.25 + Math.random() * 0.5,
        size: 1 + Math.random() * 2.2
    })
}

function updateEmbers(dt, width, height) {
    if (embers.length < 70 && Math.random() < 0.5)
        spawnEmber(width, height)
    for (var i = embers.length - 1; i >= 0; i--) {
        var e = embers[i]
        e.x += (e.vx + wind * 8) * dt
        e.y += e.vy * dt
        e.vy -= 12 * dt
        e.life -= e.decay * dt
        if (e.life <= 0 || e.y < -10)
            embers.splice(i, 1)
    }
}

// The demon face, drawn behind the fire: horns, brow, glowing eyes and a
// mouth, in dark embers with flickering glow.
function drawFace(ctx, t) {
    var flicker = 0.7 + 0.3 * Math.sin(t * 2.6)
    var glow = 0.6 + 0.4 * Math.sin(t * 3.1 + 1)

    // Horns
    ctx.fillStyle = "#1c0c06"
    for (var s = -1; s <= 1; s += 2) {
        ctx.beginPath()
        ctx.moveTo(fx + s * headR * 0.55, fy - headR * 0.55)
        ctx.lineTo(fx + s * headR * 1.15, fy - headR * 1.35)
        ctx.lineTo(fx + s * headR * 0.75, fy - headR * 0.45)
        ctx.closePath()
        ctx.fill()
    }

    // Head
    ctx.fillStyle = "#2a1408"
    ctx.beginPath()
    ctx.arc(fx, fy, headR, 0, Math.PI * 2)
    ctx.fill()

    // Brow shadow
    ctx.fillStyle = "#160a05"
    ctx.beginPath()
    ctx.moveTo(fx - headR * 0.9, fy - headR * 0.25)
    ctx.lineTo(fx, fy - headR * 0.05)
    ctx.lineTo(fx + headR * 0.9, fy - headR * 0.25)
    ctx.lineTo(fx, fy - headR * 0.42)
    ctx.closePath()
    ctx.fill()

    // Glowing eyes
    for (var i = 0; i < 2; i++) {
        var e = i === 0 ? eyeL : eyeR
        var g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], headR * 0.34)
        g.addColorStop(0, "rgba(255,236,160," + (0.9 * flicker) + ")")
        g.addColorStop(0.45, "rgba(255,120,30," + (0.55 * flicker) + ")")
        g.addColorStop(1, "rgba(120,30,0,0)")
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(e[0], e[1], headR * 0.34, 0, Math.PI * 2)
        ctx.fill()
        // dark pupil void
        ctx.fillStyle = "#0a0402"
        ctx.beginPath()
        ctx.arc(e[0], e[1], headR * 0.12, 0, Math.PI * 2)
        ctx.fill()
    }

    // Mouth: a dark opening with ember glow inside
    var mg = ctx.createRadialGradient(mouth[0], mouth[1], 0, mouth[0], mouth[1], headR * 0.55)
    mg.addColorStop(0, "rgba(255,170,60," + (0.7 * glow) + ")")
    mg.addColorStop(0.6, "rgba(180,40,0," + (0.4 * glow) + ")")
    mg.addColorStop(1, "rgba(80,16,0,0)")
    ctx.fillStyle = mg
    ctx.beginPath()
    ctx.arc(mouth[0], mouth[1], headR * 0.55, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#0b0402"
    ctx.beginPath()
    ctx.ellipse(mouth[0], mouth[1], headR * 0.34, headR * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
}

function draw(ctx, width, height, t) {
    ensure(width, height)
    var dt = lastT ? Math.min(0.08, Math.max(0.001, t - lastT)) : 0.033
    lastT = t
    step()
    ctx.fillStyle = "#060202"
    ctx.fillRect(0, 0, width, height)
    drawFace(ctx, t)
    var lastColor = ""
    for (var y = 0; y < gh; y++) {
        var row = y * gw
        var py = y * cell
        for (var x = 0; x < gw; x++) {
            var v = heat[row + x]
            if (v < 8)
                continue
            var ci = Math.min(paletteCss.length - 1, Math.floor(v / 255 * (paletteCss.length - 1)))
            var css = paletteCss[ci]
            if (css !== lastColor) {
                ctx.fillStyle = css
                lastColor = css
            }
            ctx.fillRect(x * cell, py, cell, cell)
        }
    }
    updateEmbers(dt, width, height)
    for (var j = 0; j < embers.length; j++) {
        var e = embers[j]
        ctx.globalAlpha = Math.max(0, Math.min(1, e.life)) * 0.9
        ctx.fillStyle = e.life > 0.5 ? "#ffd9a0" : "#ff8a3d"
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.globalAlpha = 1
}