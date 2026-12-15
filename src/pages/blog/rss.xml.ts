import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE, abs } from "@/lib/site";
import { allPosts, postUrl } from "@/lib/blog";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// One feed for everything under /blog/: news posts and guides, newest first.
export const GET: APIRoute = async () => {
  const posts = (await allPosts()).map((p) => ({ title: p.data.title, url: postUrl(p), text: p.data.dek, category: p.data.category, date: p.data.pubDate }));
  const guides = (await getCollection("guides")).map((g) => ({ title: g.data.title, url: `/blog/${g.id}/`, text: g.data.description, category: g.data.category, date: g.data.pubDate }));
  const items = [...posts, ...guides].sort((a, b) => +b.date - +a.date || a.url.localeCompare(b.url)).map((x) => `    <item>
      <title>${esc(x.title)}</title>
      <link>${abs(x.url)}</link>
      <guid isPermaLink="true">${abs(x.url)}</guid>
      <description>${esc(x.text)}</description>
      <category>${esc(x.category)}</category>
      <pubDate>${x.date.toUTCString()}</pubDate>
    </item>`).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE.name} Blog</title>
    <link>${abs("/blog/")}</link>
    <atom:link href="${abs("/blog/rss.xml")}" rel="self" type="application/rss+xml" />
    <description>Emoji guides and news from the ${SITE.name} editors: meanings, how-tos, Unicode releases and platform updates.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
