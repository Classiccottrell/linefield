# linefield

Open-source, self-hosted generative line-art backgrounds. Paste a single
HTML file into any site to get an interactive, animated line-art
background — no dependencies, no build step.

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

Use the on-screen control panel to tune the piece, then click "Baked HTML"
to export a standalone file with your settings hardcoded, the panel
removed, and all shared code inlined — paste that file's contents into any
site with no other files required.

PNG export offers 2x and 4x resolution buttons.
"Source" downloads the piece's exact, unbaked `index.html` for modification.

## Using a piece in your own site

Three routes, in the order most people want them.

### 1. Bake it (recommended)

Open a piece, tune it with the control panel, then click **Baked HTML**. You
get a single self-contained `.html` file with your settings hardcoded, the
control panel removed, and every shared module inlined. No dependencies, no
build step, nothing else to copy. Paste its contents into a page, or serve
the file as-is.

This is the primary path and the one the project is designed around.

### 2. Embed an iframe

If the piece is hosted somewhere, point at it:

```html
<iframe src="https://example.com/pieces/flow-field/"
        style="border:0;width:100%;height:100%"></iframe>
```

The gallery's **Copy embed** button produces exactly this. The piece stays
updatable and fully isolated from your page's CSS — but it is a frame, with
a frame's layout and accessibility implications.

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

This is exactly what the Baked HTML export does, and you can do it by hand.
Open a piece's `index.html` (or a baked file) and add one script **above**
the existing `<script type="module">`:

```html
<script>
  window.__LF_BAKED_VALUES__ = {
    scale: 1, speed: 0.6, stroke: 1, opacity: 1,
    saturation: 0.5, colorMode: 'gradient', hue: 210, hueB: 260,
    colorA: '#3399ff', colorB: '#aa00ff',
    glow: 0, angle: 0, motion: 1, phase: 0,
    invert: false, density: 0.8,
  };
</script>
```

It has to come first: the piece reads the global while its module script is
evaluating, so a script placed after it runs too late.

The global suppresses the control panel only. A piece's export-button row
(`Baked HTML`, `Source`, `PNG`, `SVG`, `Copy AI Prompt`) is static markup in
`index.html`, so hand-setting the global leaves it on screen — the Baked
HTML export removes it separately, along with anything else marked
`data-lf-panel`. Delete or hide that `<div class="lf-export-row">` if you
are configuring a piece by hand and don't want it visible.

Every one of the 16 shared controls may be set this way, plus any
piece-specific control — check that piece's `extraControls` for its names.
But unlike the real Baked HTML export, which always writes every control's
current value, a hand-written object is used as-is: it is not merged with
the piece's defaults. Any control you omit reads as `undefined`, which
breaks rendering (an untuned canvas, no visible strokes) rather than
falling back to a default. Set every control the piece defines — copy the
full list above and edit values, don't trim it. Unknown keys are ignored.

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

A preset is a partial set of controls composed over that piece's own defaults,
not a full snapshot. Anything a preset does not name falls back to the piece's
default, so switching between two presets never leaves a control stranded at
the previous one's value. This is deliberately the opposite of
`window.__LF_BAKED_VALUES__`, which is used exactly as given.

Open a piece at a preset directly with `?preset=<name>`, for example
`pieces/longwave/?preset=ink`. An unknown name is ignored and the piece opens
normally, so a stale link still works. Moving any slider clears the active
chip, since the configuration is no longer that preset. Picking a preset
persists like any manual tuning, and "Reset to defaults" still returns to the
piece's own defaults.

Presets live in each piece's own control panel. The gallery does not surface
them — a homepage of eighteen cards each carrying five swatches was more
inventory than invitation.

## Gallery

`index.html` at the repo root shows every piece with live previews,
filtering, and per-piece downloads. Serve the repo and open `/`:

```bash
npx serve .
```

It is generated from `pieces.json` by `npm run build` — see "Gallery build
tooling" below and CONTRIBUTING.md.

## Pieces

