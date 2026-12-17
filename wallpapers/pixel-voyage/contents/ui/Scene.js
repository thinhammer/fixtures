.pragma library

// The story, in seconds: the Big Bang, galaxies, a world that evolves over ages, the
// exodus, a new world, and the black hole that ends it all and begins it again.
var cycleLength = 92
var restPhase = 78
var tau = Math.PI * 2

var palettes = [
    ["#82f7ff", "#a1bcff", "#ddadff"],
    ["#a6ecff", "#e8acff", "#ffadd2"],
    ["#95ffdc", "#86dfff", "#b5bfff"]
]
var lights = []
var stars = []
var dust = []

function random(seed, salt) {
    var n = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return n - Math.floor(n)
}

function clamp(x) {
    return Math.max(0, Math.min(1, x))
}

function smooth(start, end, value) {
    var x = clamp((value - start) / (end - start))
    return x * x * (3 - 2 * x)
}

function mix(a, b, fraction) {
    return a + (b - a) * fraction
}

for (var i = 0; i < 175; i++) {
    stars.push([random(i, 21), random(i, 22), random(i, 23), random(i, 24)])
}
for (var k = 0; k < 220; k++) {
    lights.push({ flare: random(k, 41), drift: random(k, 42), scatter: random(k, 43), turn: random(k, 44) })
}
for (var n = 0; n < 48; n++) {
    dust.push([random(n, 31), random(n, 32), random(n, 33), random(n, 34)])
}

function oval(ctx, x, y, radius, squash, rotation, start, end) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotation)
    ctx.scale(1, squash)
    ctx.beginPath()
    ctx.arc(0, 0, radius, start, end)
    ctx.restore()
}

function glow(ctx, x, y, radius, inner, outer) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    ctx.fillStyle = g
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function line(ctx, x, y, endX, endY, color, width) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(endX, endY)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
}

// A round dot of light, `size` from its middle to the edge of the old sparkle's core.
function dot(ctx, x, y, size, color) {
    ctx.beginPath()
    ctx.arc(x, y, size * .5, 0, tau)
    ctx.fillStyle = color
    ctx.fill()
}

function background(ctx, width, height, t, lensX, lensY, horizon) {
    var shorter = Math.min(width, height)
    ctx.fillStyle = "#010205"
    ctx.fillRect(0, 0, width, height)
    glow(ctx, width * .37, height * .46, shorter * .86, "#0b1120", "rgba(6,9,16,0)")
    for (var i = 0; i < stars.length; i++) {
        var s = stars[i]
        var x = ((s[0] + .009 * Math.sin(t / cycleLength * tau) * s[3] + 1) % 1) * width
        var y = s[1] * height
        if (horizon > 1) {
            var dx = x - lensX
            var dy = y - lensY
            var distance = Math.sqrt(dx * dx + dy * dy)
            if (distance < horizon * .50)
                continue
            var bend = .48 * horizon * horizon / (distance * distance)
            x += dx * bend
            y += dy * bend
        }
        var size = Math.max(.7, shorter / 800) * (.45 + .9 * s[2])
        ctx.globalAlpha = .12 + s[3] * .56 + .08 * Math.sin(t + i)
        if (i % 27 === 0)
            dot(ctx, x, y, size * 1.8, "#c9e8ff")
        else {
            ctx.fillStyle = i % 3 ? "#c7d6fd" : "#ffc6e7"
            ctx.fillRect(x, y, size, size)
        }
    }
    ctx.globalAlpha = 1
}

function meteorShower(ctx, time, start, span, direction, edgeX) {
    for (var i = 0; i < 13; i++) {
        var seed = dust[i + 8]
        var p = (time - start - seed[0] * 1.35) / span
        if (p <= 0 || p >= 1)
            continue
        var x = direction * mix(-edgeX * 1.1, edgeX * 1.1, p)
        var y = -315 + 138 * seed[1] + p * (70 + seed[3] * 50)
        var dx = direction * (26 + 120 * seed[2])
        var dy = 4 + 16 * seed[2]
        var trail = ctx.createLinearGradient(x - dx, y - dy, x, y)
        trail.addColorStop(0, "rgba(114,167,248,0)")
        trail.addColorStop(.75, "rgba(130,183,255,.42)")
        trail.addColorStop(1, "#eef4ff")
        ctx.globalAlpha = Math.sin(p * Math.PI) * (.24 + seed[3] * .48)
        line(ctx, x - dx, y - dy, x, y, trail, .7 + seed[2] * 1.2)
    }
    ctx.globalAlpha = 1
}

