import { loadDomains, validate, coverage } from "./content.js";

const strict = process.argv.includes("--strict");

const domains = loadDomains();
const errors = validate(domains);

if (errors.length) {
  console.error(`\ncontent validation failed — ${errors.length} problem(s):\n`);
  for (const e of errors) console.error(`  · ${e}`);
  console.error("");
  process.exit(1);
}

const topics = domains.reduce((n, d) => n + d.topics.length, 0);
const lessons = domains.reduce((n, d) => n + d.topics.reduce((m, t) => m + t.lessons.length, 0), 0);
const hours = domains.reduce((n, d) => n + d.hours, 0);
console.log(
  `content ok — ${domains.length} domains · ${topics} topics · ${lessons} lessons · ` +
    `${domains.length * 3} tasks · ~${hours}h`
);

/* ── Explanation depth ──────────────────────────────────────────────────────
   Every lesson should eventually carry all five depth fields. Until they all
   do, print exactly which domains are still thin, so the gap is a number on
   screen rather than something you find by clicking around the site. */

const rows = coverage(domains);
const totalFull = rows.reduce((n, r) => n + r.full, 0);
const pct = Math.round((totalFull / lessons) * 100);

console.log(`\nexplanation depth — ${totalFull}/${lessons} lessons fully expanded (${pct}%)\n`);
console.log(`  ${"domain".padEnd(20)}${"full".padStart(6)}${"bare".padStart(7)}`);
console.log(`  ${"-".repeat(33)}`);
for (const r of rows) {
  const mark = r.full === r.lessons ? "*" : " ";
  console.log(
    `${mark} ${`${r.domain} ${r.slug}`.padEnd(20)}` +
      `${`${r.full}/${r.lessons}`.padStart(6)}${String(r.bare).padStart(7)}`
  );
}

const bare = rows.filter((r) => r.bare > 0);
if (bare.length) {
  console.log(`\n  still to write: ${bare.map((r) => r.slug).join(", ")}`);
}
console.log("");

if (strict && totalFull < lessons) {
  console.error(`--strict: ${lessons - totalFull} lesson(s) not yet expanded.`);
  process.exit(1);
}
