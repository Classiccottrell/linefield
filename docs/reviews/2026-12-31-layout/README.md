# Layout preview

From the gallery, open **Try a layout** on the feature or use the framed
T icon on a card. To try this branch locally, serve the repository root and
open [Folded Distance](../../../layout/?piece=folded-distance).
The example links below work over HTTP. A downloaded page also runs
without a server.

![Folded Distance with a two-line headline on the left](wide.webp)

## Start from an example

Choose **Examples**. Each thumbnail is a saved wide view. Open one in the
current format and change the text or drag the drawing. Pick another and
try its size settings. **Examples → Return to my layout** restores the
headline, drawing, look and framing from before you opened the first
example. The original layout stays in memory while this page is open.
Copy its link if you need it after a reload.

![Ten starting points for headlines and moving drawings](examples.webp)

The combined gallery shown here has ten examples. The 45-piece gallery
has four. The menu offers only drawings in the current gallery and
loads the small stills on first use. The preview pauses while you choose.
The thumbnails show the revised drawings from the Atmospheres review.

In the combined gallery, open Siphonophore, choose Square and watch the
bell closest to the title after 18 seconds. I moved the title when the bell
reached the last word. Resize the Globe and Thunderhead downloads near
the points where the camera changes. An arrangement that works at all
three preview sizes can still feel crowded in between.

At 640 × 800 watch **Soft structure** at 6 seconds and **Cut to shape**
at 13.2 seconds. The drawings now pass farther above the first line.
At 1000 × 800 the tip of the colony passes to the left of **of one**.
The narrow and wide views still use the same words and animation.

## Three frames in one file

[Edit A small world](../../../layout/?piece=globe&preset=default&format=wide#font=mixed&headline=A+small%0Aworld&spot=5&scale=95&position=-22%2C0&spin=-8%2C46&angle=8&frames=1&include=1&squareFrame=spot%3D6%26scale%3D95%26position%3D14%252C-15%26spin%3D2%252C-4%26angle%3D14&phoneFrame=spot%3D7%26scale%3D120%26position%3D0%252C-14%26spin%3D2%252C-18%26angle%3D345) or
[download the finished page](globe.html). Try changing the shape of the
window while the globe turns.

![One file puts the globe left of the title, opposite a corner title and above the title on a phone](sizes.webp)

**Frame each size separately** starts all three sizes at the current
view. Choose Phone, for example, and spin the globe or change the type
size. Switch to Wide to see your earlier framing. Each size has its own
angle, position, title placement and type size. The words, font and
drawing preset stay the same. Reset view acts on the current size.

Turn the switch off to compare one crop across all sizes. Switch it back
on before editing that crop to restore your three views. While it is off,
links and downloads contain just the common view. Changing the drawing
keeps your type settings and starts with the new drawing's camera.

The file uses Wide when the window is at least 1.25 times as wide as it
is tall, Phone when it is at most 0.8 times as wide, and Square in between.
It changes the camera and heading together without reloading the loop.
You can leave the heading out for a page that already has its own text.
Resize the page around those two transitions and check a full loop at the
sizes your audience will see.

## Choosing the position

Both frames below come from downloaded pages at 1280 × 800. The first
centres the heading over Manta Crossing. **Find space** moved it to
the upper left, keeping the wings visible. The drawing underneath stayed
pixel-identical to the paused preview in Chromium.

| Centre | After Find space |
| --- | --- |
| ![Night swim placed on the manta](before.webp) | ![Night swim moved clear of the wing](after.webp) |

[Save the second page](night-swim.html) and open it locally. The animation
respects reduced motion. [See the controls used for this export](compare.webp).

| Phone gallery | Edit a wide drawing | Check a portrait with text |
| --- | --- | --- |
| ![Scenery on a phone](gallery-390.webp) | ![Salt Meridian on a phone](phone.webp) | ![Lantern Bell above the text controls](pinned.webp) |

[Desktop gallery](gallery-1280.webp) · [Square](square.webp) · [Portrait](portrait.webp) · [Expanded preview](expanded.webp)

## A five-minute review

1. Turn the featured drawing, then open **Try a layout**. The camera follows.
   Focus the drawing, use Shift and an arrow key to turn, then Move to
   nudge the image. Home restores the original framing.
2. Write a two-line headline. Choose **Find space** on a paused frame,
   then play the drawing and watch what moves behind your text.
3. Compare [a wide drawing](../../../layout/?piece=veil-current),
   [a square](../../../layout/?piece=wireframe-lattice&format=square&preset=neon)
   and [a phone crop](../../../layout/?piece=lantern-bell&format=phone).
   The expand button takes the side panel out of the way. Escape brings it back.
4. Copy the link and open it in a second window. The headline, look, camera,
   type and position travel in the link. The text stays in the fragment.
   Turn on reduced motion before opening it to start on a still.
5. Download once with **Include headline in HTML** off and once with it on.
   Open both files offline. The first contains the responsive animation.
   In the second the headline is editable in the HTML source and adapts
   to the viewport. The page uses system fonts.

## How it chooses a spot

The starting hint comes from the drawing's catalogue entry. **Find space**
takes one sample of the current canvas. It measures the rectangles of the
individual lines at nine placements, giving bright marks on dark paper
more weight and reversing the calculation on light paper. A tie favours
the suggested area. A long headline or a moving drawing can overlap
the artwork even in the quietest position. Check text contrast separately.

## Checks

The responsive test adjusts the three cameras on Globe, reopens their
link and exports from Phone. It opens both files offline at Wide, then
changes to Phone, Square and back to Wide. It compares the actual canvas
pixels at each size. It also checks toggling back to separate frames and
changing to a drawing with different controls. The test visits both sides
of each breakpoint at 800 px tall. At 640 px wide the phone settings apply.
At 641 and 999 px the square settings apply. Wide starts at 1000 px.
A separate phone check tries two examples and restores the original edit.

Run `npm run test-layout`, `npm run test-gallery` and `npm run test-position`.
Start with reduced motion, allow movement, then pause the layout yourself.
Switch reduced motion on and off. The canvas should keep the exact frame
until you select Play. The test compares the pixels and the button label.

The layout check follows a keyboard turn from the gallery, changes the
look, resizes the iframe, tests the copy link, opens both actual HTML
downloads offline, and compares the editor's settings with the preview.
It includes a literal closing tag in the headline and checks that the
text never runs as a script. A phone check paints a known clear corner
and verifies that Find space picks it. The test also interrupts the catalogue
and drawing requests separately, checks that Retry keeps the headline,
and verifies manual link copying when clipboard access is unavailable.

The gallery uses WebP where supported and lazy PNG fallbacks. The test
reports their total on-disk sizes. The 45-piece base used 616,802 bytes
for WebP and 2,985,737 bytes for PNG. The layout itself requests one
preview at a time.

## Limits

- The preview size controls the actual canvas used for composition.
  Opening the saved file at another size reflows both the drawing and the type.
- A layout link contains the text you typed. Share it only when that
  text is ready for its recipients.
- PNG includes the background. Keeping the paper separate from luminous
  marks, grain and trails needs a rendering design for each technique.
  Use editable SVG geometry when the destination needs a different ground.
- Phone results use browser emulation. Confirm sustained playback and
  keyboard behaviour on real devices before cutting a release.