function spark(ctx, x, y, size, color, alpha, shine) {
    ctx.globalAlpha = .2 * alpha
    ctx.fillStyle = color
    ctx.fillRect(x - size * .66, y - size * .66, size * 1.32, size * 1.32)
    ctx.globalAlpha = alpha
    ctx.fillStyle = shine ? "#f4fcff" : color
    ctx.fillRect(x - size * .5, y - size * .5, size, size)
    ctx.globalAlpha = alpha * .34
    ctx.fillStyle = "#f0fcff"
    ctx.fillRect(x - size * .5, y - size * .5, size, Math.max(.5, size * .10))
    ctx.globalAlpha = 1
}

function blackHole(ctx, x, y, radius, exposure, t, image) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-.15 + .09 * Math.sin(t * .7))
    ctx.globalAlpha = exposure
    var disk = radius * 3.55
    glow(ctx, 0, 0, disk * .86, "rgba(93,37,18,.54)", "rgba(68,21,11,0)")
    ctx.beginPath()
    ctx.arc(0, 0, radius * .98, 0, tau)
    ctx.fillStyle = "#000000"
    ctx.fill()
    if (image) {
        ctx.globalCompositeOperation = "lighter"
        ctx.drawImage(image, -disk, -disk, disk * 2, disk * 2)
    }
    ctx.restore()
}

function universe(ctx, t, viewWidth, viewHeight, image) {
    var expansion = smooth(33.35, 41.05, t)
    var visible = smooth(33.35, 35.45, t) * (1 - smooth(53.5, 63.9, t))
    if (visible <= 0)
        return
    var burst = smooth(33.44, 34.28, t) * (1 - smooth(34.43, 36.3, t))
    var reach = .06 + 1.3 * (1 - Math.exp(-Math.max(0, t - 33.35) * 2)) + .14 * expansion
    var aspect = 16 / 9
    var imageWidth = Math.max(viewWidth, viewHeight * aspect) * reach
    var imageHeight = imageWidth / aspect
    ctx.save()
    ctx.globalAlpha = visible * .91
    if (image) {
        ctx.globalCompositeOperation = "lighter"
        ctx.drawImage(image, -imageWidth * .5, -imageHeight * .5, imageWidth, imageHeight)
        ctx.globalCompositeOperation = "source-over"
    }
    var origin = 30 + 105 * expansion
    ctx.globalAlpha = visible * (.43 + .51 * burst)
    glow(ctx, 0, 0, origin, "rgba(150,199,255,.60)", "rgba(129,112,217,0)")
    if (burst > 0) {
        ctx.globalAlpha = burst * .74
        glow(ctx, 0, 0, 12 + burst * 20, "rgba(246,248,255,.96)", "rgba(161,184,255,0)")
        line(ctx, -90 * burst, 0, 90 * burst, 0, "rgba(172,212,255,.63)", 1)
    }
    for (var i = 0; i < stars.length; i++) {
        var s = stars[i]
        var angle = s[0] * tau
        var distance = (26 + viewWidth * (.12 + s[1] * .53)) * Math.pow(expansion, .68 + s[2])
        var x = Math.cos(angle) * distance
        var y = Math.sin(angle) * distance * .75
        ctx.globalAlpha = visible * (.22 + s[3] * .53)
        var trail = 2.5 + (1 - expansion) * 17 * s[2]
        line(ctx, x - Math.cos(angle) * trail, y - Math.sin(angle) * trail * .75,
             x, y, i % 3 ? "#c7dbff" : "#ffe0b2", .7 + s[2] * 1.1)
    }
    ctx.restore()
}

var galaxyColors = [
    { tint: "#6ea6ff", hot: "#d7efff", gas: "122,177,255" },
    { tint: "#ff8a5c", hot: "#ffe0ab", gas: "247,112,86" },
    { tint: "#b47cf5", hot: "#ffdbf7", gas: "181,117,247" }
]

