# Architecture decision record

Decisions that cost something to reverse, and why they went the way they did.

---

## 1. Plain CSS with the Modernist token sheet, not Tailwind

The spec names Tailwind. The bound design system is a plain CSS token sheet plus a
component layer whose entire premise is that every value comes from a `var(--*)`
and nothing is hardcoded. Running Tailwind over it would mean either duplicating
the ramps as Tailwind theme values — two sources of truth that drift — or writing
arbitrary-value classes that are just the CSS with extra brackets.

Scoped component styles reading the tokens directly keep the design system's own
rule intact ("retune here and every page follows") and cost nothing in bundle size:
total CSS is ~2 KB gzipped for the shared sheet plus 1–3 KB per route.

Reversible: the tokens are already CSS custom properties, so a Tailwind config
consuming them can be added later without touching `tokens.css`.

---

## 2. Domain-level proof ladders, not topic-level

The spec (§3.2) puts the three-task ladder at topic level. The design handoff puts
it at domain level, and renders one ladder per domain page.

Domain level won, for the reason the spec itself gives for choosing topic over
lesson: keeping the task count sane. At topic level this content produces 147
tasks; at domain level it produces 33, which is close to the spec's own "~110
total" target once lessons are counted alongside. The ladder is also genuinely
domain-shaped — "rig a full humanoid" proves things from four topics at once, not
from one.

The `diagnostic` field stays at domain level with it, which is where it reads
correctly: it names which *topic* to go back to.

---

## 3. Domain 01 keeps a proof ladder

The spec says Orientation is "the only domain with no graded tasks — the goal is
comfort, not proof." The design renders a ladder on every domain page.

The ladder stayed, with comfort-shaped rungs (rebuild an arrangement, save a
startup file, work without menus). An empty section on the first domain a visitor
opens teaches them the section is skippable. Validation enforces exactly three
tasks everywhere, which is only worth enforcing if it is actually universal.

---

## 4. `three` reachable only through one dynamically-imported module

`src/demos/three-scenes.ts` is the only file that imports `three`, and it is only
ever reached through `await import()` inside `ConceptDemo`. `manualChunks` in
`vite.config.ts` puts it in a named chunk so a regression is visible in the build
output rather than hidden inside the main bundle.

Current: main bundle ~60 KB gzipped, `three` chunk ~121 KB gzipped, loaded on three
domain routes only.

---

## 5. Simulations that must *finish* run on `setInterval`, not `requestAnimationFrame`

Carried over from the handoff's own bug list. rAF is starved in a hidden or
background tab, so the shatter never settled and the wipe handle never appeared.
Both the shatter and the render-time readout now run on a timer with wall-clock
`dt`, so they complete regardless of throttling.

The purely decorative loops (the bouncing ball, the three.js orbit) stay on rAF —
they have no completion state to reach, and being throttled while invisible is
correct behaviour for them.

---

## 6. The canvas fit helper rounds once

Also from the handoff's bug list, and worth restating because it is easy to
reintroduce: compute the rounded pixel target once and use the same value for both
the size comparison and the assignment. Comparing against `Math.round(w * dpr)`
while assigning the truncated `w * dpr` makes the condition true forever, so every
call reassigns `canvas.width` and silently clears the bitmap.

---

## 7. Progress keys are the future database rows

`{topicId}.l{index}` for lessons, `{domainId}.t{index}` for tasks — the exact shape
`progress.node_id` will store. V1 writes them to `localStorage`; V2's one-time
migration on first login is a straight copy rather than a translation.

`node_id` is deliberately not a foreign key in the schema: content lives in YAML,
not the database. That needs a nightly job reporting orphaned ids when a node is
renamed — not built yet.

---

## 8. Background plates are authored SVG, not photography

Poly Haven was unreachable from the build environment (network policy allows
package registries only), so the four background plates are procedural SVG written
for this project: a viewport grid, a grain field, a studio sweep, and a quad
wireframe. Roughly 2 KB total, no third-party licence, no attribution obligation.

They are deliberately shaped as swap targets rather than as final art — same paths,
same tile sizes, one `assets.yaml` line to change. The design system forbids tinted
imagery, so they are neutral greys with a single accent mark and sit far enough back
not to compete with type.

---

## 9. The topic sheet is a query param

`?topic=modeling.topology` rather than a fourth route level. The spec caps routing
at three levels, and a sheet is a state of the domain page rather than a place of
its own — but it still needs to be linkable, and the back button should close it.

---

## 10. No prerendering yet