- `borrowed-velocity` — open spacecraft trajectories light up as they swing past the night side of a planet
- `flow-field` — particles confined to one soft, organic region around a quiet central void, trailing hairlines that brighten only where they cross
- `contour-grid` — the contour lines of one island, cropped as a single landform with its summit as the brightest point
- `moire` — two gratings of straight lines in one disc, rocking so broad moiré bands sweep across it
- `orbitals` — a tilted ring of hairline arcs, each turning at its own rate, whose overlaps gather into one bright crescent that travels slowly round
- `grain-field` — fine grain gathered into one soft drifting cloud with a long falloff — the quietest piece, and the home-page hero
- `wireframe-lattice` — one finite lattice sheet with crisp edges, floating tilted in space and flexing, its fold catching the light where it turns edge-on
- `longwave` — a band of hairlines riding one long wave, pinching together at its nodes
- `relay` — a canopy of branching hairlines grown from one root, a pulse climbing to the tips
- `infall` — hairline streamlines spiralling into one small, bright core
- `mooring` — one rope of twisted hairlines rising into a single loose loop; the crossing glows
- `funnel` — a funnel seen side-on: stacked hairline ellipses narrowing to one bright tip, slowly twisting
- `rainfall` — sparse vertical streaks falling at their own speed, gathered in a veil that leaves the left third quiet
- `lacuna` — broken caustic arcs gather around an off-centre calm zone
- `parallax` — parallel diagonal lines part around an unseen volume, near strands heavier than the finer distant ones
- `cipher-bloom` — a compressed oblique band of shifting glyph fragments, drawing a small bright core along its own length
- `driftwork` — tangent-aligned ellipse links follow two crossing currents, brightening by accumulation where they meet
- `pleat` — two folded bands of ivory marks, divided by a clean cut of empty space where they don't touch
- `globe` — a tilted sphere drawn only in parallel latitude slices, with no meridians, crowding and brightening toward one lit limb
- `dune` — one wind-cut ridge built from film grain, lit by a low raking light, with faint ripples crossing its lit face
- `swell` — a single ocean swell rising on a diagonal, drawn as a halftone screen whose dot size carries its light
- `contrail` — one trail of hairlines, tight and bright at its head, loosening and breaking up as it ages along a long arc back to the frame's edge
- `bristle` — one S-shaped brush swipe of about 300 hairline bristles, thin at both ends and breaking into dry streaks toward its end
- `louvre` — a blind of tilted hairline slats crossed by one slow beam of light, which brightens the band it passes and carries a few drifting motes
- `fracture` — one long jagged crack across a full-bleed field of faint diagonal hairlines, its two plates breathing apart so the lines misalign and brighten toward the light inside it
- `magnetosphere` — a tiny quiet body whose field is pushed in on the sunward side and drawn out into a long tail of hairlines that pinches and flares where it reconnects, with a solar-wind stream piling into a bow shock ahead of it
- `dust-lane` — a disc galaxy seen almost edge-on in fine stipple, its bright bulge cut by a ragged dark lane of dust that the turning disc carries along
- `tidal-bridge` — a torn, C-shaped stream of stippled stars arcing between two galaxies off-frame, knots condensing along it around one bright, lumpy knot mid-stream
- `terminator` — a cratered planet from low orbit in stipple, its ragged day/night line coming down the frame as crater rims flare along it and peaks catch light out in the night
- `dark-nebula` — one billowed dust cloud carved out of a stippled starfield as pure negative space, its upper-right face lit by a hidden star in stipple and fine wisps
- `beacons` — one drawn mountain range at night in stipple and hairlines, where fires catch from summit to summit so the light walks along the chain and wraps round
- `high-pass` — a jagged peak in cross-section, the wind tearing a plume of spindrift off its crest that sags into the lee and frays downwind in clumps
- `old-road` — a pale track winding toward the viewer over dark moonlit moorland in fine stipple, dropping out of sight behind each rise and coming back in fragments toward the horizon on a slow walk up the road
- `signal-sphere` — a very large night planet filling the bottom-right corner in stipple, its city lights and links drawing themselves along the edge that rolls into view and growing denser the longer you watch, under a shimmering airglow limb and a deep-space sky
- `docking-approach` — A vessel approaches an illuminated berth through a succession of open station trusses.
- `rift-survey` — A moving scan descends a fractured canyon wall, crosses a narrow floor and climbs the far rim.