function galaxy(ctx, time, entry, burstAt, x, y, size, tilt, lane) {
    var visible = smooth(entry, entry + 1.45, time) * (1 - smooth(59.5, 63.5, time))
    if (visible <= 0)
        return
    var age = time - burstAt
    var scatter = smooth(0, 3.95, age)
    var focus = smooth(-1.18, -.06, age) * (1 - smooth(0, .37, age))
    var flash = smooth(-.14, .16, age) * (1 - smooth(.22, 1.05, age))
    var theme = galaxyColors[lane]
    ctx.galaxy(x, y, size * 1.5, tilt, (time - entry) * .16 + focus * .5, visible, focus, scatter,
               age > 0 && age < 4.45 ? age : 0, theme.tint, lane)

    ctx.globalAlpha = visible * ((1 - scatter) * .50 + focus * .34 + flash * .49)
    glow(ctx, x, y, size * (.20 + .84 * flash), "rgba(255,242,227,.92)", "rgba(" + theme.gas + ",0)")
    if (flash > 0) {
        ctx.globalAlpha = visible * flash * .84
        line(ctx, x - size * flash * 1.75, y, x + size * flash * 1.75, y, theme.hot, 1.3)
        glow(ctx, x, y, size * (.12 + .25 * flash), "rgba(255,253,243,.94)", "rgba(" + theme.gas + ",0)")
        dot(ctx, x, y, 3.5 + 5 * flash, "#fff7e6")
    }
    ctx.globalAlpha = 1
}

// The moon circles slowly as the ages go by.
function moon(ctx, t, sun, earthY, radius, fade, behind) {
    var angle = (t - 26) * .28 + 2.6
    if ((Math.sin(angle) < 0) !== behind)
        return
    var x = Math.cos(angle) * radius * 1.8
    var y = earthY + Math.sin(angle) * radius * .45 - Math.cos(angle) * radius * .25
    ctx.moonBall(x, y, 30 + 7 * Math.sin(angle), sun, fade)
}

// The black hole's gift to the next universe: its light swirls out into the nebula and
// comes to rest as stars.
function newStars(ctx, t, screen, colors) {
    var fade = 1 - smooth(57, 62, t)
    if (t < 2.4 || fade <= 0)
        return
    var reach = Math.min(screen.width, screen.height)
    for (var i = 0; i < lights.length; i++) {
        var p = lights[i]
        var settle = smooth(2.4 + p.flare * 1.6, 8.5 + p.drift * 3.5, t)
        if (settle <= 0)
            continue
        // Its resting place, and the winding way there from the centre, in screen pixels.
        var restX = random(i, 45) * screen.width - screen.width * .5
        var restY = random(i, 46) * screen.height - screen.height * .5
        var turn = (1 - settle) * (4 + p.turn * 2)
        var cos = Math.cos(turn), sin = Math.sin(turn)
        var out = 1 - (1 - settle) * (1 - settle)
        var sx = (restX * cos - restY * sin) * out
        var sy = (restX * sin + restY * cos) * out
        if (t < 6.9 && sx * sx + sy * sy < reach * reach * .0016)
            continue
        var x = (screen.width * .5 + sx - screen.centerX) / screen.scale
        var y = (screen.height * .5 + sy - screen.centerY) / screen.scale
        var twinkle = .88 + .12 * Math.sin(t * (.8 + p.flare) + p.turn * 20)
        var color = i % 4 === 0 ? "#ffd9a8" : i % 4 === 1 ? colors[0] : "#e8f2ff"
        ctx.globalAlpha = fade * mix(.9, twinkle, settle)
        if (settle < .97)
            line(ctx, x + sy / reach * 34 * (1 - settle), y - sx / reach * 34 * (1 - settle), x, y, color, 1.1)
        if (i % 11 === 0)
            dot(ctx, x, y, 2.5 + 2 * twinkle * settle, color)
        else {
            ctx.fillStyle = color
            ctx.fillRect(x - 1, y - 1, 1.4 + p.scatter, 1.4 + p.scatter)
        }
    }
    ctx.globalAlpha = 1
}

