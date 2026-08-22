# The Daily Blend — API

A small Hono service. It exists for the two things the site cannot do in the
browser: send email, and remember an email subscription.

Everything else — progress, streaks, the practice log — stays in localStorage.
This service never sees it, except for the one-line heartbeat described below.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| POST | `/api/reminders/subscribe` | Starts double opt-in. Sends a confirmation mail. Nothing is live until the link is clicked. |
| GET | `/api/reminders/confirm?t=` | Clicked from that mail. Renders a page; works with JS disabled. |
| GET | `/api/reminders/unsubscribe?t=` | The link in every reminder. |
| POST | `/api/reminders/unsubscribe?t=` | Gmail/Yahoo one-click (RFC 8058). |
| POST | `/api/reminders/unsubscribe-request` | From the profile form, where there's no token. |
| POST | `/api/reminders/heartbeat` | "I practised today, streak is N" — so the sweep can skip you. |
| POST | `/api/artwork/submit` | Records an offer, forwards it to you, receipts the artist. |
| GET | `/health` | Railway healthcheck. Touches the DB. |
| POST | `/cron/send-reminders` | Runs the sweep. Guarded by `x-cron-secret`. |

## Local development

```bash
cp .env.example .env     # fill in DATABASE_URL and RESEND_API_KEY
npm install
npm run migrate          # safe to re-run; schema.sql is all IF NOT EXISTS
npm run dev              # :8787
```

The web app proxies `/api` to `:8787` in dev, so no `VITE_API_BASE` is needed
locally.

## Deploying to Railway

1. **Postgres**: add the plugin. `DATABASE_URL` is injected automatically.
2. **This service**: root directory `api`, start command `npm start`,
   pre-deploy command `npm run migrate`, healthcheck path `/health`.
3. **Variables**: everything in `.env.example`. Generate the two secrets with
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. **Cron**: a scheduled job running `npm run send-reminders`, **every 15
   minutes**. Not daily — see below.
5. **Web service**: set `VITE_API_BASE` to this service's public URL, and add
   that URL to the CORS allowlist by setting `SITE_URL` correctly here.

### Resend

Verify your sending domain at resend.com/domains *before* switching `MAIL_FROM`
off the sandbox address — an unverified domain fails every send with a 403. Add
the DKIM and SPF records they give you to `forgottenguardian.com`, or a `mail.`
subdomain if you'd rather keep the apex clean.

### Why the cron is every 15 minutes

Subscribers choose a local send time and can be in any timezone. A daily cron
would either fire at the wrong hour for most of them or need one schedule per
zone. The sweep instead asks, per subscriber, "is it past their time in their
zone, and have they already been sent today?" — so one schedule covers everyone.

It is idempotent on `last_sent_day`, so running it twice in a local day sends
nothing the second time. A send is stamped only on success, so a transient
Resend failure is retried by the next sweep rather than silently dropped for
the day.

## What is deliberately missing

- **No accounts.** V1 identity is local. The email address is not a login.
- **No uploads.** Artwork submission takes an https URL. Accepting binaries means
  storage, scanning, processing and a moderation queue — a lot of surface for a
  feature whose job is "let someone offer a picture".
- **In-memory rate limiting.** Resets on deploy, doesn't span replicas. It is
  still the difference between a loop sending a thousand confirmation emails and
  ten. Move it to Redis when this runs on more than one instance.
- **No admin UI.** Accepting a submission is: add the file, add its
  `assets.yaml` entry, set the gallery slot's `image:`, redeploy.
