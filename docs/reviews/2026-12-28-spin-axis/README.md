# Spin on the drawing’s axis

Pause **Manta Crossing**, pick **Neon** and drag sideways. Watch the
near wing pass across the spine as the far wing comes into view. Drag
vertically to tilt. Choose **Front** to return to the original angle.

[Watch the editor recording](spin-manta-crossing.webp)

The recording follows a pointer through 240° of rotation. It ends with
an 18° tilt, then returns to the exact opening frame. Playback is paused
throughout, so the gesture accounts for every change in the drawing.

## Try these views

| Drawing | Gesture | What to watch |
| --- | --- | --- |
| Folded Distance | Turn a quarter circle, then drag down. | The ridges overlap in a different order. From above they read as a contour map. |
| Tidal Arcade | Turn the bridge past its end. | The spans line up, then open to the other side. The horizon stays level. |
| Docking Approach | Turn 90° to the right. | The tunnel changes from a vanishing point to a row of rings. |
| Signal Sphere | Turn with playback paused. | The lights cross the globe while the sky stays put. |
| Contrail | Turn the plume a quarter circle. | It spins about the middle. Angle still aims the trail around the tip. |

**Move** changes the position independently. In the editor, **Front**
restores the starting angles and **Center** restores the position.
Press **Escape** during a drag to cancel. With the canvas focused, use
the arrows for fine steps or **Home** to reset the selected mode.

The gallery has a temporary view for each featured drawing. On a touch
screen, tap **Spin** or **Move** to start, then **Done** to scroll again.
**Open editor** and **Download HTML** keep the view. **Reset view** clears
both the angle and placement. Gallery cards keep their original downloads.

## Compare the 45 drawings

Each row holds the Neon preset at one instant. The captures come from
the drawing canvas. The first two sheets show the starting view, turns
of 60°, 90° and 180°, and an oblique view turned −42° with 32° of added
tilt. Folded Distance uses 72° of tilt. Signal Sphere keeps its pole fixed.

- [Scenery and the six earlier field studies](recent-turns.png)
- [Fifteen more drawings with depth](other-turns.png)
- [Twenty-one flat drawings before and after a 54° turn](paper-turns.png)

## Checks

`npm run test-position` pauses each editor and compares the artwork
while a drag is held, after **Front** and during a separate move.
It also covers keyboard and touch gestures, saved views, presets and
the path from the gallery to the editor and an offline download.
`npm run test-gallery` checks every gallery view against its published
HTML file.

The release review used Chromium, Firefox and WebKit. Phone and
tablet checks used emulated touch.

| Check | Result |
| --- | --- |
| Paused gesture | All 45 drawings turned while held, recovered their starting pixels and moved independently in each engine. |
| Gallery | All 11 collections carried turns and positions into the matching editor and HTML download. |
| Layout | The controls stayed separate at 36 widths from 320 to 1,440 px in both views, with mouse and touch. |
| Exports | Chromium exercised six actions on each turned drawing. Both PNG sizes, SVG geometry, source files, descriptions and standalone HTML passed. |
| Offline view | All 45 HTML files reproduced their editor frame at the same random seed, viewport and paused time. In normal use, pieces with random particles can vary on each load. |
| Existing work | Saved edits from 45 editors, 225 preset definitions and 45 favorites survived the upgrade. All 90 thumbnails and 45 square stills match the previous release. |

Signal Sphere builds its sky in stages. Allow the details to settle
before comparing its exports. Dark Nebula uses a preview under the
pointer and resamples exposed stars after release. Saving a PNG or SVG
finishes that work immediately. With playback paused, files saved during
the redraw matched the finished exports byte for byte in Chromium.
PNG captures the complete image. SVG retains editable marks and omits
raster effects.
