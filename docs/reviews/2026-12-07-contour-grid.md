# Contour Grid review

The outer contours lean toward the foot of the slope and bunch on the
opposite flank. Brighter index contours keep the slope visible at card size.
The default stays monochrome. The 0.8 px hairlines and left text-safe zone
are retained. Ink coverage rose from 0.065 to 0.099 within the house range.
The ten-second migration remains, with the wobble mapped by elevation to
keep neighboring contours coherent.

- [Before](2026-12-07-contour-grid-before.png)
- [Gallery image](../../thumbs/contour-grid.png)
- [Square still](../../stills/contour-grid.png)
- [Five presets](2026-12-07-contour-grid-presets.png)
- [Offline HTML](../../downloads/contour-grid.html)

The full gallery build generated all 33 assets on the review runner. The
commit retains the new Contour Grid assets and uses the original image
bytes for the other pieces. The archive passed validation with 33 entries.
All 33 pieces passed the ink and saturation, fresh bake, committed
offline bake and exact Source download checks. The audit measured a
visible effect for all 15 Contour Grid controls, including Relief. The
interaction run measured 7.472% frame change for Contour Grid. Owner
motion review is pending.

The Lacuna and Contour Grid drafts both update `stills.zip`. Rebuild
the archive from the accepted stills when combining the two changes.
