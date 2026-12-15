// Sätteri hast plugin: drops two AdSense units between the sections of every blog article (guides and
// news), so ads sit at natural breaks instead of mid-paragraph. The third blog unit is placed by the page
// templates at the end of the body. Markup matches src/components/AdUnit.astro (inline variant).
const CLIENT = "ca-pub-7369074864505211";

const adMarkup = (slot, name) =>
  `<div class="ad-slot ad-inline" data-ad-name="${name}"><p class="ad-label">Advertisement</p>` +
  `<ins class="adsbygoogle" style="display:block" data-ad-client="${CLIENT}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>` +
  `<script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script></div>`;

const IN_ARTICLE = /\/src\/content\/(guides|blog)\//;

/** Plugin factory: runs once per Markdown file and opts out for anything that is not a blog article. */
export default function articleAds(ctx) {
  if (!IN_ARTICLE.test(ctx.fileURL?.pathname ?? "")) return null;
  // Count the article's H2s up front (outside code fences) to pick the break points.
  const total = ctx.source.replace(/```[\s\S]*?```/g, "").match(/^## /gm)?.length ?? 0;
  if (total < 2) return null;
  // blog 1: before the 2nd H2 (after the first section). blog 2: about 60% through, two sections later at least.
  const spots = new Map([[1, ["9914782259", "emoji blog 1"]]]);
  const second = Math.max(3, Math.round(total * 0.6));
  if (second < total) spots.set(second, ["2036292231", "emoji blog 2"]);
  let n = -1;
  return {
    name: "article-ads",
    element: {
      filter: ["h2"],
      visit(node, v) {
        n += 1;
        const spot = spots.get(n);
        if (spot) v.insertBefore(node, { type: "raw", value: adMarkup(...spot) });
      },
    },
  };
}
