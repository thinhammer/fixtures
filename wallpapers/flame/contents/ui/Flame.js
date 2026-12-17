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
    var eyeDrop = headR * 0.05
    eyeL = [fx - eyeGap, fy - eyeDrop]
    eyeR = [fx + eyeGap, fy - eyeDrop]
    mouth = [fx, fy + headR * 0.62]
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

// The demon face, drawn behind the fire. A shaded skull with curved horns,
// almond eyes, a brow ridge, nostrils and a fanged ember grin, lit warmly from
// the flames below so it reads through the fire rather than as flat shapes.
function drawFace(ctx, t) {
    var flicker = 0.75 + 0.25 * Math.sin(t * 2.4)
    var grin = 0.7 + 0.3 * Math.sin(t * 1.7 + 0.8)

    ctx.save()
    ctx.translate(fx, fy)

    // Curved horns, sweeping up and out from the temples.
    ctx.lineCap = "round"
    for (var s = -1; s <= 1; s += 2) {
        var hg = ctx.createLinearGradient(s * headR * 0.6, -headR * 0.5, s * headR * 1.4, -headR * 1.6)
        hg.addColorStop(0, "#241108")
        hg.addColorStop(1, "#0c0503")
        ctx.strokeStyle = hg
        ctx.lineWidth = headR * 0.22
        ctx.beginPath()
        ctx.moveTo(s * headR * 0.55, -headR * 0.55)
        ctx.quadraticCurveTo(s * headR * 1.15, -headR * 0.9, s * headR * 1.25, -headR * 1.55)
        ctx.stroke()
    }

    // Skull: shaded from a warm core to a dark rim.
    var skull = ctx.createRadialGradient(0, headR * 0.15, headR * 0.15, 0, 0, headR * 1.05)
    skull.addColorStop(0, "#3f2110")
    skull.addColorStop(0.7, "#261207")
    skull.addColorStop(1, "#0d0603")
    ctx.fillStyle = skull
    ctx.beginPath()
    ctx.arc(0, 0, headR, 0, Math.PI * 2)
    ctx.fill()

    // Warm rim light from the fire below.
    ctx.save()
    ctx.globalAlpha = 0.5 + 0.2 * flicker
    var rim = ctx.createRadialGradient(0, headR * 0.6, headR * 0.2, 0, headR * 0.6, headR * 1.1)
    rim.addColorStop(0, "rgba(255,140,50,0.55)")
    rim.addColorStop(1, "rgba(255,120,40,0)")
    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.arc(0, 0, headR, Math.PI * 0.15, Math.PI * 0.85)
    ctx.fill()
    ctx.restore()

    // Brow ridge: a shadowed band over the eyes.
    ctx.fillStyle = "#140a05"
    ctx.beginPath()
    ctx.moveTo(-headR * 0.85, -headR * 0.18)
    ctx.quadraticCurveTo(0, -headR * 0.42, headR * 0.85, -headR * 0.18)
    ctx.quadraticCurveTo(0, -headR * 0.02, -headR * 0.85, -headR * 0.18)
    ctx.closePath()
    ctx.fill()

    // Almond eyes, tilted inward, glowing.
    var eyeGap = headR * 0.42
    var eyeY = -headR * 0.05
    var eyeR = headR * 0.22
    for (var i = -1; i <= 1; i += 2) {
        var ex = i * eyeGap
        ctx.save()
        ctx.translate(ex, eyeY)
        ctx.rotate(i * -0.28)
        ctx.scale(1.4, 0.85)
        var eg = ctx.createRadialGradient(0, 0, 0, 0, 0, eyeR * 1.8)
        eg.addColorStop(0, "rgba(255,240,190," + (0.95 * flicker) + ")")
        eg.addColorStop(0.4, "rgba(255,130,40," + (0.7 * flicker) + ")")
        eg.addColorStop(1, "rgba(120,30,0,0)")
        ctx.fillStyle = eg
        ctx.beginPath()
        ctx.arc(0, 0, eyeR * 1.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.scale(1 / 1.4, 1 / 0.85)
        ctx.fillStyle = "#080302"
        ctx.beginPath()
        ctx.ellipse(0, 0, eyeR * 1.1, eyeR * 0.55, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
    }

    // Nostrils.
    ctx.fillStyle = "#0b0402"
    ctx.beginPath()
    ctx.arc(-headR * 0.12, headR * 0.34, headR * 0.05, 0, Math.PI * 2)
    ctx.arc(headR * 0.12, headR * 0.34, headR * 0.05, 0, Math.PI * 2)
    ctx.fill()

    // Grinning mouth: ember glow behind a dark curve with fangs.
    var mouthY = headR * 0.62
    var mouthW = headR * 0.62
    ctx.save()
    var mg = ctx.createRadialGradient(0, mouthY, 0, 0, mouthY, mouthW * 1.3)
    mg.addColorStop(0, "rgba(255,180,70," + (0.75 * grin) + ")")
    mg.addColorStop(0.6, "rgba(190,50,0," + (0.45 * grin) + ")")
    mg.addColorStop(1, "rgba(90,18,0,0)")
    ctx.fillStyle = mg
    ctx.beginPath()
    ctx.arc(0, mouthY, mouthW * 1.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    ctx.fillStyle = "#0a0402"
    ctx.beginPath()
    ctx.moveTo(-mouthW, mouthY - headR * 0.05)
    ctx.quadraticCurveTo(0, mouthY + headR * 0.3, mouthW, mouthY - headR * 0.05)
    ctx.quadraticCurveTo(0, mouthY + headR * 0.05, -mouthW, mouthY - headR * 0.05)
    ctx.closePath()
    ctx.fill()

    // Fangs.
    ctx.fillStyle = "#e8d9c8"
    ctx.globalAlpha = 0.85
    for (var f = -1; f <= 1; f += 2) {
        ctx.beginPath()
        ctx.moveTo(f * mouthW * 0.55, mouthY - headR * 0.04)
        ctx.lineTo(f * mouthW * 0.55 + f * headR * 0.06, mouthY - headR * 0.04)
        ctx.lineTo(f * mouthW * 0.55 + f * headR * 0.03, mouthY + headR * 0.16)
        ctx.closePath()
        ctx.fill()
    }
    ctx.globalAlpha = 1

    ctx.restore()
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