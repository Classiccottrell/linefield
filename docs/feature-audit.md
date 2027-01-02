# Linefield feature and QA review · 2 January 2027

Keep the main path short. Pick a composition, spin or place it, try it
behind type, then take the result away. Keep all 45 existing URLs and
the six new pieces. The [51-drawing review](https://github.com/Classiccottrell/linefield/pull/47)
is the product scope below. Some features are still in separate reviews.

## Where the time went

| Work on GitHub | [Full, 45 pieces](https://github.com/Classiccottrell/linefield/actions/runs/53192077161) | [Earlier quick check, 45 pieces](https://github.com/Classiccottrell/linefield/actions/runs/53224661038) |
| --- | ---: | ---: |
| Pixel comparisons for every control | 2 h 55 m 52 s | 7 m 05 s |
| Export via the editor and open offline | 2 m 07 s | 2 m 24 s |
| Reopen every published HTML file | 1 m 48 s | Only when bytes differed |
| Interaction and animation tests | 1 m 47 s | 1 m 27 s |
| Position and export alignment | 37 s | 40 s |
| Source downloads | 13 s | 15 s |
| **Whole job, including setup and other tests** | **3 h 04 m 26 s** | **12 m 42 s** |

Times are rounded from job logs on different runners. Both jobs tested
824 controls. The full sweep spent 95% of its time rendering variants.
The earlier quick version still spent 56% on those comparisons.
The [51-piece sweep](https://github.com/Classiccottrell/linefield/actions/runs/53192077139)
alone took about 4 h 12 m. The longest individual drawings were Louvre,
Cipher Bloom and Dust Lane. Those timings include many different test
settings. They do not measure playback speed in the gallery.

A build generates the gallery, stills and downloads. GitHub checks the
committed files. Cutting browser tests speeds review. Reusing verified
captures speeds the separate build.

## What runs now

- **An edit or push** checks the complete manifest, geometry, shared
  current, collection limits, download inventory, settings and archive.
  A drawing change opens up to three real exports offline. A thin first
  image gets time to settle. A direct edit to a page runs its own tests.
  Documentation and archive-only changes skip Chromium.
- **A release** gets every fresh export and the main editing, positioning,
  preset and download tests on request. Byte-identical files share a render.
  Extra UI and full-loop tests run when those features are installed.
- **A specific investigation** gets the interaction suite, cross-browser
  report, loop studies, repeated cold builds or full pixel sweep. See the
  [individual commands](../CONTRIBUTING.md#individual-checks). After editing a
  control, start with `npm run audit-controls -- --quick relay`, substituting
  the relevant slug. A static check cannot detect a control that draws
  nothing, a stale unsampled download or a seam late in a loop.

## Product decisions

These recommendations use the actual interfaces, stored files and
tests. There is no feature-usage data here. The changes to automatic
testing stand independently of the proposed product cuts.

| Area | Recommendation | Reason |
| --- | --- | --- |
| Compositions and collections | Keep all 51 in 12 collections. Pause new categories. | The artwork and stable links are the product. Use a quality pass before growing the list. |
| Search, tags, collection links, Saved and return navigation | Keep | They get people back to a drawing. Saved favourites and remembered edits serve different purposes. |
| Featured drawing, next/previous and card previews | Keep one active preview at a time | A grid of running canvases would compete with the selected work. |
| Keyboard, touch, pause, reduced motion, focus mode and cancellation | Keep | These are how people inspect motion, recover their view and use the app on a phone. |
| Spin, tilt, Move, Front and Center | Keep drag as the primary input. Put exact coordinates and angles under fine adjustments. | Front and Center preserve different parts of the edit. |
| Drawing-specific controls | Keep distinctive changes near the top | Belt, Camber and Crosscurrent explain what makes a composition different. |
| Shared settings | Start with Scale, Speed, Density and the colour controls. Group stroke, opacity, glow, phase and motion depth under detail. | The reviewed editors expose 16 to 23 controls each. All 946 tested combinations moved pixels. Visibility in the first panel is a separate choice. |
| Five presets, deep links, local saves and reset | Keep | 45 prior saves and 255 preset links survived the upgrade. Preserve keys when moving settings. |
| Baked HTML and responsive downloads | Keep as the primary export | They take the current view and settings to an offline page. |
| PNG 2x and 4x | Combine into one PNG action with a size choice | The two buttons perform the same task. Explain which drawings redraw at print resolution. |
| SVG | Keep as a secondary export | It provides editable geometry. Point people who want glow and grain to PNG. |
| Source, iframe embed and folder integration | Move to a developer menu or Docs | Source needs a matching shared folder. Card embeds use defaults. Neither substitutes for the edited HTML file. |
| Copy AI Prompt | **Cut from the export menu first** | It formats the parameter list into one generic sentence. If precise transfer matters, offer copy settings beside Source. |
| [Layout](https://github.com/Classiccottrell/linefield/pull/48), three frames, examples and headline export | Keep | This answers whether a drawing works behind real text at the intended size. |
| Font, size, placement, per-format framing and share link | Keep. Put per-format overrides behind one option. | A single link and one responsive file are more useful than three disconnected exports. |
| Find space | Label it as a suggestion for the current frame | It cannot guarantee readable type throughout the loop. Keep long-loop analysis out of the edit path. |
| [Wake](https://github.com/Classiccottrell/linefield/pull/49), Canvas and Follow flow | Keep as a separate experiment. Lead with Follow flow. | The paired trail is distinctive. Keep the colour, life, strands, reach and pulse controls off the main editor. |
| Forma pairing and the shared current | Keep the small contract test. Check composed scenes on bridge changes. | It protects both apps without running a 3D renderer on every drawing edit. |
| Gallery skill installer, contribution guide and catalogue | Move the install command to Docs. Keep one gallery link. | Contributor instructions interrupt the gallery. The generated catalogue is still useful for building a piece. |
| Stills and ZIP | Move the ZIP to release assets once the download link can be preserved. | The 51 PNGs use 9.36 MB and the archive repeats them in 9.22 MB. These are repository costs, separate from initial page weight. |
| Thumbnails, contact sheets, matrix runs and historical reviews | Serve WebP. Keep PNGs for measurements. Generate review sheets on demand. | The 51 WebPs total 735 KB. Evidence is valuable without re-creating it on each edit. |

Before removing a visible control, watch someone find a drawing, edit it,
export it and reopen it. Compare wrong downloads, time to first usable
file and whether the person can recover the original view. Start with the
prompt, the installer and the two PNG buttons.
