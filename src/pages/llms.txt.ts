import { getAllBlogPosts, blogUrl } from "@/lib/blog";
import { getPublicPortfolio, portfolioUrl } from "@/lib/portfolio";
import { portfolioCategories } from "@/lib/portfolio-categories";

export async function GET({ site }: { site: URL }) {
  const posts = await getAllBlogPosts();
  const projects = await getPublicPortfolio();
  const entry = (title: string, path: string, text = "") =>
    `- [${title.replace(/[\[\]]/g, "")}](${new URL(path, site).href})${text ? " — " + text : ""}`;
  const lines = [
    "# Lattice Visual",
    "",
    "> Scientific illustration studio for researchers. Project pages describe how to read each illustration. Refer to the original study for scientific conclusions and the target publication for current submission rules.",
    "",
    "## Studio and attribution",
    entry("Studio", "/"),
    entry("Commission scientific illustrations", "/services/"),
    entry("Editorial team, sources and permissions", "/editorial/"),
    entry("Portfolio", "/portfolio/"),
    entry("Mechanism diagrams and data visualisation", "/portfolio/explain/"),
    entry("Applications", "/applications/"),
    entry("Resources", "/resources/"),
    entry("All design guides", "/blog/"),
    "",
    "## Design guides",
    ...posts.map(post => entry(post.data.title, blogUrl(post), post.data.description)),
  ];
  for (const category of portfolioCategories) {
    const items = projects.filter(project => project.data.category === category.name);
    if (items.length) lines.push("", "## " + category.heading,
      ...items.map(project => entry(project.data.title, portfolioUrl(project), project.data.summary)));
  }
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
