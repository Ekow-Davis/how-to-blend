import { Resend } from "resend";
import { env } from "../env.js";
import { unsubscribeUrl } from "../tokens.js";

/**
 * The Resend wrapper.
 *
 * Two things every send here does that a bare `resend.emails.send` would not:
 *
 * 1. It sets List-Unsubscribe and List-Unsubscribe-Post. Gmail and Yahoo both
 *    require a one-click unsubscribe header on bulk mail, and without it a
 *    daily reminder is a strong candidate for the spam folder — which quietly
 *    kills the feature rather than breaking it visibly.
 *
 * 2. It never throws. A failed reminder must not take down the batch or the
 *    request; the caller gets a boolean and decides.
 */

const resend = new Resend(env.RESEND_API_KEY);

export interface SendInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Omitted for the artwork forward, which is not a subscription. */
  unsubscribeFor?: string;
  replyTo?: string;
}

export async function send(input: SendInput): Promise<boolean> {
  const headers: Record<string, string> = {};
  if (input.unsubscribeFor) {
    const url = unsubscribeUrl(input.unsubscribeFor);
    headers["List-Unsubscribe"] = `<${url}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  try {
    const res = await resend.emails.send({
      from: env.MAIL_FROM,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
      headers
    });
    if (res.error) {
      console.error("resend rejected:", res.error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("resend threw:", err);
    return false;
  }
}
