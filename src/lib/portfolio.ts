import { getCollection, type CollectionEntry } from "astro:content";
import { getPortfolioCategoryByName } from "@/lib/portfolio-categories";

export type PortfolioEntry = CollectionEntry<"portfolio">;

export function portfolioSlug(project: PortfolioEntry) {
  return project.id.replace(/\.(md|mdx)$/i, "");
}

export function sortPortfolio(projects: PortfolioEntry[]) {
  return [...projects].sort((a, b) => {
    const first = a.data.displayOrder ?? Number.MAX_SAFE_INTEGER;
    const second = b.data.displayOrder ?? Number.MAX_SAFE_INTEGER;
    return first - second || b.data.date.getTime() - a.data.date.getTime();
  });
}

export async function getPublicPortfolio() {
  return sortPortfolio(await getCollection("portfolio", ({ data }) => data.displayPermission));
}

export function categorySlugForProject(project: PortfolioEntry) {
  return getPortfolioCategoryByName(project.data.category)?.slug ?? "portfolio";
}

export function portfolioAlt(project: PortfolioEntry, view = "final scientific illustration") {
  return `${project.data.title} — ${project.data.category}, ${project.data.field}, ${view}`;
}
