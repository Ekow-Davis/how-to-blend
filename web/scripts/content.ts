/**
 * Shared content loading + validation. Consumed by validate-content.ts (CI gate)
 * and generate-content.ts (YAML → typed TS module).
 *
 * SPEC §3.3: the build must fail on a duplicate id, a prereq pointing at a
 * non-existent id, a cycle in the prerequisite graph, a `conditional` tag with no
 * `tag_condition`, or a domain without exactly three tasks.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import Ajv from "ajv";

const here = dirname(fileURLToPath(import.meta.url));
export const CONTENT_DIR = join(here, "..", "..", "content");
const DOMAIN_DIR = join(CONTENT_DIR, "domains");

export interface LessonTool {
  name: string;
  shortcut?: string;
  where?: string;
}

/**
 * A lesson is only considered *taught* when it carries the depth fields. `note`
 * stays as the one-line teaser shown collapsed; the rest is the actual teaching
 * and is what `depthOf()` below counts. Optional in the type so the build still
 * runs while the back half of the roadmap is being written — `npm run validate`
 * reports the gap, and `npm run validate -- --strict` fails on it.
 */
export interface Lesson {
  label: string;
  note: string;
  /** What the thing *is*, in plain language. */
  what?: string;
  /** The actual Blender tools, named, with shortcuts. */
  tools?: LessonTool[];
  /** The hands-on task that teaches it. */
  practice?: string;
  /** The concrete self-check that means you have it. */
  understood?: string;
  /** The wall beginners hit here. */
  pitfall?: string;
}

export const DEPTH_FIELDS = ["what", "tools", "practice", "understood", "pitfall"] as const;

/** How many of the five depth fields a lesson actually carries. */
export function depthOf(l: Lesson): number {
  let n = 0;
  if (l.what?.trim()) n++;
  if (l.tools?.length) n++;
  if (l.practice?.trim()) n++;
  if (l.understood?.trim()) n++;
  if (l.pitfall?.trim()) n++;
  return n;
}

export interface CoverageRow {
  domain: string;
  slug: string;
  lessons: number;
  full: number;
  partial: number;
  bare: number;
}

/** Per-domain depth coverage — printed by validate so the gap is never invisible. */
export function coverage(domains: Domain[]): CoverageRow[] {
  return domains.map((d) => {
    const all = d.topics.flatMap((t) => t.lessons);
    let full = 0;
    let partial = 0;
    let bare = 0;
    for (const l of all) {
      const n = depthOf(l);
      if (n === 5) full++;
      else if (n === 0) bare++;
      else partial++;
    }
    return { domain: d.id, slug: d.slug, lessons: all.length, full, partial, bare };
  });
}
export interface Topic {
  num: string;
  id: string;
  title: string;
  hours: number;
  tag?: string;
  tag_condition?: string;
  summary: string;
  why: string;
  hardware_note?: string;
  lessons: Lesson[];
  checkpoint: string;
}
export interface Task {
  level: "easy" | "medium" | "hard";
  label: string;
  proves: string;
}
export interface Prereq {
  id: string;
  label: string;
  type: "hard" | "soft";
}
export interface Resource {
  title: string;
  url?: string;
  kind: string;
  cost: string;
  note?: string;
  verify?: boolean;
}
export interface GallerySlot {
  slot: string;
  caption: string;
  image?: string;
}
export interface Domain {
  id: string;
  slug: string;
  title: string;
  tier: "domain" | "capstone";
  tag: "essential" | "recommended" | "conditional";
  tag_condition?: string;
  branch?: boolean;
  hours: number;
  icon?: string;
  demo?: string;
  demo_label?: string;
  signature_effect?: string;
  summary: string;
  why: string;
  unlocks?: string[];
  prereqs?: Prereq[];
  topics: Topic[];
  tasks: Task[];
  diagnostic: string;
  resources?: Resource[];
  gallery?: GallerySlot[];
}

export function loadDomains(): Domain[] {
  const files = readdirSync(DOMAIN_DIR)
    .filter((f) => f.endsWith(".yaml"))
    .sort();
  return files.map((f) => parse(readFileSync(join(DOMAIN_DIR, f), "utf8")) as Domain);
}

