/**
 * Per-domain accent colour.
 *
 * Every component in the roadmap already paints with `var(--color-accent)` and
 * its ramp. Rather than teaching each of them about domains, a page sets
 * `--accent-base` on one wrapper element and `tokens.css` derives the whole ramp
 * from it — so the subtree recolours itself and no component changes.
 *
 * The hues live in tokens.css as `--dom-<slug>`; this maps a slug onto one. The
 * indirection is deliberate: colours stay in the token sheet where they can be
 * retuned, and this file holds only the association.
 */

const SLUGS = [
  "orientation",
  "modeling",
  "sculpting",
  "materials",
  "lighting",
  "rendering",
  "camera",
  "rigging",
  "animation",
  "effects",
  "capstone"
] as const;

export type DomainSlug = (typeof SLUGS)[number];

function isKnown(slug: string): slug is DomainSlug {
  return (SLUGS as readonly string[]).includes(slug);
}

/**
 * A style binding that recolours everything inside it.
 *
 * Unknown slugs fall back to the site accent rather than to an empty value —
 * an unset `--accent-base` would leave the ramp resolving to nothing and paint
 * half the page transparent, which is a much worse failure than a wrong hue.
 */
export function accentScope(slug: string): Record<string, string> {
  const token = isKnown(slug) ? `var(--dom-${slug})` : "var(--orange)";
  return { "--accent-base": token };
}

/** The raw colour, for the few places that need a value rather than a scope. */
export function domainColor(slug: string): string {
  return isKnown(slug) ? `var(--dom-${slug})` : "var(--orange)";
}
