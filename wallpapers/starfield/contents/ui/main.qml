import org.kde.plasma.plasmoid
import QtQuick
import "Starfield.js" as Theme

WallpaperItem {
    id: root
    accentColor: "#cfe4ff"
    clip: true

    Rectangle {
        anchors.fill: parent
        color: "#02030a"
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
        // Match Pixel Voyage's animation budget: stop and go dark after 5 minutes
        // rather than burning bright cells onto a static frame (OLED burn-in) or
        // draining the battery.
        readonly property real limit: 300
        visible: elapsed < limit

        // Keep the canvas texture small on large or ultrawide panels; the whole
        // item is scaled back up, invisible at lock-screen viewing distance.
        readonly property real renderScale: Math.min(1, 1280 / Math.max(1, parent.width),
                                                     900 / Math.max(1, parent.height))

        Timer {
            interval: 50
            repeat: true
            running: field.visible && field.elapsed < field.limit
            onRunningChanged: field.lastFrame = 0
            onTriggered: {
                const now = Date.now()
                if (field.lastFrame)
                    field.elapsed += Math.max(0, now - field.lastFrame) / 1000
                field.lastFrame = now
                field.requestPaint()
            }
        }

        onCanvasSizeChanged: requestPaint()
        onPaint: {
            // The chooser renders a small live preview; keep drawing at tiny sizes.
            if (canvasSize.width < 3 || canvasSize.height < 3)
                return
            const ctx = getContext("2d")
            Theme.draw(ctx, canvasSize.width, canvasSize.height, elapsed)
        }
    }
}
