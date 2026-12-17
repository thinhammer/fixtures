// Loads every settings page the way Plasma's wallpaper dialogs do. A page that
// fails to load here shows up as a blank page in System Settings.
import QtQuick
import QtTest

Item {
    id: host
    width: 700
    height: 500

    TestCase {
        name: "ConfigPages"
        when: windowShown

        function test_pages_load_data() {
            return ["deep-dive", "flame", "lava-lamp", "life", "matrix-rain", "plasma", "starfield", "pixel-voyage"]
                .map(name => ({ tag: name }))
        }

        function test_pages_load(row) {
            // i18n() only exists inside Plasma; every other warning is a bug.
            failOnWarning(/config\.qml(?!.*i18n)/)
            const component = Qt.createComponent(
                "../../wallpapers/" + row.tag + "/contents/ui/config.qml")
            compare(component.status, Component.Ready, component.errorString())
            const page = component.createObject(host, {
                configDialog: host,
                wallpaperConfiguration: {}
            })
            verify(page !== null)
            page.destroy()
        }
    }
}
