# Opening saved work in the new gallery

A saved drawing keeps its angle, position and earlier control values.
New controls start at their defaults. The four revisions below show how
that changes the picture. Globe gains a bright belt, the crease tightens
in Wireframe Lattice, a second track comes into view on Old Road and more
of the ridge catches firelight in Beacons.

![The same four edits opened in the old and new editors, with the saved values below](saved-views.webp)

## What the browser did

The starting build was [the 45-piece gallery](https://github.com/Classiccottrell/linefield/tree/de4cbd38b5c62c96f1ac2d0baa3fd082d0af317c).
The candidate combined [Atmospheres](https://github.com/Classiccottrell/linefield/commit/9c85fc4baf4003114fbc12e56fcaab7522d064b0),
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

## Repeating the check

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

- [Compare all ten drawings in motion](https://github.com/Classiccottrell/linefield/blob/9c85fc4baf4003114fbc12e56fcaab7522d064b0/docs/reviews/2026-12-30-atmospheres/README.md) or [see all 51 cards](https://github.com/Classiccottrell/linefield/blob/9c85fc4baf4003114fbc12e56fcaab7522d064b0/docs/reviews/2026-12-30-atmospheres/collection.webp).
- [Try a layout](https://github.com/Classiccottrell/linefield/blob/cebd5896851d5d765773a098ebd3d457ad9b4d3c/docs/reviews/2026-12-31-layout/README.md). Try both downloads offline. Find space samples the current frame, so play the drawing before approving a headline.
- [Follow the same stroke on three fields](https://github.com/Classiccottrell/linefield/blob/63ef8cb64f117adcda4722d291a98b4cf72f8b00/docs/reviews/2026-12-31-current/README.md). Also open a plain gallery file. The trail belongs only to a page that asks for it.

Browser emulation covers phone dimensions. Actual device performance,
the owner's visual review and the release version and date remain open.
