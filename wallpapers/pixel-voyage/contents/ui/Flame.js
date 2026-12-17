.pragma library

// The old "flame" screensaver, modernised: a heat field diffuses upward from a
// seeded base and is mapped through a smooth fire palette, with wind drift and
// rising embers. Rendered as a coarse grid of cells (culled when cold) so it
// stays cheap — no bitmaps.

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

function draw(ctx, width, height, t) {
    ensure(width, height)
    var dt = lastT ? Math.min(0.08, Math.max(0.001, t - lastT)) : 0.033
    lastT = t
    step()
    ctx.fillStyle = "#060202"
    ctx.fillRect(0, 0, width, height)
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