# Wake in a moving field

![One pointer path in Funnel, Flow Field and Grain Field](wake-motion.webp)

The same two strokes cross **Funnel**, **Flow Field** and **Grain Field**.
Look where the older end of the line goes. Funnel draws it into the mouth.
On the right, Grain Field pulls it around the edge of the empty circle.

The sequence runs for 4.3 seconds. Each view plays the downloaded drawing
at 336 × 272 with Strength 1.05 and Reach 150 px. The browser steps each
drawing twice per frame and captures the canvas and the transparent trail
together. The full pages continue through the end of the clip.

## Try the files

[Save Funnel with Wake](funnel-wake.html) and open the file directly.
Sweep back across the rings, stop, and press Space to pause or resume.
Try switching reduced motion on while moving the pointer. The marks clear
and the animation holds its position.

On a local server, start in [the preview](../../../interactions/wake/?field=funnel).
Choose another drawing. Vary Reach to see how far the field carries each
stroke. Try a narrow view and save the resulting HTML. Switch back to
Canvas for a plain trail with its own colour, life, strand count and settle
pulse. **Copy setup** gives you the corresponding module call.

On a phone, draw a quick stroke and tap **Pause** as soon as you lift
your finger. Swipe up over the paused drawing to reach the controls.
Resume, turn off Wake and try the same swipe. An inactive preview leaves
the gesture to the page. This also applies at zero Strength and with
reduced motion. The browser test repeats the first tap and scroll on
Canvas and each live field using touch input at 390 × 844.

| Canvas | Follow flow |
| --- | --- |
| ![A simple trail above static guide lines](plain-1440.webp) | ![The trail crosses the bright rings](funnel-1440.webp) |
| ![Flow Field](flow-field-1440.webp) | ![Grain Field](grain-field-1440.webp) |

[390 px phone](funnel-390.webp) · [320 px phone](funnel-320.webp)

## How a composed page works

The background publishes the direction of travel at any point in the
viewport. A host publishes the body and the cursor. The current tracks
one pointer across the page. Wake reads the current after the host
publishes, draws into a click-through layer and returns. It adds no
member, input listener, animation loop or force to that page.

The [Linefield preview host](../../../interactions/wake/field.js) supplies
a resting point. Forma supplies its own object when the composition runs
on a shared page. Only the exact cursor the host published can activate
the layer. Replacing the cursor, losing the field, choosing another mode
or setting strength to zero releases it. Disposing the host tears it down.

There are at most 42 positions. Field motion at a position is capped at
72 CSS pixels per second. One step advances by at most 100 ms. A mark
expires after 780 ms and the backing surface stays within three million
pixels. Changing the view clears the old path. A stationary pointer stays
quiet after the last mark fades.

## Verification

- `npm run test-wake` checks the shared renderer, offsets, sample limit,
  extreme flow values, ownership, fade, destruction and all three actual
  downloaded pages. The offline test blocks the network and checks pause,
  resume, pointer movement and the system motion preference.
- `npm run test-current` checks the original shared current contract.
  `npm run test-interactions` covers the opt-in canvas trail, including
  the first settle pulse and the absence of another one.
- The original drawings, gallery thumbnails, stills and HTML downloads
  are unchanged. The additional script is included only in a Wake export
  or a host that opts in.
- Mobile checks use browser emulation. Confirm actual touch response on
  a phone before release.
