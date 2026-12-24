export const series={
 highlights:['janus-nanoparticles','phototherapy-and-pyroptosis','composite-fibre-interface','acoustic-metasurface','tumour-immune-signalling','wound-iron-homeostasis','magnetic-hydrogel-repair','regenerative-skin-system','gingival-hydrogel','nanozyme-signalling','bioinspired-dressing','biomaterials-mechanism','hydrogel-bone-interface','algal-recovery','field-responsive-dressing','bone-repair-microspheres'],
 diagrams:['tumour-immune-signalling','wound-iron-homeostasis','janus-nanoparticles','phototherapy-and-pyroptosis','bioinspired-dressing','biomaterials-mechanism','regenerative-skin-system','algal-recovery','nanozyme-signalling','skin-sensory-pathway','hydrogel-bone-interface','bladder-tumour-site'],
 materials:['composite-fibre-interface','acoustic-metasurface','bone-repair-microspheres','magnetic-hydrogel-repair','zinc-membrane','epoxy-foam-process','nanozyme-signalling','hydrogel-bone-interface','field-responsive-dressing','janus-nanoparticles','biomaterials-mechanism','bioinspired-dressing'],
 panels:['hydrogel-microstructure','nanoparticle-characterisation','algal-physiology','reactor-performance','alginate-bead-surfaces','community-expression-atlas','hydrogel-catalysis','wound-oxidative-response','extracellular-matrix-signals','water-treatment-cycles','fluorescence-and-algal-growth','ciprofloxacin-breakdown']
}
const papers={
 'janus-nanoparticles':['linear-gradient(90deg,#fffcfb,#c0e6ff)','0%'],
 'skin-sensory-pathway':['linear-gradient(#ddf4ff 2%,#fff 91%)','0%'],
 'acoustic-metasurface':['#a1c4fd','0%']
}

// Use identical dimensions for the initial gallery and subsequent filter changes.
export function rowStyle(pair, size) {
  const aspects = pair.map(work => Math.max(.55, Math.min(1.91, work.width / work.height)))
  const sum = aspects.reduce((a,b) => a + b)
  const cols = aspects.map(a => a + 'fr').join(' ')
  return '--cols:' + cols + ';--paperSize:min(' + (size === 4 ? 83 : 86.4) / sum + 'vw,' + (size === 4 ? 1540 : 1600) / sum + 'px)'
}

export function paperStyle(work) {
  const [tint, pad] = papers[work.id] || ['#fff', '2.5%']
  return '--ar:' + work.width / work.height + ';--paper:' + tint + ';--pad:' + pad
}

export const projectPath = id => '/portfolio/work/' + id + '/'
