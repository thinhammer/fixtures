# Pixel Voyage

A 92-second story of a universe, for the KDE Plasma 6 lock screen, with no words in it:

1. A point of light bursts into the Big Bang.
2. Galaxies form, and die in supernovae.
3. A world is born molten. Seas fill, and its one great continent breaks apart. Smoke rises, then the sun slowly sets on its city lights, and satellites circle it.
4. The lights leave it and become a fleet of five ships, which jump to warp one at a time and arrive at a new world.
5. A black hole takes everything, down to a point of light, and it begins again.

Settings: **Scene** repeats a single chapter and **Ships** picks the rounded or angular fleet.

Plasma turns a locked screen off sooner than the story ends by default; raise the locked-screen timeout in **System Settings → Power Management** to see all of it.

## Classic screensaver themes

Five companion lock-screen wallpapers live beside Pixel Voyage in `wallpapers/`, each a separate selectable wallpaper in **Screen Locking → Appearance** with its own live preview:

- **Matrix Rain** — falling glyph columns with bright leading heads and colour accents.
- **Starfield Warp** — classic 3D stars flying toward the viewer as light streaks.
- **Flame** — the old X11 flame, modernised, with wind drift and rising embers.
- **Game of Life** — Conway's cells recoloured by neighbourhood density, auto-reseeded.
- **Plasma** — the classic sine plasma field mapped through a smooth palette.

They are GPU shaders and animate for five minutes.

Install for your user from the repository root.

```sh
kpackagetool6 --type Plasma/Wallpaper --install ./wallpapers/pixel-voyage
```

For an existing installation, use `--upgrade` in place of `--install`. In System Settings, search for **Screen Locking**, open **Appearance**, and select **Pixel Voyage** as the lock-screen wallpaper.

The black hole and nebula artwork were generated with OpenAI ImageGen. Both planets are invented, drawn by shaders. The ships are original models in `scripts/ships/ship.frag`; `scripts/ships/render.sh` renders them to `Fleet0.png` and `Fleet1.png` and writes `Fleet.js`. `Scene.js` choreographs the scenes and `Painter.qml` draws them as GPU items and shaders. The small shapes are files in `contents/ui/sprites/` (the lock screen blocks inline images); run `scripts/wallpaper-sprites.sh` after changing a colour. After editing a shader, rebuild it with `qsb --qt6 -o name.frag.qsb name.frag`. After five minutes of animation, the wallpaper holds the destination view.

Created by ebott9066; the word layout and settings were added later.
