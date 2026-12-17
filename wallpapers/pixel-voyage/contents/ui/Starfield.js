.pragma library

// Classic 3D starfield warp, modernised: stars fly toward the viewer as light
// streaks, with depth fog, colour variety, a slow camera drift and occasional
// warp surges. Pure vector drawing — no bitmaps.

var count = 420
var stars = []
var lastW = 0
var lastH = 0
var lastT = 0
var focal = 300

function rand(seed, salt) {
    var n = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return n - Math.floor(n)
}

var tints = ["#ffffff", "#cfe4ff", "#ffe9c4", "#bcd2ff", "#ffd2d2"]

function ensure(width, height) {
    if (width === lastW && height === lastH && stars.length === count)
        return
    lastW = width
    lastH = height
    focal = Math.min(width, height) * 0.42
    stars = []
    for (var i = 0; i < count; i++) {
        stars.push(spawn(i))
    }
}

function spawn(i) {
    return {
        x: (rand(i, 1) - 0.5) * 2,
        y: (rand(i, 2) - 0.5) * 2,
        z: 0.05 + rand(i, 3) * 0.95,
        pz: 0,
        tint: Math.floor(rand(i, 4) * tints.length)
    }
}

function draw(ctx, width, height, t) {
    ensure(width, height)
    var dt = lastT ? Math.min(0.1, Math.max(0, t - lastT)) : 0.033
    lastT = t
    var cx = width * 0.5
    var cy = height * 0.5
    // deep-space backdrop with a faint nebula tint
    ctx.fillStyle = "#02030a"
    ctx.fillRect(0, 0, width, height)
    var neb = ctx.createRadialGradient(width * 0.7, height * 0.3, 0,
                                       width * 0.7, height * 0.3, Math.max(width, height) * 0.7)
    neb.addColorStop(0, "rgba(40,60,120,0.20)")
    neb.addColorStop(1, "rgba(40,60,120,0)")
    ctx.fillStyle = neb
    ctx.fillRect(0, 0, width, height)
    var neb2 = ctx.createRadialGradient(width * 0.25, height * 0.75, 0,
                                        width * 0.25, height * 0.75, Math.max(width, height) * 0.6)
    neb2.addColorStop(0, "rgba(120,40,90,0.14)")
    neb2.addColorStop(1, "rgba(120,40,90,0)")
    ctx.fillStyle = neb2
    ctx.fillRect(0, 0, width, height)

    // occasional warp surge
    var surge = Math.max(0, Math.sin(t * 0.21)) 
    var speed = 0.28 + 0.5 * surge * surge
    var drift = t * 0.05

    ctx.lineCap = "round"
    for (var i = 0; i < stars.length; i++) {
        var s = stars[i]
        s.pz = s.z
        s.z -= speed * dt
        if (s.z <= 0.02) {
            var ns = spawn(i + Math.floor(t * 1000))
            s.x = ns.x; s.y = ns.y; s.z = 1; s.pz = 1
            continue
        }
        var sx = cx + (s.x / s.z) * focal + Math.sin(drift + i) * 2
        var sy = cy + (s.y / s.z) * focal + Math.cos(drift + i) * 2
        var px = cx + (s.x / s.pz) * focal + Math.sin(drift + i) * 2
        var py = cy + (s.y / s.pz) * focal + Math.cos(drift + i) * 2
        if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50)
            continue
        var depth = 1 - s.z
        var alpha = Math.min(1, depth * 1.4)
        var size = 0.4 + depth * 2.2
        ctx.globalAlpha = alpha
        ctx.strokeStyle = tints[s.tint]
        ctx.lineWidth = size
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(sx, sy)
        ctx.stroke()
    }
    ctx.globalAlpha = 1
    // vignette
    var v = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.35,
                                     cx, cy, Math.max(width, height) * 0.75)
    v.addColorStop(0, "rgba(0,0,0,0)")
    v.addColorStop(1, "rgba(0,0,0,0.55)")
    ctx.fillStyle = v
    ctx.fillRect(0, 0, width, height)
}