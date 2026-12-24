import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { includeInSitemap } from "./src/lib/resource-visibility.mjs";

// The integration runs after Astro has written the static pages. Derive inclusion,
// image URLs and editorial dates from the same markup a visitor receives.
let output;
export default defineConfig({
  site: "https://sci.latticevisual.com",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [
    mdx(),
    {
      name: "discovery-output",
      hooks: { "astro:config:done": ({ config }) => { output = config.outDir; } },
    },
    sitemap({
      filter: includeInSitemap,
      serialize(item) {
        const path = new URL(item.url).pathname;
        const file = new URL(path.slice(1) + "index.html", output);
        const html = readFileSync(file, "utf8");
        if (/<meta name="robots" content="[^"]*noindex/i.test(html)) return;
        if (/^\/(portfolio\/work|blog)\/[^/]+\/$/.test(path)) {
          const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
          if (image) item.img = [{ url: image }];
          const modified = html.match(/"dateModified":"([^"]+)"/)?.[1];
          if (modified) item.lastmod = modified;
        }
        return item;
      },
    }),
  ],
  vite: {
    css: {
      postcss: "./postcss.config.js",
    },
  },
});
