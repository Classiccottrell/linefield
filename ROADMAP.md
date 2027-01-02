# Roadmap

The live plan for linefield. The delivery log for everything before
2026-09-27 (Chunks 1–18: the collection redesign, Wake, the home page, the
specimen-grid gallery, the docs pages, and the refinement passes) is archived
intact in [`docs/roadmap-history.md`](docs/roadmap-history.md). That file is
a record and is never edited to reflect later decisions.

Read this file before starting work, and update it in the same commit as the
work it describes. Work goes one named chunk at a time (see
[Delivery rules](#delivery-rules)).

---

## Atmospheres · 2026-12-30

**[Play all ten drawings](docs/reviews/2026-12-30-atmospheres/atmospheres.html)**
in one downloadable file. [Open the review](docs/reviews/2026-12-30-atmospheres/README.md)
to compare four revisions, six new compositions, their five looks and the
full [51-piece sheet](docs/reviews/2026-12-30-atmospheres/collection.webp).
The 45 existing pieces keep their addresses and preset choices. Weather
brings the collection count to 12. All six new compositions turn and tilt.

| Collection | Try this |
| --- | --- |
| Weather | Drag through **Thunderhead**, then reverse Wind shear. In **Fog Bank**, lengthen the fall and follow the mist over the saddle. |
| Surfaces | In **Bias Cut**, close all three cuts, increase Camber and reopen them. Turn the paper edge-on to see the folds. |
| Deep Sea | Lean **Vent Plume** against the current. Bend the shaft of light in **Marine Snow** and follow one contraction along **Siphonophore**. |
| Old Roads | Follow the wheel tracks between two rises in **Old Road**. Watch all six possible summits on a phone in **Beacons**. |
| Volumes | Draw the corners of **Wireframe Lattice** apart with Tension. Lift Belt in **Globe** to gather the parallels into one moving band. |

**Review in motion.** The [new drawings](docs/reviews/2026-12-30-atmospheres/wide-1.webp),
[revisions](docs/reviews/2026-12-30-atmospheres/wide-2.webp) and [phone views](docs/reviews/2026-12-30-atmospheres/portrait.webp)
show where copy can sit. `npm run test-atmospheres` steps through a full
cycle of every changed drawing and checks that the first and final frames
match. It also follows the brightest details in Beacons across the phone
screen and tests immediate printing. Old Road now [skips unseen ground](docs/reviews/2026-12-30-atmospheres/README.md#old-road-drawing-speed).

**Taking a drawing with you · 31 December.** On a phone, open Export
with Controls expanded. Spin, Move and Controls disappear together.
Escape brings them back with the same sheet open. Download HTML takes
the animation and its settings. The editor and export tools stay behind.
Pause the gallery, editor or offline comparison and switch the system’s
reduced motion preference on and off. The drawing holds that frame
until you press Play.
[See how to check the files](docs/reviews/2026-12-30-atmospheres/README.md#standalone-drawings).

**Drawing speed · 1 January.** Drag Wireframe Lattice with Dense selected.
The light and the grid now share a single projection. Globe reuses each
circle and Old Road shares the work of finding the horizon. The
[frame timings and print comparisons](docs/reviews/2026-12-30-atmospheres/README.md#time-to-draw-a-frame)
cover both screen sizes and the same views in three browsers.

**After a quick spin · 1 January.** Flick a drawing in the editor
and tap Front as soon as you lift your finger. The first tap restores
the angle. Try Move and Center, then try Done in the gallery. You can
scroll the page over the picture again. The standalone files keep the
placement math and palette. The colour picker and gesture controls
remain in the editor.

**One Export menu · 2 January.** All 51 drawings share one Export menu.
The editor handles common downloads and each drawing supplies its own
print and SVG geometry. For one weather study, run
`npm run test-atmospheres -- thunderhead`. Run `npm run audit-controls` or
`npm run test-interactions` by hand when investigating a control or gesture.
The [standalone files](docs/reviews/2026-12-30-atmospheres/README.md#standalone-drawings)
together take up 1.20 MB.

Physical device review and the release version and date remain open.

---

## Axis spin · 2026-12-28

[Watch Manta Crossing turn](docs/reviews/2026-12-28-spin-axis/spin-manta-crossing.webp)
and [compare the views](docs/reviews/2026-12-28-spin-axis/README.md).

**Gesture.** Start in Spin. A sideways drag turns the featured drawing
or the editor canvas about the artwork's pivot. The angle wraps through
a full circle. Front recovers the starting angle. Move and Center handle
placement separately. On a touch screen, tap Spin or Move on the feature
to begin and Done to return to scrolling.

| Drawings | Motion | Check |
| --- | --- | --- |
| 23 with two axes | Spin horizontally and tilt vertically | Look behind the ridges in Folded Distance, or turn the tunnel in Docking Approach broadside. |
| Signal Sphere | Turn the planet around its pole | Pause playback and turn the lights under a stationary sky. |
| 21 flat compositions | Turn the drawing in its plane | Rotate Flow Field and Swell without changing the direction of the marks. |

**Keep existing work.** All 45 compositions and 225 presets remain in
the gallery. A previously saved angle becomes the starting view. The
gallery carries an explicit turn into Open editor or Download HTML.
The original poster and the card download keep their published views.

**Verification.** `npm run test-position` turns each paused drawing,
checks the pixels while held, restores the original frame, then checks
a separate move. It exercises continuous turns, touch input, keyboard
controls, preset changes, migration, reload and offline exports. For
Dark Nebula it compares both PNG sizes and SVG saved immediately after
a turn with files saved after the stars finish redrawing.
`npm run test-gallery` compares each featured camera with its baked file.
The review includes the front, a quarter turn, the rear and tilted views.

---

## Moving scenery · 2026-12-28

**[Review the artwork and placement examples](docs/reviews/2026-12-28-moving-scenery/README.md).**
Scenery brings the library to 45 compositions in 11 collections. The three
new drawings suggest a landscape through line spacing, reflected light and
occlusion. The six earlier studies remain available in their collections.

| Composition | What to try | Loop at Speed 1 |
| --- | --- | --- |
| Folded Distance | Widen the valley and watch one slope disappear behind the next. | 32 s |
| Veil Current | Increase Fold depth until the ribbon doubles back on itself. | 26 s |
| Salt Meridian | Lower the disc and stretch its reflection with Surface drift. | 28 s |

**Frame the drawing.** Choose Move to position the featured drawing
or an editor canvas. Open editor and Download HTML keep the gallery
view. Switching the feature leaves previous editor settings alone.
Position X and Y, arrow keys and Center work independently of Spin.

**Drawing speed.** Folded Distance reuses ridge heights and wave terms.
Veil Current shares the taper of its filaments. Salt Meridian keeps the
size and phase of each glint. The renderer skips marks outside the canvas
while retaining them for SVG. [Measurements](docs/reviews/2026-12-28-moving-scenery/README.md#drawing-speed)
and [the six controls side by side](docs/reviews/2026-12-28-moving-scenery/sweep.png)
show the effects at different densities and settings.

**Check the result.** `npm run test-position` compares the overlapping
pixels of each paused drawing before and during a drag. It exercises the
featured drawing, gallery isolation, Spin, keyboard access, touch and
saved settings. A placed Salt Meridian is checked against its SVG, 2× PNG
and offline HTML. Review the [full collection](docs/reviews/2026-12-28-moving-scenery/catalogue.png)
at card size and check the [three new loops](docs/reviews/2026-12-28-moving-scenery/cycles.png)
in motion before merging.

---

## Field studies · 2026-12-24

**Review the drawings.** [Six new compositions and thirteen before/after pairs](docs/reviews/2026-12-23-field-studies/README.md) compare the new work with the gallery at `220b3fd`. The library grows from 36 to 42 pieces and from seven to ten collections. Each new collection pairs two distinct kinds of movement. [Headline examples](docs/reviews/2026-12-23-field-studies/README.md#using-the-drawings-behind-a-headline) show the recommended text positions on wide and narrow screens. Spiral Court uses the lower left to avoid the approach of the outer railing.

| Collection | First composition | Second composition |
| --- | --- | --- |
| [Deep Sea](https://classiccottrell.github.io/linefield/?collection=deep-sea) | Lantern Bell sends a pulse down a jellyfish’s folded arms. | Manta Crossing carries a wave from each shoulder to the wingtip. |
| [Architecture](https://classiccottrell.github.io/linefield/?collection=architecture) | Tidal Arcade breaks a moon’s reflection into short moving strokes. | Spiral Court follows a handrail down a turning stair. |
| [Botanicals](https://classiccottrell.github.io/linefield/?collection=botanicals) | Seed Clock releases tufts from the windward rim of a dandelion. | Night Bloom opens a lily in staggered layers above ripples. |

**Make the subject legible at card size.** Driftwork crosses two woven bands. Parallax bends the field around a lens. Contour Grid has a quieter edge and a brighter summit. Globe, Orbitals and Magnetosphere have stronger rim and crossing light. Rainfall and Grain Field keep their lower ink budget behind page copy. Old Road adds a far ridge. In Space, look for the edge of the dust in Dark Nebula, banking flight paths in Borrowed Velocity, cross-sections in Rift Survey and the approach lights in Docking Approach.

**Follow one drawing through the product.** The featured preview and the cards share one live animation. Filter, search and save pieces, then open an editor, pause a frame or hide the controls. Collection links preserve the gallery context. Each new drawing exposes two subject controls and five tuned presets. The new drawing helper redraws paths at the requested PNG resolution, preserves stroke widths and opacity in SVG and uses normal alpha compositing so overlapping sheets of tissue and linework keep their detail. The gallery supplies the authored default. A baked export from the editor carries the visitor’s settings.

**Drawing speed.** Lantern Bell, Manta Crossing and Night Bloom reuse geometry shared by many lines within a frame. The manta also keeps its underlying wing mesh across frames until the density changes. [Measurements and visual comparisons](docs/reviews/2026-12-23-field-studies/README.md#drawing-speed) cover gallery, desktop and phone layouts. At maximum density the manta went from 31 to 52 fps at gallery size in the software renderer.

**Release checks.** Review the committed thumbnails together and run the full gates below. `npm run test-drawings` checks Parallax at zero and full lens depth and verifies SVG stroke widths, opacity, dots, polygons and text. `npm run test-gallery` exercises navigation, saved pieces, the embed destination, touch controls, reduced motion and the new PNG and SVG downloads. The release checks also compare the published metadata and standalone scripts against current source. Review the two formats separately. SVG carries geometry, while PNG keeps the canvas effects. Phone checks use emulated viewports. Sustained frame rate on physical devices and final art direction remain human review items.

---

## Space collection release plan · 2026-12-09

**Product promise.** A designer can choose an original moving composition for a page, recognize its subject at gallery size, tune the movement, and download that same look. Space is the first collection to prove it. The three proposed experiences take the viewer past a planet, across a surface, then inside a structure. Each needs its own camera position, rhythm and use of empty space.

**Starting point.** Main at `8d567d2` has 33 pieces, six in Space. Terminator's crater rims are a useful reference for scale and lighting. Borrowed Velocity is a full gallery candidate on a draft branch. Rift Survey is a playable study there. The docking approach is a proposal. Compare all six published pieces and the two drafts side by side before changing their relative brightness. [Eight-frame sheet](https://github.com/Classiccottrell/linefield/blob/ff38f1c37e5a323be6d2a0c375b6c345f47ade90/docs/reviews/2026-12-07-space/space-collection.png) · [Playable study sources and previous checks](https://github.com/Classiccottrell/linefield/pull/39)

### December 9 review build

Borrowed Velocity, Rift Survey and Docking Approach now have editable source, a standalone HTML download, thumbnail, square still and five presets. Open the Space collection to compare them side by side. The gallery puts the three new works first. The older six remain available. The release also revises the wheel tracks in Old Road, ground lighting in Beacons, the illuminated fold in Wireframe Lattice and the crescent on Globe. The 36 gallery thumbnails total 408,216 bytes in WebP. The PNG fallbacks total 2,146,311 bytes. [Nine-piece collection and before/after sheets](docs/reviews/2026-12-09-space/README.md)

### Build order

This queue sets the next release priorities. The December 5 queue below records the wider backlog. Work through one named piece per implementation PR and apply the existing collection and export contract.

| Order and dependency | Artistic and implementation work | What to look for |
| --- | --- | --- |
| 1 · Flyby, starts on #39 | Revise Borrowed Velocity. Give the dark planet a short crescent at closest approach, interrupt the tracks behind its limb, concentrate light at the bend, and vary the outbound direction of a few track heads. Keep the open left side useful for a headline. | In the default thumbnail, a viewer can point to the planet and trace the turn. At normal speed, the eye can follow one craft continuously around the bend. Deflection changes the route. Compare old and new at the same phase and crop, then place both beside Magnetosphere. |
| 2 · Surface survey, after the flyby review | Take Rift Survey out of the review folder into a full piece. Draw a broken near rim, a distinct far wall and a narrow floor. Let the moving scan reveal depth as it crosses. Select a resting cross-section that still describes the trench. Wire Scan into the shared controls, five presets, reduced motion and exports. | Pause before, over and beyond the floor. The three frames show different information. Scrubbing forward and backward returns to the same cross-section. On a phone the rim and floor remain separated. Compare beside Contour Grid at thumbnail size. |
| 3 · Docking approach, after the first two are reviewed together | Prototype a first-person approach through sparse foreground trusses toward an offset illuminated aperture. Use large, infrequent near passes, slow movement in the middle distance, and a stable destination. First build a short approach, arrival and seamless return. Choose the final title after the originality check. | Inspect three stills for near, middle and far depth. Play two loops and watch the aperture through the transition. The phone crop retains a destination. A reduced-motion frame reads as an architectural space. Promote to gallery, controls and exports once the prototype holds up beside the flyby and survey. |
| 4 · Curate and present Space, after the pieces are accepted | Set the order of accepted works with the six published pieces. Choose useful entry frames, write short copy describing the actual motion, and verify the gallery opens directly into each pictured view. Build gallery thumbs, square stills, catalog, downloads and stills archive. | Show the full collection at its actual card size, each addition in a wide layout behind a real headline, and the same pieces on a narrow phone. Distinguish the flyby, scan and approach by their silhouette and motion with titles hidden. The published entry and downloaded file reproduce the selected look. |
| 5 · Refine existing pieces, informed by the Space review | Return to Old Road and Beacons individually for route and beacon-chain readability. Then review Wireframe Lattice and Globe for one dominant fold or limb. Use the recent Lacuna and Contour Grid revisions as before/after examples. | Inspect each proposed change alongside its own collection and in the context where it ships. A viewer can trace the road or beacon sequence at card size, and tell the two volume studies apart. Keep evidence of any piece that already works and concentrate changes on the remaining weak frame. [Ranked catalog audit](docs/reviews/2026-12-05-catalog.md) |
| 6 · Release the collection, after 4 | Review mobile navigation and WebP candidates against the final assets. Check keyboard, touch, pause, reduced motion, narrow crops, load size and sustained motion on a physical phone and desktop. Rebuild and test the shipping files with the full collection suite. | Start at the gallery, open each accepted Space piece, edit it, export it, then open the export offline. Recheck the deployed gallery and stills ZIP against the reviewed build. Record browser/device and frame times for both default and dense settings. Release can proceed independently of the follow-on catalog restorations in row 5. |

### What each art review contains

1. Lead with a playable file, a matched before/after for revised pieces, one full loop and a still at the intended rest frame. For new work compare with the two nearest neighbors in the collection. The question for a fresh viewer is what happened and where their eye went first.
2. Show the real gallery card, a 1280 × 800 full composition and a 390 px phone layout. Put a headline in the declared safe area. Compare all five presets at the same seed and time. At least two should materially change the arrangement or movement a designer can use.
3. Exercise the piece-specific control at minimum, default and maximum, then check reduced motion, focus and touch. Verify the fresh bake captures a user's edits, the gallery download opens offline with its defaults, and PNG/SVG preserve the intended framing. Follow the source and archive contracts in [CONTRIBUTING.md](CONTRIBUTING.md).
4. Before release run build, verify, collection-check, test-current, test-bake-fresh, test-baked, test-source, test-interactions and audit-controls. Review the generated files in the PR. Carry the owner's visual decision and the evidence into the next piece. The two study names are provisional pending the project's private name check.

The React Bits sample showed how a piece-specific control, distinct presets and a page-context preview can make an animation easier to judge. Here the primary controls govern a trajectory, a scan and an approach. Each should help the viewer understand a different event. After the independent releases, exercise the existing Forma pairing with the published `funnel` bake and shared pointer, pause and offline behavior. Keep the broader masking study in L2 for a later collection. [Reference observations](https://github.com/Classiccottrell/forma/blob/ba21707/app/reviews/2026-12-05-review.md) · [Forma roadmap](https://github.com/Classiccottrell/forma/blob/main/REACT_BITS_PRODUCTION_ROADMAP.md)

## The reference, and the line we don't cross

This roadmap measures linefield against an external reference collection,
deliberately left unnamed in this repo. It sets out to meet that
collection's **craft bar**: its restraint, composition, line quality, and
presentation.

It does **not** set out to reproduce its **catalogue**. Concretely:

- Never reuse a reference piece name, description, alt text, preset name,
  still, or line of code.
- Never design toward a specific reference piece. If a new or reworked piece
  reads as "their X", that is a defect, the same as a control that changes
  nothing.
- Generic concepts are fine. Line art, wireframes, a hue slider, and a
  baked-HTML export are a genre, not a product. Naming and copy are ours.

**Known overlap.** Seven linefield piece names and one INSPIRATION stub
name collided with the reference. Chunk 1.1 renamed all eight (see its
table). An audit of INSPIRATION then retired several stubs that described
reference pieces outright (see INSPIRATION's originality audit). Several
live concepts were close as well (see Phase 1).

The avoid-list of reference piece names, and how to check a candidate name
against it, are kept out of this repo on purpose: in the maintainer's
untracked `.local/reference-avoid-list.md`. Check every new name there
before using it.

---

## Gap analysis (observed 2026-09-27)

Method: the reference's public material, compared against the live
gallery at <https://classiccottrell.github.io/linefield/> and
`npm run collection-metrics` on `main` at `6be3d9c`. This only covers what
was actually observed; nothing here is inferred.

| | Reference | linefield today |
|---|---|---|
| **Palette** | Monochrome white on near-black. One bright focal point per piece. Colour is available but is never the identity. | Every piece has an authored, saturated hue. 9 of 18 have mean saturation ≥ 0.30 (`flow-field` 0.80, `moire` 0.58, `funnel` 0.51). |
| **Composition** | One legible object, centred in a square frame, surrounded by a lot of empty space. | Many edge-to-edge fields: `contour-grid`, `longwave`, `relay`, `rainfall`, `grain-field`, `moire`. |
| **Line craft** | Hundreds of hairlines. Form emerges where they accumulate brightness. | Several pieces draw a few heavier strokes (`longwave`: seven ribbons; `mooring`: a handful of cables). |
| **Materials** | A second family of soft, film-grain lit volumes alongside the linework. | Line, dot, glyph, ellipse and rectangle marks only. No lit-volume technique. `grain-field` is sparse specks. |
| **Scale** | A much larger catalogue, grouped into named collections. | 18 pieces and a flat list of 15 tags. |
| **Packaging** | Ready-made stills of every piece, and a per-piece catalogue. | Five exports (Source, AI prompt, Baked HTML, PNG 2x/4x, SVG). Gallery thumbnails, but no stills pack and no collection-level catalogue. |
| **Presentation** | Art-first cards with one small label. Ruler-style sliders. A display face paired with a label face. | Cards carry a title, blurb, tags, three buttons and the same boilerplate paragraph. Standard range sliders. Monospace throughout. |

**The biggest delta is palette.** Next are composition and line craft.
All three show up in a single side-by-side glance, and closing them is what
most of this roadmap is for.

**Where linefield is already ahead, so keep it:** more shared controls (16).
Free and MIT. Wake. Drag-to-orbit on the 3D pieces. An
automated gate suite (control audit, fresh/committed bake, source export,
interactions, collection metrics) that the reference gives no sign of
having.

---

## Delivery rules

- **One named chunk at a time.** Each chunk ends with a preview, a short
  change summary, and an explicit list of anything unresolved. A finished
  chunk does not expand into the next one.
- **Run the gates before calling a piece done:**
  `node tools/build.mjs --verify-only`, `npm run test-drawings`,
  `npm run test-bake-fresh -- --check-committed`,
  `npm run test-baked`, `npm run test-source`, `npm run test-gallery`,
  `npm run test-position`, `npm run test-interactions`,
  `npm run audit-controls`. Regenerate `thumbs/` and `downloads/` with
  `npm run build`; never hand-edit generated output.
- **Judge the collection, not the piece.** Judge it at the shipping viewport,
  side by side with the rest of the collection. Check the originality line
  above too.
- **One branch and one PR per chunk, off current `main`.** The owner reviews
  and merges.
- **Concurrent agents get separate worktrees.** Sharing one directory has
  already cost uncommitted work once (see history, Chunk 11).

---

## Production queue (reconciled 2026-12-30)

The 33-piece quality review led to the changes below. The current art
review covers all 51 drawings. Preserve the original catalogue and use
the delivery rules for each subsequent change.

| Order | Named chunk | Done when |
| --- | --- | --- |
| L1 (in review) | **Catalog quality review.** [First sheet](https://github.com/Classiccottrell/linefield/pull/35), [Lacuna](https://github.com/Classiccottrell/linefield/pull/37) and [Contour Grid](https://github.com/Classiccottrell/linefield/pull/38). The [next four comparisons](docs/reviews/2026-12-30-atmospheres/revisions.webp) cover Old Road, Beacons, Wireframe Lattice and Globe. | Review the paired images and the full loops on desktop and phone. |
| L2 (in review) | **Masking material study (Phase 4.3).** Bias Cut opens three tapered slits across a folded sheet of grain. The editor and download keep that title at the stable `grain-mask` address. [Control comparisons](docs/reviews/2026-12-30-atmospheres/controls-1.webp) include the continuous sheet at minimum Cut width. | Compare with Fracture and Pleat and judge the silhouette in motion. |
| L3 | **Wake and Forma integration.** Define Wake cursor-mode ownership on a composed page, then add a bounded response without altering standalone pieces. Expand flow publication only when a specific scene benefits. | Standalone captures stay byte-identical; a composed scene proves pointer, flow, pause/reduced motion and teardown, including a baked offline page. |
| L4 | **Gallery and export hardening.** Review mobile navigation, image cost, keyboard/focus, source versus baked guidance, and transparent-PNG demand using the shipped gallery. PRs #32 and #33 already cover navigation/favicons and WebP thumbnails; review those before duplicating work. | Phone/desktop screenshots and keyboard checks pass; each export opens as promised. Any transparency work has a separately approved render design because Phase 5 found it is not a small export switch. |
| L5 | **Release review.** Re-run the complete gate suite, compare the current 33-piece sheet and hero at shipping sizes, review offline downloads and document known limitations. | Owner accepts the visual collection and chooses the version/date; CHANGELOG is ready for that cut. |

Old draft PR #31 targets `synapse`, which became `relay`; it cannot be
merged into the present catalog as written. Old roadmap PR #30 describes
an 18-piece baseline and is superseded by this queue. Lacuna PR #29 was
closed after its useful composition was retuned on current main in PR #37.

---

## Phase 0 — Baseline

- [x] `main` is clean at `6be3d9c`, and all 18 pieces are verified.
- [x] Codex's uncommitted Sep-24 continuation is preserved on
  `codex-uncommitted-work-sep24` and opened as draft **PR #18** for review.
  It is not merged: its `tether` (now `mooring`) rework converges on a
  reference piece, and it rewrites closed history.
- [x] The draggable control panel (PR #17, `53dcfe9`) is documented in
  README and CHANGELOG.
- [x] Chunk history is archived to `docs/roadmap-history.md`, and this
  roadmap is written.
- [x] `AGENTS.md` now points here instead of at the finished redesign
  (PR #5). It adds the originality rule, and requires every chunk to use
  its own worktree and leave nothing uncommitted. The owner signed off on
  2026-09-27.
- [x] Backfill CHANGELOG for work merged since 1.5.0, including the home
  page and specimen-grid gallery, Wake promotion/configuration, and the
  pre-v2 refinement passes (Chunks 11/17). All v2 phase work is also under
  `[Unreleased]`. The release is still uncut; version and date are the
  owner's call.
- [x] Settle PR #18, by being overtaken rather than merged. Its `flow-field`
  "quiet central void" direction was independently rebuilt from scratch in
  Phase 2 (confirmed: the Phase 2 batch read the PR but didn't adopt its
  parametric-ribbon approach), and its `tether` rework is moot now that no
  piece is named `tether`. PR #18 can be closed unmerged; nothing in it is
  still needed.

## Phase 1 — Originality

### Chunk 1.1 — Rename the colliding pieces

For each of `meridian`, `interference`, `accretion`, `event-horizon`,
`tether` and `synapse` (and `orbital-veil`), choose a new original
name that isn't on the avoid-list (see "The reference, and the line we
don't cross"). Then carry the new slug through `pieces.json`, the piece
folder, README, the gallery, downloads, thumbs, both home pages, the docs
pages, the tests, the `collection-metrics` rows, and the INSPIRATION stub
that is now `void-ring`.

**Names: decided by the owner on 2026-09-27.** Checked on 2026-09-27
against the reference's published stills (method in the avoid-list). None
of the seven new names is there, and a known reference name is, as a
control. That's strong evidence rather than proof, since not every
reference piece has a public still.

| Today | Candidate | Why |
|---|---|---|
| `meridian` | `longwave` | Seven long ribbons sweeping the width |
| `interference` | `moire` | Names the effect itself: two ring families beating |
| `accretion` | `infall` | Matter falling inward to a bright core |
| `event-horizon` | `funnel` | A polar grid pulled down into a well |
| `tether` | `mooring` | Cables converging on one fixed point |
| `synapse` | `relay` | Nodes passing a pulse to their neighbours |
| `orbital-veil` | `orbitals` | Arcs turning at different rates around one centre |

**Old URLs: decided by the owner on 2026-09-27. They break.** No redirect
stubs and no aliases, which matches the redesign's precedent when it
removed five pieces. `…/pieces/<old-slug>/` and `…/downloads/<old-slug>.html`
will 404 after this chunk ships. Say so in the CHANGELOG entry, so anyone
with a copied embed has one place to find out why. The other options
considered were redirect stubs, and keeping the old slugs with new display
names.

**Finish line:** no linefield piece or stub shares a name with a reference
piece. Every internal link, test and doc uses the new slugs. The CHANGELOG
records the broken URLs.

**Status (2026-09-27): done.** The seven renames are merged into `v2`. The
stub whose name collided became `void-ring`, but an audit of INSPIRATION showed
that renaming stubs misses the point. `corridor`, `void-ring`,
`vortex-polygon`, `halftone-torus` and `node-sphere` each describe a
reference piece's *concept*, not just its name, and `halftone-sphere` and
`drape` sit too close. All seven are retired as struck-through record
entries. No live piece or live stub now shares a name with a reference
piece.

### Chunk 1.2 — Re-differentiate the close concepts

Renaming alone doesn't fix a piece that describes itself in the same
sentence as a reference piece. For each flagged piece, write its own
one-sentence description first, without looking at the reference's copy,
then change the dominant gesture wherever it still reads as the same idea.

Close today:

- `mooring`: slack cables between anchors.
- `relay` and `globe`: wire spheres with nodes, and a lat/long sphere.
  A reference piece is itself a longitude globe.
- `infall`: a concentric disc around a dark eye.
- `funnel`: a grid pulled into a well. That's close to a reference
  piece built from a grid draped into a bowl.
- `moire`: two ripple families.

Compare against the reference's descriptions to spot overlap, never to
borrow wording.

**Finish line:** each reads as its own idea, both at card size and in one
sentence.

**Status (2026-09-30): done, folded into the Phase 2 conversion.** Each
piece changed its dominant gesture, not just its copy (`5683367`,
`bc96383`, `e15832f`): `mooring` is one twisted rope rising into a loop,
with no cables between anchors; `relay` is a branching canopy grown from
one root, not a sphere; `globe` has latitude slices only, no meridians;
`infall` is streamlines spiralling into a bright core, not a dark eye;
`funnel` is seen side-on as narrowing ellipses, not a grid pulled into a
bowl; `moire` uses straight-line gratings, no ripples. The "Close today"
list above is the pre-conversion record.

## Phase 2 — Visual language: monochrome-first

### Chunk 2.1 — Write the house look

This is a short spec in `docs/`, not code. It covers:

- The default palette: near-white on `#0a0a0d`, with colour opt-in through
  the existing controls. Nothing is removed.
- One bright focal point per piece.
- A hairline stroke floor, and a density target where form comes from line
  count, not stroke weight.
- One legible object in the frame, with a declared text-safe zone.

**Status (2026-09-27): done.** `docs/house-look.md` (`73d8037`), including
a one-sentence brief per piece.

### Chunk 2.2 — A conformance check

Extend `npm run collection-metrics` so defaults that break the house look
fail loudly. Candidates are a default-saturation ceiling and an ink band.
Keep it to what the metrics already measure; no new instrument unless
needed.

**Status (2026-09-27): done.** `npm run collection-check` (`490b777`),
later made fair to monochrome pieces with a chroma floor (`30f9b50`).

### Chunks 2.3 onward — Convert the collection, ~3 pieces per chunk

- [x] Done, in six batches run in parallel worktrees, each independently
  gated and merged: `funnel`/`mooring`/`relay`; `longwave`/`moire`/`infall`;
  `globe`/`orbitals`/`wireframe-lattice`; `flow-field`/`contour-grid`/
  `grain-field`; `rainfall`/`lacuna`/`parallax`;
  `cipher-bloom`/`driftwork`/`pleat`. Every piece has a monochrome default,
  one object in the frame with real negative space, and hairline density
  built by additive (`'lighter'`) accumulation rather than lower lightness.

`rainfall` and `grain-field` are the home-page heroes. Their low ink stayed
load-bearing for headline legibility through the conversion (`rainfall`
ink 0.006, `grain-field` 0.029).

**Finish line: met.** `node tools/collection-metrics.mjs --check` passes
all 20 pieces, zero overrides. The contact sheet below reads as one
collection, confirmed both by individual-batch square-crop renders and a
direct side-by-side look.

**Two real bugs caught by the conversion gates, not shipped:**
`flow-field`'s Stroke control was dead on the default (no-glow) path —
`ctx.lineWidth` was only ever set inside the `glow > 0` branch. And
`parallax`'s lane offset grew with `t`, so every line implicitly passed
through one off-frame point — lines radiating from a single point, the
exact reference-adjacent shape this collection's originality line forbids.
Both were caught by the gates (`audit-controls`, and a by-eye preset-sheet
review) before merge, not after.

## Phase 3 — Presentation

- [x] **3.1 Art-first gallery cards.** The preview dominates. Name plus one
  small label. Buttons move into a hover/focus overlay on the card; the
  "download ships defaults" note is said once near the top of the grid
  instead of on every card.
- [x] **3.2 Type system.** Red Hat Display (display+body), Rosarivo italic
  (editorial accents) and the system mono stack (labels), sourced from the
  ClassicCottrell design system rather than the reference's typefaces. Loaded
  only on site pages (gallery, home, docs) — `pieces/` and `shared/` stay
  dependency-free. This is also the natural first step toward Forma
  alignment.
- [x] **3.3 A ruler-style slider** in `shared/controls.js`, our own design
  (tick-mark track, hairline thumb), covered by `audit-controls` for the
  write path and `test-presets.mjs`'s DOM-driven check for the real input.
- [x] **3.4 Collections.** `collections.json` groups the twenty pieces into
  five named collections (Currents, Volumes, Orbits, Surfaces, Codes),
  replacing the flat tag chips. `pieces.json` stays untouched; the build's
  `--verify-only` fails loudly on an unclaimed slug or an unknown one.
- [x] **3.5** Bring the home page (`home/quiet-drift`) and the docs pages
  onto the new look.

## Phase 4 — Materials and range

- **Contour Grid finish pass (2026-12-07).** Offset contour centers across a
  single slope, brighten every fifth contour, and use a denser stack of
  hairlines to make the summit read in the gallery. See the
  [review captures](docs/reviews/2026-12-07-contour-grid.md).

- **4.1 Grain / lit-volume technique.** This is a new capability: soft,
  film-grain shaded forms rendered in Canvas 2D with no dependencies.
  - [x] First piece: `dune`, a wind-shaped ridge of film grain under a low
    raking light. A heightfield is marched column by column in an oblique
    orthographic view into a half-resolution luminance buffer, shaded by one
    low directional light (Angle turns it). Each buffer pixel becomes a
    grain with a probability set by its light, hashed from (x, y, grain
    frame), never `Math.random`. The buffer is written through a
    `Uint32Array` view of ImageData and upscaled with `drawImage`, smoothing
    off. Grain is composed as `max(ground, ink)`, not blended, so faint
    grain carries no blue cast from the ground. About 7 ms a frame at
    1280×800, 60fps.
  - [x] SVG story, decided: export the line geometry only (the brink and the
    ripple lines as polylines). No embedded bitmap. See Known limitations.
- **4.2 Halftone.**
  - [x] First piece: `swell`, one ocean swell drawn in dots whose area
    carries the light. Deliberately not a sphere or a ring. Tone is carried
    by size at full alpha, and a hard tone floor keeps dark water empty.
    The light field is long along the lip and asymmetric across it, so dot
    sizes never form rings. Density sets the pitch and Angle the screen
    angle. Scale sizes the swell, because screen frequency and pitch would
    be one control twice. SVG exports each dot as a `<circle>` via
    `exportSvg()`'s additive `circles` option.
- [x] **4.3 Masking.** In [Bias Cut](pieces/grain-mask/index.html),
  three tapered openings remove marks in the local coordinates of a
  flexing paper sheet. The openings follow the sheet through a turn.
  Cut width at zero recovers the continuous surface.
- **"Radial fibre" is dropped.** Every stub it held matched a reference
  piece (see INSPIRATION's audit).
- **Growth is by quality, not a count.** There is no target count. Every new
  piece clears the originality line and the collection constraints.
- [x] **Sketchbook round (2026-10-07).** Eleven throwaway composition
  studies, judged side by side; the strongest four became pieces, each
  built in its own worktree from its own brief: `contrail` and `bristle`
  (Currents), `louvre` (Volumes), `fracture` (Surfaces). A fifth study
  was dropped at the originality check rather than reworked. The other six
  stay unbuilt; none was strong enough as drawn.
- [x] **Framing pass (2026-10-10).** At full canvas (1280×800), 18 of 24
  pieces sat in about a third of the width with an empty border all round;
  the owner found the one-object framing too extreme. Rather than add a
  control, the existing Scale control is now the framing control
  (house-look §2 rewritten): it runs from contained to full canvas, and
  defaults are chosen at full canvas. Default Scale went up on 15 pieces:
  flow-field 1.75 (now a full-canvas field around a quiet centre);
  wireframe-lattice 1.8; driftwork, bristle, orbitals, contour-grid, relay
  1.6; globe, funnel, cipher-bloom 1.5; infall 1.4; moire, pleat 1.3.
  louvre and fracture were then reworked to drop their frames on the
  owner's review: louvre's slats run edge to edge under one beam, and
  fracture became one long crack across a full-bleed field; both default
  to Scale 1.8. Scale was made to widen flow-field, grain-field and cipher-bloom,
  where it previously did little or nothing, and contrail was recomposed so
  its tail sits in the square crop and Scale extends it. Left contained on
  purpose: moire and pleat (the 0.15 ink ceiling), grain-field (the 0.035
  home-page hero cap) and contrail (its text-safe zone). Eight safe-zone
  descriptions were rewritten after measuring the new renders.
- **Catalog review baseline (2026-12-05).** All 33 committed defaults were
  compared at gallery card size in `docs/reviews/2026-12-05-catalog.md`.
  The five preset sheets and ink measurements record the collection before
  the Lacuna and Contour Grid changes.
- [x] **Lacuna art direction on the 33-piece baseline.** PR #37 keeps the
  movable calm zone and two drifting wave sources and retunes the defaults
  and five presets. The left side stays clear for text. All 14 controls
  and the collection and bake checks passed. Review the movement and the
  1.25 px default stroke on the live piece. PR #36 provides the portable
  stills archive build, and PR #38 rebuilds the pack with both pieces.

## Phase 5 — Packaging

- [x] **5.1 Stills pack.** Square stills of every piece at its defaults,
  produced by the build and offered as one download. Done (`fa8c513`):
  `stills/<slug>.png` at 800×800, zipped to `stills.zip`, linked from the
  gallery intro.
- [x] **5.2 `catalogue.md`.** One entry per piece: what it looks like, what it's
  for, its text-safe zone and its own controls. It is generated from
  `pieces.json` plus per-piece metadata so it can't drift, and written in
  our own words. Done (`fa8c513`): controls come from each running piece's
  `window.__LF_SPECS__`, not a hand list.
- [x] **5.3 PNG export.** Check the size range and whether transparent-
  background export works. Close any gap. Checked (`fa8c513`): 1x/2x/4x is
  fine. Transparency doesn't work for any piece and isn't cheaply fixable,
  so it's recorded under Known limitations rather than closed.

## Later

- **Wake as its own product.** Previously Chunk 13, deferred until the core
  phases are done. The direction is decided: distinct interaction
  categories plus a composable toolkit, not more trail variations (see
  history).
- **Forma alignment.** A shared design system with `Projects/Forma`. Phase
  3.2's type system is the first real step.
  - **The page current, 2026-11-13.** The two now meet on the page rather
    than in one codebase (Forma's V2 Phase 5). `shared/current.js` is shared
    verbatim with Forma and pinned by hash in both repos
    (`npm run test-current`). `flow-field`, `grain-field` and `funnel` take
    part; the other pieces work as plain backgrounds. Rules for the next
    piece that joins: go through `shared/companion.js`, do nothing at all
    when `step()` returns null (check with a build: thumbnails must not
    change), and never give `current.js` a top-level name without the
    `current`/`CURRENT_` prefix, because the bake inlines every shared
    module into one script. Not done: Wake does not yet answer Forma's Wake
    cursor mode, and only three pieces publish a flow.
- **ASCII art brought to life.** This builds on the glyph-mark capability
  in `cipher-bloom`.
- **A space series.** The owner's idea (2026-10-10): a run of compositions
  built around space (planets, galaxies, nebulae), as its own collection.
  Same house look and framing rules as everything else.
  - **Started 2026-10-15.** Five pieces shipped as the Space collection:
    `magnetosphere` (a field tail pinching where it reconnects, with a
    bow shock ahead of it), `dust-lane` (an edge-on galaxy split by its
    dust lane), `tidal-bridge` (a torn stream of stars between two
    galaxies off-frame), `terminator` (a cratered planet's day/night line
    from low orbit) and `dark-nebula` (a dust cloud carved out of a
    starfield, lit along one face).
  - `dust-lane` took a motion rework before it shipped. Its first loop
    faded every star on its own cycle, which averaged into a shimmer that
    read as smudging, not rotation. Stars now ride fixed orbits, the dust
    and young clusters travel with the disc, and the tilt rocks slowly.
  - They came from two throwaway sketch rounds across the subject, then at
    least three rounds of variants per chosen subject, with every concept
    and name checked against the private avoid-list first. Sketches that drifted toward a sphere, a spiral, rings
    or an existing piece (`globe`, `orbitals`, `infall`) were cut.
  - **Lesson:** three of the stipple prototypes (`tidal-bridge`,
    `dust-lane` and `dark-nebula`) came in over the ink ceiling at
    thumbnail size (0.20 to 0.28 against 0.15), and their builds had to
    thin a haze or a starfield to pass. Run `collection-check` on sketches
    before the owner picks one, so the version they approve is one that
    can ship as is.
  - **`signal-sphere` (2026-10-20):** a sixth Space piece: a very large night
    planet filling the bottom-right corner, its city lights and links made
    along the edge that rolls into view and growing denser over the first few
    minutes, under an airglow limb and a deep-space sky. Its stipple descends
    from `terminator`. The lesson above applied late and hard: the full look
    (the `dense` preset) measures 0.72 at thumbnail size, nearly all of it the
    dark body, the nebulae and the network, so Density, Land, Nebula, Stars,
    Body, Glow and Opacity ship below it and the default measures 0.140 at
    the capture, with no override. The gate only sees that first frame. Once
    the growth has run the default measures 0.16 to 0.21 (clock 120 s, 240 s
    and 300 s: 0.208, 0.164, 0.213), because the later tiers of the network
    switch on and a different face turns into view; for the same reason the
    piece does not loop.
- **Next series, in order: Old Roads, Weather, Deep sea.** The owner's
  pick (2026-10-15), each run the way the space series was: concepts and
  names checked against the private avoid-list first, a throwaway sketch
  round, more rounds on the chosen subjects, then builds. Measure ink on
  every sketch, so the version the owner picks can ship as is. Every name
  below cleared the avoid-list check on 2026-10-15.
  - **Old Roads** (started 2026-10-15): mythic landscapes, the feeling of
    an old fantasy epic told through land, weather and light. Evocation
    only: no names, places, objects, symbols or scripts from any existing
    book or film.
    - **Sketch round 1 (2026-10-15):** seven stills, all inside the ink
      gate. *Beacons* (fires stepping down along a drawn range; a new one
      catches every 10 s, so the light walks the chain, 70 s loop),
      *Hachure* (a range in engraved-map downhill strokes; the low sun
      swings across it, 40 s), *Marsh lights* (faint lights over black
      water with broken reflections; sits on the 0.03 ink floor), *High
      pass* (snow streaming off a jagged crest in gusts), *Cloud sea* (a
      peak above rolling cloud tops at first light), *Fog fall* (fog
      pouring through a col and fraying downhill) and *Old road* (a track
      over moorland that you travel along, dropping behind each rise).
    - **Killed:** *Cairn line* (the cairns read as small lit domes, or as
      a glowing ribbon), and, before drawing, a ruin on a tor (pillars), a
      ford (lines parting around a void) and a switchback road (a
      lightning zigzag).
    - **Motion pass (2026-10-15):** all seven animated as rough loops and
      watched in motion before any pick, the `dust-lane` lesson applied.
    - **Shipped 2026-10-16:** `beacons`, `high-pass` and `old-road`, as the
      Old Roads collection. The builds fixed what the motion pass showed:
      fire-lit summits kept to their ribs so they never read as domes, the
      spindrift's parallel streamers broken into puffs, and the road's load
      time cut from about 3 s to half a second.
    - **Still candidates:** *Hachure*, *Marsh lights*, *Cloud sea* and *Fog
      fall* have motion prototypes and can be built later.
  - [x] **Weather.** Thunderhead uses a slowly shifting centre of light
    within an anvil. Fog Bank pours across a saddle and loses its shape
    as it falls. Retire the proposed hanging curtain study. Its name
    overlaps the reference and Veil Current already explores that gesture.
  - [x] **Deep Sea.** Vent Plume, Marine Snow and Siphonophore join Lantern
    Bell and Manta Crossing. [Compare the different paths and silhouettes](docs/reviews/2026-12-30-atmospheres/neighbours.webp).
- **Publishing `shared/` to npm.** Declined for v1.0.0. It's six small
  dependency-free modules that pieces already inline. Weighed against
  permanent version discipline and a second install path, for an audience
  that mostly wants to paste one HTML file, it wasn't worth it. Anyone who
  wants them can copy the folder.
- Framework wrappers (React / Vue / Svelte). Framer and Webflow embed
  instructions. Live parameter sharing via URL hash. A 3D shape layer. WebGL
  versions of the heavier pieces. A community submission flow.

---

## Collection constraints

Every row is **generated**, not hand-recorded. Run `npm run collection-metrics`
and paste its output here verbatim; it prints this exact table, already
sorted by ink. Rebuild thumbnails (`npm run build`) first, because it
measures the committed PNGs. Refreshed 2026-12-30 for Atmospheres.

**Hue is no longer a useful column, and that's success, not a gap.** Every
piece now reports hue 240 — that's not a real colour, it's the ground's own
faint blue tint, because no piece has any real chroma left at its default.
Ink, not hue, is now the axis that tells pieces apart.

| Hue | Sat (raw) | Sat (check) | Ink | Piece |
|---:|---:|---:|---:|---|
| 240 | 0.11 | 0.00 | 0.020 | `rainfall` |
| 240 | 0.09 | 0.00 | 0.028 | `grain-field` |
| 240 | 0.11 | 0.00 | 0.049 | `contrail` |
| 240 | 0.05 | 0.00 | 0.056 | `mooring` |
| 240 | 0.03 | 0.00 | 0.060 | `dune` |
| 240 | 0.05 | 0.00 | 0.064 | `relay` |
| 240 | 0.06 | 0.00 | 0.069 | `funnel` |
| 240 | 0.04 | 0.00 | 0.071 | `swell` |
| 240 | 0.04 | 0.00 | 0.083 | `beacons` |
| 240 | 0.06 | 0.00 | 0.084 | `bristle` |
| 240 | 0.14 | 0.00 | 0.091 | `fracture` |
| 240 | 0.06 | 0.00 | 0.095 | `manta-crossing` |
| 240 | 0.08 | 0.00 | 0.097 | `magnetosphere` |
| 240 | 0.07 | 0.00 | 0.098 | `orbitals` |
| 240 | 0.09 | 0.00 | 0.099 | `salt-meridian` |
| 240 | 0.12 | 0.00 | 0.101 | `louvre` |
| 240 | 0.07 | 0.00 | 0.101 | `vent-plume` |
| 240 | 0.06 | 0.00 | 0.102 | `lacuna` |
| 240 | 0.13 | 0.00 | 0.109 | `high-pass` |
| 240 | 0.09 | 0.00 | 0.110 | `flow-field` |
| 240 | 0.08 | 0.00 | 0.114 | `wireframe-lattice` |
| 240 | 0.08 | 0.00 | 0.115 | `cipher-bloom` |
| 240 | 0.07 | 0.00 | 0.115 | `siphonophore` |
| 240 | 0.09 | 0.00 | 0.117 | `rift-survey` |
| 240 | 0.05 | 0.00 | 0.118 | `pleat` |
| 240 | 0.08 | 0.00 | 0.120 | `contour-grid` |
| 240 | 0.06 | 0.00 | 0.129 | `night-bloom` |
| 240 | 0.07 | 0.00 | 0.130 | `spiral-court` |
| 240 | 0.12 | 0.00 | 0.131 | `borrowed-velocity` |
| 240 | 0.05 | 0.00 | 0.131 | `old-road` |
| 240 | 0.11 | 0.00 | 0.132 | `marine-snow` |
| 240 | 0.12 | 0.00 | 0.132 | `signal-sphere` |
| 240 | 0.08 | 0.00 | 0.135 | `infall` |
| 240 | 0.05 | 0.00 | 0.135 | `seed-clock` |
| 240 | 0.06 | 0.00 | 0.136 | `longwave` |
| 240 | 0.11 | 0.00 | 0.136 | `parallax` |
| 240 | 0.10 | 0.00 | 0.136 | `tidal-bridge` |
| 240 | 0.07 | 0.00 | 0.137 | `docking-approach` |
| 240 | 0.03 | 0.00 | 0.138 | `dust-lane` |
| 240 | 0.09 | 0.00 | 0.139 | `fog-bank` |
| 240 | 0.09 | 0.00 | 0.140 | `globe` |
| 240 | 0.08 | 0.00 | 0.141 | `driftwork` |
| 240 | 0.11 | 0.00 | 0.141 | `folded-distance` |
| 240 | 0.08 | 0.00 | 0.141 | `moire` |
| 240 | 0.11 | 0.00 | 0.142 | `dark-nebula` |
| 240 | 0.08 | 0.00 | 0.142 | `thunderhead` |
| 240 | 0.05 | 0.00 | 0.142 | `terminator` |
| 240 | 0.08 | 0.00 | 0.143 | `grain-mask` |
| 240 | 0.12 | 0.00 | 0.144 | `veil-current` |
| 240 | 0.07 | 0.00 | 0.144 | `tidal-arcade` |
| 240 | 0.07 | 0.00 | 0.146 | `lantern-bell` |

**Sat (check)** measures saturation after filtering low-chroma pixels.
The limit is 0.06. **Sat (raw)** includes the faint tint of the ground
and is retained for comparison with older measurements.

**`longwave` and `mooring`, the pair flagged as weakest before conversion,
now read distinctly.** `longwave` is a wide, flat, fanned band with pinch
nodes; `mooring` is a narrow twisted rope with one loop. Confirmed by a
direct side-by-side look at both, not just the metrics.

---

## Known limitations, accepted

These are real, understood, and judged not worth the fix today.

**Three residual control couplings — resolved by the Phase 2 rewrites,
not chased deliberately.** `contour-grid`'s draw loop was reworked for the
house look (rings around one summit instead of edge-to-edge bands, rotated
by an explicit per-point transform rather than `ctx.rotate`); its Speed now
reads `values.speed` directly, with no Motion dependency — verified by
reading the current source, not just trusting the batch report. `longwave`
replaced the old piece entirely; its Phase now offsets node position
directly (`sNode = sAnchor + values.phase * nodeGap * 0.5`), independent of
Sweep's carrier amplitude — the coupling's mechanism is gone, not just
quieter. Treat this bullet as closed; if a new coupling surfaces, open a
fresh one rather than reopening this text.

**Rainfall SVG rotation resolved in Field studies.** Each streak now
records its two ends through the canvas transform, so the exported paths
include the selected Angle. The radial head glow remains a canvas effect.

**`rainfall`'s Color A is fixed — no longer dead.** The Phase 2 conversion
bumped the glint dot's radius/threshold (for an unrelated reason: clearing
a luminance-variance floor at the new, fainter hairline alphas), which as
a side effect pushed Color A's diff over `audit-controls`' detection floor.
Confirmed with a fresh single-piece run: `LIVE, changed=0.181%` — well
clear of the ~0.06% floor other colour controls pass at, not the old
0.047%.

**`dune`'s SVG has no grain.** Film grain has no line geometry, so the
SVG carries the brink and the ripple lines as polylines and nothing else.
Embedding the grain as a bitmap would make the SVG a PNG in disguise. PNG
export carries the grain.

**`cipher-bloom` exports SVG `<text>`, not `<polyline>`.** A glyph has no
line geometry to export. `shared/export.js`'s `exportSvg()` takes an
additive `texts` option for this. Every other piece passes only `paths` and
is unaffected.

**`wireframe-lattice` at exactly Pitch 0** loses a little real geometry. The
camera's near plane sits at 20% of `fov` to keep SVG coordinates bounded.
This is recoverable via a per-camera near-plane option, which
`shared/project.js`'s options bag already allows.

**Baked downloads ship defaults.** The gallery can't know what a visitor
tuned. Baking from inside a piece captures your own settings.

**Two parser fragilities in the build.** `readPieceDefaults` is a regex
locked to key order. It's only the `--verify-only` fallback now; a full
build reads defaults off the running page. `readReadmeSlugs` scans the whole
README, not just the Pieces section. Both fail loudly, and neither fails
silently.

**PNG export has no transparent background, for every piece.** Checked for
Phase 5.3: the size range is fine as shipped (1x / 2x / 4x, via
`exportPng`'s `multiplier`), but transparency doesn't work and can't be
added cheaply. Every piece repaints the full canvas opaque each frame —
`flow-field` with `ctx.fillRect(0, 0, W, H)`, `dune` with `ctx.drawImage()`
of an opaque grain texture — because the accumulation trail (and the grain
technique) needs a full repaint to work at all; `clearRect` would erase the
trail instead of fading it. `canvas.toBlob('image/png')` faithfully exports
what's actually on the canvas, so there's no transparent region to export.
Giving every piece a real alpha channel means tracking ink separately from
background through each one's own compositing — a render-architecture
change across every piece, not a Phase 5 packaging fix. Not chased here.

**`flow-field`'s still isn't byte-stable across rebuilds.** Two back-to-back
builds on 2026-10-05 produced identical thumbnails, downloads, gallery and
catalogue, and identical stills for 19 pieces. `stills/flow-field.png`
differed, so `stills.zip` did too. Its half-scale thumbnail is stable, so
the cause is something in the full-resolution capture, not yet
diagnosed. The cost is a spurious diff on those two files after a rebuild;
revert them if `flow-field` wasn't touched. The zip itself is
deterministic (pinned timestamps, sorted entries).

**`pieces/_template/` has no automated coverage.** It's excluded from
`pieces.json`, so every manifest-driven gate skips it. Only CONTRIBUTING's
manual "verify in a browser" step would catch a regression in the scaffold
every new piece is forked from.

---

## Principles worth keeping

**Match the reference's bar, not its catalogue.** Its quality is the target.
Its pieces, names and words are not. If a piece reads as "their X", it isn't
finished.

**Every shared control must visibly affect every piece.** A control that
reads a value and changes nothing has shipped twice here (`mooring`'s Scale
and `relay`'s Scale), both passing review because the arithmetic looked
fine. `npm run audit-controls` drives every piece × control combination and
diffs pixels. Run it after touching any piece.

**A piece stays one file with no dependencies and no build step.** The
microsite has tooling; the pieces don't. Nothing in `pieces/` or `shared/`
may import anything generated. That boundary is what makes a baked export
paste-and-run.

**The skill file exists in two places and nothing keeps them in sync.**
`skills/building-generative-backgrounds/SKILL.md` ships with the repo, and a
byte-identical copy lives in the maintainer's personal skills directory.
Edit one, copy to the other, and `diff` them. The repo copy is the source of
truth.

**Judge at the viewport that ships.** The curation tool once rendered at
640x400 while the build rendered at 1280x800, and sparse pieces came out
about four times denser at the smaller size. Every preset was accepted
against images that didn't represent the shipped swatch. An instrument
whose conditions differ from production reports confidently and is wrong.

**Gate the path that ships, not just the path you look at.** The swatch
capture path had no blank-canvas check while the paths nobody shipped did.
The check now lives in one helper called by both.

**A preset is judged by looking.** Every preset failure had the same shape:
two presets differing only in degree. The fix is never a bigger gap on one
axis; it's a second axis. Every preset clears luminance variance 12, three
times the blank-canvas threshold. Tuning just to clear the gate is how the
defect shipped the first time.

**A preset needing a control pinned at its limit is wrong, not tight.**

**Judge the collection, not just the piece.** The library once shipped five
pieces that were each individually correct and collectively looked like one
thing five times.
