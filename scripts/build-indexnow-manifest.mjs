// Runs after `astro build`. Writes dist/indexnow.json: a hash of every sitemap page plus the commit the
// build came from. The IndexNow GitHub workflow compares the manifest of the old deploy with the new
// one, so only pages whose HTML changed are submitted (see scripts/indexnow.mjs).
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";

const SITE = "https://allemojipedia.com";
const xml = readFileSync("dist/sitemap.xml", "utf8");
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(SITE.length));
const pages = {};
for (const p of paths) {
  const html = readFileSync(`dist${p}index.html`);
  pages[p] = createHash("sha1").update(html).digest("hex").slice(0, 12);
}
let commit = process.env.CF_PAGES_COMMIT_SHA || "";
if (!commit) {
  try { commit = execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch {}
}
writeFileSync("dist/indexnow.json", JSON.stringify({ commit, pages }));
console.log(`indexnow.json: ${paths.length} pages, commit ${commit.slice(0, 7) || "unknown"}`);
