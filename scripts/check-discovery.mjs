// Run against the static output only. Never contact search engines during a build.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("https://sci.latticevisual.com/");
const read = path => readFileSync(join("dist", path), "utf8");
const sitePath = url => {
  const target = new URL(url);
  assert.equal(target.origin, root.origin, url);
  return decodeURIComponent(target.pathname).slice(1);
};
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const index = locs(read("sitemap-index.xml"));
assert(index.length && read("robots.txt").includes(root.href + "sitemap-index.xml"));
assert(read("404.html").includes("noindex"));
const entries = new Map();
for (const map of index) {
  for (const [entry] of read(sitePath(map)).matchAll(/<url>[\s\S]*?<\/url>/g)) {
    const [url] = locs(entry);
    assert(!entries.has(url), "Repeated sitemap page " + url);
    entries.set(url, entry);
  }
}
const catalogue = read("llms.txt");
const feed = read("rss.xml");
const work = read("portfolio/index.html");
const blog = read("blog/index.html");
const expected = new Set();
let images = 0;
for (const path of readdirSync("dist", { recursive: true })) {
  if (path !== "index.html" && !path.endsWith("/index.html")) continue;
  const html = read(path);
  const url = new URL(path.slice(0, -"index.html".length), root);
  if (/<meta name="robots" content="[^"]*noindex/i.test(html)) {
    assert(!entries.has(url.href), "Excluded page in sitemap " + url);
    continue;
  }
  expected.add(url.href);
  const entry = entries.get(url.href);
  assert(entry, "Missing from sitemap " + url);
  assert(html.includes('<link rel="canonical" href="' + url + '"'), "Unexpected canonical " + url);
  const isWork = url.pathname.startsWith("/portfolio/work/");
  if (!isWork && !/^\/blog\/[^/]+\/$/.test(url.pathname)) continue;
  const image = entry.match(/<image:loc>([^<]+)<\/image:loc>/)?.[1];
  assert(image && existsSync(join("dist", sitePath(image))), "Missing image " + url);
  assert((isWork ? work : blog).includes('href="' + url.pathname + '"'), "Missing collection link " + url);
  assert(catalogue.includes("(" + url + ")"), "Missing catalogue entry " + url);
  if (isWork) {
    assert(html.includes('"@type":"VisualArtwork"') && html.includes('"contentUrl":"' + image + '"'), "Check artwork attribution " + url);
  } else {
    assert(html.includes('"@type":"BlogPosting"') && entry.includes("<lastmod>"), "Missing article metadata " + url);
    assert(feed.includes("<link>" + url + "</link>"), "Missing RSS item " + url);
  }
  images++;
}
assert(expected.size > 0 && images > 0);
assert.deepEqual(new Set(entries.keys()), expected);
// A screen search can land on a topic, a category or a portfolio collection.
// Keep both decisions one ordinary, crawlable link away on every route.
const screenTopic = "/blog/tag/electronic-scientific-poster/";
const screenGuide = "/blog/electronic-scientific-poster-guide/";
const legibility = "/blog/eposter-readability-test/";
for (const path of [screenTopic, "/blog/category/scientific-posters/", "/blog/tag/conference-poster/", "/portfolio/posters/"]) {
  const page = read(path.slice(1) + "index.html");
  const tasks = page.match(/<nav class="(?:tasks|poster-guides)"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  for (const href of [screenGuide, legibility]) {
    assert(entries.has(new URL(href, root).href) && tasks?.includes(`href="${href}"`), `Missing poster guide ${path} → ${href}`);
  }
}
const redirects = read("_redirects").split(/\r?\n/);
for (const alias of ["digital-research-poster", "eposter-design"]) {
  for (const suffix of ["", "/"]) {
    const path = "/blog/tag/" + alias + suffix;
    assert(redirects.includes(`${path} ${screenTopic} 301`), "Missing ePoster redirect " + path);
    assert(!entries.has(new URL(path, root).href), "Alias in sitemap " + path);
  }
}
console.log("Discovery checks passed for " + expected.size + " pages and " + images + " article and project images.");
