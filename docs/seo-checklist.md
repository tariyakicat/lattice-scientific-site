# Blog SEO and AI Search Checklist

Use the [SCI discovery and GEO plan](./seo-geo.md) for the daily observation schedule and evidence rules.

## Every deployment

- Run `npm run build` and resolve Astro content-schema and postbuild discovery errors.
- Confirm canonical, Open Graph, Twitter, BlogPosting, FAQPage, and BreadcrumbList output.
- Test representative posts in Google Rich Results Test.
- Check that `/rss.xml`, `/sitemap-index.xml`, `/robots.txt`, and `/llms.txt` return successfully.
- Verify new posts appear in the blog index, category page, relevant topic pages, RSS feed and sitemap. Respect redirected tag aliases and intentionally excluded archives.

## Search discovery

- Check the existing SCI sitemap in Google Search Console. Avoid submitting it again during routine publication.
- Review Bing Webmaster Tools when authorised access is available.
- Consider IndexNow after the publishing cadence justifies it.
- Inspect indexing and canonical reports after important launches.

## Quarterly content refresh

- Re-check journal requirements, prices, specifications, software capabilities, and external links.
- Update `dateModified` only after a meaningful review.
- Replace editorial placeholders with verified copy and primary-source citations.
- Review FAQ questions against current search and client enquiries.
- Remove or clearly date claims that are no longer current.
