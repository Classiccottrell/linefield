# Linefield · Field studies

[Open the gallery](https://classiccottrell.github.io/linefield/). Use the arrows beside the featured drawing to move between the six studies. A collection filter narrows the comparison to a pair.

![Six new drawings arranged by collection](studies.png)

## What to try

| Editor | Adjust | Watch |
| --- | --- | --- |
| [Lantern Bell](https://classiccottrell.github.io/linefield/pieces/lantern-bell/) | Contraction and Undertow | The rim contracts before the movement reaches the lower folds. |
| [Manta Crossing](https://classiccottrell.github.io/linefield/pieces/manta-crossing/) | Bank and Wing flex | A flex travels down each wing. Look at the spots as the manta banks. |
| [Tidal Arcade](https://classiccottrell.github.io/linefield/pieces/tidal-arcade/) | Tide height and Perspective | Follow the column feet and the broken reflection below the moon. |
| [Spiral Court](https://classiccottrell.github.io/linefield/pieces/spiral-court/) | Flight rise and View tilt | Compare the gaps between turns at the centre and the outer edge. |
| [Seed Clock](https://classiccottrell.github.io/linefield/pieces/seed-clock/) | Breeze and Seed fall | The stalk gives under the wind as the free seeds lift. |
| [Night Bloom](https://classiccottrell.github.io/linefield/pieces/night-bloom/) | Petal spread and Waterline | Follow one opening cycle from the lower petals to the inner stamens. |

Try [Neon on Lantern Bell](https://classiccottrell.github.io/linefield/pieces/lantern-bell/?preset=neon) and [Ink on Manta Crossing](https://classiccottrell.github.io/linefield/pieces/manta-crossing/?preset=ink). Pause to adjust a shape. Choose **Baked HTML** in the editor and open the file offline to check your settings. The gallery’s download and embed actions always use the original look.

## Motion

The four columns show the start and three quarter points of each default loop. At speed 1, the six loops take between 22 and 36 seconds. In a 1280 × 800 Chromium canvas, each drawing changed at all three checkpoints and matched its first frame again at the end of the cycle.

![Four moments in each of the six new loops](cycles.png)

## Using the drawings behind a headline

These tests place a two-line heading over the standalone animation at its default settings. For each drawing, the frame shown has the most bright pixels behind the heading among samples taken every half second. The headings belong to the example page. The downloads contain the drawings alone.

![Headline placement for each drawing at 1280 × 800](headlines.png)

At 390 × 844, the space above or below the subject accommodates the same short titles.

![Phone layouts for all six pieces at 390 × 844](phones.png)

Use the **lower left** for Spiral Court. The outside rail sweeps behind the upper left as the stair turns. Keep long titles on two lines and recheck placement if you increase Scale or change Angle.

## Earlier pieces

Each pair shows the previous thumbnail on the left and its revision on the right. Both use the project’s default capture viewport of 1280 × 800. The previous images come from [the gallery at 220b3fd](https://github.com/Classiccottrell/linefield/tree/220b3fd0c3c8ff5cbad372c42aa2365cee7566f1/thumbs).

![Side-by-side comparisons of thirteen earlier compositions](revisions.png)

- Compare [Driftwork](https://classiccottrell.github.io/linefield/pieces/driftwork/) at both ends of Weave, then adjust Lens depth in [Parallax](https://classiccottrell.github.io/linefield/pieces/parallax/).
- In [Space](https://classiccottrell.github.io/linefield/?collection=space), follow an inbound trace around the planet, move the scan across the rift and watch the floor lights approach the pressure door.
- Try the same edit while paused. Flow Field should retain its trails. Signal Sphere should keep its previous frame visible while preparing a new one.

## Drawing speed

Lantern Bell reuses each latitude of the bell and each fold of an arm. Manta Crossing stores a single wing mesh until the density changes. Night Bloom bends the centre of a petal once for all its veins.

These are average frames per second at **maximum density**, rounded to a whole frame. Each pair compares [the earlier drawing code](https://github.com/Classiccottrell/linefield/tree/e6c05da9b7828cd7bddb9db4ac11c2d64960e757/pieces) with the revised version.

| Piece | Gallery 640 × 400 | Desktop 1280 × 800 | Phone viewport 390 × 844 |
| --- | --- | --- | --- |
| Lantern Bell | 28 → 39 | 18 → 24 | 25 → 37 |
| Manta Crossing | 31 → 52 | 23 → 30 | 34 → 51 |
| Night Bloom | 49 → 57 | 30 → 34 | 47 → 55 |

[Both runs, including default density](observations.json) used headless Chromium on Linux with software Canvas 2D. Each sample counted animation frames for 2.95 seconds after a 1.15-second warm-up. The second run reversed the order of the versions. At default density, the desktop result for Night Bloom was effectively unchanged at 40 and 39 fps.

For each piece, the comparison covered the default, all five presets and four combinations of density, motion and subject controls. At 13 points in the loop, on both wide and portrait canvases, the coordinates, opacity, stroke weights and colour inputs matched across 260 poses per piece. The comparison included 15,612,298 path points and dots.

## Scope of review

The screen checks use headless browsers and emulated phone viewports. On Linux, Chromium 151.0.7922.34, Firefox 153.0 and WebKit 26.5 each displayed all 42 drawings and produced changing pixels with no uncaught page errors. The gallery checks covered switching the featured piece, search, pausing and a phone-sized editor.

The mobile export check used Neon on a 390 × 640 canvas. It opened standalone HTML offline, compared Source with the original, parsed the SVG, checked 780 × 1280 and 1560 × 2560 PNG dimensions, and read back the copied prompt for each new drawing.

For a physical-device review, compare the contrast of the faint strokes in a bright room and observe whether a dense preset stays smooth over several cycles. Saved pieces and control values live in the current browser. Reset to defaults restores a piece’s latest authored settings.
