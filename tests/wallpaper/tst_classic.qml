// Contract tests for the classic screensaver themes: every theme draws on every
// screen size and never passes a non-finite number to the canvas.
import QtQuick
import QtTest
import "../../wallpapers/pixel-voyage/contents/ui/Matrix.js" as Matrix
import "../../wallpapers/pixel-voyage/contents/ui/Starfield.js" as Starfield
import "../../wallpapers/pixel-voyage/contents/ui/Flame.js" as Flame
import "../../wallpapers/pixel-voyage/contents/ui/Life.js" as Life
import "../../wallpapers/pixel-voyage/contents/ui/Plasma.js" as Plasma

TestCase {
    name: "ClassicThemes"

    readonly property var themes: [
        { id: "matrix", draw: Matrix.draw },
        { id: "starfield", draw: Starfield.draw },
        { id: "flame", draw: Flame.draw },
        { id: "life", draw: Life.draw },
        { id: "plasma", draw: Plasma.draw }
    ]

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

    function runTheme(theme, width, height) {
        var stats = { calls: 0, bad: 0 }
        var ctx = mockContext(stats)
        for (var t = 0; t < 30; t += 0.3)
            theme.draw(ctx, width, height, t)
        return stats
    }

    function test_every_theme_draws() {
        for (var i = 0; i < themes.length; i++) {
            var stats = runTheme(themes[i], 1920, 1080)
            verify(stats.calls > 200, themes[i].id + " drew too little")
            compare(stats.bad, 0, themes[i].id + " produced non-finite values")
        }
    }

    function test_small_and_portrait_screens() {
        for (var i = 0; i < themes.length; i++) {
            compare(runTheme(themes[i], 800, 1280).bad, 0, themes[i].id + " portrait")
            compare(runTheme(themes[i], 1366, 768).bad, 0, themes[i].id + " wide")
            var tiny = runTheme(themes[i], 64, 48)
            compare(tiny.bad, 0, themes[i].id + " tiny")
        }
    }
}