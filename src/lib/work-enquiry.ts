const services: Record<string, string> = {
  "Graphical Abstracts": "Graphical abstract",
  "Mechanism Diagrams": "Mechanism diagram",
  "Data Visualization": "Data visualization",
  "Multi-panel figures": "Multi-panel figure",
  Figures: "Scientific illustration",
  Infographics: "Figure design",
  Slides: "Presentation design",
  Posters: "Research poster",
};

// Link a case to the same brief type from both the viewer and the project page.
export function workFormat(slug: string, category: string) {
  if (["epoxy-foam-process", "zinc-membrane", "machine-learning-materials"].includes(slug))
    return { section: "materials-visualisation", type: "Materials visualisation" };
  if (["anatomical-brain", "anatomical-eye", "knee-cartilage-repair", "patellofemoral-reconstruction", "mitochondrial-response"].includes(slug))
    return { section: "scientific-illustration", type: "Scientific illustration" };
  if (category === "Multi-panel figures") return { section: "multi-panel-figures", type: services[category] };
  if (category === "Posters" || category === "Slides") return { section: "posters-and-slides", type: services[category] };
  if (category === "Graphical Abstracts") return { section: "graphical-abstracts", type: services[category] };
  return { section: "mechanism-diagrams", type: "Mechanism diagram" };
}

export function workEnquiryUrl(title: string, category: string, slug?: string) {
  const service = slug ? workFormat(slug, category).type : services[category] ?? "Other";
  const query = new URLSearchParams({ work: title, service });
  return `/?${query}#contact`;
}
