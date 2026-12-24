// Project-specific visual reading notes. Slugs also drive the related-work links.
interface ReadingNote {
  question: string;
  detail: string;
  compare: string[];
}

export const readingNotes: Record<string, ReadingNote> = {
  "algal-bacterial-symbiosis": {
    question: "How can one drawing separate an experiment from its proposed explanation?",
    detail: "The left column establishes the reactors and phases. On the right, the membrane detail sits between the signalling labels and the sketch of the community. Following that change of scale makes it easier to see where the authors move from a study design to an interpretation.",
    compare: ["extracellular-matrix-signals", "reactor-performance"],
  },
  "algal-physiology": {
    question: "Where can you compare the two reactors?",
    detail: "Read down a column of micrographs to hold the phase constant. Read across a row to follow a single reactor. The time courses below give a continuous view of changes that the individual micrographs can only sample.",
    compare: ["reactor-performance", "fluorescence-and-algal-growth"],
  },
  "alginate-bead-surfaces": {
    question: "How do the surface images relate to the spectra?",
    detail: "Start with the two line plots and their marked bands. The electron micrographs below offer a different kind of evidence. Use the scale bar on each image before comparing the size of the features marked in turquoise.",
    compare: ["hydrogel-microstructure", "nanoparticle-characterisation"],
  },
  "anatomical-brain": {
    question: "How can a pathway stand out without labels?",
    detail: "Look for the yellow route running towards the base of the brain. A narrow range of pale tones preserves the folds of the surrounding tissue. The smaller, tightly spaced folds of the cerebellum give the eye a second landmark for orientation.",
    compare: ["anatomical-eye", "mitochondrial-response"],
  },
  "anatomical-eye": {
    question: "How does a cutaway show depth?",
    detail: "Find the lens just behind the iris, then follow the open space towards the back of the eye. The retinal vessels taper as they branch across the curved surface. Keeping the centre clear makes that distance visible in a single view.",
    compare: ["anatomical-brain", "knee-cartilage-repair"],
  },
  "aneurysm-coil": {
    question: "How do you keep a small implant in context?",
    detail: "The swollen vessel outline repeats across the middle row. Use it as a fixed landmark while following the coil through the sequence. The separate strip above provides space for the material details without crowding the narrow vessel.",
    compare: ["biomaterials-mechanism", "gingival-hydrogel"],
  },
  "antimicrobial-peptide-poster": {
    question: "How do three research aims fit on one poster?",
    detail: "The insect illustration identifies the subject before the reader reaches the small print. Broad brown headings divide the work into three aims. Each heading sits close to its diagrams so a conference visitor can start with the part that interests them.",
    compare: ["climate-food-poster", "climate-research-slides"],
  },
  "biomaterials-mechanism": {
    question: "Where does the material meet the tissue?",
    detail: "The top panel introduces the components of the scaffold. Follow the change in scale through the bone inset to the band of tissue along the lower edge. That shared strip gives the cell drawings and vessel branches a common location.",
    compare: ["bone-repair-microspheres", "composite-fibre-interface"],
  },
  "bone-repair-microspheres": {
    question: "How can several proposed functions share one figure?",
    detail: "The violet sphere recurs in the preparation panel and again above the biological illustrations. Use that repeated shape to track the material. The separate branches below distinguish three lines of explanation that would be difficult to read as one continuous sequence.",
    compare: ["biomaterials-mechanism", "magnetic-wound-hydrogel"],
  },
  "cell-senescence": {
    question: "How is the signalling detail tied to a particular cell?",
    detail: "A dotted rectangle marks the area enlarged in the lower left. The change of scale brings the membrane and nucleus into view while keeping the neutrophil and T cell visible on the right. Read the ends of the connecting lines carefully.",
    compare: ["colorectal-hypoxia", "tumour-immune-signalling"],
  },
  "cellular-delivery-pathway": {
    question: "How do you show two states of the same system?",
    detail: "Use the small upper inset as a reference when reading the expanded cell below. The repeated particle motif connects the two views, while the free space around the organelles leaves room to trace separate branches of the proposed response.",
    compare: ["phototherapy-and-pyroptosis", "nanovaccine-delivery"],
  },
  "ciprofloxacin-breakdown": {
    question: "How can readers distinguish observations from a proposed pathway?",
    detail: "The quantitative panels occupy a separate strip above the chemical structures. The lower map branches into possible routes. Lettered compounds refer back to the key at the foot of the figure, which keeps the connecting lines legible.",
    compare: ["water-treatment-cycles", "microalgae-water-treatment"],
  },
  "climate-food-poster": {
    question: "How does a portrait poster support a quick scan?",
    detail: "Start with the bar chart on the right and the narrower column on the left. The chart has a clear horizontal edge above the methods section, so the eye can return to the main comparison after reading the background. Compare the same topic in the presentation study below.",
    compare: ["climate-research-slides", "antimicrobial-peptide-poster"],
  },
  "climate-research-slides": {
    question: "What changes when a poster becomes a talk?",
    detail: "The projection pairs a short title with one landscape image. The smaller screen previews several layouts, separating maps, charts and text into individual slides. Compare the placement of the chart with the poster version of the same subject.",
    compare: ["climate-food-poster", "composite-fibre-interface"],
  },
  "colorectal-hypoxia": {
    question: "What makes a paired cell comparison easy to follow?",
    detail: "The lower views keep the nucleus and outer cell contour in similar positions. The cool and warm backgrounds identify the two conditions. Match the labels on either side before reading the small arrows that mark a change.",
    compare: ["cell-senescence", "pancreatic-mitochondria"],
  },
  "community-expression-atlas": {
    question: "Where should a reader start in a nine-panel figure?",
    detail: "Begin with the sample groupings in the upper row. The middle row changes the level of detail, and the clustered heatmaps at the bottom bring individual patterns into view. Check the colour key beside each heatmap before comparing the blocks.",
    compare: ["extracellular-matrix-signals", "algal-physiology"],
  },
  "composite-fibre-interface": {
    question: "How does a slide connect a fibre to a tissue section?",
    detail: "The blue fibre mesh spans the middle of the drawing. A circular enlargement shows its surface while the lower strip places it above bone. In a talk, the mesh gives the presenter a landmark to return to after discussing the inset.",
    compare: ["biomaterials-mechanism", "epoxy-foam-process"],
  },
  "epoxy-foam-process": {
    question: "How do you show both fabrication and function?",
    detail: "Follow the material across the top, then down the right edge from the mould to the porous foam. The route turns left at the plated sample. The cutaway and wave symbols here explain why the internal structure matters to the illustration.",
    compare: ["zinc-membrane", "machine-learning-materials"],
  },
  "extracellular-matrix-signals": {
    question: "How do a graph and a schematic work together?",
    detail: "Read the phase labels down the left edge of the chart. The outlined final row leads the eye to the adjacent pair of cells. The plotted measurements and the arrows in the cell drawing have distinct roles in the argument.",
    compare: ["algal-bacterial-symbiosis", "community-expression-atlas"],
  },
  "fluorescence-and-algal-growth": {
    question: "What should stay aligned in a grid of colour maps?",
    detail: "Compare the locations of the bright regions in the six upper panels. Each has its own colour bar and axis labels. Check those ranges before interpreting brightness, then use the legends in the plots below to identify the sample groups.",
    compare: ["algal-physiology", "wound-oxidative-response"],
  },
  "gingival-hydrogel": {
    question: "How can an illustration show both sides of a tissue boundary?",
    detail: "The tooth profiles at opposite edges frame a larger view of the gingival interface. The left and right colour fields carry through to the central inset. The top strip gives the material a separate introduction before the reader reaches the tissue.",
    compare: ["periodontal-reconstruction", "wound-iron-homeostasis"],
  },
  "gut-metabolite-map": {
    question: "How do you navigate a dense metabolic map?",
    detail: "Locate the liver and intestine first. Each surrounding colour field groups a different family of pathways, with short connectors returning to the organs. To follow a single route, start at its named compound and stay within that field until a connector crosses the boundary.",
    compare: ["portal-hypertension", "hepatic-stellate-cells"],
  },
  "hepatic-stellate-cells": {
    question: "How can alternative cell fates be shown on a single page?",
    detail: "Start at the divided liver and find the enlarged stellate cell. The upper row compares three possible cell fates. Follow the second arrow to the myofibroblasts, then look below for the note on matrix remodelling.",
    compare: ["portal-hypertension", "gut-metabolite-map"],
  },
  "hydrogel-catalysis": {
    question: "How do several activity assays fit together?",
    detail: "Blue headings mark acidic conditions and peach headings mark neutral conditions. Within a group, look at the axis titles before comparing the curve shapes. The final schematic uses the space beside the last plot to connect the measurements with the authors’ proposed explanation.",
    compare: ["hydrogel-microstructure", "nanoparticle-characterisation"],
  },
  "hydrogel-microstructure": {
    question: "How do you move from pores to bulk behaviour?",
    detail: "The micrographs and elemental maps share the top of the page. The middle grid changes from spatial images to mechanical measurements. The photographs below show what stretching and bending look like at the scale of the sample. Use the scale bars within the upper panels when comparing structures.",
    compare: ["nanoparticle-characterisation", "alginate-bead-surfaces"],
  },
  "knee-cartilage-repair": {
    question: "Do the numbers indicate a sequence?",
    detail: "Four numbered views surround the larger drawing of damaged cartilage. Compare the cells beside the third arrow with the hexagonal scaffold beside the fourth. The numbering gives each option a nameable position in the figure.",
    compare: ["patellofemoral-reconstruction", "anatomical-eye"],
  },
  "leaf-polysaccharides": {
    question: "How do you keep the sample in sight across several stages?",
    detail: "The leaf, powder and column illustrations give each stage a recognisable starting point. The third panel runs across the full width, giving the downstream analysis its own reading direction. The numbers clarify where to resume after the upper row.",
    compare: ["plant-protein-workflow", "microalgae-water-treatment"],
  },
  "machine-learning-materials": {
    question: "How is a model comparison made visible?",
    detail: "The two labelled columns place the learning strategies side by side. Follow each column from its data source to the small plot beneath the model. A shared lower band brings the comparison back to the materials under study.",
    compare: ["epoxy-foam-process", "zinc-membrane"],
  },
  "magnetic-wound-hydrogel": {
    question: "Where do you start in a circular graphical abstract?",
    detail: "Start with the hydrogel in the centre. The surrounding sectors separate formation, material properties, activity and the wound illustration. Read each sector from the centre outwards, using the inner labels to choose a topic.",
    compare: ["wound-iron-homeostasis", "hydrogel-microstructure"],
  },
  "microalgae-water-treatment": {
    question: "How do you fit an environmental system and a molecular explanation together?",
    detail: "The upper rows establish two bead types. Both appear again in the water scene under visible light. The two enlargements below divide the proposed explanation into a chemical process and a biological response.",
    compare: ["ciprofloxacin-breakdown", "water-treatment-cycles"],
  },
  "mitochondrial-response": {
    question: "What does a cut surface reveal about the membrane?",
    detail: "Trace the smooth outer contour, then follow the repeated inward folds along the exposed face. The lighting separates the rim from the deeper interior. The beam is a visual emphasis in this rendering and carries no quantitative scale.",
    compare: ["pancreatic-mitochondria", "anatomical-eye"],
  },
  "nanoparticle-characterisation": {
    question: "How should microscopy and chemical measurements share a page?",
    detail: "The first two rows group the physical measurements by question. The lower section switches to images and colour-coded maps. Check the scale bars under the micrographs and the channel labels on the maps before reading them together.",
    compare: ["hydrogel-microstructure", "alginate-bead-surfaces"],
  },
  "nanovaccine-delivery": {
    question: "How do two tissue sites fit into one narrative?",
    detail: "The lymph node and the tumour occupy separate regions of the composition. Follow the cell symbols across the boundary between them. The boxed detail at the tumour site enlarges a single interaction that would be difficult to see in the wider view.",
    compare: ["tumour-immune-signalling", "phototherapy-and-pyroptosis"],
  },
  "pancreatic-mitochondria": {
    question: "How does an organ-level comparison lead into a cell?",
    detail: "The pancreas illustrations at the top set up the normal and injured states. A broad blue wedge leads down to the enlarged cell. The repeated mitochondrial silhouettes help the reader locate the changes discussed by the surrounding labels.",
    compare: ["mitochondrial-response", "colorectal-hypoxia"],
  },
  "patellofemoral-reconstruction": {
    question: "How do successive views keep the joint recognisable?",
    detail: "The leg retains the same orientation in all three panels. The outlined knee provides a fixed reference while the highlighted tissue changes. The numbered headings mark consecutive views, in contrast to the four alternatives in the cartilage illustration below.",
    compare: ["knee-cartilage-repair", "periodontal-reconstruction"],
  },
  "periodontal-reconstruction": {
    question: "How do you connect a tissue comparison to two cellular processes?",
    detail: "Use the tooth outlines to align the outer views. The middle column separates macrophage states from the mitochondrial inset, with a number for each. The lower captions help a reader return from that detail to the tissue comparison.",
    compare: ["gingival-hydrogel", "biomaterials-mechanism"],
  },
  "phototherapy-and-pyroptosis": {
    question: "How can a single cell remain visible within a wider immune response?",
    detail: "The blue cell on the right enlarges a small part of the tumour scene. Follow the cell boundary around to the membrane detail, then use the key along the bottom to identify the symbols repeated in the immune-cell network.",
    compare: ["nanovaccine-delivery", "tumour-immune-signalling"],
  },
  "plant-protein-workflow": {
    question: "How does a branching chart connect plant anatomy to species examples?",
    detail: "Start at the two tissue headings. Each branch passes through a named structure and ends at a plant illustration. Reading upwards from one plant is a useful way to trace its branch without crossing into the neighbouring example.",
    compare: ["leaf-polysaccharides", "gut-metabolite-map"],
  },
  "portal-hypertension": {
    question: "How do different magnifications stay connected to an organ?",
    detail: "The liver and intestine provide a central map. Dotted leaders locate the small epithelial and vessel-wall views. A wider panel across the top gives the contraction and relaxation diagrams space to share a common membrane.",
    compare: ["gut-metabolite-map", "hepatic-stellate-cells"],
  },
  "reactor-performance": {
    question: "How do you compare a transition across several time courses?",
    detail: "Follow a vertical phase boundary through the stacked plots before comparing the two traces. Each plot has its own measurement scale. The bar charts below summarise selected comparisons separately from the time series.",
    compare: ["algal-physiology", "water-treatment-cycles"],
  },
  "regenerative-skin-system": {
    question: "How can you distinguish a formulation from a tissue response?",
    detail: "The top strip contains the particle drawings. Below it, three small tissue blocks give the reader a timeline for the larger wound cross-section. The foot illustrations at the right edge restore the anatomical context after the magnified view.",
    compare: ["wound-iron-homeostasis", "wound-oxidative-response"],
  },
  "tumour-immune-signalling": {
    question: "How do the imaging panels fit into the immune-cell illustration?",
    detail: "The small imaging panels sit between the particle diagram and the tissue scene. Follow the change in scale down the page. The enlarged cell views use a different visual language from the recorded images so the reader can distinguish observation from interpretation.",
    compare: ["nanovaccine-delivery", "phototherapy-and-pyroptosis"],
  },
  "water-treatment-cycles": {
    question: "Why divide a time series into repeated windows?",
    detail: "The vertical boundaries mark the start of each new cycle. Follow the same marker through the six windows before comparing the three series. The panels below use different response measures and need their own axis checks.",
    compare: ["reactor-performance", "ciprofloxacin-breakdown"],
  },
  "wound-iron-homeostasis": {
    question: "How can a wound cross-section introduce a cellular mechanism?",
    detail: "The band of tissue below the material illustration gives the viewer a position within the wound. The larger cell beneath it provides room for the iron and oxidative stress labels. The tissue and cell have separate scales within the drawing.",
    compare: ["magnetic-wound-hydrogel", "wound-oxidative-response"],
  },
  "wound-oxidative-response": {
    question: "How do images and bar charts support the same comparison?",
    detail: "The upper rows use colour to keep the groups recognisable across measurements. The image grid below uses columns for groups and rows for times. Compare the gap in each column with the adjacent migration chart before moving to the next one.",
    compare: ["wound-iron-homeostasis", "fluorescence-and-algal-growth"],
  },
  "zinc-membrane": {
    question: "How can a membrane be shown at three different scales?",
    detail: "Two fibre sources lead towards the membrane in the centre. The lower pair of electrode cross-sections then shifts the question from composition to deposition. Matching the baseline of the two drawings makes the difference in surface profile easier to see.",
    compare: ["epoxy-foam-process", "machine-learning-materials"],
  },
};
