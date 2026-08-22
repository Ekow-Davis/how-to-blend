export interface LessonTool {
  /** Tool as it is named in Blender's own UI, so it can be searched for. */
  name: string;
  /** Default keymap shortcut, if it has one. */
  shortcut?: string;
  /** Where it lives — menu path, panel, or editor. */
  where?: string;
}

/**
 * The five-part explanation. Lives in `src/content/depth/<slug>.ts`, NOT here —
 * it is the bulk of the content and only an opened lesson reads it, so it is
 * fetched per domain on demand. See scripts/generate-content.ts.
 */
export interface LessonDepth {
  /** What the thing *is*, in plain language. */
  what: string;
  /** The actual Blender tools, named, with shortcuts. */
  tools: LessonTool[];
  /** The hands-on task that teaches it. */
  practice: string;
  /** The concrete self-check that means you have it. */
  understood: string;
  /** The wall beginners hit here. */
  pitfall: string;
}

/**
 * `note` is the one-line teaser shown when the lesson is collapsed. `hasDepth`
 * says whether a full explanation exists to fetch — set at generate time, so a
 * lesson that has not been written yet can say so rather than offering an
 * "Explain" button that opens nothing.
 */
export interface Lesson {
  label: string;
  note: string;
  hasDepth?: boolean;
}

/** True when a lesson carries the full explanation, not just the teaser. */
export function isExpanded(l: Lesson): boolean {
  return l.hasDepth === true;
}

export interface Topic {
  num: string;
  id: string;
  title: string;
  hours: number;
  tag?: "essential" | "recommended" | "conditional";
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
  kind: "video" | "docs" | "playlist" | "tool" | "asset";
  cost: "free" | "paid" | "freemium";
  note?: string;
  verify?: boolean;
}

export interface GallerySlot {
  slot: string;
  caption: string;
  /** Absent until the owner's own render fills it. See content/assets.yaml. */
  image?: string;
}

export type DemoKind =
  | "orient"
  | "modeling"
  | "sculpt"
  | "materials"
  | "lights"
  | "render"
  | "camera"
  | "rig"
  | "fps"
  | "shatter";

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
  demo?: DemoKind;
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
