# The Daily Blend

A structured, gamified Blender learning roadmap — 10 domains plus a capstone,
~500 study hours, modelled structurally on roadmap.sh: a main map of large domains
where each one opens into its own sub-map rather than exploding the main view.

The site hosts no video and teaches nothing directly. Its job is **sequencing**
(what to learn in what order, and why), **proof** (tasks that verify you learned
it), and **momentum** (progress tracked against real hours).

## Repo layout

```
content/                 the roadmap itself — versioned YAML, never hardcoded in components
├── domains/*.yaml       11 files: 10 domains + the capstone
├── assets.yaml          image manifest with licences (SPEC §14)
└── schema.json          JSON Schema, enforced in CI
web/                     Vue 3 + Vite + TypeScript front end
├── scripts/
│   ├── content.ts             shared loader + the validation rules
│   ├── validate-content.ts    fails the build on schema / cycle / duplicate errors
│   └── generate-content.ts    YAML → src/content/generated.ts
├── public/assets/bg/    procedural SVG background plates
└── src/
    ├── components/
    │   ├── demos/       ConceptDemo — one strip, ten demo kinds
    │   ├── effects/     LightsOut, LightSwitch (the 05 signature effect)
    │   ├── roadmap/     NodeGlyph, TopicSheet
    │   └── ui/          TagChip, CheckBox, GallerySlot, TopNav
    ├── composables/     useProgress, useReducedMotion
    ├── demos/           canvas-demos.ts, three-scenes.ts (the demo engine)
    ├── content/         types.ts + generated.ts (generated — do not edit)
    ├── pages/           Landing, Why, Map, Domain, Hardware, About, NotFound
    └── styles/          tokens.css (Modernist), base.css (motion inventory)
docs/decisions.md        architecture decision record
```

## Running it

```bash
cd web
npm install
npm run dev        # regenerates content, then starts Vite
npm run build      # validate → generate → typecheck → build
npm run preview    # serve the production build
npm run validate   # content gate on its own (use this in CI)
```

## The three rules that override convenience

1. **Content is data, not code.** Every roadmap node lives in `content/domains/*.yaml`.
   Fixing a typo must never require touching a component. `npm run generate` turns
   the YAML into a typed TS module; that generated file is committed so the build is
   reproducible, but it is never edited by hand.

2. **The performance budget is a hard constraint.** First-load JS is currently
   ~66 KB gzipped against a 300 KB ceiling. `three` lives in its own chunk, reached
   only through a dynamic import inside `ConceptDemo`, and never enters the main
   bundle. Only `transform` and `opacity` are animated.

3. **Ship V1 before building V2.** V1 is the roadmap with no accounts and no
   database on the critical path — progress is `localStorage` only, under the key
   `tdb.progress`, in the same shape the future `progress` table stores, so the
   migration on first login is a straight copy.

## Content validation

`npm run validate` fails the build on any of:

- a duplicate node id, across domains and topics alike
- a `prereqs` entry pointing at an id that does not exist
- a cycle in the **hard** prerequisite graph (soft edges are advisory and may loop)
- a `conditional` tag with no `tag_condition`
- a domain whose task ladder is not exactly easy / medium / hard
- an empty `why` on any node
- a domain whose `hours` does not equal the sum of its topics' hours

## Fonts

Archivo (400–800) and IBM Plex Mono (400, 500) currently load from Google Fonts via
a `<link>` in `index.html`. **Self-host them before shipping** — it removes a
third-party request from the critical path and a dependency on a host the visitor's
network may block. Both faces have system fallbacks in `tokens.css`, so a blocked
request degrades rather than breaks.

## Images

Every image slot on the site is currently empty and labelled. They fill by adding
an `image:` path to the relevant `gallery` entry in `content/domains/*.yaml` and a
matching record in `content/assets.yaml` — no component changes.

The four background plates in `web/public/assets/bg/` are procedural SVG authored
for this project, so they carry no third-party licence. They are sized and named to
be swapped for CC0 Poly Haven / ambientCG plates: replace the file at the same path
and update its `assets.yaml` entry.

**No third-party image goes on this site without a recorded licence or written
permission.** Credit is not permission. See `content/assets.yaml` and the About page.

## Resource links

Every learning resource currently carries `verify: true` and an empty `url` — no
tutorial URLs were invented. These must be filled with verified links before the
site is genuinely useful, and a link-checker job belongs in CI (SPEC §8, V3).

## Not yet built

Deliberately, per the spec's phasing: accounts and magic-link auth, the FastAPI +
Postgres backend, the daily log and streak, the pace engine, community resource
submissions and the moderation queue, and prerendering of roadmap routes.
