# Ten layouts in motion

[Open the collection](type-studies.html) or use **Download raw file** on
GitHub and open the HTML locally. The page contains ten actual exports.
Only the selected one plays. The gallery, the size slider and **Save HTML**
work without a connection. **Edit layout** opens the corresponding camera
and headline in Layout when the new editor is available.

[![Cut to shape in the review, with a slider below and the other nine layouts beside it](type-studies.webp)](type-studies.html)

1. Start with **Cut to shape**. Pull the slider toward Phone. The title
   starts beside the gold fan, crosses to the right in Square and settles
   below the drawing in Phone.
2. Pause **A small world**. Resize it through all three frames and back.
   The pose changes to suit the space. The animation waits for Play.
3. Save **A colony of one**. Open the file offline at 800 × 800 and watch
   the moving tip near the last word at 18 seconds. Change the window
   to 1000 × 800. Watch again near 31 seconds.

## Where a headline gets crowded

Globe at 1000 × 800 and Thunderhead at 640 × 800 both needed room where
the frame changes. In the square view of Siphonophore, the nearest bell
reached the title halfway through the loop. Here are the first placements
and the revised ones at those sizes.

![Globe and Thunderhead at two format changes and Siphonophore at 18 seconds](framing.webp)

A second pass followed each title through the entire animation close
to the format changes. I raised the lattice and the gold fan in Phone
and moved the colony left and down in Wide. Compare the same moment
in each pair.

![Wireframe Lattice at 6 seconds, Bias Cut at 13.2 and Siphonophore at 30.6, before and after changing the framing](passes.webp)

At the three moments shown, 173, 47 and 7 bright canvas pixels fell
under the text rows. Each count fell to zero. The measurement looks
inside each line's rectangle, including the italic word. It helps locate
frames worth inspecting. It cannot tell whether a particular letter is
legible or establish a contrast ratio.

## Repeating the motion check

With Playwright Chromium installed, run the [motion check](../../../tools/test-type-studies.mjs)
from the repo root. It downloads each file, verifies its bytes and runs
the animation in a browser with networking disabled. The optional
directory receives the busiest sampled frame at each width. Pass one
or more slugs to limit the run.

```sh
node tools/test-type-studies.mjs
LF_TYPE_FRAMES="$CAPTURES" node tools/test-type-studies.mjs --edges wireframe-lattice grain-mask siphonophore
```

The standard run covers 1280 × 800, 800 × 800 and 390 × 844. Add
`--edges` for 640, 641, 999 and 1000 px at 800 px tall. The test
advances in 100 ms steps and samples the title at 21 points, including
both ends. It checks that the drawing moves and compares the opening
two samples to the same instants one loop later. The second comparison
catches an animation that crosses its first pose going the other way.
For light text, the report counts background pixels at or above 100 on
a 0–255 brightness scale. For dark text the scale is reversed.

Across 70 runs, only Marine Snow at 640 and 641 px had bright specks
inside a text row. At the busiest sampled moment they covered less than
0.01% of the row area. Watch the slow drift past the type at 54.4 seconds
in the narrower view and 12.8 seconds in the wider one.

