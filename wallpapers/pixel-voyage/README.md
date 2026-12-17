# Pixel Voyage

A 96-second cinematic lock-screen animation for KDE Plasma 6. A word forms a constellation and fires a synchronized barrage across Earth. The etched planet fractures, and a black hole swallows the reformed letters. Meteor showers and galaxy bursts follow the nebula. The word then becomes a retro-futuristic starship, jumps to warp, and settles beside a ringed planet and distant galaxies.

Set the word in the wallpaper's settings (**Word**, up to 24 letters, digits, spaces and `: - . / ' ! ?`). Leave it empty to show your OS name and the current time, refreshed at the start of each loop.

## Classic screensaver themes

Five companion lock-screen wallpapers live beside Pixel Voyage in `wallpapers/`, each a separate selectable wallpaper in **Screen Locking → Appearance** with its own live preview:

- **Matrix Rain** — falling glyph columns with bright leading heads and colour accents.
- **Starfield Warp** — classic 3D stars flying toward the viewer as light streaks.
- **Flame** — the old X11 flame, modernised, with wind drift and rising embers.
- **Game of Life** — Conway's cells recoloured by neighbourhood density, auto-reseeded.
- **Plasma** — the classic sine plasma field mapped through a smooth palette.

They are drawn procedurally (no bitmaps) and animate continuously, so they are lighter than Pixel Voyage.

Install for your user from the repository root.

```sh
kpackagetool6 --type Plasma/Wallpaper --install ./wallpapers/pixel-voyage
```

For an existing installation, use `--upgrade` in place of `--install`. In System Settings, search for **Screen Locking**, open **Appearance**, and select **Pixel Voyage** as the lock-screen wallpaper.

The Earth, black hole, nebula, starship, and destination artwork were generated with OpenAI ImageGen. Qt Quick Canvas renders the camera motion, beams, debris, galaxy bursts, warp effect, and lettering. After five minutes of animation, the wallpaper holds the destination view.

Created by ebott9066; the word layout and settings were added later.
