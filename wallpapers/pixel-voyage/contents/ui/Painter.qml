// Draws Scene.js on the GPU. It answers the few canvas calls the scene makes, but
// every shape becomes a scene-graph item that is reused from frame to frame.
import QtQuick
import "Scene.js" as Scene

Item {
    id: painter

    property var fillStyle: "#000000"
    property var strokeStyle: "#000000"
    property real lineWidth: 1
    property real globalAlpha: 1
    property string globalCompositeOperation: "source-over"

    property var slots: []
    property int used: 0
    property var matrix: [1, 0, 0, 1, 0, 0]
    property var stack: []
    property var points: []
    property var curve: null
    property var urls: ({})
    // The lock screen blocks data: addresses, so each small picture is a file in
    // sprites/. Set `record` to an object to collect what the scene asks for.
    property var record: null

    Component {
        id: slot
        Item {
            property alias picture: image
            property var effects: ({})
            property var shown: null
            property string url: ""
            Image {
                id: image
                anchors.fill: parent
                smooth: true
            }
        }
    }
    Component { id: ringEffect; ShaderEffect { anchors.fill: parent
        property color color; property size box; property real thickness; property real half_
        fragmentShader: "../shaders/ring.frag.qsb" } }
    Component { id: addEffect; ShaderEffect { anchors.fill: parent
        property variant source; property real strength
        fragmentShader: "../shaders/add.frag.qsb" } }
    Component { id: beamEffect; ShaderEffect { anchors.fill: parent
        property real nearWidth; property real farWidth; property real strength; property real landed
        fragmentShader: "../shaders/beam.frag.qsb" } }
    Component { id: globeEffect; ShaderEffect { anchors.fill: parent
        property size area; property point centre; property real scale_
        property real earthY; property real radius; property real fade; property real era; property real sun
        property real parted; property real smoke; property real lights; property real spin; property real time
        fragmentShader: "../shaders/globe.frag.qsb" } }
    Component { id: galaxyEffect; ShaderEffect { anchors.fill: parent
        property color tint; property real spin; property real visibility; property real pinch
        property real scatter; property real age; property real seed
        fragmentShader: "../shaders/galaxy.frag.qsb" } }
    Component { id: bangEffect; ShaderEffect { anchors.fill: parent
        property real age; property size area; property point centre
        fragmentShader: "../shaders/bang.frag.qsb" } }
    Component { id: moonEffect; ShaderEffect { anchors.fill: parent
        property real sun
        fragmentShader: "../shaders/moon.frag.qsb" } }
    Component { id: texture; Image { visible: false; mipmap: true } }
    property var textures: ({})

    function textureFor(url) {
        if (!textures[url])
            textures[url] = texture.createObject(painter, { source: url })
        return textures[url]
    }

    // Frame control.
    function begin() {
        used = 0
        matrix = [1, 0, 0, 1, 0, 0]
        stack = []
        globalAlpha = 1
        globalCompositeOperation = "source-over"
    }
    function end() {
        for (let i = used; i < slots.length; i++)
            slots[i].visible = false
    }

    function take(cx, cy, w, h, angle, alpha) {
        if (used === slots.length)
            slots.push(slot.createObject(painter))
        const item = slots[used++]
        item.x = cx - w / 2
        item.y = cy - h / 2
        item.width = w
        item.height = h
        item.rotation = angle * 180 / Math.PI
        item.opacity = Math.max(0, Math.min(1, alpha))
        item.visible = true
        return item
    }
    function show(item, kind) {
        if (item.shown === kind)
            return item.effects[kind]
        item.picture.visible = kind === "image"
        for (const name in item.effects)
            item.effects[name].visible = false
        item.shown = kind
        if (kind === "image")
            return null
        if (!item.effects[kind]) {
            const type = { ring: ringEffect, add: addEffect, beam: beamEffect, globe: globeEffect, galaxy: galaxyEffect, bang: bangEffect, moon: moonEffect }[kind]
            item.effects[kind] = type.createObject(item)
        }
        item.effects[kind].visible = true
        return item.effects[kind]
    }
    function sprite(url, cx, cy, w, h, angle, alpha) {
        const item = take(cx, cy, w, h, angle, alpha)
        show(item, "image")
        if (item.url !== url) {
            item.url = url
            item.picture.source = url
        }
    }

    // Colours and the small images that stand for them.
    property var colours: ({})
    function parse(colour) {
        return colours[colour] || (colours[colour] = split(colour))
    }
    function split(colour) {
        if (colour.charAt(0) === "#")
            return [colour, 1]
        const n = colour.slice(colour.indexOf("(") + 1, -1).split(",").map(Number)
        const hex = "#" + ((1 << 24) + (n[0] << 16) + (n[1] << 8) + n[2]).toString(16).slice(1)
        return [hex, n.length > 3 ? n[3] : 1]
    }
    function svg(width, height, body) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' + body + '</svg>'
    }
    function asset(name, make) {
        if (record && !record[name])
            record[name] = make()
        return urls[name] || (urls[name] = Qt.resolvedUrl("sprites/" + name + ".svg").toString())
    }
    function shape(kind, hex) {
        return asset(kind + "-" + hex.slice(1), function() {
            const body = {
                rect: '<rect width="4" height="4" fill="' + hex + '"/>',
                disc: '<circle cx="32" cy="32" r="31" fill="' + hex + '"/>',
                star: '<path d="M32 0 42 24 64 32 42 40 32 64 22 40 0 32 22 24Z" fill="' + hex + '"/>'
            }[kind]
            return svg(kind === "rect" ? 4 : 64, kind === "rect" ? 4 : 64, body)
        })
    }
    function gradientUrl(gradient) {
        const key = (gradient.radial ? "r" : "l") + gradient.stops.join(";")
        let hash = 0
        for (let i = 0; i < key.length; i++)
            hash = (hash * 31 + key.charCodeAt(i)) >>> 0
        return asset((gradient.radial ? "radial-" : "linear-") + hash.toString(16), function() {
            let stops = ""
            for (const stop of gradient.stops) {
                const c = parse(stop[1])
                stops += '<stop offset="' + stop[0] + '" stop-color="' + c[0] + '" stop-opacity="' + c[1] + '"/>'
            }
            return gradient.radial
                ? svg(256, 256, '<defs><radialGradient id="g" cx="128" cy="128" r="128" gradientUnits="userSpaceOnUse">'
                      + stops + '</radialGradient></defs><circle cx="128" cy="128" r="128" fill="url(#g)"/>')
                : svg(128, 4, '<defs><linearGradient id="g" x1="0" y1="0" x2="128" y2="0" gradientUnits="userSpaceOnUse">'
                      + stops + '</linearGradient></defs><rect width="128" height="4" fill="url(#g)"/>')
        })
    }
    function gradient(radial) {
        const g = { radial: radial, stops: [] }
        g.addColorStop = function(at, colour) { g.stops.push([at, colour]) }
        return g
    }
    function createRadialGradient(x0, y0, r0, x, y, r) {
        const g = gradient(true)
        g.x = x
        g.y = y
        g.r = r
        return g
    }
    function createLinearGradient() {
        return gradient(false)
    }

    // Transforms.
    function save() {
        stack.push([matrix.slice(), globalAlpha, globalCompositeOperation])
    }
    function restore() {
        const s = stack.pop()
        matrix = s[0]
        globalAlpha = s[1]
        globalCompositeOperation = s[2]
    }
    function translate(x, y) {
        const m = matrix
        matrix = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]
    }
    function rotate(angle) {
        const m = matrix, c = Math.cos(angle), s = Math.sin(angle)
        matrix = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]
    }
    function scale(x, y) {
        const m = matrix
        matrix = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]
    }
    function at(x, y) {
        const m = matrix
        return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
    }
    function scaleX() { return Math.hypot(matrix[0], matrix[1]) }
    function scaleY() { return Math.hypot(matrix[2], matrix[3]) }
    function angle() { return Math.atan2(matrix[1], matrix[0]) }

    // Shapes.
    function box(url, x, y, w, h, alpha) {
        const c = at(x + w / 2, y + h / 2)
        sprite(url, c[0], c[1], w * scaleX(), h * scaleY(), angle(), alpha)
    }
    function fillRect(x, y, w, h) {
        if (typeof fillStyle !== "string") {
            box(gradientUrl(fillStyle), fillStyle.x - fillStyle.r, fillStyle.y - fillStyle.r,
                fillStyle.r * 2, fillStyle.r * 2, globalAlpha)
            return
        }
        const c = parse(fillStyle)
        box(shape("rect", c[0]), x, y, w, h, globalAlpha * c[1])
    }
    function star(x, y, size, colour) {
        box(shape("star", colour), x - size, y - size, size * 2, size * 2, globalAlpha)
    }
    function moonBall(x, y, r, sun, fade) {
        const c = at(x, y)
        const item = take(c[0], c[1], r * 2 * scaleX(), r * 2 * scaleY(), 0, fade)
        show(item, "moon").sun = sun
    }
    function drawImage(url, x, y, w, h) {
        if (globalCompositeOperation !== "lighter") {
            box(url, x, y, w, h, globalAlpha)
            return
        }
        const c = at(x + w / 2, y + h / 2)
        const item = take(c[0], c[1], w * scaleX(), h * scaleY(), angle(), 1)
        const effect = show(item, "add")
        effect.source = textureFor(url)
        effect.strength = globalAlpha
    }
    function segment(a, b, style, width, alpha) {
        const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
        if (length < 0.05)
            return
        let url, factor = 1
        if (typeof style === "string") {
            const c = parse(style)
            url = shape("rect", c[0])
            factor = c[1]
        } else {
            url = gradientUrl(style)
        }
        sprite(url, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, length, width, Math.atan2(dy, dx), alpha * factor)
    }
    function beginPath() {
        points = []
        curve = null
    }
    function moveTo(x, y) { points.push([at(x, y), false]) }
    function lineTo(x, y) { points.push([at(x, y), true]) }
    function arc(x, y, radius, start, end) {
        curve = { centre: at(x, y), w: radius * scaleX(), h: radius * scaleY(), angle: angle(),
                  start: start, end: end }
    }
    function stroke() {
        const width = lineWidth * (scaleX() + scaleY()) / 2
        if (curve) {
            const c = parse(strokeStyle)
            const w = curve.w * 2 + width, h = curve.h * 2 + width
            const item = take(curve.centre[0], curve.centre[1], w, h, curve.angle, globalAlpha * c[1])
            const ring = show(item, "ring")
            ring.color = c[0]
            ring.box = Qt.size(w, h)
            ring.thickness = width
            // Scene.js only draws whole rings, and the far or near half of an orbit.
            ring.half_ = curve.end - curve.start > 4 ? 0 : curve.start > 1 ? -1 : 1
            return
        }
        for (let i = 1; i < points.length; i++)
            if (points[i][1])
                segment(points[i - 1][0], points[i][0], strokeStyle, width, globalAlpha)
    }
    function fill() {
        const c = parse(fillStyle)
        sprite(shape("disc", c[0]), curve.centre[0], curve.centre[1], curve.w * 2, curve.h * 2, curve.angle,
               globalAlpha * c[1])
    }
    // A soft beam of light from `from`, `nearWidth` wide each side, to `to`.
    function beam(fromX, fromY, toX, toY, nearWidth, farWidth, landed, strength) {
        const a = at(fromX, fromY), b = at(toX, toY)
        const near = nearWidth * scaleX(), far = farWidth * scaleX()
        const item = take((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]),
                          Math.max(near, far) * 2, Math.atan2(b[1] - a[1], b[0] - a[0]), 1)
        const effect = show(item, "beam")
        effect.nearWidth = near / Math.max(near, far)
        effect.farWidth = far / Math.max(near, far)
        effect.landed = landed
        effect.strength = strength
    }
    // A spiral galaxy of the given radius, tilted, with its burst.
    function galaxy(x, y, radius, tilt, spin, visibility, pinch, scatter, age, tint, lane) {
        const c = at(x, y)
        const item = take(c[0], c[1], radius * 5.8 * scaleX(), radius * 5.8 * scaleY(), angle() + tilt, 1)
        const effect = show(item, "galaxy")
        effect.tint = tint
        effect.spin = spin
        effect.visibility = visibility
        effect.pinch = pinch
        effect.scatter = scatter
        effect.age = age
        effect.seed = lane * 7 + 1
    }
    // The Big Bang, over the whole screen, from where the scene's origin is.
    function bang(age) {
        const effect = show(take(width / 2, height / 2, width, height, 0, 1), "bang")
        effect.age = age
        effect.area = Qt.size(width, height)
        effect.centre = Qt.point(matrix[4], matrix[5])
    }
    // The home world at a point in its history. `ages` holds the shader's era, parted,
    // smoke, lights, sun, spin and time.
    function globe(earthY, radius, fade, ages) {
        const effect = show(take(width / 2, height / 2, width, height, 0, 1), "globe")
        effect.area = Qt.size(width, height)
        effect.centre = Qt.point(matrix[4], matrix[5])
        effect.scale_ = scaleX()
        effect.earthY = earthY
        effect.radius = radius
        effect.fade = fade
        for (const name in ages)
            effect[name] = ages[name]
    }
}
