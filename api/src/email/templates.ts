import { env } from "../env.js";
import { confirmUrl, unsubscribeUrl } from "../tokens.js";

/**
 * Templates. Every one ships an HTML and a plain-text version — text is not a
 * courtesy, it is what a good spam score and a watch/CLI client both depend on.
 *
 * The styling is deliberately minimal and inline: email clients strip <style>
 * blocks, Outlook ignores flexbox, and a reminder that arrives broken is worse
 * than a plain one that arrives readable. The paper colour and the orange carry
 * enough of the site's identity.
 */

const PAPER = "#e9e5dc";
const INK = "#1a1817";
const ORANGE = "#e87d0d";
const PENCIL = "#6b6560";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shell(body: string, footer: string): string {
  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:${PAPER};font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:${INK}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto">
    <tr><td style="padding:0 0 18px 0">
      <span style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:${ORANGE}">The Daily Blend</span>
    </td></tr>
    <tr><td style="background:#f4f1ea;border:2px solid ${INK};border-radius:10px 4px 9px 3px;padding:26px">
      ${body}
    </td></tr>
    <tr><td style="padding:16px 4px 0 4px;font-size:12px;line-height:1.5;color:${PENCIL}">
      ${footer}
    </td></tr>
  </table>
</body></html>`;
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:${ORANGE};color:#f4f1ea;font-weight:700;font-size:15px;padding:13px 22px;border:2px solid ${INK};border-radius:10px 4px 9px 3px;text-decoration:none">${label}</a>`;
}

/* ── Confirmation (double opt-in) ─────────────────────────────────────────── */

export function confirmEmail(email: string, name?: string | null) {
  const hello = name ? `Hi ${escapeHtml(name)},` : "Hi,";
  const url = confirmUrl(email);

  return {
    subject: "Confirm your practice reminders",
    html: shell(
      `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6">${hello}</p>
       <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6">
         Someone asked for Blender practice reminders at this address. If that was
         you, confirm below and they'll start. If it wasn't, ignore this — nothing
         happens without the click.
       </p>
       ${button(url, "Yes, send me reminders")}
       <p style="margin:20px 0 0 0;font-size:13px;line-height:1.5;color:${PENCIL}">
         This link works for 48 hours.
       </p>`,
      `You are receiving this because this address was entered at ${escapeHtml(env.SITE_URL)}.
       No reminders will be sent unless you confirm.`
    ),
    text: `${hello}

Someone asked for Blender practice reminders at this address. If that was you,
confirm here — the link works for 48 hours:

${url}

If it wasn't you, ignore this. Nothing happens without the click.

— The Daily Blend
${env.SITE_URL}`
  };
}

/* ── The daily nudge ──────────────────────────────────────────────────────── */

export function reminderEmail(email: string, name: string | null, streak: number) {
  const hello = name ? `${escapeHtml(name)},` : "Hello,";
  const unsub = unsubscribeUrl(email);

  // The streak line is the only part that varies. It is written so that a zero
  // never reads as a reprimand — the whole rest-day rule is undermined by a
  // reminder that opens by telling someone they failed.
  const line =
    streak > 0
      ? `You're ${streak} day${streak === 1 ? "" : "s"} in. Today isn't logged yet.`
      : `Today's a good day to start one.`;

  return {
    subject: streak > 0 ? `Day ${streak + 1}?` : "A bit of Blender today?",
    html: shell(
      `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6">${hello}</p>
       <p style="margin:0 0 20px 0;font-size:19px;line-height:1.45;font-weight:600">${line}</p>
       <p style="margin:0 0 22px 0;font-size:15px;line-height:1.6">
         Twenty minutes counts. Ticking anything on the roadmap logs the day for you.
       </p>
       ${button(`${env.SITE_URL}/roadmap`, "Open the roadmap")}`,
      `You asked for these at ${escapeHtml(env.SITE_URL)}.
       <a href="${unsub}" style="color:${PENCIL}">Unsubscribe</a> — one click, no questions.`
    ),
    text: `${hello}

${line.replace(/<[^>]+>/g, "")}

Twenty minutes counts. Ticking anything on the roadmap logs the day for you.

${env.SITE_URL}/roadmap

—
Unsubscribe, one click: ${unsub}`
  };
}

/* ── Artwork: receipt to the submitter ────────────────────────────────────── */

export function artworkReceiptEmail(artistName: string, title: string) {
  return {
    subject: "Got your submission",
    html: shell(
      `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6">Hi ${escapeHtml(artistName)},</p>
       <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6">
         Your piece <strong>${escapeHtml(title)}</strong> has arrived and is waiting
         to be looked at.
       </p>
       <p style="margin:0;font-size:15px;line-height:1.6">
         Nothing goes on the site until you hear back — you'll get a reply either way,
         and the licence you chose is recorded with it.
       </p>`,
      `This is a one-off receipt, not a subscription. You won't get anything else
       unless you sign up for reminders separately.`
    ),
    text: `Hi ${artistName},

Your piece "${title}" has arrived and is waiting to be looked at.

Nothing goes on the site until you hear back — you'll get a reply either way, and
the licence you chose is recorded with it.

— The Daily Blend`
  };
}

/* ── Artwork: the forward to the site owner ───────────────────────────────── */

export function artworkForwardEmail(a: {
  artistName: string;
  email: string;
  title: string;
  imageUrl: string;
  description?: string;
  domainSlug?: string;
  licence: string;
}) {
  const rows: [string, string][] = [
    ["Artist", a.artistName],
    ["Email", a.email],
    ["Title", a.title],
    ["Image", a.imageUrl],
    ["Domain", a.domainSlug ?? "—"],
    ["Licence", a.licence],
    ["Note", a.description ?? "—"]
  ];

  const html = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 14px 6px 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:${PENCIL};vertical-align:top">${k}</td>
         <td style="padding:6px 0;font-size:14px;line-height:1.5;word-break:break-word">${escapeHtml(v)}</td></tr>`
    )
    .join("");

  return {
    subject: `Artwork: ${a.title} — ${a.artistName}`,
    html: shell(
      `<p style="margin:0 0 16px 0;font-size:15px">New submission.</p>
       <table role="presentation" cellpadding="0" cellspacing="0">${html}</table>
       <p style="margin:20px 0 0 0;font-size:13px;line-height:1.5;color:${PENCIL}">
         Reply directly to this email to reach the artist. To publish: add the file
         and its assets.yaml entry, then set the gallery slot's <code>image:</code>.
       </p>`,
      `Sent by your own API.`
    ),
    text:
      `New submission.\n\n` +
      rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
      `\n\nReply directly to reach the artist.`
  };
}
