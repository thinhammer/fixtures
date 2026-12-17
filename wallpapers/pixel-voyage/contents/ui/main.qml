import QtQuick
import org.kde.plasma.plasmoid
import org.kde.plasma.plasma5support as P5Support
import "Scene.js" as Scene
import "WordSource.js" as Source
import "Matrix.js" as Matrix
import "Starfield.js" as Starfield
import "Flame.js" as Flame
import "Life.js" as Life
import "Plasma.js" as Plasma

WallpaperItem {
    id: root
    accentColor: "#9eb8ff"
    clip: true

    readonly property string mode: root.configuration.Mode || "space"
    readonly property bool isSpace: mode === "space"

    property string osName: ""
    property bool wordDirty: true

    onOsNameChanged: {
        wordDirty = true
        field.requestPaint()
    }

    Connections {
        target: root.configuration

        function onWordChanged() {
            root.wordDirty = true
            field.requestPaint()
        }

        function onModeChanged() {
            field.ensurePlates()
            field.lastFrame = 0
            field.requestPaint()
        }
    }

    P5Support.DataSource {
        id: osRelease
        engine: "executable"
        connectedSources: ["sh -c '. /etc/os-release 2>/dev/null; printf %s \"$NAME\"'"]

        onNewData: (source, data) => {
            root.osName = (data["stdout"] || "").trim()
            disconnectSource(source)
        }
    }

    function refreshWord() {
        Scene.setWord(Source.wordFor(root.configuration.Word, root.osName, new Date(), Qt.locale().timeFormat(Locale.ShortFormat)))
        root.wordDirty = false
    }

    Rectangle {
        anchors.fill: parent
        color: "#010205"
    }

    Canvas {
        id: field
        anchors.top: parent.top
        anchors.left: parent.left
        width: Math.ceil(parent.width * renderScale)
        height: Math.ceil(parent.height * renderScale)
        transformOrigin: Item.TopLeft
        scale: 1 / renderScale
        property real elapsed: 0
        property double lastFrame: 0
        property int wordCycle: -1
        property bool platesLoaded: false
        readonly property var plates: ({
            earth: Qt.resolvedUrl("EarthOrbit.jpg").toString(),
            hole: Qt.resolvedUrl("BlackHole.jpg").toString(),
            nebula: Qt.resolvedUrl("Nebula.png").toString(),
            starship: Qt.resolvedUrl("Starship.png").toString(),
            destination: Qt.resolvedUrl("DestinationGalaxy.jpg").toString()
        })
        readonly property real duration: 300

        // Render fewer pixels on large monitors, then scale the whole painted item.
        // Ceilings stay well below native so the canvas texture stays small on
        // ultrawide panels; the whole item is scaled back up, so this is invisible
        // at lock-screen viewing distance.
        readonly property real renderScale: root.isSpace
            ? Math.min(1, 1536 / Math.max(1, parent.width), 1000 / Math.max(1, parent.height))
            : Math.min(1, 1280 / Math.max(1, parent.width), 900 / Math.max(1, parent.height))

        function ensurePlates() {
            if (root.isSpace && !platesLoaded && available) {
                for (const name in plates)
                    loadImage(plates[name])
                platesLoaded = true
            }
        }

        Timer {
            interval: 33
            repeat: true
            // Classic themes animate forever; Space rests after its budget.
            running: field.visible && (root.isSpace ? field.elapsed < field.duration : true)
            onRunningChanged: field.lastFrame = 0
            onTriggered: {
                const now = Date.now()
                if (field.lastFrame)
                    field.elapsed = field.elapsed + Math.max(0, now - field.lastFrame) / 1000
                field.lastFrame = now
                field.requestPaint()
            }
        }

        onCanvasSizeChanged: requestPaint()
        onAvailableChanged: {
            ensurePlates()
            requestPaint()
        }
        onImageLoaded: requestPaint()

        onPaint: {
            // The chooser renders a small live preview; keep drawing at tiny sizes
            // instead of blanking.
            if (canvasSize.width < 3 || canvasSize.height < 3)
                return
            const ctx = getContext("2d")
            if (root.isSpace) {
                const cycle = Math.floor(elapsed / Scene.cycleLength)
                if (root.wordDirty || cycle !== wordCycle) {
                    root.refreshWord()
                    wordCycle = cycle
                }
                // The very first frame (what the preview thumbnail captures) shows the
                // constellation + Earth phase rather than the empty opening black frame.
                const phase = elapsed < 0.5
                    ? 24
                    : elapsed >= duration ? Scene.restPhase : elapsed % Scene.cycleLength
                Scene.draw(ctx, canvasSize.width, canvasSize.height, phase, cycle, {
                    earth: isImageLoaded(plates.earth) ? plates.earth : "",
                    hole: isImageLoaded(plates.hole) ? plates.hole : "",
                    nebula: isImageLoaded(plates.nebula) ? plates.nebula : "",
                    starship: isImageLoaded(plates.starship) ? plates.starship : "",
                    destination: isImageLoaded(plates.destination) ? plates.destination : ""
                })
                return
            }
            switch (root.mode) {
                case "matrix":
                    Matrix.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
                    break
                case "starfield":
                    Starfield.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
                    break
                case "flame":
                    Flame.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
                    break
                case "life":
                    Life.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
                    break
                default:
                    Plasma.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
                    break
            }
        }
    }
}