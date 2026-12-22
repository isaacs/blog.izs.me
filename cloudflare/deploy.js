// Deploy the built site to Cloudflare.
//
// When the build left out a post because its date is in the future,
// also set a timer for that date. The timer runs the Worker in
// cloudflare/index.js, which starts a new build.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const file = new URL("../_site/next-publish.json", import.meta.url);
const nextPublish = JSON.parse(readFileSync(file, "utf8"));

// Cloudflare can take this many minutes to put a new timer in place.
// It does not run a timer that is due before then.
const LEAD = 15;

const args = ["wrangler", "deploy"];
if (nextPublish !== null) {
  // A timer starts at the top of a minute, so use the first minute
  // that is not before the post's date. If that minute comes too
  // soon, use the soonest one that Cloudflare will run.
  const minute = 60 * 1000;
  const due = Math.ceil(nextPublish / minute) * minute;
  const soonest = Math.ceil(Date.now() / minute) * minute + LEAD * minute;
  const d = new Date(Math.max(due, soonest));
  // minute, hour, day of month, month. In UTC.
  const cron = [
    d.getUTCMinutes(),
    d.getUTCHours(),
    d.getUTCDate(),
    d.getUTCMonth() + 1,
    "*",
  ].join(" ");
  console.log(`next build at ${d.toISOString()} (cron: ${cron})`);
  args.push("--triggers", cron);
}

execFileSync("npx", args, { stdio: "inherit" });
