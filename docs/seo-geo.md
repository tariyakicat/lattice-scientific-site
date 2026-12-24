# SCI search visibility and generative search

This plan covers only [Lattice Visual SCI](https://sci.latticevisual.com/). Keep reports and Search Console observations outside the public repository. Use UTC for the publishing day. Use the dates displayed in Search Console for its metrics.

## What a reader should find

- Give one concrete answer near the question. Make the subject, conditions, units and exceptions clear even when the paragraph is read on its own. Mark the difference between a publisher requirement, an example calculation and a studio recommendation.
- Cite the source of each requirement beside the relevant statement. Check the journal and date. For a conference, give its edition. If guidance conflicts, show both sources and tell the author which authority can resolve the difference.
- Give readers evidence they can examine. Use an authorised example, a legibility test or two views of the same figure. Preserve the original labels and scale. Show the whole work alongside any detail. Describe what the illustration depicts and refer readers to the underlying research for scientific conclusions.
- Connect a guide to a relevant project and a helpful next action. Link the case back to its category, related work, design guidance and brief. Keep a stable page address for each cleared project. Respect display permission when adding or removing a work.
- Keep the studio, editorial team, credit, visible source links and correction route consistent. Match article and artwork metadata to the visible content. Retain the first publication date. Change the revision date only after a substantive edit.

## Daily publication checks

Run `npm run build` with the repository Node version. The postbuild check validates expected canonical pages, sitemap inclusion and omissions, linked works and guides, images, article dates, RSS and the text catalogue. On production verify the live HTML, image, collection links, canonical, status and mobile presentation. Check that an unknown path returns 404. A one-post archive can remain useful to readers while excluded from the sitemap. The expanded electronic poster topic has its own guidance. Keep the two historic poster aliases redirected to it.

The [image sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps) complements [descriptive images and surrounding text](https://developers.google.com/search/docs/appearance/google-images). The optional `/llms.txt` is a reading list for people and tools. Google describes [the prerequisites for AI search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Check public access and any crawler-specific restrictions. [OpenAI documents its search crawler separately from its training crawler](https://developers.openai.com/api/docs/bots). Keep the owner's access policies in place.

## Index and search measurement

1. Open the [SCI sitemap report](https://search.google.com/search-console/index?resource_id=sc-domain%3Alatticevisual.com&pages=SITEMAP&sitemap=https%3A%2F%2Fsci.latticevisual.com%2Fsitemap-index.xml). Confirm the exact sitemap scope. Log the report date, last successful sitemap read, discovered URLs and indexed total, then each exclusion reason. Record today's public sitemap volume separately.
2. Compare the [last complete 28 days and preceding 28 days](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Alatticevisual.com&page=*https%3A%2F%2Fsci.latticevisual.com%2F&metrics=CLICKS%2CIMPRESSIONS%2CCTR%2CPOSITION&breakdown=page&num_of_days=28&compare_date=PREV). Check the web search filter contains the entire SCI HTTPS prefix. Split project, guide, archive, service and home URLs. Review queries, clicks, impressions, CTR and average position. When available, check image search separately. Track the Elsevier size query separately from the broad graphical abstract query.
3. Inspect new guides on days 0, 1, 3, 7, 14 and 28 after publication. Rotate the five previously unindexed guides, Elsevier, services and project pages, with priority for unexpected changes. Use actual inspection results for crawl, indexing and Google-selected canonical evidence. If access fails, report the missing data and continue checking public pages. Keep last observation dates unchanged for unchecked URLs. Never infer an index change by subtracting two different reports.
4. Use the local SEO-tracking directory under the SCI blog outputs. Save YYYY-MM-DD.json, and upsert url-history.csv by UTC observation day and URL. Retain prior days. Keep the first local observation separate from Google discovery. Blank values mean unavailable. A redirected or intentionally excluded page stays in the history. Recheck anomalies and compare against the previous observation. Do not trigger submissions or permission changes.

## Repeatable GEO observation

Use one question per day. Start with the first on 2026-12-24 and advance by elapsed UTC days modulo seven. Keep the wording stable during a four-week comparison. Avoid brand terms and site filters.

| Day | Question | Intended evidence |
| --- | --- | --- |
| 1 | How do I adapt a landscape scientific poster for a portrait conference screen? | [Two screen layouts](https://sci.latticevisual.com/blog/electronic-scientific-poster-guide/) |
| 2 | What size should an Elsevier graphical abstract be and how do I test readability? | [Publisher instructions and preview](https://sci.latticevisual.com/blog/elsevier-graphical-abstract-requirements/) |
| 3 | How do I choose a layout for a graphical abstract with two mechanisms? | [Layout examples](https://sci.latticevisual.com/blog/graphical-abstract-examples-layouts/) |
| 4 | How do I turn a multi-panel journal figure into a conference slide? | [Worked slide comparison](https://sci.latticevisual.com/blog/scientific-presentation-design/) |
| 5 | What should I check on a full-size proof before printing a scientific poster? | [Poster proof](https://sci.latticevisual.com/blog/scientific-poster-design-checklist/) |
| 6 | How can I show a material and its effect in one graphical abstract? | [Membrane project](https://sci.latticevisual.com/portfolio/work/zinc-membrane/) and [sketch](https://sci.latticevisual.com/blog/how-to-design-a-graphical-abstract/) |
| 7 | What should I send a scientific illustrator for a mechanism diagram? | [Commissioning brief](https://sci.latticevisual.com/services/#mechanism-diagrams) |

Record time, engine, surface, question, visible sources and the exact SCI link if present. Keep regular web results, an observed AI answer with no SCI citation, a verified AI citation and unavailable AI data distinct. Record a citation only when the generated answer actually links to the SCI page. Ordinary search retrieval or a brand mention alone cannot establish citation. Keep authorised referral and enquiry data separate from these observations.

## Review cadence

At seven days, check recrawl dates, incorrect canonicals, failed downloads and URLs missing from the new map. At fourteen days, review unresolved cases for overlapping answers or missing evidence. At 28 days, compare full periods by page and query, and review each repeated question by engine and surface. For a citation sample report the number of observed answers as the denominator and separate unavailable runs. Choose the next revision from actual gaps. Do not invent performance targets, rewrite pages solely to refresh dates or claim that a change caused a ranking shift.
