# Pixel Voyage

A lock-screen screensaver for KDE Plasma 6 with a **theme picker**. Choose one:

- **Space — Pixel Voyage** (default): a 96-second animation. A word forms a constellation and fires a synchronized barrage across Earth. The etched planet fractures, and a black hole swallows the reformed letters. Meteor showers and galaxy bursts follow the nebula. The word then becomes a retro-futuristic starship, jumps to warp, and settles beside a ringed planet and distant galaxies.
- **Matrix rain**: falling glyph columns with bright leading heads and colour accents.
- **Starfield warp**: classic 3D stars flying toward the viewer as light streaks, with depth fog and occasional warp surges.
- **Flame**: the old X11 flame, modernised — a heat field that diffuses upward through a smooth fire palette, with wind drift and rising embers.
- **Game of Life**: Conway's cells, recoloured by neighbourhood density, reseeded when the world goes sparse.
- **Plasma**: the classic sine plasma field, mapped through a smooth palette.

The five classic themes are drawn procedurally (no bitmaps), so they use less memory than the Space theme and animate continuously.

In the wallpaper's settings, pick the **Theme**. For the Space theme, set the **Word** (up to 24 letters, digits, spaces and `: - . / ' ! ?`); leave it empty to show your OS name and the current time, refreshed at the start of each loop.

Install for your user from the repository root.

```sh
kpackagetool6 --type Plasma/Wallpaper --install ./wallpapers/pixel-voyage
```

For an existing installation, use `--upgrade` in place of `--install`. In System Settings, search for **Screen Locking**, open **Appearance**, and select **Pixel Voyage** as the lock-screen wallpaper.

The Earth, black hole, nebula, starship, and destination artwork were generated with OpenAI ImageGen. Qt Quick Canvas renders the camera motion, beams, debris, galaxy bursts, warp effect, and lettering. After five minutes of animation, the wallpaper holds the destination view.

Created by ebott9066; the word layout and settings were added later.
