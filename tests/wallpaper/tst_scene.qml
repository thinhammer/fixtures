// Contract tests for wallpapers/pixel-voyage/contents/ui/Scene.js: every phase of the story draws.
import QtQuick
import QtTest
import "../../wallpapers/pixel-voyage/contents/ui/Scene.js" as Scene

TestCase {
    name: "Scene"
    readonly property var plates: ({ earth: "", hole: "", nebula: "", starship: "", destination: "" })

    // A 2D context that accepts every call and counts non-finite numbers passed to it.
    function mockContext(stats) {
        var gradient = { addColorStop: function() {} }
        return new Proxy({}, {
            get: function(target, name) {
                if (name in target)
                    return target[name]
                return function() {
                    stats.calls++
                    for (var i = 0; i < arguments.length; i++)
                        if (typeof arguments[i] === "number" && !isFinite(arguments[i]))
                            stats.bad++
                    return gradient
                }
            },
            set: function(target, name, value) {
                if (typeof value === "number" && !isFinite(value))
                    stats.bad++
                target[name] = value
                return true
            }
        })
    }

    function drawAll(width, height) {
        var stats = { calls: 0, bad: 0 }
        var ctx = mockContext(stats)
        for (var t = 0; t < Scene.cycleLength; t += 0.5)
            Scene.draw(ctx, width, height, t, 1, plates)
        Scene.draw(ctx, width, height, Scene.restPhase, 3, plates)
        return stats
    }

    function test_api_is_kept() {
        compare(typeof Scene.draw, "function")
        compare(Scene.cycleLength, 92)
        compare(Scene.restPhase, 78)
    }
    function test_every_phase_draws_on_any_screen() {
        var screens = [[1920, 1080], [800, 1280], [1366, 768]]
        for (var i = 0; i < screens.length; i++) {
            var stats = drawAll(screens[i][0], screens[i][1])
            verify(stats.calls > 1000, "too few draw calls")
            compare(stats.bad, 0, "non-finite drawing values on " + screens[i])
        }
    }
}
