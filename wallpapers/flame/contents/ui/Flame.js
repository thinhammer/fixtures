.pragma library

// The old "flame" screensaver, modernised: a demon face behind the fire, a heat
// field that rises through a smooth fire palette confined to the lower band so
// the face stays visible, mouth flames streamed in front, wind drift and rising
// embers. Rendered as a coarse grid of cells (culled when cold) — no bitmaps.
// Animation state is keyed per canvas size so two differently sized screens
// never rebuild each other's field on every frame.

var cell = 9
var states = {}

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

var palette = buildPalette()
var paletteCss = []
for (var i = 0; i < palette.length; i++)
    paletteCss.push("rgb(" + palette[i][0] + "," + palette[i][1] + "," + palette[i][2] + ")")

function makeState(width, height) {
    var gw = Math.max(4, Math.ceil(width / cell))
    var gh = Math.max(4, Math.ceil(height / cell))
    var st = {
        width: width, height: height, gw: gw, gh: gh,
        heat: new Float32Array(gw * gh),
        embers: [], wind: 0, lastT: 0,
        fx: width * 0.5, fy: height * 0.44, headR: Math.min(width, height) * 0.26,
        eyeGap: Math.min(width, height) * 0.26 * 0.42,
        eyeY: height * 0.44 - Math.min(width, height) * 0.26 * 0.05,
        mouthY: height * 0.44 + Math.min(width, height) * 0.26 * 0.62,
        // Flames rise only through the lower band so the face stays visible.
        heatTop: gh * 0.58
    }
    seedBottom(st)
    for (var i = 0; i < 12; i++)
        step(st)
    return st
}

function ensure(width, height) {
    var key = width + "x" + height
    var st = states[key]
    if (!st) {
        st = makeState(width, height)
        states[key] = st
    }
    return st
}

function seedBottom(st) {
    var base = (st.gh - 1) * st.gw
    for (var x = 0; x < st.gw; x++)
        st.heat[base + x] = 170 + Math.random() * 85
}

function step(st) {
    st.wind += (Math.random() - 0.5) * 0.5
    st.wind *= 0.94
    var top = Math.floor(st.heatTop)
    for (var y = st.gh - 2; y >= top; y--) {
        var row = y * st.gw
        var below = row + st.gw
        for (var x = 0; x < st.gw; x++) {
            var l = x > 0 ? st.heat[below + x - 1] : 0
            var m = st.heat[below + x]
            var r = x < st.gw - 1 ? st.heat[below + x + 1] : 0
            var v = (l + m + r) / 3 - 2.4 - Math.random() * 2.2 + st.wind * m * 0.02
            st.heat[row + x] = v > 0 ? v : 0
        }
    }
    // Above the band stays cold; keep it clear.
    for (var y = 0; y < top; y++) {
        var row = y * st.gw
        for (var x = 0; x < st.gw; x++)
            st.heat[row + x] = 0
    }
    seedBottom(st)
}

function spawnEmber(st) {
    st.embers.push({
        x: Math.random() * st.width,
        y: st.height - Math.random() * st.height * 0.2,
        vx: (Math.random() - 0.5) * 12,
        vy: -30 - Math.random() * 70,
        life: 1,
        decay: 0.25 + Math.random() * 0.5,
        size: 1 + Math.random() * 2.2
    })
}

function updateEmbers(st, dt) {
    if (st.embers.length < 70 && Math.random() < 0.5)
        spawnEmber(st)
    for (var i = st.embers.length - 1; i >= 0; i--) {
        var e = st.embers[i]
        e.x += (e.vx + st.wind * 8) * dt
        e.y += e.vy * dt
        e.vy -= 12 * dt
        e.life -= e.decay * dt
        if (e.life <= 0 || e.y < -10)
            st.embers.splice(i, 1)
    }
}

