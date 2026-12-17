.pragma library

// Conway's Game of Life, modernised: a wrapped grid recoloured by neighbourhood
// density (births glow cyan, survivors warm), kept lively with small random
// mutations so it never settles into still lifes and blinkers, and reseeded when
// it goes sparse. Vector drawing, no bitmaps. State is keyed per canvas size so
// two differently sized screens never reset each other's board every frame.

var cell = 12
var states = {}

function makeState(width, height) {
    var gw = Math.max(4, Math.floor(width / cell))
    var gh = Math.max(4, Math.floor(height / cell))
    var st = {
        width: width, height: height, gw: gw, gh: gh,
        cur: new Uint8Array(gw * gh),
        nxt: new Uint8Array(gw * gh),
        lastStep: 0
    }
    seed(st)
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

function seed(st) {
    for (var i = 0; i < st.cur.length; i++)
        st.cur[i] = Math.random() < 0.18 ? 1 : 0
}

function neighbours(st, x, y) {
    var n = 0
    for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0)
                continue
            var xx = (x + dx + st.gw) % st.gw
            var yy = (y + dy + st.gh) % st.gh
            n += st.cur[yy * st.gw + xx]
        }
    }
    return n
}

function step(st) {
    var live = 0
    for (var y = 0; y < st.gh; y++) {
        var row = y * st.gw
        for (var x = 0; x < st.gw; x++) {
            var n = neighbours(st, x, y)
            var alive = st.cur[row + x]
            var next = (alive === 1 && (n === 2 || n === 3)) || (alive === 0 && n === 3) ? 1 : 0
            st.nxt[row + x] = next
            live += next
        }
    }
    var tmp = st.cur
    st.cur = st.nxt
    st.nxt = tmp

    // Keep the world alive: sprinkle a few random births so isolated blinkers and
    // still lifes cannot freeze the whole board.
    var births = Math.floor(st.cur.length * 0.02)
    for (var k = 0; k < births; k++)
        st.cur[(Math.random() * st.cur.length) | 0] = 1

    var density = 0
    for (var i = 0; i < st.cur.length; i++)
        density += st.cur[i]
    if (density / st.cur.length < 0.035)
        seed(st)
}

function draw(ctx, width, height, t) {
    var st = ensure(width, height)
    if (t - st.lastStep >= 0.12) {
        step(st)
        st.lastStep = t
    }
    ctx.fillStyle = "#03070d"
    ctx.fillRect(0, 0, width, height)
    for (var y = 0; y < st.gh; y++) {
        var row = y * st.gw
        var py = y * cell
        for (var x = 0; x < st.gw; x++) {
            if (st.cur[row + x] !== 1)
                continue
            var n = neighbours(st, x, y)
            var px = x * cell
            ctx.fillStyle = n >= 3 ? "#7fe7ff" : "#a8f0c8"
            ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2)
            ctx.fillStyle = "rgba(120,220,255,0.14)"
            ctx.fillRect(px - 1, py - 1, cell + 2, cell + 2)
        }
    }
    var cx = width * 0.5
    var cy = height * 0.5
    var v = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.3,
                                     cx, cy, Math.max(width, height) * 0.75)
    v.addColorStop(0, "rgba(0,0,0,0)")
    v.addColorStop(1, "rgba(0,0,0,0.5)")
    ctx.fillStyle = v
    ctx.fillRect(0, 0, width, height)
}
