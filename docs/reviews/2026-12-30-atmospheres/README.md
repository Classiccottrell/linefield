# Atmospheres

[Play all ten drawings](atmospheres.html) · [Watch a six-second excerpt](motion.webp) · [Compare four revisions](revisions.webp) · [See all 51 drawings](collection.webp)

Download the HTML review and open it locally. It holds this round of
artwork, including the previous four versions, in one file. Spin a drawing,
try a second look, then press Compare on a revision. Drag the divider
across the moving picture. The two versions share a clock and follow
the same turn. Download HTML saves the current drawing with your settings.

For the full editor, serve the repository root and open `pieces/<slug>/`.
The links below lead to the standalone animations. The
[square PNG collection](../../../stills.zip) includes each one at rest.

## What to watch

| Drawing | Loop | Try this |
| --- | ---: | --- |
| [Thunderhead](../../../downloads/thunderhead.html) | 32 s | Turn the cloud through 90°. Reverse Wind shear and follow a bright patch from deep inside it out to the anvil. |
| [Fog Bank](../../../downloads/fog-bank.html) | 36 s | Shorten the fall until the mist catches at the crest, then stretch it down into the valley. Eddies pull the streams apart. |
| [Bias Cut](../../../downloads/grain-mask.html) | 24 s | Close Cut width completely. Open the slits again as you bow the paper with Camber. The openings turn with the sheet. |
| [Vent Plume](../../../downloads/vent-plume.html) | 28 s | Set Crosscurrent to the opposite extreme. The source stays rooted to the seabed while the outer threads curl back over the column. |
| [Marine Snow](../../../downloads/marine-snow.html) | 64 s | Narrow the beam and change Refraction. A sinking fleck is visible for only the time it spends in the moving light. |
| [Siphonophore](../../../downloads/siphonophore.html) | 36 s | Set Bend low to see a contraction travel along the bells. Raise it and look for the lag in the fine threads. |
| [Old Road](../../../downloads/old-road.html) | 60 s | Raise Relief. Follow one pair of wheel tracks over successive rises and look for the road picking up on the far side. |
| [Beacons](../../../downloads/beacons.html) | 60 s | On a narrow screen raise Fires from one to six. Watch a summit catch and the last embers leave the previous fire. |
| [Wireframe Lattice](../../../downloads/wireframe-lattice.html) | 24 s | Change Tension. Light follows the diagonal crease as opposite corners pull apart. |
| [Globe](../../../downloads/globe.html) | 20 s | Lower Belt and the lines spread across the globe. Raise it and watch the narrow band cross the lit rim. |

Durations use Speed 1. The excerpt starts all six additions together,
samples the running canvases every 67 ms and restarts after 90 frames.
The complete periods differ. Compare the quarter turns of the clock for
the [six additions](cycles-1.webp) and [four revisions](cycles-2.webp).

## Art direction

