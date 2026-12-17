.pragma library

// Conway's Game of Life, modernised: a wrapped grid seeded from noise, recoloured
// by neighbourhood density (births glow cyan, survivors warm, dying fade), with a
// fresh seed when the world goes sparse so it never goes dead. Vector drawing,
// no bitmaps.

var cell = 12
var gw = 0
var gh = 0
var cur = null
var nxt = null
var lastW = 0
var lastH = 0
var lastStep = 0

function ensure(width, height) {
    if (width === lastW && height === lastH && cur)
        return
    lastW = width
    lastH = height
    gw = Math.max(4, Math.floor(width / cell))
    gh = Math.max(4, Math.floor(height / cell))
    cur = new Uint8Array(gw * gh)
    nxt = new Uint8Array(gw * gh)
    seed()
    lastStep = 0
}

function seed() {
    for (var i = 0; i < cur.length; i++)
        cur[i] = Math.random() < 0.18 ? 1 : 0
}

function neighbours(x, y) {
    var n = 0
    for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0)
                continue
            var xx = (x + dx + gw) % gw
            var yy = (y + dy + gh) % gh
            n += cur[yy * gw + xx]
        }
    }
    return n
}

function step() {
    var live = 0
    for (var y = 0; y < gh; y++) {
        var row = y * gw
        for (var x = 0; x < gw; x++) {
            var n = neighbours(x, y)
            var alive = cur[row + x]
            var next = (alive === 1 && (n === 2 || n === 3)) || (alive === 0 && n === 3) ? 1 : 0
            nxt[row + x] = next
            live += next
        }
    }
    var tmp = cur
    cur = nxt
    nxt = tmp
    var density = live / (gw * gh)
    if (density < 0.015)
        seed()
}

function draw(ctx, width, height, t) {
    ensure(width, height)
    if (t - lastStep >= 0.12) {
        step()
        lastStep = t
    }
    ctx.fillStyle = "#03070d"
    ctx.fillRect(0, 0, width, height)
    for (var y = 0; y < gh; y++) {
        var row = y * gw
        var py = y * cell
        for (var x = 0; x < gw; x++) {
            if (cur[row + x] !== 1)
                continue
            var n = neighbours(x, y)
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