// Demon skull: curved horns, shaded head, warm rim from the fire, a soft brow,
// almond eyes (scaled arc, not ctx.ellipse) and nostrils. The mouth glow is
// drawn later, in front of the flames.
function drawFace(ctx, st, t) {
    var flicker = 0.75 + 0.25 * Math.sin(t * 2.4)
    var R = st.headR

    ctx.save()
    ctx.translate(st.fx, st.fy)

    ctx.lineCap = "round"
    for (var s = -1; s <= 1; s += 2) {
        var hg = ctx.createLinearGradient(s * R * 0.6, -R * 0.5, s * R * 1.4, -R * 1.6)
        hg.addColorStop(0, "#241108")
        hg.addColorStop(1, "#0c0503")
        ctx.strokeStyle = hg
        ctx.lineWidth = R * 0.22
        ctx.beginPath()
        ctx.moveTo(s * R * 0.55, -R * 0.55)
        ctx.quadraticCurveTo(s * R * 1.15, -R * 0.9, s * R * 1.25, -R * 1.55)
        ctx.stroke()
    }

    var skull = ctx.createRadialGradient(0, R * 0.15, R * 0.15, 0, 0, R * 1.05)
    skull.addColorStop(0, "#3f2110")
    skull.addColorStop(0.7, "#261207")
    skull.addColorStop(1, "#0d0603")
    ctx.fillStyle = skull
    ctx.beginPath()
    ctx.arc(0, 0, R, 0, Math.PI * 2)
    ctx.fill()

    ctx.save()
    ctx.globalAlpha = 0.5 + 0.2 * flicker
    var rim = ctx.createRadialGradient(0, R * 0.6, R * 0.2, 0, R * 0.6, R * 1.1)
    rim.addColorStop(0, "rgba(255,140,50,0.55)")
    rim.addColorStop(1, "rgba(255,120,40,0)")
    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.arc(0, 0, R, Math.PI * 0.15, Math.PI * 0.85)
    ctx.fill()
    ctx.restore()

    // Soft brow ridge using a gradient, no hard straight edge.
    var bg = ctx.createLinearGradient(0, -R * 0.45, 0, -R * 0.02)
    bg.addColorStop(0, "rgba(18,10,5,0.9)")
    bg.addColorStop(1, "rgba(18,10,5,0)")
    ctx.fillStyle = bg
    ctx.beginPath()
    ctx.moveTo(-R * 0.85, -R * 0.28)
    ctx.quadraticCurveTo(0, -R * 0.5, R * 0.85, -R * 0.28)
    ctx.quadraticCurveTo(0, -R * 0.08, -R * 0.85, -R * 0.28)
    ctx.closePath()
    ctx.fill()

    var eyeR = R * 0.22
    var eyeBase = st.eyeY - st.fy
    for (var i = -1; i <= 1; i += 2) {
        var ex = i * st.eyeGap
        ctx.save()
        ctx.translate(ex, eyeBase)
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
        ctx.fillStyle = "#080302"
        ctx.beginPath()
        ctx.arc(0, 0, eyeR * 1.0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
    }

    ctx.fillStyle = "#0b0402"
    ctx.beginPath()
    ctx.arc(-R * 0.12, R * 0.34, R * 0.05, 0, Math.PI * 2)
    ctx.arc(R * 0.12, R * 0.34, R * 0.05, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
}

// Mouth and fangs, drawn in front of the flames so the grin glows through the fire.
function drawMouth(ctx, st, t) {
    var grin = 0.7 + 0.3 * Math.sin(t * 1.7 + 0.8)
    var R = st.headR
    var mouthY = st.mouthY - st.fy
    var mouthW = R * 0.62
    ctx.save()
    ctx.translate(st.fx, st.fy)

    var mg = ctx.createRadialGradient(0, mouthY, 0, 0, mouthY, mouthW * 1.3)
    mg.addColorStop(0, "rgba(255,180,70," + (0.75 * grin) + ")")
    mg.addColorStop(0.6, "rgba(190,50,0," + (0.45 * grin) + ")")
    mg.addColorStop(1, "rgba(90,18,0,0)")
    ctx.fillStyle = mg
    ctx.beginPath()
    ctx.arc(0, mouthY, mouthW * 1.3, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = "#0a0402"
    ctx.beginPath()
    ctx.moveTo(-mouthW, mouthY - R * 0.05)
    ctx.quadraticCurveTo(0, mouthY + R * 0.3, mouthW, mouthY - R * 0.05)
    ctx.quadraticCurveTo(0, mouthY + R * 0.05, -mouthW, mouthY - R * 0.05)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = "#e8d9c8"
    ctx.globalAlpha = 0.85
    for (var f = -1; f <= 1; f += 2) {
        ctx.beginPath()
        ctx.moveTo(f * mouthW * 0.55, mouthY - R * 0.04)
        ctx.lineTo(f * mouthW * 0.55 + f * R * 0.06, mouthY - R * 0.04)
        ctx.lineTo(f * mouthW * 0.55 + f * R * 0.03, mouthY + R * 0.16)
        ctx.closePath()
        ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.restore()
}

function draw(ctx, width, height, t) {
    var st = ensure(width, height)
    var dt = st.lastT ? Math.min(0.08, Math.max(0.001, t - st.lastT)) : 0.033
    st.lastT = t
    step(st)

    ctx.fillStyle = "#060202"
    ctx.fillRect(0, 0, width, height)

    drawFace(ctx, st, t)

    var lastColor = ""
    for (var y = 0; y < st.gh; y++) {
        var row = y * st.gw
        var py = y * cell
        for (var x = 0; x < st.gw; x++) {
            var v = st.heat[row + x]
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

    drawMouth(ctx, st, t)

    updateEmbers(st, dt)
    for (var j = 0; j < st.embers.length; j++) {
        var e = st.embers[j]
        ctx.globalAlpha = Math.max(0, Math.min(1, e.life)) * 0.9
        ctx.fillStyle = e.life > 0.5 ? "#ffd9a0" : "#ff8a3d"
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.globalAlpha = 1
}
