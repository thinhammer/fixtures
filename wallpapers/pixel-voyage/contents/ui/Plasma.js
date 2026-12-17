.pragma library

// Classic plasma field, modernised: layered sines advected by time, mapped
// through a smooth palette on a coarse grid (culled where near-zero) and a soft
// bloom band. Vector drawing, no bitmaps.

var cell = 8
var gw = 0
var gh = 0
var lastW = 0
var lastH = 0
var palette = buildPalette()

function buildPalette() {
    var stops = [
        [6, 6, 24], [16, 40, 92], [36, 108, 168], [70, 200, 220],
        [190, 230, 250], [240, 180, 110], [220, 70, 70], [90, 20, 70],
        [6, 6, 24]
    ]
    var n = 40
    var css = []
    for (var i = 0; i < n; i++) {
        var f = i / (n - 1) * (stops.length - 1)
        var idx = Math.min(stops.length - 2, Math.floor(f))
        var frac = f - idx
        var a = stops[idx]
        var b = stops[idx + 1]
        css.push("rgb(" + Math.round(a[0] + (b[0] - a[0]) * frac) + "," +
                 Math.round(a[1] + (b[1] - a[1]) * frac) + "," +
                 Math.round(a[2] + (b[2] - a[2]) * frac) + ")")
    }
    return css
}

function ensure(width, height) {
    if (width === lastW && height === lastH && gw > 0)
        return
    lastW = width
    lastH = height
    gw = Math.max(4, Math.ceil(width / cell))
    gh = Math.max(4, Math.ceil(height / cell))
}

function field(x, y, t) {
    var s = Math.sin(x * 0.14 + t * 0.7)
    var c = Math.sin(y * 0.16 - t * 0.55)
    var d = Math.sin((x + y) * 0.10 + t * 0.4)
    var e = Math.sin(Math.sqrt(x * x * 0.01 + y * y * 0.01) * 0.7 - t * 0.85)
    return (s + c + d + e) / 4
}

function draw(ctx, width, height, t) {
    ensure(width, height)
    ctx.fillStyle = "#03040c"
    ctx.fillRect(0, 0, width, height)
    var lastColor = ""
    for (var y = 0; y < gh; y++) {
        var py = y * cell
        for (var x = 0; x < gw; x++) {
            var v = field(x, y, t)
            var ci = Math.floor((v * 0.5 + 0.5) * (palette.length - 1))
            if (ci < 0) ci = 0
            if (ci > palette.length - 1) ci = palette.length - 1
            var css = palette[ci]
            if (css !== lastColor) {
                ctx.fillStyle = css
                lastColor = css
            }
            ctx.fillRect(x * cell, py, cell, cell)
        }
    }
    var g = ctx.createLinearGradient(0, 0, width, height)
    g.addColorStop(0, "rgba(0,0,0,0)")
    g.addColorStop(0.5, "rgba(160,220,255,0.08)")
    g.addColorStop(1, "rgba(0,0,0,0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, width, height)
    var cx = width * 0.5
    var cy = height * 0.5
    var v2 = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.3,
                                     cx, cy, Math.max(width, height) * 0.78)
    v2.addColorStop(0, "rgba(0,0,0,0)")
    v2.addColorStop(1, "rgba(0,0,0,0.45)")
    ctx.fillStyle = v2
    ctx.fillRect(0, 0, width, height)
}