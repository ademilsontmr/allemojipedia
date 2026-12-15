import { defineConfig } from "astro/config";
import { satteri } from "@astrojs/markdown-satteri";
import articleAds from "./src/lib/article-ads.mjs";

export default defineConfig({
  site: "https://allemojipedia.com",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
  // Two in-article ad units between sections of every blog article; see the plugin for placement.
  markdown: { processor: satteri({ hastPlugins: [articleAds] }) },
});