// Where satellite i is at time t: it climbs from the ground into a tilted orbit.
function satelliteAt(i, t, start, earthY, radius) {
    var tilt = (random(i, 51) - .5) * 2.3
    var orbit = radius * (1.06 + random(i, 52) * .42)
    var angle = random(i, 53) * tau + t * (1.1 + random(i, 54) * 1.5) * (i % 7 === 0 ? -1 : 1)
    var u = Math.cos(angle) * orbit
    var v = Math.sin(angle) * orbit * (.16 + random(i, 55) * .3)
    var climb = smooth(start, start + 1.3, t)
    var from = random(i, 56) * tau
    var out = Math.sqrt(random(i, 57)) * radius * .9
    return { x: mix(Math.cos(from) * out, u * Math.cos(tilt) - v * Math.sin(tilt), climb),
             y: earthY + mix(Math.sin(from) * out, u * Math.sin(tilt) + v * Math.cos(tilt), climb),
             near: Math.sin(angle) >= 0, climb: climb }
}

// Hundreds of launches, then hundreds of small fast things ripping round the world.
function satellites(ctx, t, earthY, radius, fade, behind) {
    if (t < 45.5)
        return
    for (var i = 0; i < 200; i++) {
        // Few at first, then a rush.
        var start = 45.5 + 8 * Math.sqrt(random(i, 50))
        if (t < start)
            continue
        var now = satelliteAt(i, t, start, earthY, radius)
        var rising = now.climb < .98
        var back = !rising && !now.near
        if (back !== behind)
            continue
        if (back && now.x * now.x + (now.y - earthY) * (now.y - earthY) < radius * radius)
            continue
        var was = satelliteAt(i, t - (rising ? .06 : .05), start, earthY, radius)
        ctx.globalAlpha = fade * (rising ? .95 : .6)
        line(ctx, was.x, was.y, now.x, now.y, rising ? "#ffc780" : "#8fbfff", rising ? 1.3 : .8)
        ctx.globalAlpha = fade
        ctx.fillStyle = rising ? "#fff3d8" : "#eaf4ff"
        var size = rising ? 2.2 : 1.7
        ctx.fillRect(now.x - size / 2, now.y - size / 2, size, size)
    }
    ctx.globalAlpha = 1
}

