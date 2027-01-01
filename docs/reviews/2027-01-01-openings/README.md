# Keeping the opening drawing

The left pair shows the earlier drawing. The right pair shows the fix.
Compare one pair at a time, at full size. Follow the short strokes in
Flow Field, a raindrop and the pale gap between two bristles. The last
row looks at the snow coming off the ridge in High Pass.

![Four crops from paused drawings, with the first and second view of each before and after the fix](openings.webp)

## Try it

1. Turn on reduced motion. Open Flow Field in the editor, turn it and
   choose Baked HTML. Leave the editor paused.
2. Open the download without a connection. Use the same window size as
   the editor. Check the ring of short strokes near the hollow centre.
3. Change the window size and come back. The strokes should return to
   their first positions. Press Play in the editor to see them move.
4. Open High Pass at 390 × 844. Look at the snow above the ridge, make
   the window square, then restore the original dimensions.

## What changed

Six drawings previously chose a fresh arrangement on load. Each now
starts with the sequence used for the gallery captures. Each drawing
owns its sequence. The animation can continue consuming values as it
moves. Rainfall starts the same list when its density changes. Flow Field
rebuilds from the start when its canvas needs a new set of particles.

High Pass already had stable particle positions. It spreads the work
of generating snow over several frames. A paused opening could stop
part of the way through. It now generates the required marks in the
paused draw. During playback it keeps the existing limit per frame.

Existing links, values, gallery pictures and controls stay in place.
Older files saved to disk keep their original scripts. An earlier random
arrangement that was never saved as data cannot be recovered. These
checks concern the opening pose. An HTML download starts its own clock.

## How I compared them

The images above are same-size crops. For the first six drawings I
compared a Wide editor with its exported file at 1280 × 800. For High
Pass I compared a paused file opened at 390 × 844 with the same file
after switching to Wide and Square and back. These captures used the
[three-size editor](https://github.com/Classiccottrell/linefield/pull/48)
and the default looks with an offset and a turn. The counts cover the
whole canvas. Earlier counts for the first six are specific to this
run because their arrangements varied on every opening.

| Drawing | Different pixels before | Different pixels after |
| --- | ---: | ---: |
| Flow Field | 123,521 | 0 |
| Rainfall | 27,139 | 0 |
| Contrail | 66,567 | 0 |
| Bristle | 110,986 | 0 |
| Louvre | 1,938 | 0 |
| Fracture | 85,620 | 0 |
| High Pass | 5,823 | 0 |

The seven also matched at 800 × 800. I compared the editor and export
within each browser in Chromium, Firefox and WebKit. A browser can
rasterize a line differently from another browser.

Run `npm run test-position` with Playwright Chromium installed. The
[regression test](../../../tools/test-position.mjs) uses the normal
browser clock and random source. It compares two editor loads, a size
change and return, then a fresh, disconnected HTML export at the same
two sizes. It runs independently of Layout. The gallery capture tool
substitutes its own random stream, which can hide changes on reload.

## When another object joins the page

Open a saved scene with reduced motion enabled. Flow Field, Funnel and
Grain Field should make room for the object in their first paired frame.
The earlier drawings eased into place even when paused. An extra frame
during loading left a different opening. Each now settles immediately
while paused and eases during playback. Flow Field seeds its initial
strokes around the object, including when it arrives after the first
paint.

`npm run test-position` checks the three downloads at 390 × 844. It adds
a body, repeats the frame, moves the body, restores it and removes it.
The repeated views must match, and leaving must restore the solo drawing.