The spec requires roadmap routes to be prerendered and readable with JS disabled.
This build is a client-rendered SPA; the content pipeline that prerendering needs
(YAML → validated → typed modules) is in place, but the SSG step is not.

This is the largest outstanding gap against the spec's definition of done, and it
is the next thing worth building.

---

## 11. The Modernist token sheet was replaced, not retuned

The vendored system's non-negotiables — zero radius everywhere, 2px machine
rules, no tinted imagery — produced a page that read as a specification
document. Correct for a spec, wrong for a site about learning to make pictures.

`tokens.css` is now a studio-wall system: warm grey paper with tooth, hand-drawn
rules that thin at the ends, cards on fixed small tilts, tape, a marker swipe
behind headings. Blender's own orange leads and its blue is the second voice.
Bricolage Grotesque for display, Archivo kept for body, Caveat for margin notes
only — it stops working the moment it appears twice on a screen.

Every legacy variable name is retained and repointed, so components that were
never touched still resolve. The grid discipline underneath is unchanged; only
the surfaces moved.

---

## 12. Lesson depth is a separate lazy chunk per domain

The five explanation fields are the bulk of the content and nothing outside an
opened lesson reads them — the map, the progress totals and the domain pages
need only the label, the teaser and the lesson count.

Left in `generated.ts` they rode in the main bundle: 62 → 77 KB gzipped at 33
lessons written, and roughly 740 KB raw once all 178 are. Everyone landing on
the home page would have downloaded every explanation on the site.

So `generate-content.ts` now emits two things: `generated.ts` with shallow
lessons plus a `hasDepth` flag, and `src/content/depth/<slug>.ts` per domain.
`TopicSheet` imports the domain's module the first time a lesson is expanded and
caches it. Main bundle is back to 62 KB gzipped and stays there regardless of how
much content gets written; orientation is 6.8 KB gzipped, modeling 9.5 KB.

Content is still authored in one place per domain — the split happens at
generate time, so the YAML is unaffected.

---

## 13. Partial lesson expansion is a validation error

A lesson carrying two of the five depth fields renders a panel with blank
sections in it, which is worse than the collapsed one-liner. Depth is therefore
all-or-nothing per lesson and `validate` rejects the in-between state, in normal
mode rather than only under `--strict`.

`--strict` is a separate gate: it fails when any lesson is still unexpanded at
all, for use once the content is finished. Until then `npm run validate` prints a
per-domain coverage table so the remaining work is a number on screen.

---

## 14. Practice days are local-calendar, and one missed day is forgiven

Two rules that are expensive to reverse, so they are stated once in
`useStreak.ts` and everything derives from them.

Days are stored as "YYYY-MM-DD" built from local time, never UTC. Someone
practising at 23:40 in Accra gets credit for that day. The consequence — the log
follows the user across timezones — is correct for a habit tracker, which should
agree with the calendar on their wall.

A single missed day is forgiven once per six days practised; two in a row always
restarts the run. A strict streak resets months of work over one bad week, and a
tracker that shames people stops being opened.

The walk runs forwards through the log, not backwards. Backwards was written
first and was wrong: when the loop reached a gap it had not yet counted the days
preceding it, so the allowance was always zero and never fired.

---

## 15. Reminders need a heartbeat, because practice lives in the browser

The send job promises "only on days you haven't practised", but practice is in
localStorage and the server cannot see it. So the client posts a heartbeat —
email, local day, current streak — on the first practice log of a day, and the
sweep skips anyone whose `last_practice_day` is today.

It is unauthenticated. The worst a forged call does is suppress one reminder for
an address the caller already knows; it cannot subscribe anyone, reveal anything,
or change where mail goes. That is a smaller harm than the login wall avoiding it
would need, on a site whose whole V1 premise is no accounts.

The sweep runs every 15 minutes rather than daily: subscribers pick a local send
time in any timezone, so a daily cron would either fire at the wrong hour for
most of them or need one schedule per zone.

---

## 16. The Blender logo is not vendored

`ViewportHero` extrudes `/assets/brand/blender-logo.svg` if the file is there and
falls back to a built-in primitive form if it is not. The official mark is a
Blender Foundation trademark; a hand-traced approximation would be a worse
likeness and a worse idea. `public/assets/brand/README.md` has the download steps
and the assets.yaml line it needs.

The small-screen poster is authored for this project for the same reason — it
carries no attribution obligation and no network dependency. It is shaped as a
swap target for a CC-BY Blender demo still.
