#!/usr/bin/env node
/**
 * Trump Post Alert System
 * ------------------------
 * Polls a free, no-API-key feed once a minute for new posts and sounds
 * an alarm when a genuinely fresh one (posted within the last 5 minutes)
 * is found.
 *
 * DATA SOURCE — why trumpstruth.org instead of "Twitter":
 * As of 2026 there is no free way to read tweets from X/Twitter's official
 * API (it's pay-per-read), and free mirrors like Nitter are effectively
 * dead. Trump also posts almost exclusively to Truth Social these days,
 * not X. trumpstruth.org is a free, public, no-signup archive of his
 * Truth Social posts (run by Defending Democracy Together) that exposes
 * a plain RSS feed at https://www.trumpstruth.org/feed — no API key,
 * no rate-limit wall, no cost. That's the source this script uses.
 *
 * If you specifically need his X/Twitter account instead, swap FEED_URL
 * for a paid provider (e.g. TwitterAPI.io) — see the README for notes.
 *
 * ALARM LOGIC (read this — it's the opposite of a literal reading of
 * "alert if a tweet is older than 5 minutes"):
 * On every check we compare newly-seen posts against a 5-minute window.
 *   - A new post found within 5 minutes of its timestamp => ALARM
 *     (it just happened, that's the point of an alert system)
 *   - A new post found that's already older than 5 minutes (e.g. the
 *     script was offline, or the feed was slow to update) => logged
 *     quietly, no alarm, since it's stale news by the time we saw it.
 * If you actually want the reverse (only alarm on stale/missed posts),
 * flip the condition in checkForNewPosts() below — it's marked.
 */

const Parser = require('rss-parser');
const parser = new Parser();

// Optional: desktop notification with sound, if node-notifier is installed.
// `npm install node-notifier` to enable. Script works fine without it —
// you'll still get the terminal bell + console alert.
let notifier = null;
try {
  notifier = require('node-notifier');
} catch (e) {
  // not installed — that's fine, terminal bell still works
}

const FEED_URL = 'https://www.trumpstruth.org/feed';
const POLL_INTERVAL_MS = 60 * 1000;      // check once a minute
const FRESHNESS_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

const seenIds = new Set();
let isFirstRun = true;

function soundAlarm(post) {
  // Terminal bell — most terminal apps will beep on \x07
  process.stdout.write('\x07\x07\x07');

  const text = (post.contentSnippet || post.content || '').slice(0, 280);

  console.log('\n🚨🚨🚨 NEW TRUMP POST DETECTED! 🚨🚨🚨');
  console.log(`Posted : ${post.pubDate}`);
  console.log(`Text   : ${text || '(no text found)'}`);
  console.log(`Link   : ${post.link}`);
  console.log('🚨🚨🚨--------------------------------🚨🚨🚨\n');

  if (notifier) {
    notifier.notify({
      title: '🚨 New Trump Post!',
      message: text || 'New post detected — click to check it out',
      sound: true,
      wait: false,
    });
  }
}

async function checkForNewPosts() {
  try {
    const feed = await parser.parseURL(FEED_URL);
    const items = feed.items || [];

    // oldest -> newest, so alerts (if several arrive at once) fire in order
    items.sort((a, b) => new Date(a.pubDate) - new Date(b.pubDate));

    for (const item of items) {
      const id = item.guid || item.link;
      if (!id || seenIds.has(id)) continue;

      seenIds.add(id);

      if (isFirstRun) {
        // Don't fire the alarm for the whole backlog on startup —
        // just record what already exists as the baseline.
        continue;
      }

      const postedAt = new Date(item.pubDate);
      const ageMs = Date.now() - postedAt.getTime();

      // --- flip this condition (ageMs <= ... to ageMs > ...) if you want
      // --- alarms only on posts you're discovering LATE instead of fresh ones
      if (ageMs <= FRESHNESS_WINDOW_MS) {
        soundAlarm(item);
      } else {
        console.log(`[info] Found older post, no alarm (${item.pubDate}): ${item.link}`);
      }
    }

    isFirstRun = false;
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Error checking feed: ${err.message}`);
  }
}

console.log('Trump post alert system started.');
console.log(`Source   : ${FEED_URL}`);
console.log(`Interval : every ${POLL_INTERVAL_MS / 1000}s`);
console.log(`Alarm on : posts newer than ${FRESHNESS_WINDOW_MS / 60000} min old\n`);

checkForNewPosts(); // run once immediately to set the baseline
setInterval(checkForNewPosts, POLL_INTERVAL_MS);