The previous ten downloads matched the editor at all three sizes in
Chromium, Firefox and WebKit. The current files keep those settings and
replace the embedded drawing and its styles with the exports from [Atmospheres](https://github.com/Classiccottrell/linefield/commit/69313f17232f9ffa06227e4af60099000b4dda38),
[Layout](https://github.com/Classiccottrell/linefield/commit/0e1b23d29c0c9df215c46e96ba691363a814b563)
and [Wake](https://github.com/Classiccottrell/linefield/commit/a7b9b8bc8b3f762c9d4636b858a9b489e43d607d)
in the combined review.

To check the examples against the current editor, point the
[export test](../../../tools/test-type-examples.mjs) at a combined
checkout containing the new drawings and Layout. It selects each example
from the menu and compares the new download byte for byte with the
reviewed copy. All ten matched. Leaving the editor, gesture controls
and print helpers out of the downloads reduced their total size from
399,778 to 266,795 bytes. The text, settings and per-format views are
unchanged.

```sh
node tools/test-type-examples.mjs "$CANDIDATE"
```

## Opening saved work in the new gallery

A saved drawing keeps its angle, position and earlier control values.
New controls start at their defaults. The four revisions below show how
that changes the picture. Globe gains a bright belt, the crease tightens
in Wireframe Lattice, a second track comes into view on Old Road and more
of the ridge catches firelight in Beacons.

![The same four edits opened in the old and new editors, with the saved values below](saved-views.webp)

### What the browser did

The starting build was [the 45-piece gallery](https://github.com/Classiccottrell/linefield/tree/de4cbd38b5c62c96f1ac2d0baa3fd082d0af317c).
The first upgrade check combined [Atmospheres](https://github.com/Classiccottrell/linefield/commit/9c85fc4baf4003114fbc12e56fcaab7522d064b0),
[Layout](https://github.com/Classiccottrell/linefield/commit/cebd5896851d5d765773a098ebd3d457ad9b4d3c)
and [Wake](https://github.com/Classiccottrell/linefield/commit/63ef8cb64f117adcda4722d291a98b4cf72f8b00)
locally. The candidate contains 51 drawings in 12 collections.

1. The previous editor opened Ink on each existing drawing, turned it
   to 37°, moved it 7.25% right and 4% up and set speed to 0.76. The
   editor wrote its normal browser record.
2. On the same origin the candidate loaded an isolated gallery preview,
   then reopened the editor. The test checked the original storage record,
   every earlier control and its value. It also checked how the editor
   filled in new controls.
3. The candidate saved a second edit, reopened it and pressed Front.
   The earlier camera returned and the position stayed put.
4. The browser opened each of the five preset URLs on every drawing,
   checked the active chip and looked for visible marks on the canvas.

| Check | Result |
| --- | ---: |
| Original drawings restored, edited and reset | 45 of 45 |
| Existing preset links | 225 of 225 |
| New preset links | 30 of 30 |
| Standalone HTML files opened from disk | 51 of 51 |
| Source downloads matching the editable files | 51 of 51 |

The four comparisons use 960 × 660 canvases with reduced motion. As a
control, the saved and reopened canvases of Folded Distance produced
identical PNGs. An old bookmark to a preset loads the current art
direction. An existing saved edit restores its values. A previously
downloaded HTML file contains its own copy of the drawing.

### Repeating the upgrade check

Run [the upgrade test](../../../tools/test-upgrade.mjs) from the repository
root with Playwright Chromium installed. Supply the previous checkout and
optionally a second checkout for the candidate. The current checkout is
the default candidate. Both should use the editor with Spin and Front.
The script uses a fresh browser profile. It routes local drawing files
through the same test origin and blocks external requests.

```sh
node tools/test-upgrade.mjs "$PREVIOUS" "$CANDIDATE"
LF_UPGRADE_FRAMES="$CAPTURES" node tools/test-upgrade.mjs "$PREVIOUS" "$CANDIDATE" old-road beacons wireframe-lattice globe
```

## Review together

- [Compare all ten drawings in motion](https://github.com/Classiccottrell/linefield/blob/69313f17232f9ffa06227e4af60099000b4dda38/docs/reviews/2026-12-30-atmospheres/README.md) or [see all 51 cards](https://github.com/Classiccottrell/linefield/blob/69313f17232f9ffa06227e4af60099000b4dda38/docs/reviews/2026-12-30-atmospheres/collection.webp).
- [Try a layout](https://github.com/Classiccottrell/linefield/blob/0e1b23d29c0c9df215c46e96ba691363a814b563/docs/reviews/2026-12-31-layout/README.md). Try both downloads offline. Find space samples the current frame, so play the drawing before approving a headline.
- [Follow the same stroke on three fields](https://github.com/Classiccottrell/linefield/blob/a7b9b8bc8b3f762c9d4636b858a9b489e43d607d/docs/reviews/2026-12-31-current/README.md). Also open a plain gallery file. The trail belongs only to a page that asks for it.

Browser emulation covers phone dimensions. Actual device performance,
the owner's visual review and the release version and date remain open.