// Where the black hole is at time t, in scene units from the screen's middle. It comes in
// from the corner, waits beside the new world while that falls in, then settles to the middle.
function holeAt(t) {
    var holeTime = 25.15 + (t - 80)
    var approach = smooth(25.15, 30.3, holeTime)
    var settle = smooth(86.8, 88.4, t)
    return {
        x: mix(465, 230, approach) * (1 - settle),
        y: mix(-177, -140, approach) * (1 - settle),
        horizon: (17 + approach * 51) * (1 - .72 * smooth(32.95, 34.5, holeTime)),
        opacity: smooth(25.15, 27.2, holeTime) * (1 - smooth(33.0, 35.1, holeTime))
    }
}
function draw(ctx, width, height, t, cycle, plates) {
    var scale = Math.min(width / 880, height / 630)
    var colors = palettes[cycle % palettes.length]
    // The camera sits low for the world and centred for the wider universe.
    var home = smooth(21, 27, t) * (1 - smooth(54, 58, t))
    var quake = smooth(1.95, 2.05, t) * (1 - smooth(2.1, 3.6, t)) * 14
    var centerX = width * .5 + scale * quake * Math.sin(t * 61)
    var centerY = height * mix(.5, .62, home) + scale * quake * Math.cos(t * 47)
    // The end: everything falls into the black hole.
    var hole = holeAt(t)
    var holeOpacity = hole.opacity
    var holeX = hole.x
    var holeY = hole.y
    var horizon = hole.horizon
    background(ctx, width, height, t, centerX + holeX * scale, centerY + holeY * scale,
               horizon * scale * holeOpacity)
    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.scale(scale, scale)
    var viewWidth = width / scale
    var viewHeight = height / scale
    var edgeX = width / (2 * scale) + 90

    // Before anything: one point of light. It is also what the last black hole left.
    var seed = t < 6 ? 1 - smooth(1.95, 2.3, t) : smooth(88.4, 90.6, t)
    if (seed > 0) {
        var swell = t < 6 ? 1 + 3.2 * smooth(0, 1.9, t) : smooth(88.4, cycleLength, t)
        ctx.globalAlpha = seed
        glow(ctx, 0, 0, 12 + 22 * swell, "rgba(255,250,240,.95)", "rgba(150,170,255,0)")
        dot(ctx, 0, 0, 2 + 4 * swell, "#ffffff")
        ctx.globalAlpha = 1
    }

    // The Big Bang, then three galaxies that live and die.
    universe(ctx, t < 40 ? 31.4 + t : 0, viewWidth, viewHeight, plates.nebula)
    if (t > 1.95 && t < 7)
        ctx.bang(t - 1.95)
    var gas = 38 + t
    meteorShower(ctx, gas, 54.7, 1.65, -1, edgeX)
    galaxy(ctx, gas, 47.0, 53.1, -edgeX * .55, -104, 83, -.31, 0)
    galaxy(ctx, gas, 47.6, 55.25, edgeX * .55, -118, 77, .32, 1)
    galaxy(ctx, gas, 48.3, 57.25, edgeX * .41, 133, 62, -.48, 2)

    // A world is born molten and, over millions of years and countless days, comes alive.
    var screen = { width: width, height: height, centerX: centerX, centerY: centerY, scale: scale }
    newStars(ctx, t, screen, colors)

    // A world is born molten and, over millions of years, comes alive. We leave it behind
    // as we follow the fleet.
    var leaving = smooth(57.5, 62.5, t)
    var earthY = mix(400, 10, smooth(22, 27.5, t)) + 190 * leaving
    var radius = mix(105, 181, smooth(22, 27.5, t)) * (1 - .45 * leaving)
    var worldFade = smooth(21.5, 24, t) * (1 - smooth(59.5, 63, t))
    if (worldFade > .003) {
        // A steady sun through the ages, then one slow sunset: the shadow crosses from the left.
        var sun = mix(-.75, 2.25, smooth(37, 51, t))
        var ages = {
            era: smooth(26, 33, t),
            parted: smooth(29, 36, t),
            smoke: smooth(34, 39, t),
            lights: smooth(38, 45.5, t),
            sun: sun,
            spin: .65 + t * .028,
            time: t
        }
        moon(ctx, t, sun, earthY, radius, worldFade, true)
        satellites(ctx, t, earthY, radius, worldFade, true)
        ctx.globe(earthY, radius, worldFade, ages)
        satellites(ctx, t, earthY, radius, worldFade, false)
        moon(ctx, t, sun, earthY, radius, worldFade, false)
    }

    if (holeOpacity > 0)
        blackHole(ctx, holeX, holeY, horizon, holeOpacity, t, plates.hole)

    // The black hole takes the lights of the new world, and everything around it.
    if (t >= 81 && t < 89) {
        for (var n = 0; n < lights.length; n++) {
            var q = lights[n]
            var near = n % 2 === 0
            var angle = q.turn * tau
            var startX = near ? Math.cos(angle) * q.scatter * 170 : (q.scatter - .5) * viewWidth
            var startY = near ? Math.sin(angle) * q.scatter * 170 : (q.drift - .5) * viewHeight
            var pull = smooth(82.6 + q.flare * 1.6, 87 + q.drift * 1.4, t)
            var dx = startX - holeX
            var dy = startY - holeY
            var turn = pull * (2.4 + q.turn * 1.2)
            var x = holeX + (dx * Math.cos(turn) - dy * Math.sin(turn)) * (1 - pull)
            var y = holeY + (dx * Math.sin(turn) + dy * Math.cos(turn)) * (1 - pull)
            var alpha = smooth(81 + q.flare, 82.6 + q.drift, t) * (1 - smooth(.78, 1, pull))
            if (pull > .025 && pull < .99) {
                ctx.globalAlpha = .55 * Math.sin(pull * Math.PI) * alpha
                line(ctx, x + (y - holeY) * .21, y - (x - holeX) * .21, x, y, "#ffbf83", 1.6)
                ctx.globalAlpha = 1
            }
            spark(ctx, x, y, 2 + q.flare * 2.5, pull > .42 ? "#ffd4a9" : near ? "#ffd28a" : colors[n % 3], alpha, false)
        }
    }
    ctx.restore()
}