Every piece shares 14 visual controls (scale, speed, stroke, opacity,
saturation, color mode, color A, color B, glow, angle, motion, phase,
invert, density) plus its own piece-specific control. Color
mode switches between a single hue (Solid) and a two-stop blend (Gradient,
the default — every piece's own look); Color A/B are hex pickers, B shown
only in Gradient mode. `density` multiplies the piece's base element count.
`wireframe-lattice`, `funnel`, and `globe` also provide Pitch and Yaw
controls; Angle is roll, and
dragging the canvas orbits the camera on direct piece pages. Gallery
previews disable drag-to-orbit.

The panel itself is sectioned into Interactions (Pitch/Yaw on the 3D pieces),
Color, and Visual — each a
collapsible header with its own open/closed state, persisted per piece.
Interactions opens by default; Color and Visual start closed, so the panel
fits on screen at rest. Reset is a sticky footer, always visible at the
panel's bottom edge regardless of scroll position. Below ~640px the panel
docks as a bottom sheet, collapsed to a handle by default.

On wider screens the panel can be dragged by its header to anywhere in the
viewport. A move of under 4px still counts as a click, so the header keeps
its collapse toggle. The panel stays clamped inside the window and is
re-clamped on resize. Its position is saved per piece, alongside the tuned
values. The mobile bottom sheet can't be dragged.

Wake is a separate, opt-in pointer-trail overlay for any canvas — not a
piece, and not baked into piece exports. It's promoted to the top of the
gallery (`interactions/wake/`) and both home-page directions. Its public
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
npm run collection-check # house look: default sat ≤ 0.06, ink 0.03–0.15 (heroes ≤ 0.035), from committed thumbs/
node tools/test-presets.mjs <slug>   # preset mechanism (one piece) + value/enum gate (all pieces, regardless of <slug>)
npm run test-bake-fresh  # bakes every piece live, rather than reading committed downloads/
npm run test-baked       # every downloads/*.html renders standalone, no shared/ present
npm run test-source      # Source buttons download exact unbaked piece files
npm run test-interactions # Wake, orbit, animation, and baked-artifact browser QA
npm run audit-controls   # empirically check every shared+piece control moves pixels — LAST, deliberately

node tools/preset-sheet.mjs <slug>   # NOT run in CI — render a piece's presets for review
npm run collection-metrics           # NOT run in CI — hue/sat/ink per piece, as ROADMAP's table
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
the gallery page itself, with live hover/keyboard previews and per-piece
"Copy embed" / "Download" actions revealed on hover or focus. All three
(`thumbs/`, `downloads/`, `index.html`) are committed.

It also produces `stills/<slug>.png` (an 800×800 square crop of the same
capture, full resolution rather than the thumbnail's half-scale) zipped into
`stills.zip` and linked from the gallery's intro copy, and `catalogue.md` —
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

All pieces hold 60fps at their default settings on ordinary hardware. The
two heaviest were measured at their worst case — `relay` at density 2.0
with reach 200, and `infall` at density 2.0 — and both held 60fps.
`signal-sphere` is the exception by design: it draws a few hundred thousand
stipple dots a frame, so it is capped at 30fps and at 1.3 million canvas
pixels (a larger window is upscaled by CSS), and builds its scene in slices
of about 10 ms so the page never freezes while it does.

What costs the most, in order:

- **Density** multiplies element count directly and is the control most
  likely to cost you frames.
- **Glow** draws each stroke twice. It used to use canvas `shadowBlur`,
  which costs a blur pass per draw call and took `grain-field` from 60fps to
  2.7fps; it is now a wider, dimmer underlay stroke instead, which is
  cheap enough to leave on.
- **Connection-based pieces** — `relay` links each node to its neighbours.
  It uses a uniform spatial grid rather than checking every pair, without
  which it would degrade quadratically as density rises.

One thing that is not a performance problem but looks like one: browsers
throttle animation in background tabs, so pieces that build their image from
accumulated trails — `flow-field`, `infall` — look wrong if you switch
away and back. They recover within a second.

## Browser support

Tested by loading every piece and the gallery in each engine and checking
that the canvas draws, keeps changing, and logs no errors. Run via
`node tools/browser-matrix.mjs`; see that script for exactly what it checks.

| Engine | Version tested | Pieces | Gallery |
|---|---|---|---|
| Chromium | 151.0.7922.34 | 12/12 | 12 cards, 10 chips, hover-query=true, clipboard=true, 0 errors |
| Firefox | 153.0 | 12/12 | 12 cards, 10 chips, hover-query=true, clipboard=true, 0 errors |
| WebKit | 26.5 | 12/12 | 12 cards, 10 chips, hover-query=true, clipboard=true, 0 errors |

All three engines were installed locally and actually launched — nothing in
this table is inferred. Measured with Playwright's bundled engine builds,
headless, on macOS arm64, served over `http://localhost`. Playwright's
WebKit is a WebKit checkout, not Safari, and its Chromium is not a Chrome
release build — read the rows as engine-level evidence, not as a claim
about a specific shipped browser.

Not tested, but inferred from what the code uses — Canvas 2D, ES modules,
`URLSearchParams`, `matchMedia('(hover: hover)')` — any browser released
since roughly 2020 should work. Older browsers without ES module support
will not.

Two things to know:

- **Copy embed needs a secure context.** `navigator.clipboard` is
  unavailable over plain `http://` on a non-localhost host, so the gallery's
  copy button will not work on an insecurely served deployment. (Tested here
  over `http://localhost`, which counts as a secure context — that's why
  `clipboard=true` above; a non-localhost `http://` deployment was not
  tested and would show `clipboard=false`.)
- **A piece opened directly from the filesystem will not run.** ES module
  imports are blocked over `file://` in every browser. Serve the folder — a
  baked export has no such problem, since it inlines everything.

## Known limitations

- Piece defaults (including the default palette) can change between
  versions, but a saved localStorage value always outranks the piece's
  default. If a piece looks different from its documented palette, click
  "Reset to defaults" in its control panel to pick up the current default.
- SVG export doesn't reflect the Angle control for `rainfall`, the one
  piece left that still rotates the whole scene via a canvas transform
  (`ctx.rotate`): its path points are recorded before that rotation is
  applied, so the exported SVG shows the unrotated geometry. `contour-grid`,
  `longwave` and `mooring` were rewritten in Phase 2 to compute rotated
  points directly, so their exports already match the canvas. Use PNG
  export if you need `rainfall`'s rotated view.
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
