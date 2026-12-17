// Real pixels from the GPU flame. Software rendering cannot run shaders, so this
// skips there: look for "SKIP" in the output before trusting a pass.
import QtQuick
import QtTest
import "../../wallpapers/flame/contents/ui"
import "../../wallpapers/plasma/contents/ui"
import "../../wallpapers/starfield/contents/ui"
import "../../wallpapers/matrix-rain/contents/ui"
import "../../wallpapers/life/contents/ui"
import "../../wallpapers/pixel-voyage/contents/ui"
import "../../wallpapers/deep-dive/contents/ui"
import "../../wallpapers/lava-lamp/contents/ui"

Item {
    width: 640
    height: 400

    FlameView {
        id: flame
        anchors.fill: parent
    }

    Component { id: plasma; PlasmaView {} }
    Component { id: starfield; StarfieldView {} }
    Component { id: matrix; MatrixView {} }
    Component { id: life; LifeView {} }
    Component { id: warp; WarpScene {} }
    Component { id: dive; DeepDiveView {} }
    Component { id: lava; LavaView {} }
    Component { id: voyage; VoyageView { duration: 0.0001 } }

    TestCase {
        name: "ShaderRender"
        when: windowShown

        function average(image, x, y, w, h) {
            let sum = 0, count = 0
            for (let j = y; j < y + h; j += 4) {
                for (let i = x; i < x + w; i += 4) {
                    sum += image.red(i, j)
                    count++
                }
            }
            return sum / count
        }

        function initTestCase() {
            if (GraphicsInfo.api === GraphicsInfo.Software)
                skip("shaders need a GPU or OpenGL")
        }

        function test_styles_burn_and_move_data() {
            return [{ tag: "classic", style: 0 }, { tag: "demon", style: 1 }]
        }

        function test_styles_burn_and_move(row) {
            flame.style = row.style
            wait(3000)
            const first = grabImage(flame)
            wait(500)
            const second = grabImage(flame)
            verify(average(second, 0, second.height * 0.9, second.width, second.height * 0.1) > 40, "no fire at the floor")
            verify(average(second, 0, 0, second.width * 0.15, second.height * 0.15) < 40, "fire fills the screen")
            verify(!first.equals(second), "fire is not moving")
        }

        // How many sampled points differ from black, and between two frames.
        function compareFrames(a, b) {
            let lit = 0, moved = 0
            for (let y = 2; y < a.height; y += 5) {
                for (let x = 2; x < a.width; x += 5) {
                    if (b.red(x, y) + b.green(x, y) + b.blue(x, y) > 90)
                        lit++
                    if (a.pixel(x, y) !== b.pixel(x, y))
                        moved++
                }
            }
            return { lit: lit, moved: moved }
        }

        function test_themes_draw_and_move_data() {
            return [{ tag: "plasma", view: plasma }, { tag: "starfield", view: starfield },
                    { tag: "matrix-rain", view: matrix }, { tag: "life", view: life }]
        }

        function test_themes_draw_and_move(row) {
            failOnWarning(/View\.qml/)
            const item = createTemporaryObject(row.view, parent, { width: 640, height: 400, z: 1 })
            wait(1500)
            const first = grabImage(item)
            wait(600)
            const result = compareFrames(first, grabImage(item))
            verify(result.lit > 50, "screen is blank: " + result.lit)
            verify(result.moved > 50, "nothing moves: " + result.moved)
        }

        function test_jump_ends_at_a_planet() {
            const item = createTemporaryObject(warp, parent, { width: 640, height: 400, z: 1, time: 72.4 })
            wait(400)
            const inWarp = grabImage(item)
            item.time = 83
            wait(200)
            const arrived = grabImage(item)
            verify(inWarp.blue(20, 380) > 40, "no warp tunnel")
            verify(arrived.blue(20, 20) < 40, "still in warp on arrival")
            verify(arrived.blue(320, 200) > 40, "no planet")
            item.time = 50
            compare(item.visible, false)
        }

        function test_voyage_repeats_only_the_chosen_scene() {
            failOnWarning(/(VoyageView|Painter)\.qml|Scene\.js/)
            const item = createTemporaryObject(voyage, parent, { width: 640, height: 400, z: 1 })
            item.duration = 100000
            for (let chapter = 0; chapter < item.chapters.length; chapter++) {
                item.chapter = chapter
                const span = item.chapters[chapter]
                for (let t = 0; t < 200; t += 3.7) {
                    item.elapsed = t
                    item.render()
                    verify(item.phase >= span[0] && item.phase <= span[1], "chapter " + chapter + " at " + item.phase)
                }
            }
        }

        function test_voyage_draws_the_home_world() {
            const item = createTemporaryObject(voyage, parent, { width: 640, height: 400, z: 1 })
            item.duration = 100000
            item.elapsed = 42
            item.render()
            wait(600)
            const image = grabImage(item)
            let blue = 0
            for (let y = 200; y < 390; y += 5)
                for (let x = 240; x < 400; x += 5)
                    if (image.blue(x, y) > 60)
                        blue++
            verify(blue > 40, "no planet: " + blue)
        }

        // The lock screen blocks data: addresses, so every small picture has to be a shipped file.
        function test_every_sprite_is_shipped() {
            const item = createTemporaryObject(voyage, parent, { width: 640, height: 400, z: 1 })
            item.duration = 100000
            item.painter.record = {}
            for (let t = 0; t < 288; t += 0.1) {
                item.elapsed = t
                item.render()
            }
            const names = Object.keys(item.painter.record)
            verify(names.length > 10, "nothing was drawn")
            for (const name of names) {
                const request = new XMLHttpRequest()
                request.open("GET", Qt.resolvedUrl("../../wallpapers/pixel-voyage/contents/ui/sprites/" + name + ".svg"), false)
                request.send()
                compare(request.responseText, item.painter.record[name], name + " (run scripts/wallpaper-sprites.sh)")
                verify(item.painter.urls[name].indexOf("data:") !== 0)
            }
        }

        // The dive must end where it began, or the loop jumps.
        function test_dive_loops_back_to_the_sunset() {
            failOnWarning(/(DeepDiveView|Swimmer)\.qml/)
            const item = createTemporaryObject(dive, parent, { width: 640, height: 400, z: 1 })
            item.limit = 100000
            item.elapsed = 0
            wait(500)
            const start = grabImage(item)
            item.elapsed = 89.95
            wait(300)
            const end = grabImage(item)
            for (const at of [[60, 60], [320, 150], [500, 300], [100, 370]])
                verify(Math.abs(start.red(at[0], at[1]) - end.red(at[0], at[1])) < 30
                       && Math.abs(start.blue(at[0], at[1]) - end.blue(at[0], at[1])) < 30, "jump at " + at)
            item.elapsed = 30
            wait(400)
            const reef = grabImage(item)
            verify(reef.blue(320, 40) > reef.red(320, 40), "no water at the reef")
        }

        // Separate pieces of wax with dark liquid between them, not one mass.
        function test_lava_lamp_has_liquid_between_the_wax() {
            const item = createTemporaryObject(lava, parent, { width: 640, height: 400, z: 1 })
            wait(400)
            const image = grabImage(item)
            let changes = 0, liquid = 0
            for (const y of [100, 200, 300]) {
                let last = false
                for (let x = 0; x < 640; x += 4) {
                    const isWax = image.red(x, y) > 90
                    if (!isWax) liquid++
                    if (x && isWax !== last) changes++
                    last = isWax
                }
            }
            // Mostly liquid, with several separate pieces in it.
            verify(liquid > 240, "liquid " + liquid)
            verify(changes >= 8, "changes " + changes)
        }

        function test_stops_when_the_time_is_up() {
            flame.limit = 0
            compare(flame.running, false)
            flame.limit = 300
        }
    }
}
