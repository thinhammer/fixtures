import QtQuick
import QtTest
import "../../wallpapers/flame/contents/ui/Flame.js" as Flame
import "../../wallpapers/life/contents/ui/Life.js" as Life
import "../../wallpapers/matrix-rain/contents/ui/Matrix.js" as Matrix

TestCase {
    name: "Verify"

    // Records fillRect coverage so we can measure what actually fills the screen.
    function recordingContext(w, h, stats) {
        var gradient = { addColorStop: function() {} }
        return new Proxy({}, {
            get: function(target, name) {
                if (name in target) return target[name]
                if (name === "fillRect") return function(x, y, rw, rh) {
                    stats.rects.push([x, y, rw, rh, stats.fillStyle])
                    return undefined
                }
                return function() { return gradient }
            },
            set: function(target, name, value) { target[name] = value; return true }
        })
    }

    function bandCoverage(rects, w, h, y0, y1) {
        var area = 0
        for (const r of rects) {
            const ry = r[1]
            if (r[2] >= w || r[3] >= h) continue  // skip full-canvas background/vignette fills
            if (ry >= y0 && ry < y1) area += r[2] * r[3]
        }
        return area / ((y1 - y0) * w)
    }

    // Flame: fire must stay in the lower band; the upper area must stay clear.
    function test_flame_fire_stays_low() {
        const w = 1280, h = 720
        const stats = { rects: [], fillStyle: "" }
        const ctx = recordingContext(w, h, stats)
        for (let t = 0; t < 6; t += 0.12)
            Flame.draw(ctx, w, h, t)
        const upper = bandCoverage(stats.rects, w, h, 0, h * 0.5)
        const lower = bandCoverage(stats.rects, w, h, h * 0.5, h)
        console.log("flame upper-fill=" + upper.toFixed(3) + " lower-fill=" + lower.toFixed(3))
        verify(lower > 0.4, "flame should fill the lower band (got " + lower + ")")
        verify(upper < 0.15, "flame must NOT fill the upper band / hide the face (got " + upper + ")")
    }

    // Flame state keyed by size: two screens must not rebuild each other.
    function test_flame_multisize_state_stable() {
        const stats = { rects: [], fillStyle: "" }
        const ctx = recordingContext(1280, 720, stats)
        Flame.draw(ctx, 1280, 720, 1)
        const s1 = Flame.states["1280x720"]
        Flame.draw(ctx, 800, 1280, 2)
        Flame.draw(ctx, 1280, 720, 3)
        verify(Flame.states["1280x720"] === s1, "1280x720 state was rebuilt on alternate size")
        verify(Object.keys(Flame.states).length === 2, "expected 2 size states, got " + Object.keys(Flame.states).length)
    }

    // Life must keep moving and stay above the burn-in-safe density floor.
    function test_life_keeps_moving() {
        const w = 640, h = 360
        let prevHash = ""
        let changed = 0
        let minDensity = 1
        let maxDensity = 0
        const cells = Math.floor(w / 12) * Math.floor(h / 12)
        for (let g = 0; g < 70; g++) {
            const stats = { rects: [], fillStyle: "" }
            const ctx = recordingContext(w, h, stats)
            Life.draw(ctx, w, h, g * 0.13)
            let live = 0
            let hash = 0
            for (const r of stats.rects) {
                if (r[2] === 10) { // the inner cell rect (cell-2)
                    live++
                    hash = (hash * 31 + r[0] * 7 + r[1]) | 0
                }
            }
            const density = live / cells
            if (density < minDensity) minDensity = density
            if (density > maxDensity) maxDensity = density
            if (hash !== prevHash) changed++
            prevHash = hash
        }
        console.log("life density min=" + minDensity.toFixed(3) + " max=" + maxDensity.toFixed(3) +
                    " changed=" + changed + "/70")
        verify(changed > 60, "life froze (only " + changed + "/70 generations changed)")
        verify(minDensity > 0.02, "life density dropped toward a static sparse board (" + minDensity + ")")
        verify(maxDensity < 0.35, "life density ran away (" + maxDensity + ")")
    }

    // Matrix multi-size: column state per size, stable identity.
    function test_matrix_multisize_state_stable() {
        const stats = { rects: [], fillStyle: "" }
        const ctx = recordingContext(1280, 720, stats)
        Matrix.draw(ctx, 1280, 720, 1)
        const s1 = Matrix.states["1280x720"]
        Matrix.draw(ctx, 1024, 768, 2)
        Matrix.draw(ctx, 1280, 720, 3)
        verify(Matrix.states["1280x720"] === s1, "matrix 1280x720 state rebuilt on alternate size")
    }
}
