const services: Record<string, string> = {
  "Graphical Abstracts": "Graphical abstract",
  "Mechanism Diagrams": "Mechanism diagram",
  "Data Visualization": "Data visualization",
  Figures: "Scientific illustration",
  Infographics: "Figure design",
  Slides: "Presentation design",
  Posters: "Research poster",
};

export function workEnquiryUrl(title: string, category: string) {
  const query = new URLSearchParams({ work: title, service: services[category] ?? "Other" });
  return `/?${query}#contact`;
}