export function validate(domains: Domain[]): string[] {
  const errors: string[] = [];
  const schema = JSON.parse(readFileSync(join(CONTENT_DIR, "schema.json"), "utf8"));
  // @ts-expect-error — Ajv's CJS default export under NodeNext
  const ajv = new (Ajv.default ?? Ajv)({ allErrors: true, strict: false });
  const check = ajv.compile(schema);

  for (const d of domains) {
    if (!check(d)) {
      for (const e of check.errors ?? []) {
        errors.push(`${d.id ?? "?"} ${e.instancePath || "/"} ${e.message}`);
      }
    }
  }

  // Duplicate ids, across domains and topics alike.
  const seen = new Map<string, string>();
  for (const d of domains) {
    if (seen.has(d.id)) errors.push(`duplicate domain id "${d.id}"`);
    seen.set(d.id, d.title);
    for (const t of d.topics) {
      if (seen.has(t.id)) errors.push(`duplicate node id "${t.id}"`);
      seen.set(t.id, t.title);
    }
  }

  // Dangling prereqs.
  const domainIds = new Set(domains.map((d) => d.id));
  for (const d of domains) {
    for (const p of d.prereqs ?? []) {
      if (!domainIds.has(p.id)) {
        errors.push(`${d.id}: prereq points at unknown id "${p.id}"`);
      }
    }
  }

  // Cycles in the HARD prerequisite graph. Soft edges are advisory and may loop.
  const hard = new Map<string, string[]>();
  for (const d of domains) {
    hard.set(d.id, (d.prereqs ?? []).filter((p) => p.type === "hard").map((p) => p.id));
  }
  const state = new Map<string, 0 | 1 | 2>();
  const walk = (id: string, trail: string[]): void => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) {
      errors.push(`prerequisite cycle: ${[...trail, id].join(" → ")}`);
      return;
    }
    state.set(id, 1);
    for (const next of hard.get(id) ?? []) walk(next, [...trail, id]);
    state.set(id, 2);
  };
  for (const id of hard.keys()) walk(id, []);

  // Conditional tags must state their condition; tasks must be a full ladder.
  for (const d of domains) {
    if (d.tag === "conditional" && !d.tag_condition) {
      errors.push(`${d.id}: conditional tag with no tag_condition`);
    }
    if (d.tasks.length !== 3) {
      errors.push(`${d.id}: expected exactly 3 tasks, found ${d.tasks.length}`);
    }
    const levels = d.tasks.map((t) => t.level).join(",");
    if (levels !== "easy,medium,hard") {
      errors.push(`${d.id}: task ladder must be easy,medium,hard — found ${levels}`);
    }
    if (!d.why.trim()) errors.push(`${d.id}: empty why`);
    for (const t of d.topics) {
      if (t.tag === "conditional" && !t.tag_condition) {
        errors.push(`${t.id}: conditional tag with no tag_condition`);
      }
      if (!t.why.trim()) errors.push(`${t.id}: empty why`);
    }
    // Parent hours must equal the sum of their children — otherwise the pace
    // engine projects against a number nothing produced.
    const summed = d.topics.reduce((n, t) => n + t.hours, 0);
    if (summed !== d.hours) {
      errors.push(`${d.id}: hours ${d.hours} but topics sum to ${summed}`);
    }

    // Depth is all-or-nothing per lesson. A half-filled lesson renders a panel
    // with blank sections in it, which is worse than the collapsed one-liner —
    // so a partially expanded lesson is an error even in non-strict mode.
    for (const t of d.topics) {
      for (const l of t.lessons) {
        const n = depthOf(l);
        if (n > 0 && n < 5) {
          const missing = DEPTH_FIELDS.filter((f) =>
            f === "tools" ? !l.tools?.length : !(l[f] as string | undefined)?.trim()
          );
          errors.push(
            `${t.id} — lesson "${l.label}": partially expanded, missing ${missing.join(", ")}`
          );
        }
      }
    }
  }

  return errors;
}
