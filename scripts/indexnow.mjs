// Submits URLs to IndexNow (Bing, Yandex, Seznam, Naver...). Google does not use IndexNow; use Search Console.
//
//   node scripts/indexnow.mjs --all
//       Every URL in the live sitemap (manual use, e.g. after a big change).
//   node scripts/indexnow.mjs --previous old.json --commit <sha> [--dry-run]
//       What the IndexNow workflow runs on every push to main: waits until the live site serves the build
//       of <sha> (dist/indexnow.json, written by scripts/build-indexnow-manifest.mjs), then submits only
//       the pages that are new, changed or removed compared with old.json, the manifest of the old deploy.
const HOST = "allemojipedia.com";
const KEY = "b2ef5f757bfa3e8f959b365d1bbee491"; // served at /<KEY>.txt from public/
const SITE = `https://${HOST}`;
const WAIT_MINUTES = 15;

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const dryRun = args.includes("--dry-run");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function liveManifest() {
  const base = opt("--manifest-url") ?? `${SITE}/indexnow.json`; // override only for local tests
  const res = await fetch(`${base}?t=${Date.now()}`, { cache: "no-store" });
  return res.ok ? res.json() : null;
}

async function changedUrls(previousFile, commit) {
  const { readFileSync } = await import("node:fs");
  let previous = {};
  try { previous = JSON.parse(readFileSync(previousFile, "utf8")); } catch {}
  const deadline = Date.now() + WAIT_MINUTES * 60_000;
  let current = null;
  for (;;) {
    current = await liveManifest();
    if (current?.commit === commit) break;
    if (Date.now() > deadline) throw new Error(`live site still not on ${commit.slice(0, 7)} after ${WAIT_MINUTES} min (live: ${current?.commit?.slice(0, 7) ?? "none"})`);
    await sleep(20_000);
  }
  if (!previous.pages) {
    console.log("No manifest from the previous deploy; nothing to compare, so nothing is submitted. Use --all if needed.");
    return [];
  }
  if (previous.commit === commit) {
    console.log("The old manifest is already this commit's (the deploy finished before the workflow started); nothing to compare.");
    return [];
  }
  const before = previous.pages, after = current.pages;
  const paths = new Set([
    ...Object.keys(after).filter((p) => before[p] !== after[p]), // new or changed
    ...Object.keys(before).filter((p) => !(p in after)),         // removed: tells engines to drop them
  ]);
  return [...paths].map((p) => SITE + p);
}

async function submit(urls) {
  for (let i = 0; i < urls.length; i += 10_000) {
    const urlList = urls.slice(i, i + 10_000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
    });
    console.log(`IndexNow: ${urlList.length} URLs -> HTTP ${res.status} ${res.statusText}`);
    if (!res.ok && res.status !== 202) process.exitCode = 1;
  }
}

let urls;
if (args.includes("--all")) {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
} else if (opt("--previous") && opt("--commit")) {
  urls = await changedUrls(opt("--previous"), opt("--commit"));
} else {
  console.error("Usage: node scripts/indexnow.mjs --all | --previous <old.json> --commit <sha> [--dry-run]");
  process.exit(2);
}
console.log(`${urls.length} URL(s) to submit${urls.length ? ":" : "."}`);
for (const u of urls.slice(0, 20)) console.log("  " + u);
if (urls.length > 20) console.log(`  ... and ${urls.length - 20} more`);
if (urls.length && !dryRun) await submit(urls);
