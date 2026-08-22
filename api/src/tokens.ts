import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { env } from "./env.js";

/**
 * Signed links for confirm and unsubscribe.
 *
 * These are HMACs over the email and a purpose, not database rows. That means an
 * unsubscribe link keeps working even if the row was rebuilt, and there is no
 * token table to expire or clean up. The purpose field is what stops a
 * confirmation link from being replayed as an unsubscribe or the reverse.
 *
 * Confirm links expire; unsubscribe links do not. An expiring unsubscribe link
 * is a link that eventually strands someone in a list they asked to leave, which
 * is both rude and, in most jurisdictions, not allowed.
 */

export type Purpose = "confirm" | "unsubscribe";

const CONFIRM_TTL_MS = 1000 * 60 * 60 * 48;

function sign(payload: string): string {
  return createHmac("sha256", env.TOKEN_SECRET).update(payload).digest("base64url");
}

export function makeToken(purpose: Purpose, email: string): string {
  const issued = purpose === "confirm" ? Date.now() : 0;
  const payload = `${purpose}:${email.toLowerCase()}:${issued}`;
  return `${Buffer.from(payload).toString("base64url")}.${sign(payload)}`;
}

export function readToken(purpose: Purpose, token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;

  const body = token.slice(0, dot);
  const mac = token.slice(dot + 1);

  let payload: string;
  try {
    payload = Buffer.from(body, "base64url").toString("utf8");
  } catch {
    return null;
  }

  const expected = sign(payload);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  const [gotPurpose, email, issuedRaw] = payload.split(":");
  if (gotPurpose !== purpose || !email) return null;

  if (purpose === "confirm") {
    const issued = Number(issuedRaw);
    if (!Number.isFinite(issued) || Date.now() - issued > CONFIRM_TTL_MS) return null;
  }

  return email;
}

export function confirmUrl(email: string): string {
  return `${env.API_URL}/api/reminders/confirm?t=${makeToken("confirm", email)}`;
}

export function unsubscribeUrl(email: string): string {
  return `${env.API_URL}/api/reminders/unsubscribe?t=${makeToken("unsubscribe", email)}`;
}

/** Per-send id, so a bounce in the Resend dashboard can be traced back. */
export const sendId = (): string => randomUUID();
