.pragma library

// Modernised digital rain: falling glyph columns with a bright leading head,
// per-column colour accents, deterministic glyphs (stable, no flicker) and a
// soft vignette. Pure vector drawing — no bitmaps, so it stays light.

var cell = 18
var glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFXZ<>+-=*$"
// Column state is keyed per canvas size so two differently sized screens keep
// their own rain instead of rebuilding each other's columns every frame.
var states = {}

function rand(seed, salt) {
    var n = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453
    return n - Math.floor(n)
}

function glyphAt(col, row) {
    return glyphs.charAt(Math.floor(rand(col, row + 1) * glyphs.length))
}

function makeState(width, height) {
    var cols = Math.max(1, Math.ceil(width / cell))
    var rows = Math.max(1, Math.ceil(height / cell))
    var colState = []
    for (var i = 0; i < cols; i++) {
        colState.push({
            head: rand(i, 1) * 40,
            speed: 5 + rand(i, 2) * 11,
            len: 9 + Math.floor(rand(i, 3) * 13),
            accent: rand(i, 4) < 0.08,
            warm: rand(i, 6) < 0.04
        })
    }
    return { gw: cols, gh: rows, colState: colState }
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

function draw(ctx, width, height, t) {
    var st = ensure(width, height)
    var cols = st.gw
    var rows = st.gh
    var colState = st.colState
    ctx.fillStyle = "#020604"
    ctx.fillRect(0, 0, width, height)
    ctx.font = Math.floor(cell * 0.82) + "px monospace"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    var span = rows + 24
    for (var c = 0; c < cols; c++) {
        var st = colState[c]
        var head = (st.head + st.speed * t) % span
        var headRow = Math.floor(head)
        var x = c * cell + cell * 0.5
        for (var k = 0; k < st.len; k++) {
            var row = headRow - k
            if (row < 0 || row >= rows)
                continue
            var y = row * cell + cell * 0.5
            var frac = 1 - k / st.len
            var glyph = glyphAt(c, row)
            if (k === 0) {
                ctx.globalAlpha = 1
                ctx.fillStyle = st.warm ? "#fff6d8" : (st.accent ? "#e8ffff" : "#d9ffe9")
                ctx.fillText(glyph, x, y)
            } else {
                ctx.globalAlpha = frac * frac * 0.9
                if (st.warm)
                    ctx.fillStyle = frac > 0.55 ? "#ffd27a" : "#7a4a12"
                else if (st.accent)
                    ctx.fillStyle = frac > 0.55 ? "#8df4ff" : "#155e6e"
                else
                    ctx.fillStyle = frac > 0.6 ? "#4dff9e" : (frac > 0.3 ? "#0f7a3d" : "#063d20")
                ctx.fillText(glyph, x, y)
            }
        }
    }
    ctx.globalAlpha = 1
    var g = ctx.createRadialGradient(width * 0.5, height * 0.5, Math.min(width, height) * 0.32,
                                     width * 0.5, height * 0.5, Math.max(width, height) * 0.72)
    g.addColorStop(0, "rgba(0,0,0,0)")
    g.addColorStop(1, "rgba(0,0,0,0.5)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, width, height)
}