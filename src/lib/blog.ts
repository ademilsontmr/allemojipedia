import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;
export type Guide = CollectionEntry<"guides">;
export const postUrl = (p: Post) => `/blog/${p.id}/`;
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const readMinutes = (p: { body?: string }) => Math.max(1, Math.round((p.body ?? "").split(/\s+/).length / 220));
export const heroChars = (s: string) => [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].map((x) => x.segment).filter((x) => x.trim());
/** News posts only, newest first. */
export const allPosts = async () => (await getCollection("blog")).sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime() || a.id.localeCompare(b.id));

/** Everything on the blog is an article: news posts (src/content/blog) and the former guides
 *  (src/content/guides) share one list, one card and one URL space (/blog/<slug>/). */
export interface Article { id: string; url: string; title: string; excerpt: string; category: string; hero: string; pubDate: Date; minutes: number }
export const postArticle = (p: Post): Article => ({ id: p.id, url: postUrl(p), title: p.data.title, excerpt: p.data.dek, category: p.data.category, hero: heroChars(p.data.hero)[0] ?? "📰", pubDate: p.data.pubDate, minutes: readMinutes(p) });
export const guideArticle = (g: Guide): Article => ({ id: g.id, url: `/blog/${g.id}/`, title: g.data.title, excerpt: g.data.excerpt, category: g.data.category, hero: g.data.heroEmoji, pubDate: g.data.pubDate, minutes: readMinutes(g) });
/** All articles, newest first; same-day articles in title order. */
export const allArticles = async (): Promise<Article[]> =>
  [...(await getCollection("blog")).map(postArticle), ...(await getCollection("guides")).map(guideArticle)]
    .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime() || a.title.localeCompare(b.title));

export const PER_PAGE = 9;
export const blogPageUrl = (n: number) => (n <= 1 ? "/blog/" : `/blog/page/${n}/`);
