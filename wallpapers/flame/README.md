# Flame

A demon face in a fire, after the X11 `xflame` screensaver. Two styles, chosen in the wallpaper's settings:

- **Classic flame:** as in xflame, the face is never drawn. It only feeds extra heat into its own shape.
- **Faint demon:** a dim face behind a warmer fire.

The fire runs on the GPU. After editing `contents/shaders/*.frag`, rebuild with
`/usr/lib/qt6/bin/qsb --qt6 -o name.frag.qsb name.frag` and commit both files.

The face is original artwork (polygons in `contents/ui/Face.js`). The idea and the classic colour ramp follow xflame by
Carsten Haitzler, from XScreenSaver.
