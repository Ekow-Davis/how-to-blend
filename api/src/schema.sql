-- The Daily Blend — API schema.
--
-- Two tables and nothing else. Progress and streaks stay in localStorage for V1
-- (see docs/decisions.md §7), so the server holds only what genuinely cannot
-- live in the browser: an email subscription, and an artwork offer.

CREATE TABLE IF NOT EXISTS subscriber (
  id             BIGSERIAL PRIMARY KEY,
  -- Stored lowercase; the unique index is what makes double-subscribe a no-op
  -- rather than a duplicate row, so re-submitting the form is harmless.
  email          TEXT NOT NULL,
  display_name   TEXT,
  -- IANA zone. Reminder send times are computed in it, never in UTC — the whole
  -- point of a daily nudge is that it lands at a sensible local hour.
  timezone       TEXT NOT NULL DEFAULT 'UTC',
  -- Local wall-clock time, "HH:MM".
  send_at        TEXT NOT NULL DEFAULT '19:00',
  cadence        TEXT NOT NULL DEFAULT 'daily'
                 CHECK (cadence IN ('daily', 'weekdays', 'weekly')),
  -- NULL until the link in the confirmation email is clicked. Nothing is ever
  -- sent to a row where this is NULL.
  confirmed_at   TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  -- Last reminder send, as a local-calendar day string, so the "already sent
  -- today" check agrees with the user's own calendar rather than UTC's.
  last_sent_day  TEXT,
  -- Practice lives in the browser (localStorage), so the server cannot know
  -- whether someone worked today unless the browser says so. These two are set
  -- by the heartbeat the client sends when it logs practice, and exist purely so
  -- the job can skip people who have already done the thing it would nag about.
  last_practice_day TEXT,
  last_known_streak INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS subscriber_email_key
  ON subscriber (lower(email));

CREATE INDEX IF NOT EXISTS subscriber_sendable
  ON subscriber (confirmed_at, unsubscribed_at)
  WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL;

CREATE TABLE IF NOT EXISTS artwork_submission (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL,
  artist_name   TEXT NOT NULL,
  title         TEXT NOT NULL,
  -- A link, never an upload. See ArtworkSubmit.vue for why.
  image_url     TEXT NOT NULL,
  description   TEXT,
  domain_slug   TEXT,
  licence       TEXT NOT NULL
                CHECK (licence IN ('cc0', 'cc-by', 'permission-site-only')),
  confirms_own_work BOOLEAN NOT NULL DEFAULT false,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS artwork_pending
  ON artwork_submission (status, created_at DESC);
