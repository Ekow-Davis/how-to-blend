# Brand assets

## blender-logo.svg — not included, add it yourself

`ViewportHero.vue` extrudes `/assets/brand/blender-logo.svg` into the 3D hero if
the file is present, and falls back to a built-in primitive form if it is not.
The site works either way; nothing breaks on a clean checkout.

The file is deliberately **not vendored into this repo**. The Blender logo is a
Blender Foundation trademark, and a hand-traced approximation would be both a
worse likeness and a worse idea than loading the official file.

To enable it:

1. Download the logo from https://www.blender.org/about/logo/
2. Save the **flat, single-colour** SVG here as `blender-logo.svg`
   (the gradient version extrudes badly — `SVGLoader` flattens gradients to a
   solid fill, so you get the shape without the colour it was drawn for)
3. Add its entry to `content/assets.yaml` with `source_kind: permission`
4. Reload — `heroScene()` HEAD-checks the path on mount and switches over

Read the usage terms on that page before shipping publicly. Using the mark to
refer to Blender on a site that teaches Blender is the ordinary case it exists
for, but the guidelines are short and worth reading once.
