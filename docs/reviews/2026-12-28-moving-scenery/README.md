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

[Watch a drag and reset in Veil Current](drag-veil-current.webp) (animated WebP, 1.9 MB). The drawing is paused throughout. The guides show the new centre while the pointer is down. **Center** restores the opening frame.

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

The six rows below isolate one control at a time. Returning a control to its default restored the original pixels in every row.

![Minimum, default and maximum settings for both controls on each new drawing](sweep.png)

## Room for type

The suggested headline position is the **upper left** at default settings.
The test sampled every half second over a full loop at 1280 × 800 and
390 × 844, keeping the busiest sample under the text. The title areas
measure 305 × 145 and 222 × 90 pixels respectively. Veil Current previously
crossed the lower-left area on wide layouts. The new recommendation avoids
that fold.

![Three wide layouts with sample headlines](context-1280.png)

![Three portrait layouts with sample headlines](context-390.png)

## Drawing speed

Folded Distance calculates how each ridge rises and falls as the drawing
advances from the nearest contour to the farthest. Each column now reuses
the preceding height. Veil Current shares a taper across its filaments.
Salt Meridian keeps the same set of glints as the water moves.

The nine drawings that use the shared line renderer can skip marks completely
outside the visible area. A line crossing the picture still draws even if
its two ends lie outside. SVG keeps the complete paths for editing.

The table shows frames per second at **maximum density**, rounded to a whole frame. Each pair compares the [first working version](https://github.com/Classiccottrell/linefield/tree/e164a6d0984e8be99949f688dfad12aceaae4cd8/pieces) with the current one.

| Drawing | 640 × 400 | 1280 × 800 | 390 × 844 |
| --- | --- | --- | --- |
| Folded Distance | 22 → 35 | 15 → 22 | 23 → 40 |
| Veil Current | 28 → 31 | 21 → 20 | 36 → 42 |
| Salt Meridian | 45 → 47 | 27 → 27 | 42 → 43 |

[Both runs, including default density](timings.json) used headless Chromium
on Linux with software Canvas 2D. Each sample ran for 2.95 seconds after a
1.15-second warm-up. The second run reversed the order. Other browser tests
were active on the machine. Folded Distance improved at all three widths.
For the other two drawings the clearest gains were in the narrow layout.
The wide results for Veil Current and Salt Meridian varied between runs.

I compared 260 poses per drawing across the default settings, five presets
and four additional combinations of the controls. The comparison covered
13,513,594 points and dots. The largest change in a coordinate was under
0.000000001 drawing units. A separate check compared rendering with and
without skipping offscreen marks. All 162 canvases matched pixel for pixel,
including rotated, inverted and glowing drawings at both viewport sizes.

## Checks

- [The whole collection](catalogue.png) shows the 45 shipped thumbnails at card size. The 42 existing PNG thumbnails, WebP previews and square stills are unchanged.
- [Position tests](../../../tools/test-position.mjs) compare the overlapping pixels of all 45 frozen canvases after a 10% horizontal and vertical drag. The comparison tolerates antialiasing. It caught a stale star layer in Beacons, stationary grain in Dune and displaced splinters in Fracture. The same 45 drag, save and recenter checks also passed in Firefox and WebKit.
- A second check follows a touch move of 36 pixels right and 64 up on Salt Meridian. It checks SVG geometry, the matching 2× PNG region and the paused baked HTML with the network disabled.
- The featured HTML test moves the drawing, downloads it and repeats the download after scrolling the preview out of view. It compares both files with the original, allowing only the two positions to change.
- I checked animation on all 45 drawings in Chromium 151, Firefox 153 and WebKit 26.5 on Linux. In each engine, I moved a drawing from the gallery to the editor, tested search and pause, and tried the three new drawings in a phone-sized editor. The five file actions per drawing were Source, baked HTML, SVG and both PNG sizes.
- The WebKit test blocked all HTTP and HTTPS requests while opening each file. Its offline emulation also blocked a blank local file. Chromium and Firefox used offline mode.
- These are browser checks at emulated viewport sizes. Physical touch devices still need a hands-on review.
