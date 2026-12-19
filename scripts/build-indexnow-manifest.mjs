// Runs after `astro build`. Writes dist/indexnow.json: a hash of every sitemap page's content plus the
// commit the build came from. The IndexNow GitHub workflow compares the manifest of the old deploy with
// the new one, so only pages whose content changed are submitted (see scripts/indexnow.mjs).
//
// The hash covers the title, the meta description and the visible text of <main>, without ads, scripts
// and styles. Changes to the shared template (header, footer, inlined CSS, ad units, markup) touch every
// page's HTML but not its content, and must not resubmit the whole site: Bing flags such bursts as
// "IndexNow batch mode" and slows indexing down.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";

/** Bump when what the hash covers changes; scripts/indexnow.mjs skips comparing manifests of different versions. */
const VERSION = 2;
const SITE = "https://allemojipedia.com";

function contentOf(html) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const main = (html.match(/<main[\s>][\s\S]*<\/main>/)?.[0] ?? html)
    .replace(/<div class="ad-slot[\s\S]*?<\/div>/g, "")
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${title}\n${description}\n${main}`;
}

const xml = readFileSync("dist/sitemap.xml", "utf8");
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(SITE.length));
const pages = {};
for (const p of paths) {
  const html = readFileSync(`dist${p}index.html`, "utf8");
  pages[p] = createHash("sha1").update(contentOf(html)).digest("hex").slice(0, 12);
}
let commit = process.env.CF_PAGES_COMMIT_SHA || "";
if (!commit) {
  try { commit = execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch {}
}
writeFileSync("dist/indexnow.json", JSON.stringify({ version: VERSION, commit, pages }));
console.log(`indexnow.json: ${paths.length} pages, commit ${commit.slice(0, 7) || "unknown"}`);