[Four before and after pairs](revisions.webp) compare the gallery captures
at [the published starting point](https://github.com/Classiccottrell/linefield/tree/de4cbd38)
with the new defaults. In Old Road and Beacons the first question is where
the eye goes in a small card. The road has two tracks, a higher horizon
on either side of the pass and grain that falls behind the foreground.
The beacons throw light onto the mountain beneath each fire. In Globe and
Wireframe Lattice the subject control changes where the lines gather,
which changes the shape of the highlight.

[Compare the six additions with their neighbours](neighbours.webp).
Thunderhead holds a mass of light above the rain. Fog Bank breaks over
an unseen edge. The sheet in Bias Cut gets its silhouette from openings
cut before projection. Its moving crease and three tapered voids separate
it from Pleat and Fracture. The additions to Deep Sea follow a rising
column, a slow fall and one continuous stem.

[Controls at minimum, default and maximum](controls-1.webp) ·
[More controls](controls-2.webp) ·
[Five looks for each new piece](looks-1.webp) ·
[Five looks for each revision](looks-2.webp)

The control strips hold the rest of the drawing at its defaults.
After each pair of extremes I restored the original value and compared
the resulting pixels to the starting frame. In Siphonophore the original
Ink framing clipped the first bell. The revised view gives it space
above the bend.

## Using the drawings on a page

[Wide layouts with the new pieces](wide-1.webp) · [Wide layouts with the revisions](wide-2.webp) · [Phone layouts](portrait.webp)

On a wide screen, set a short headline at lower left for Thunderhead and
lower right for Marine Snow. Most other drawings leave room at upper left.
The phone examples put the copy above the drawing. These are separate
390 × 844 renders, with the type drawn over the image for review. The HTML
exports contain only the animation.

| Collection | Gallery at 1280 px | Gallery at 390 px |
| --- | --- | --- |
| Weather | [Thunderhead](gallery-thunderhead.webp) | [Thunderhead on a phone](gallery-thunderhead-phone.webp) |
| Surfaces | [Bias Cut](gallery-grain-mask.webp) | [Bias Cut on a phone](gallery-grain-mask-phone.webp) |
| Deep Sea | [Siphonophore](gallery-siphonophore.webp) | [Siphonophore on a phone](gallery-siphonophore-phone.webp) |

The gallery captures use reduced motion and local fallback fonts. Each
of the ten featured drawings and its gallery card fit at 320, 360, 390,
620, 740, 845, 960, 1080 and 1280 CSS pixels. The new Weather filter adds
a second line of categories at some desktop widths.

## Printing and taking a copy

- The six additions redraw at 2× and 4× for PNG. PNG includes the paper,
  colour, grain and glow. The four revisions still enlarge the canvas.
- For SVG, the three Deep Sea drawings retain editable strokes. Thunderhead,
  Fog Bank and Bias Cut take a repeatable sample of up to 24,000 visible
  points. The sample includes dots from the layers drawn last.
- A quick print after a slider change exposed the previous PNG frame on
  all four revisions. Globe and Wireframe Lattice also reused the previous
  SVG paths. The print now redraws at the current time. Old Road finishes
  the pending terrain rebuild before printing.
- [The regression check](../../../tools/test-atmospheres.mjs) freezes the
  clock, edits one subject control and downloads before the next frame.
  Every file must differ from the original and match the settled result.
  This covers both PNG sizes and SVG on every drawing listed here.

## Standalone drawings

[See Export on a phone](export.webp). The first picture shows the
narrow targets that remained behind the menu. Open Controls on a phone
and tap Export. All six choices should be easy to reach. Press Escape
to return to the previous sheet without changing the drawing. The
Controls button also accepts Enter and Space.

On Chromium 151, Firefox 153 and WebKit 26.5 the keyboard and touch
checks covered widths of 320, 375, 390, 412, 768, 980, 981 and 1130
CSS pixels. At the six narrower widths the check hit the centre of
each option and verified that a change to the wide toolbar restored the
controls. At the two wider widths it used both keys to toggle Controls.

The 51 HTML downloads on this branch shrank from 5,239,989 to
1,198,864 bytes in total. All 51 pieces now share one menu. Common
export handlers live in [export.js](../../../shared/export.js). The
standalone files keep the placement and palette calculations. Only
Globe, Funnel and Wireframe Lattice load the orbit controls. Dark Nebula and Signal Sphere share the
frame buffer used when repositioning a drawing.

For each piece, compare the six menu actions with the
[previous editor](https://github.com/Classiccottrell/linefield/tree/9838a1c84a133d56266efa930844d487f15d7ba3/pieces).
Use the same frame and seed for PNG 2x, PNG 4x, SVG and the copied prompt.
Source should give you the exact editable file. Open Baked HTML with the
network off and check the settings against the editor. Use the same
version of the `shared/` folder as the source you downloaded.

The clock remembers a pause from the viewer
or the surrounding page. All 51 keep the same default settings as [the earlier review](https://github.com/Classiccottrell/linefield/tree/9c85fc4b/downloads).
To compare the motion, advance each version with the [same clock and
seed](../../../tools/deterministic.mjs) to frames 1, 2, 8, 22 and 42
at 16 ms per frame. Compare RGBA pixels within each browser at 1280 ×
800 and 390 × 844. The gallery test covers the menu and the fresh bake
test also rejects editor modules in downloads.

## After a quick drag

1. Flick Folded Distance sideways in the editor. Tap **Front** as
   soon as you lift your finger. It should take one tap.
2. Choose **Move**, flick again and tap **Center**. The drawing
   returns to its original position.
3. Try both gestures on the gallery feature, then tap **Done** just
   after a quick move. Swipe up over the picture to scroll the page.

Chromium could use the next tap to stop a scroll after a fast release
even when the canvas stayed still. Holding the last point for 120 ms
hid this in testing. The [touch check](../../../tools/test-position.mjs)
now releases without a hold. It checks the first tap, a cancelled
gesture, a two-finger move and scrolling after Done. Only an active
single-finger drag on the drawing cancels the native touch move.

## Keep a pose

Pause the feature or an editor. Switch reduced motion on, then off.
The button should still say Play and the drawing should stay still.
Press Play and repeat the preference changes. This time the drawing
should resume. The [gallery test](../../../tools/test-gallery.mjs)
checks the button and compares the pixels across both changes. The
offline comparison also keeps a manual pause across a preference change.

## Old Road drawing speed

On a phone the near ground extends far beyond the canvas. Each column has
its own view of the hills in front of it. Projecting the four screen
corners back onto the drawing lets the renderer skip whole columns
and test individual marks against the crop before shading them.

| Canvas | Look | Before culling | After culling |
| --- | --- | ---: | ---: |
| 390 × 844 | Default | 39.9 ms | 24.0 ms |
| 390 × 844 | Dense | 73.2 ms | 45.0 ms |
| 1280 × 800 | Default | 50.3 ms | 35.7 ms |
| 1280 × 800 | Dense | 84.8 ms | 65.5 ms |

These are medians over 45 manually advanced frames per version in
headless Chromium 151 on Linux, with software Canvas 2D. Both versions
use the revised artwork. The test alternated between them in batches
of 15 after warmup. At each size and density it compared 20 matching
frames with different angles, offsets, scales, stroke weights, glow,
phase and inversion. All 80 pairs had identical pixels.

## Time to draw a frame

Try turning **Wireframe Lattice** with Dense selected. The light on the
crease follows the same points that the renderer now uses to draw the
sheet. **Globe** reuses the circle around each latitude. Both build the
extra set of SVG coordinates only when you ask for a vector print.
**Old Road** samples a whole row at a time. The columns at the same
distance share their two rows of terrain and each remembers the height
of the nearest hill in front of it.

The table gives the median time in milliseconds for one frame, measured
before and after these changes. Each pair uses the same settings and
the same 96 positions around a complete loop. The first column of each
pair uses [the previous renderers](https://github.com/Classiccottrell/linefield/tree/05112c9964adba32e104e66e08a4207270db97c3/pieces).

| Drawing | Look | 1280 × 800 before | After | 390 × 844 before | After |
| --- | --- | ---: | ---: | ---: | ---: |
| Wireframe Lattice | Default | 21.1 | 14.8 | 16.5 | 11.6 |
| Wireframe Lattice | Dense | 43.2 | 36.0 | 33.9 | 26.2 |
| Globe | Default | 17.0 | 15.8 | 12.7 | 10.3 |
| Globe | Dense | 31.5 | 31.1 | 24.7 | 23.1 |
| Old Road | Default | 31.8 | 28.7 | 15.6 | 14.8 |
| Old Road | Dense | 58.1 | 54.0 | 32.7 | 31.6 |

These measurements use headless Chromium 151 on Linux with software
Canvas 2D. After 14 warmup frames the check alternated between versions
in batches of 12, reading a 4 × 4 patch to finish each draw. The table
above for the original Old Road culling pass comes from a separate run.
Globe's dense desktop result is close. In that case the 90th percentile
increased from 35.3 to 42.0 ms. Actual scrolling and touch performance
depend on the device and the browser.

I compared pixels and the coordinates used by SVG for the opening look,
the five presets and three views with different rotations, offsets,
scales and lighting. All 162 pairs matched within Chromium, Firefox
and WebKit at both sizes. The download test also checks that PNG and
SVG saved immediately after a change contain the current view.

## How to verify

Run the [delivery checks](../../../ROADMAP.md#delivery-rules) and
`npm run test-atmospheres`. Use the Chromium shipped with the project's
Playwright dependency. A software rendering check on Linux identified
SwiftShader in both runs, yet turning off accelerated Canvas 2D changed
the untouched Folded Distance thumbnail from 85,614 to 87,172 bytes
and pushed Veil Current above the ink limit. Repeating the normal build
restored the published images with no change to the limits.

- Compared with `de4cbd38`, the 41 pieces outside the art revision retain
  identical PNG and WebP thumbnails and square stills. Their source
  now uses the shared menu and the smaller standalone export.
  Each of the 51 archive entries matches the 800 × 800 still on disk.
  The complete set of WebP thumbnails is 735,018 bytes. The PNG equivalents
  total 3,578,875 bytes.
- All ten first and last frames match exactly at 1280 × 800 and 390 × 800.
  The phone test samples every second. Beacons retained at least 1,346
  bright pixels throughout its cycle, with a peak of 2,186.
- All 51 pieces animated in Chromium 151, Firefox 153 and WebKit 26.5.
  The three engines each exercised the gallery, a narrow editor and
  all five download formats on the ten changed pieces after a turn.
  The offline pages retained the editor settings. In WebKit, even a blank
  local page failed with Playwright's offline switch. The check instead
  blocked all HTTP and HTTPS requests and opened the local files.
- The [position test](../../../tools/test-position.mjs) checks a paused
  turn, return to the same pixels and a separate move on all 51 drawings.
  The [gallery test](../../../tools/test-gallery.mjs) checks the published
  presets and editor, including printed dimensions and vector geometry.

## Remaining review

Review the art at full size and on a physical phone, especially Old Road
with high Density. The measurements cover software rendering and emulated
viewports. The owner's visual decision, version and release date are open.
