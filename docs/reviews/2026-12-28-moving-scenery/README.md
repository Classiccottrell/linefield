# Moving scenery

[Open Scenery](https://classiccottrell.github.io/linefield/?collection=scenery)
on the published site after merge. To review this branch locally, run a
static server at the repository root and open `/?collection=scenery`.

![Three landscapes in their default and Neon palettes](scenery.png)

| Drawing | Look for | Try |
| --- | --- | --- |
| [Folded Distance](../../../pieces/folded-distance/index.html) | Near lines conceal receding slopes. Dots lift from the exposed crests. | Reduce Relief, then widen the valley. In portrait the peaks draw closer together to keep the pass visible. |
| [Veil Current](../../../pieces/veil-current/index.html) | A turn in a ribbon of light gathers and releases fine vertical strokes. | Raise Fold depth and shorten Light fall. Follow the brightest fold across the frame. |
| [Salt Meridian](../../../pieces/salt-meridian/index.html) | Horizontal chords cut a crescent out of the disc. The same chord lengths determine the broken reflection below. | Lower Elevation and increase Surface drift. Watch the horizon stay sharp as distant reflections shear apart. |

## Place a drawing

1. Drag the featured picture to one side. On touchscreens, tap **Move** first and **Done** to restore page scrolling. Try **Center** to undo the placement.
2. Move the picture again. **Download HTML** keeps this placement. **Open editor** brings it into the editor. Switching to a different feature clears the temporary move.
3. Pause the editor with **Space**. Move the drawing around a headline. Change presets and check that the position stays put. **Center** restores just the position. **Reset to defaults** also restores all other settings.
4. On a focused canvas, use the arrows to nudge, **Shift** for ten times the distance, **Home** to recenter and **Escape** to cancel a drag. **Visual** has Position X and Y sliders. Each allows up to half the canvas width or height in either direction.
5. On Globe, Funnel or Wireframe Lattice, drag in **Orbit**, then switch to **Move**. Position and rotation should change independently.
6. Save a PNG, SVG or baked animation. Try the animation at another size. The offset is a fraction of the viewport. The layout can adapt to the new aspect ratio.

![Dragging a paused composition in the editor with guides and coordinates visible](drag-folded-distance.png)

These pairs show the same paused frame before and after a drag. Each picture comes straight from the canvas. The first three are the previous collection, the last three are Scenery.

![Lantern Bell, Spiral Court, Night Bloom and the Scenery drawings before and after dragging](placement.png)

Dark Nebula and Signal Sphere calculate detailed pixel buffers. During a move the previous frame follows the pointer. On release, wait for the exposed regions to fill and the fine texture to settle. Both keep their existing simplified SVG exports.

SVGs follow the position of the drawing. Terminator and Old Road sample a
limited number of visible dots, so the sample can change with the crop.
Choose PNG to retain the exact shading, grain and glow.

## Motion and presets

The columns sample the start and quarter points of each loop. At Speed 1 the periods are 32, 26 and 28 seconds respectively. Advancing a controlled clock by one period returned each drawing to its starting pixels at 1280 × 800.

![Four moments from each loop](cycles.png)

![Default, Whisper, Ink, Neon, Drift and Dense settings side by side](looks.png)

## Room for type

The suggested headline position is the **upper left** at default settings.
The test sampled every half second over a full loop at 1280 × 800 and
390 × 844, keeping the busiest sample under the text. The title areas
measure 305 × 145 and 222 × 90 pixels respectively. Veil Current previously
crossed the lower-left area on wide layouts. The new recommendation avoids
that fold.

![Three wide layouts with sample headlines](context-1280.png)

![Three portrait layouts with sample headlines](context-390.png)

## Checks

- [The whole collection](catalogue.png) shows the 45 shipped thumbnails at card size. The 42 existing PNG thumbnails, WebP previews and square stills are unchanged.
- [Position tests](../../../tools/test-position.mjs) compare the overlapping pixels of all 45 frozen canvases after a 10% horizontal and vertical drag. The comparison tolerates antialiasing. It caught a stale star layer in Beacons, stationary grain in Dune and displaced splinters in Fracture.
- A second check follows a touch move of 36 pixels right and 64 up on Salt Meridian. It checks SVG geometry, the matching 2× PNG region and the paused baked HTML with the network disabled.
- The featured HTML test moves the drawing, downloads it and repeats the download after scrolling the preview out of view. It compares both files with the original, allowing only the two positions to change.
- I checked animation on all 45 drawings in Chromium 151, Firefox 153 and WebKit 26.5 on Linux. In each engine, I moved a drawing from the gallery to the editor, tested search and pause, and tried the three new drawings in a phone-sized editor. The five file actions per drawing were Source, baked HTML, SVG and both PNG sizes.
- These are browser checks at emulated viewport sizes. Physical touch devices still need a hands-on review.
