import { env } from "./env.js";

/**
 * The confirm/unsubscribe landing pages.
 *
 * These are served by the API, not the SPA, because a confirmation link must
 * work with JavaScript disabled and must not depend on the site being up. That
 * makes them the only HTML this service renders, so they are a single inlined
 * function rather than a template dependency.
 */
export function landing(opts: {
  title: string;
  body: string;
  cta: { href: string; label: string };
}): string {
  const esc = (s: string): string =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(opts.title)} — The Daily Blend</title>
<meta name="robots" content="noindex" />
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;
       background:#e9e5dc;color:#1a1817;
       font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif}
  .card{max-width:460px;background:#f4f1ea;border:2.5px solid #1a1817;
        border-radius:10px 4px 9px 3px;padding:30px;
        box-shadow:2px 4px 10px rgba(26,24,23,.13);transform:rotate(-.4deg)}
  .kicker{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#e87d0d;
          margin:0 0 14px}
  h1{margin:0 0 12px;font-size:30px;line-height:1.1;letter-spacing:-.02em}
  p{margin:0 0 22px;font-size:15px;line-height:1.6;color:#46423c}
  a.cta{display:inline-block;background:#e87d0d;color:#f4f1ea;font-weight:700;
        font-size:15px;padding:13px 22px;border:2.5px solid #1a1817;
        border-radius:10px 4px 9px 3px;text-decoration:none}
</style>
</head><body>
  <main class="card">
    <p class="kicker">The Daily Blend</p>
    <h1>${esc(opts.title)}</h1>
    <p>${esc(opts.body)}</p>
    <a class="cta" href="${esc(opts.cta.href)}">${esc(opts.cta.label)}</a>
  </main>
</body></html>`;
}

export const siteUrl = env.SITE_URL;
