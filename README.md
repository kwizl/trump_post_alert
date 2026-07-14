# Trump Post Alert

Polls a **free** feed once a minute and sounds an alarm when a fresh post shows up.

## Why this data source instead of "Twitter"

As of 2026, reading tweets from X/Twitter's official API is pay-per-read only —
there's no free tier — and free mirrors like Nitter are effectively dead.
Trump also posts almost exclusively to **Truth Social** now, not X.

This script uses **https://www.trumpstruth.org/feed** — a free, public,
no-signup RSS archive of his Truth Social posts (run by Defending Democracy
Together). No API key, no rate limits, no cost.

## Setup

```bash
npm install
npm start
```

`node-notifier` (for a desktop popup + sound, not just a terminal beep) is
optional — it's already listed as an optional dependency, so `npm install`
grabs it automatically. If it fails to install on your system, the script
still works fine with just the terminal bell.

## How the alarm logic works

- Checks the feed every **60 seconds**.
- On first run, it just records what's already posted (no alarm spam for
  old backlog).
- After that, any post that's genuinely new **and posted within the last
  5 minutes** triggers the alarm (terminal bell + console banner + desktop
  notification if `node-notifier` is installed).
- A "new to us" post that's actually **older than 5 minutes** (e.g. the
  script was offline, or the feed lagged) is logged quietly instead —
  it's stale news by the time you'd see it, so no alarm.

If you actually want the opposite — alarm only on posts you're finding
*late* — flip the `ageMs <= FRESHNESS_WINDOW_MS` condition in `index.js`
(it's commented right above the line).

## Switching to real X/Twitter data

If you specifically need his X account rather than Truth Social, there's
no free official route in 2026. The cheapest workable option is a
pay-per-call third-party API like TwitterAPI.io (~$0.15 per 1,000 tweets,
small free trial credit to start). You'd swap the `rss-parser` fetch in
`checkForNewPosts()` for an HTTP call to their `/twitter/user/last_tweets`
endpoint — the polling/alarm logic around it stays the same.
