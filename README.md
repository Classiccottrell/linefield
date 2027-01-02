# linefield

A collection of generative line drawings for the web. Browse
[51 compositions](https://classiccottrell.github.io/linefield/), tune the
movement and export one self-contained HTML file to host on your site.

[Weather](https://classiccottrell.github.io/linefield/?collection=weather)
opens on a cloud lit from inside. Spin around its anvil, follow mist
over a pass, or watch fine particles settle through a shaft of light in
[Deep Sea](https://classiccottrell.github.io/linefield/?collection=deep-sea).
[Bias Cut](https://classiccottrell.github.io/linefield/pieces/grain-mask/)
opens three tapered cuts through folded paper. [Download the ten-drawing
review](docs/reviews/2026-12-30-atmospheres/atmospheres.html) for a
side-by-side comparison of each revision with its previous version.

[Scenery](https://classiccottrell.github.io/linefield/?collection=scenery)
turns shifting contours, ribbons of light and broken reflections into
abstract landscapes. Drag sideways to spin the featured drawing. Drag up
or down to tilt the landscape. On a touch screen, tap **Spin** first and
**Done** when you want to scroll. **Open editor** and **Download HTML**
keep the view. Switching pieces leaves saved edits alone.

[Watch a drag turn Manta Crossing](docs/reviews/2026-12-28-spin-axis/spin-manta-crossing.webp)
or [compare front, side and rear views](docs/reviews/2026-12-28-spin-axis/README.md).

## Usage

Serve the repo root with any static file server (required — ES module
scripts fail over `file://` in every browser) and open a piece from there,
not from inside its own folder, since pieces import shared code via
`../../shared/*.js`:

```bash
npx serve .
```

Then open `http://localhost:<port>/pieces/flow-field/` (swap in any piece
name).

Try [Folded Distance](https://classiccottrell.github.io/linefield/pieces/folded-distance/).
Drag sideways across the ridges, then tilt the drawing until the hills
become a contour map. Drag again to keep turning through a full circle.
Choose **Front** to recover the starting angle. The drawing stays where
you placed it.

| In the editor | Action |
| --- | --- |
| **Spin** | Drag left or right. On pieces with Tilt or Pitch, drag vertically to change elevation. |
| **Move** | Drag to reposition the composition. **Center** undoes the move and keeps the angle. |
| Arrow keys | Focus the canvas and nudge the selected action. Hold **Shift** for larger steps. |
| **Home** or double-click | Reset the selected action. |
| **Esc** | Cancel a drag in progress. |

Use **Space** on the canvas to pause, **H** to hide the controls and **Esc**
to bring them back. On a phone, open the sheet from its handle and use the
**Export** menu in the top bar.

- **Baked HTML** gives you the animation with your settings in one file.
- **PNG 2x** and **PNG 4x** capture the current frame on its background.
  The 14 drawings in Scenery, Weather, Deep Sea, Architecture and Botanicals
  plus Bias Cut redraw at print resolution. Earlier pieces upscale the canvas.
- **SVG** gives you editable geometry. Use PNG to preserve colour, glow and grain.
  Thunderhead, Fog Bank and Bias Cut export up to 24,000 editable circles.
- **Source** gives you the editable page. Keep the matching `shared/` folder
  from the same version and preserve the relative path. For a single
  file that runs offline, choose **Baked HTML**.
- **Copy AI Prompt** copies a text description with your current settings.

## Using a piece in your own site

Three routes, in the order most people want them.

### 1. Bake it (recommended)

Open a piece, tune it with the control panel, then click **Baked HTML**. You
get a single self-contained `.html` file with your settings and all the code
needed to draw the animation. The controls and export tools stay in the
editor. Open the file offline, paste its contents into a page or serve it
as-is.

This is the primary path and the one the project is designed around.

### 2. Embed an iframe

The gallery's **Copy embed** button points at the standalone animation.
Replace the URL with your own hosted export to use a custom look.

```html
<iframe src="https://example.com/downloads/flow-field.html"
        title="Flow Field — Linefield"
        style="border:0;width:100%;aspect-ratio:8/5;display:block"></iframe>
```

### 3. Copy the folder

Take `pieces/<name>/` and `shared/`, keeping their relative positions, and
host both. Most control, most files. Useful if you intend to modify the
piece rather than just use it.

## Sharing a page with a Forma object

Three pieces (`flow-field`, `grain-field`, `funnel`) can share a page with a
3D object from [Forma](https://classiccottrell.github.io/forma/), and the two
then move as one: the lines make room for the object, and whatever the
object sheds as it comes apart rides the lines' flow, in their colour.

Nothing is imported in either direction, and linefield stays Canvas 2D with
no dependencies. Both sides carry the same small file, `shared/current.js`
("the page current"), which keeps one object on the page that each joins,
publishes to and reads from: the pointer, what the cursor does, where the
object is and how far apart it has come, the palette, and the flow. The
contract is written out at the top of that file.

A piece alone on a page behaves exactly as if the file were not there: no
listeners, nothing published, the same pixels. That is checked: the three
pieces' thumbnails and stills are byte-identical with and without it.

Forma's editor builds the combined page for you (Export, "On a linefield
background"): one HTML file with a baked piece as the background and the
object over it.

## Configuring a piece without the control panel

A piece checks for `window.__LF_BAKED_VALUES__` before it builds its control
panel. If that global is set, the piece renders with those values and no
control panel.

For a manual integration, open Lantern Bell's source and place this
script above its module. In an existing baked file, edit the values
already declared there.

```html
<script>
  window.__LF_BAKED_VALUES__ = {
    scale: 1, offsetX: 12, offsetY: -5, speed: 0.6, stroke: 1, opacity: 1,
    saturation: 0.5, colorMode: 'gradient', hue: 210, hueB: 260,
    colorA: '#3399ff', colorB: '#aa00ff',
    glow: 0, angle: 0, motion: 1, phase: 0,
    invert: false, density: 0.8, pulse: 0.46, current: 0.54,
  };
</script>
```

Only the editor creates the export menu. Providing baked values also
hides the menu if you embed the source directly. A hand-written object
replaces the full configuration, including the
piece-specific controls. Copy the settings from the chosen piece's
export to get the right keys.

A piece's own rendering reads `hue`/`hueB`/`saturation`/`colorMode`/`invert`
(via `paletteHsl()`, see CONTRIBUTING.md) — `colorA`/`colorB` are the
picker's own hex display and are not read by drawing code, but the real
Baked HTML export always includes them since it dumps the panel's full
value set. Include them by hand too if you're hand-authoring rather than
exporting, for consistency, though rendering does not require it.

## Presets

Every piece ships five curated starting points, shown as a chip row at the top
of its control panel: whisper, ink, neon, drift, dense. The names mean the same
intent on every piece; the values are tuned per piece, because a saturation
that flatters `grain-field` is wrong for `flow-field`.

Presets build on the piece's defaults. An omitted style or movement
setting returns to its default. Presets keep your position and the
dedicated Spin and Tilt sliders. A look can supply its own Angle, Pitch
or Yaw. **Front** returns to the selected look's starting orientation.

Open a preset directly with `?preset=<name>`, for example
`pieces/longwave/?preset=ink`. The editor ignores unknown names. Presets
and manual changes are saved per piece. **Reset to defaults** restores
the original settings and position.

## Gallery

Open `/` on the local server. Use the arrows in the featured preview to
compare pieces. Choosing a collection loads its first piece and filters the
grid. Press **/** to search titles, tags and descriptions. A heart saves
a piece in this browser. The address keeps the active collection, query and
Saved filter, so returning from an editor can restore the same view.

Hover or focus a card to preview it. Only one preview runs at a time.
Reduced motion starts with stills. Use Play to start the feature or an
individual editor. Grid downloads and **Copy embed** use the defaults.
The featured **Download HTML** includes your current angle and position.
For other changes, choose **Baked HTML** in the editor.

The build reads `pieces.json` and `collections.json` to generate the gallery.
See [Gallery build tooling](#gallery-build-tooling) for details.

## Pieces

- `folded-distance` — Layers of fine contours lift out of a dark valley. As one crest rises, the lines behind it disappear.
- `veil-current` — A luminous fold hangs in the dark. A change in the wind sends a ripple through its filaments.
- `salt-meridian` — A circle emerges from a horizon of broken strokes. The current pulls its lower half into a long reflection.
- `thunderhead` — A tower of cloud gathers over thin curtains of rain. Light wells up inside the cloud and fades into the anvil.
- `fog-bank` — Mist spills through a saddle in the rock. A crosswind pulls the falling streams apart.
- `grain-mask` — Three tapered cuts open through a sheet of grain. Light slides along the crease as the paper bows.
- `vent-plume` — A bright vent sends mineral traces up from the seabed. A crosscurrent rolls them into a loose spiral.
- `marine-snow` — A shaft of light moves beneath the rippling surface. Sinking flecks flare briefly as they cross it.
- `siphonophore` — A pulse travels down a chain of transparent bells. Fine threads unfurl below the last bend.
- `lantern-bell` — A jellyfish contracts its glassy bell. A wave travels down four folded arms and a fringe of fine tentacles.
- `manta-crossing` — A manta banks in open water. Each wingbeat travels from the spotted shoulders to the tips.
- `tidal-arcade` — Moonlight passes through a stone arcade and breaks into short strokes on the rising tide.
- `spiral-court` — A handrail curls into a lightwell as the sun moves across the steps.
- `seed-clock` — A breeze bends a single dandelion and carries away a handful of seeds.
- `night-bloom` — A water lily opens in three layers, releasing pollen as ripples spread across the pond.
- `borrowed-velocity` — Spacecraft swing past the night side of a planet. Each bright trace accelerates around the crescent.
- `flow-field` — Particles stream around a quiet centre. Fine trails brighten where the currents cross.
- `contour-grid` — Contour lines trace an island, closing in around a summit just right of centre.
- `moire` — Two fine gratings rock inside a disc, sending broad moiré bands across its face.
- `orbitals` — Arcs circle at different speeds. Their crossings gather into a bright crescent that travels around the ring.
- `grain-field` — A cloud of fine grain drifts through a dark field, leaving a quiet stretch of sky on the left.
- `wireframe-lattice` — Opposite corners pull a floating grid into a saddle. Light runs along a single crease.
- `longwave` — A band of hairlines rides a long wave, pinching together at each node.
- `relay` — A pulse climbs from a single root through the branches of a growing canopy.
- `infall` — Fine streams spiral inward and meet in a bright core.
- `mooring` — A rope of twisted hairlines rises into a loose loop. The crossing glows.
- `funnel` — Stacked ellipses slowly twist and narrow to a single bright tip.
- `rainfall` — Rain falls in a loose veil. The nearest drops carry bright beads of light at their tips.
- `lacuna` — Broken arcs of light gather around a still pocket just off centre.
- `parallax` — A lens pulls parallel strands around a hollow centre. Fine lines slip behind the brighter foreground.
- `cipher-bloom` — Fragments of changing letters cluster in a slanted band. A bright knot moves through them.
- `driftwork` — Two woven currents cross. Follow a loop as it twists from shadow into the bright centre.
- `pleat` — Two folded bands of ivory marks move on either side of a narrow gap.
- `globe` — A belt of close parallels turns across a tilted sphere and meets a silver rim.
- `dune` — Low light grazes the ripples of a wind-cut dune drawn in fine grain.
- `swell` — A wave rises across a field of halftone dots. The dots grow brighter and larger along the crest.
- `contrail` — A bright trail arcs across the frame, its strands loosening and breaking apart in the wake.
- `bristle` — A brush sweeps through an S curve and runs dry, leaving fine streaks at the tip.
- `louvre` — A diagonal beam crosses a blind, catching the slats one by one and lighting the dust between them.
- `fracture` — Two plates of fine parallel lines drift apart, exposing light inside a jagged crack.
- `magnetosphere` — Solar wind presses against a small planet. The field lines stretch into a tail and reconnect in a bright pinch.
- `dust-lane` — A dark seam of dust cuts across the bright centre of a rotating galaxy seen almost edge-on.
- `tidal-bridge` — A stream of stars arcs between two distant galaxies. Bright knots form as debris peels away.
- `terminator` — Dawn crosses a cratered planet. From low orbit, watch the highest rims catch sunlight ahead of the ground.
- `dark-nebula` — A young star illuminates the ragged edge of a dark dust cloud against a field of distant stars.
- `beacons` — Fires catch from summit to summit. Each flame briefly reveals the ridges of its mountain.
- `high-pass` — Wind drives snow up a steep mountain face and tears a plume from the crest.
- `old-road` — A pale road winds across moonlit moorland. The track disappears behind each rise and returns in the distance.
- `signal-sphere` — City lights spread across the night side of a planet. A web of connections grows under the glowing horizon.
- `docking-approach` — Open trusses pass overhead as rows of lights guide a ship towards the pressure door.
- `rift-survey` — A moving scan descends a fractured canyon wall, crosses a narrow floor and climbs the far rim.

Every piece shares 16 visual controls (scale, Position X and Y, speed, stroke, opacity,
saturation, color mode, color A, color B, glow, angle, motion, phase,
invert, density) plus controls specific to the piece. Color
mode switches between a single hue (Solid) and a two-stop blend (Gradient,
the default — every piece's own look); Color A/B are hex pickers, B shown
only in Gradient mode. `density` multiplies the piece's base element count.
The two position sliders in **Visual** measure a shift from the original
drawing in percent of the viewport (−50 to +50). Positive values move
right or down. Position is independent of Scale, Angle and presets. The
editor saves it per piece. PNG, SVG and baked HTML keep your framing.
The grid and its downloads always use the original position.

On 29 drawings, a sideways drag turns the model and a vertical drag
tilts it. Wireframe Lattice, Funnel and Globe use the existing **Pitch**
and **Yaw** sliders. The other 26 put **Spin** and **Tilt** under
**Visual**. Signal Sphere lets you turn the planet around its fixed pole.
Hold **Shift** while dragging these drawings to adjust **Angle**.

The remaining 21 drawings rotate in the picture plane. Flow Field,
Swell and Contrail have a separate Spin control so you can keep the
flow direction, dot pattern or aim of the trail. The others use Angle.

The first panel section shows the composition's own controls or its
interactions. Color and Visual start closed. The editor remembers the
section layout and tuned values for each piece. On a monochrome piece,
choosing a colour brings up the saturation so the change is visible.
Reset to defaults stays within reach at the bottom of the panel. At 640px
and below, the panel opens as a bottom sheet.

On wider screens the panel can be dragged by its header to anywhere in the
viewport. A move of under 4px still counts as a click, so the header keeps
its collapse toggle. The panel stays clamped inside the window and is
re-clamped on resize. Its position is saved per piece, alongside the tuned
values. The mobile bottom sheet can't be dragged.

[Wake](interactions/wake/) is an optional pointer trail for any canvas.
It has a separate demo linked from the gallery. Its public
API (`createWake()` in `interactions/wake.js`) exposes `setEnabled`,
`setStrength`, `setLife` (trail persistence), `setStrands` (1–5, fan
width), `setPulse` (settle-pulse on/off), and `setColor`, all live-tunable
on the demo page.

## Adding a new piece

See [CONTRIBUTING.md](CONTRIBUTING.md).

## The skill

The craft this library was built on ships with it, as a Claude Code skill:
the constants that render wrong with their real numbers, what counts as
verifying a piece rather than reasoning about it, and the gate for judging a
collection instead of one piece at a time.

Install it:

```bash
mkdir -p ~/.claude/skills/building-generative-backgrounds && \
  curl -fsSL https://raw.githubusercontent.com/Classiccottrell/linefield/main/skills/building-generative-backgrounds/SKILL.md \
  -o ~/.claude/skills/building-generative-backgrounds/SKILL.md
```

Read it at [skills/building-generative-backgrounds/SKILL.md](skills/building-generative-backgrounds/SKILL.md),
and see [TESTING.md](skills/building-generative-backgrounds/TESTING.md) for the
runs it was written against. It applies to generative canvas work anywhere,
not only to this repo.

## Gallery build tooling

`pieces.json` is the manifest driving the gallery microsite (title, blurb,
tags, and the palette defaults each piece must match). `tools/build.mjs`
verifies it against `pieces/` and this README, then generates gallery
assets:

```bash
npm install
npx playwright install chromium   # one-time, for headless capture
npm run build            # NOT run in CI — verify, then regenerate thumbs/ and downloads/, which are committed

# Below this line, every command runs in CI (.github/workflows/checks.yml),
# in EXACTLY this order (see that file's own comments for why — the last
# one is deliberately last, slowest and broadest, so it can never hide a
# faster/narrower step's failure behind itself), except the ones after the
# blank line below, which do not run in CI. The first two are curation tools
# with no pass/fail gate — read their output yourself, nothing exits nonzero.
npm run verify          # check pieces.json / pieces/ / README agree; no generation
npm run test-current    # shared page current contract with Forma
npm run test-drawings   # Parallax motion, lens geometry and SVG export formats
npm run collection-check # house look: default sat ≤ 0.06, ink 0.03–0.15 (heroes ≤ 0.035), from committed thumbs/
node tools/test-presets.mjs <slug>   # preset mechanism (one piece) + value/enum gate (all pieces, regardless of <slug>)
npm run test-bake-fresh -- --check-committed  # fresh exports render offline and match published scripts and defaults
npm run test-baked       # every downloads/*.html renders standalone, no shared/ present
npm run test-source      # Source buttons download exact unbaked piece files
npm run test-gallery     # gallery, editor, filters, navigation and paused rendering
npm run test-position    # spin, placement, touch, keyboard and export alignment
npm run test-interactions # Wake, orbit, animation, and baked-artifact browser QA
npm run audit-controls   # empirically check every shared+piece control moves pixels — LAST, deliberately

node tools/preset-sheet.mjs <slug>   # NOT run in CI — render a piece's presets for review
npm run collection-metrics           # NOT run in CI — hue/sat/ink per piece, as ROADMAP's table
npm run test-atmospheres             # ten full loops at 390 × 800, with a check for disappearing highlights
```

`npm run build` produces `thumbs/<slug>.png` (a screenshot of each piece's
canvas, captured at 1280×800) plus a `thumbs/<slug>.webp` twin the gallery serves
through `<picture>` (the PNG is the fallback and what `collection-check` reads;
`node tools/build.mjs --webp-only` adds twins from the committed PNGs) and `downloads/<slug>.html` (each piece's own
"Baked HTML" output, captured by clicking that piece's real export button,
never reimplemented) for every piece, then renders `index.html` at
the repo root from `tools/templates/gallery.html`, the manifest, and
`collections.json` (presentation-only grouping — `pieces.json` stays
untouched; the gallery groups/filters cards by collection, not by tag) —
the gallery page itself, with live hover and keyboard previews, per-piece
embed codes and downloads. All three
(`thumbs/`, `downloads/`, `index.html`) are committed.

It also produces `stills/<slug>.png` (an 800×800 square crop of the same
capture, full resolution rather than the thumbnail's half-scale) zipped into
`stills.zip` and linked from the gallery's top bar, and `catalogue.md` —
generated from `pieces.json` plus the live control list already exposed on
`window.__LF_SPECS__`, one entry per piece (blurb, tags, text-safe zone,
anchor, controls), so it can't drift. Both are committed alongside the
other three.

`tools/audit-controls.mjs` drives every control on every piece between
points across its full range with a seeded RNG and a manually-stepped
clock (so two identical-settings renders are pixel-identical — no noise
floor to reason about), then diffs sampled canvas pixels. It flags a
control DEAD if no pair of test points produces a visible change, and
exits non-zero if any control is DEAD, so CI actually fails on a
regression. Two pieces have shipped a control that read a value but
changed nothing (`mooring` and `relay`'s Scale) — both passed per-piece
review by inspection alone, which is why this exists as a script instead
of a one-off check. It drives controls via `window.__LF_PANEL__.setValue`
and reads `window.__LF_SPECS__`, not DOM position, so it survives whatever
widget a control renders as.

`tools/collection-metrics.mjs` measures the collection's spread — each
piece's colourfulness-weighted mean hue, mean saturation (raw, and the
chroma-floored figure the check gates on), and ink coverage (the fraction
of the frame it marks) — and prints ROADMAP's "Collection constraints"
table, sorted by ink, ready to paste. It decodes the committed
`thumbs/<slug>.png` itself with `node:zlib`, so it needs no browser and no
dependency, and it measures what was last built: run `npm run build` first
if a piece changed. There is no pass/fail gate — it answers "where is the
hue wheel open, and which density is under-served", which is a judgement a
human makes. The exception is `--check` (`npm run collection-check`), which
holds the same numbers against `docs/house-look.md` and exits non-zero on
any piece that breaks it, printing each failure and any recorded per-piece
override with its reason.

The gallery's live hover/keyboard preview loads pieces with `?preview=1`.
`shared/controls.js` checks for that flag and, when present, skips both
reading and writing `localStorage:<pieceId>` — so the preview always
renders a piece's defaults, never a visitor's own tuned settings from a
direct visit to that piece. A piece opened directly, with no query string,
persists exactly as before.

## Roadmap

[ROADMAP.md](ROADMAP.md) is the live plan. It covers the gap analysis
against a reference collection, the phases that close it, the line between
matching that reference's craft and copying its catalogue,
the limitations accepted along the way, and the constraints any new piece
inherits. The delivery log for earlier work is archived in
[docs/roadmap-history.md](docs/roadmap-history.md).

## Performance

The gallery runs a single live preview and stops rendering it when it
leaves the viewport. Piece editors suspend animation in hidden tabs.
Reduced motion starts with a still in editors and standalone files.
Editors let you opt into motion with Play. A paused editor redraws when
you change a control or resize the window.

Frame rate depends on the browser, canvas size and settings. Signal Sphere
builds its scene in slices and caps rendering at 30 fps and 1.3 million
canvas pixels. Try lowering Density first if playback feels slow.

- **Density** multiplies element count directly and is the control most
  likely to cost you frames.
- **Glow** adds a wider, dimmer stroke behind the main line.
- **Connection-based pieces** spend time finding neighbours. Relay uses
  a uniform spatial grid to limit the number of pairs it checks.

## Browser support

The [Atmospheres review](docs/reviews/2026-12-30-atmospheres/README.md)
used headless Playwright engines on Linux with a local HTTP server.
Each check sampled two frames of each piece, checked for visible marks and
motion, and exercised the gallery and mobile editor. The review
includes offline timing samples. The phone viewports were emulated.

| Engine | Version | Animated pieces | Gallery |
| --- | --- | --- | --- |
| Chromium | 151.0.7922.34 | 51/51 | 51 cards, 13 filters |
| Firefox | 153.0 | 51/51 | 51 cards, 13 filters |
| WebKit | 26.5 | 51/51 | 51 cards, 13 filters |

For local checks, `node tools/browser-matrix.mjs` samples the gallery and
all pieces in installed engines. `npm run test-gallery` exercises the
interactive editor and gallery in Chromium.

Two details affect local use.

- **Clipboard access** requires a secure context such as HTTPS or localhost.
  If a direct clipboard write fails, the gallery offers a manual copy prompt.
- **A piece opened directly from the filesystem will not run.** ES module
  imports are blocked over `file://` in every browser. Serve the folder — a
  baked export has no such problem, since it inlines everything.

## Known limitations

- Piece defaults (including the default palette) can change between
  versions, but a saved localStorage value always outranks the piece's
  default. If a piece looks different from its documented palette, click
  "Reset to defaults" in its control panel to pick up the current default.
- `dune`'s SVG export carries its line geometry only: the brink and the
  ripple lines, as polylines. Its film grain is raster by nature and is not
  in the SVG, embedded or otherwise. Use PNG export for the grain.
  `swell` exports every dot as a `<circle>`.
- PNG export has no transparent background, for any piece. Every piece
  repaints the full canvas opaque each frame — it's how the accumulation
  trail (and the grain technique) works at all — so there's no transparent
  region for `canvas.toBlob('image/png')` to export. Checked for ROADMAP
  Phase 5.3; giving every piece a real alpha channel would mean a
  render-architecture change across every piece, not a packaging fix.

## License

MIT
