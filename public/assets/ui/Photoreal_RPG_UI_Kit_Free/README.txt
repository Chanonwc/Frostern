Photoreal RPG UI Kit - free sample
==================================
One theme sample: window, button in four states, red liquid orb.

FOLDERS
  dark_iron_gold/   Dark Iron and Gold
      1x/ and 2x/   the same parts in two sizes. 1x is meant for 1080p, 2x for 4K.
  shared/liquid/      64-frame liquid loops (8 x 8 sheets), glass, surface, mask
  shared/bar_fills/   seamless fills for all bars, gloss
  shared/cooldown/    32-frame cooldown sweep
  shaders/            orb and cooldown as Godot shaders (plain text, easy to port)
  manifest.json       sizes, 9-slice margins, content areas, orb circles

9-SLICE
  Margins are in manifest.json (left, top, right, bottom). The middle is 128 px (1x) or 256 px (2x) wide
  and tiles without a visible seam. Use TILE FIT where your engine has it (Godot: Tile Fit), so the border pattern always
  ends on a whole repeat. With plain TILE, make the middle a multiple of 128 px (1x) for the same result.
  Buttons, tabs, bars and dividers can be stretched as well.
  A margin of 0 means the part is only sliced along the other axis: keep its height (or width).

ORBS
  From bottom to top: orb_back, liquid, surface, glass, orb_frame. The liquid sits 60 px (1x) inside the frame image.
  Cut the liquid at the fill level (orb_fill_height.png or the shader), then draw the surface scaled to the chord width.
  shaders/orb.gdshader does all of it with one "fill" value.

The full kit adds bars, slots, controls, cursors, two more themes, five more liquid colours, examples and the demo project:
https://gegx.itch.io/photoreal-ui-kit

There is no lettering in any part. Fonts and item icons are not included.
