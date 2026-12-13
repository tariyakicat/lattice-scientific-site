const $ = selector => document.querySelector('#library ' + selector)
const stage = $('.shelfStage'), viewport = $('.shelfViewport'), reel = $('.shelfReel')
const buttons = [...reel.children], filters = [...$('.shelfFilters').children]
const picture = $('.shelfImage'), image = $('.shelfImage img'), canvas = $('#libraryCell')
const viewer = $('#shelfViewer'), notes = $('#shelfNotes'), variants = $('.shelfVariants')
const control = $('.shelfControls'), expand = $('#libExpand'), info = $('.shelfInfo')
const {resources, applications} = window.SCI_LIBRARY
const icon = key => window.IC[key]
const num = value => String(value).padStart(2,'0')
const reduced = () => document.documentElement.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches
let items = resources, active, current, page, model, near = false, loading = false
let zoom = 1, offsetX = 0, offsetY = 0, pan

const descriptions = {
  'cell-organelle-3d-pack': 'Explore the nucleus, rough endoplasmic reticulum and Golgi apparatus in a rotating cell cutaway.',
  'anatomical-heart-illustration': 'A front view of the heart with a transparent background. Add your own labels for anatomy slides or patient handouts.',
  'chloroplast-cutaway-illustration': 'See how the thylakoid stacks connect inside a chloroplast. Place the transparent cutaway straight into a figure or teaching slide.',
  'molecular-icon-sampler': 'Eight editable line icons for figures and slides. Switch to the SVG to see the exact artwork in the download.',
  'graphical-abstract-starter': 'An editable layout for your research question, mechanism and outcome. Switch to the SVG to see the blank template.',
  'research-poster-grid': 'Build a conference poster with three columns, figure spaces and a reference section. Preview the blank SVG before downloading.',
  'journal-cover-layouts': 'Six cover layouts with editable guides for the journal title, image placement and print margins.',
  'mechanism-figure-kit': 'Build a pathway diagram with editable arrows, cell and tissue callouts, and scientific labels.',
  'scientific-slide-deck': 'Thirty-two layouts for methods, results and references. Explore the studio’s magnetic hydrogel slides as a design example.'
}
function label(button, title, glyph) {
  button.title = title
  button.setAttribute('aria-label',title)
  button.innerHTML = icon(glyph)
}
function updateDetail() {
  const study = current.kind === 'study'
  enquiry.hidden = true
  enquiryStatus.textContent = ''
  $('#shelfNotes dl').hidden = false
  $('#noteType').textContent = study ? 'Concept study' : 'File details'
  $('#noteName').textContent = current.shortTitle || current.title
  const list = $('#shelfNotes dl')
  list.replaceChildren()
  const fields = study ? [
    ['Audience',current.audience],['Brief',current.brief],['Approach',current.approach],['Deliverables',current.deliverables]
  ] : [
    ['Included',current.included],['Formats',current.formats.join(' · ') + '  /  ' + current.fileSize],
    ['Works with',current.compatibility],['Licence',current.license],
    ['Preview',current.downloadNote || current.previewCaption]
  ]
  for (const [key,value] of fields) {
    if (!value) continue
    const dt = document.createElement('dt'), dd = document.createElement('dd')
    dt.textContent = key
    if (Array.isArray(value)) {
      const ul = document.createElement('ul')
      for(const line of value) {
        const li = document.createElement('li')
        li.textContent = line
        ul.append(li)
      }
      dd.append(ul)
    } else dd.textContent = value
    list.append(dt,dd)
  }
  notes.showModal()
  notes.scrollTop = 0
}
$('#libDetails').onclick = updateDetail
const enquiry = $('.shelfEnquiry'), enquiryStatus = $('.shelfStatus')
const send = $('.shelfEnquiry button')
let sending = false
$('#noteClose').onclick = () => notes.close()
notes.oncancel = e => { if(sending) e.preventDefault() }
notes.onclick = event => { if (event.target === notes && !sending) notes.close() }
$('#libRequest').onclick = () => {
  if (current.kind === 'study') return window.startBrief(current.shortTitle)
  if (enquiry.dataset.item !== current.id) enquiry.reset()
  enquiry.dataset.item = current.id
  $('#noteType').textContent = 'Resource enquiry'
  $('#noteName').textContent = current.title
  $('#shelfNotes dl').hidden = true
  enquiry.hidden = false
  enquiryStatus.textContent = ''
  notes.showModal()
  notes.scrollTop = 0
}
enquiry.onsubmit = async event => {
  event.preventDefault()
  if(sending || enquiry.hidden) return
  const data = new FormData(enquiry)
  if(!data.get('name').trim()) {
    enquiryStatus.textContent = 'Please enter your name.'
    return
  }
  data.set('projectType','Library enquiry')
  data.set('message','Please confirm availability for ' + current.title + '.\n' + data.get('question').trim())
  data.delete('question')
  sending = send.disabled = $('#noteClose').disabled = true
  enquiryStatus.textContent = 'Sending…'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(),20000)
  try {
    const response = await fetch('/api/contact',{method:'POST',body:data,mode:'same-origin',redirect:'error',signal:controller.signal})
    if(!response.ok || !(await response.json()).ok) throw new Error('Delivery not confirmed')
    enquiry.reset()
    enquiry.hidden = true
    enquiryStatus.textContent = 'Enquiry sent. The studio will reply by email.'
  } catch {
    enquiryStatus.textContent = 'Delivery could not be confirmed. Please email contact@latticevisual.com.'
  } finally {
    clearTimeout(timer)
    sending = send.disabled = $('#noteClose').disabled = false
  }
}

function setInfo() {
  const study = current.kind === 'study'
  const type = current.kind === 'cell' ? '3D assets' : current.kind === 'cutout' ? 'Illustration'
    : current.category === 'Templates' ? 'Template' : 'Vector icons'
  $('#libCategory').textContent = study ? 'Concept study   /   ' + current.category
    : type + '   /   ' + (current.isPremium ? 'Premium' : 'Free')
  $('#libName').textContent = current.shortTitle || current.title
  $('#libSummary').textContent = descriptions[current.id] || current.summary
  const spec = $('#libSpec')
  spec.replaceChildren()
  spec.hidden = study
  if (!study) {
    for (const value of [current.formats.join(' · '), current.fileSize, current.isPremium ? '$' + current.price + ' USD' : 'Free download']) {
      const span = document.createElement('span')
      span.textContent = value
      spec.append(span)
    }
  }
  const file = $('#libFile'), request = $('#libRequest')
  file.hidden = !current.downloadUrl
  request.hidden = !file.hidden
  if (!file.hidden) {
    file.href = current.downloadUrl
    file.innerHTML = 'Download ' + current.fileType + icon('ArrowDown')
  } else {
    file.removeAttribute('href')
    request.innerHTML = (study ? 'Discuss a project' : current.kind === 'cell' ? 'Request pack' : 'Enquire') + icon('ArrowRight')
  }
  $('#libDetails').innerHTML = (study ? 'Project brief' : 'File details') + icon('Plus')
  if (!reduced()) info.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260})
}

// The same stage moves into the dialog. No second WebGL context, and opening it preserves the pose.
function fit() {
  const w = viewport.clientWidth, h = viewport.clientHeight
  const scale = image.naturalWidth ? Math.min(w/image.naturalWidth,h/image.naturalHeight)*zoom : 0
  const boundX = Math.max(0,(image.naturalWidth*scale-w)/2)
  const boundY = Math.max(0,(image.naturalHeight*scale-h)/2)
  offsetX = Math.max(-boundX, Math.min(boundX, offsetX))
  offsetY = Math.max(-boundY, Math.min(boundY, offsetY))
  image.style.transform = 'translate(' + offsetX + 'px,' + offsetY + 'px) scale(' + zoom + ')'
  picture.classList.toggle('zoomed',zoom>1)
}
function magnify(value) {
  const limit = canvas.hidden ? 4 : 2
  zoom = Math.max(1, Math.min(limit,value))
  $('#libMinus').disabled = zoom <= 1
  $('#libPlus').disabled = zoom >= limit
  if(!canvas.hidden) model?.zoom(zoom)
  fit()
}
$('#libReset').addEventListener('click',()=>magnify(1))
$('#libPlus').onclick = () => magnify(zoom + .5)
$('#libMinus').onclick = () => magnify(zoom - .5)
picture.onpointerdown = e => {
  if(zoom <= 1 || !e.isPrimary) return
  picture.setPointerCapture(e.pointerId)
  pan = {x:e.clientX-offsetX,y:e.clientY-offsetY}
}
picture.onpointermove = e => {
  if(!pan || !picture.hasPointerCapture(e.pointerId)) return
  offsetX = e.clientX-pan.x
  offsetY = e.clientY-pan.y
  fit()
}
picture.onlostpointercapture = () => {pan = null}
addEventListener('resize', () => { if (viewer.open) fit() })
picture.onclick = () => {
  if(image.complete && !image.naturalWidth) {
    image.src = current.images[page].src
    return
  }
  if(!viewer.open) expand.click()
  else if(zoom === 1) magnify(2)
}
expand.onclick = () => {
  if(viewer.open) return viewer.close()
  viewer.append(stage)
  viewer.setAttribute('aria-label',current.shortTitle || current.title)
  label(expand,'Close preview','X')
  $('.shelfZoom').hidden = false
  viewer.showModal()
  expand.focus({preventScroll:true})
  magnify(1)
}
viewer.onclose = () => {
  $('.shelfMount').append(stage)
  label(expand,'Full screen preview','Maximize2')
  $('.shelfZoom').hidden = true
  magnify(1)
  expand.focus({preventScroll:true})
}

function liveCell(on) {
  canvas.hidden = control.hidden = $('.shelfHint').hidden = !on
  picture.hidden = on
  model?.visible(on)
}
async function loadCell() {
  if(!near || loading || model || current.kind !== 'cell') return
  loading = true
  try {
    const {createCellView} = await import('./cell-view.js')
    model = createCellView(canvas,control,() => {
      liveCell(false)
      magnify(1)
    })
    if(model && current.kind === 'cell' && page === 0) {
      liveCell(true)
      $('#libSummary').textContent = descriptions[current.id]
      magnify(1)
    }
  } catch (error) {
    // Keep the locally rendered poster and full-size controls on devices without WebGL.
    console.warn('Showing the rendered cell preview.',error)
    liveCell(false)
  }
}
image.onload = () => {
  image.style.visibility = ''
  $('.shelfLoading').textContent = ''
  fit()
}
image.onerror = () => {
  image.style.visibility = 'hidden'
  $('.shelfLoading').textContent = 'Preview unavailable. Tap to retry.'
}
function preview(index) {
  page = index
  const asset = current.images[page]
  const isModel = current.kind === 'cell' && page === 0
  stage.dataset.kind = isModel ? 'cell' : current.kind === 'cell' ? 'sheets' : current.kind
  image.alt = asset.alt
  if (image.getAttribute('src') !== asset.src) {
    image.style.visibility = 'hidden'
    $('.shelfLoading').textContent = 'Loading preview…'
    image.src = asset.src
  }
  liveCell(isModel && !!model?.available)
  magnify(1)
  if (current.kind === 'cell') {
    $('#libSummary').textContent = page === 0
      ? model?.available ? descriptions[current.id] : 'A cell cutaway with a sectioned nucleus, rough endoplasmic reticulum and Golgi apparatus.'
      : asset.alt
  }
  for(const [i,choice] of [...variants.children].entries()) choice.setAttribute('aria-pressed',String(i === page))
  if (isModel) loadCell()
}
function select(index) {
  active = (index + items.length) % items.length
  current = items[active]
  setInfo()
  variants.replaceChildren()
  // The downloadable SVG and the finished example are deliberately separate.
  const labels = current.kind === 'svg' ? ['Example','Actual SVG']
    : current.kind === 'cell' ? ['Cell','Membrane','Surface'] : null
  variants.hidden = current.images.length < 2
  if (!variants.hidden) current.images.forEach((asset,i) => {
    const b = document.createElement('button')
    b.textContent = labels?.[i] || num(i+1)
    b.title = asset.alt
    if (!labels) b.setAttribute('aria-label','Preview ' + (i+1))
    b.onclick = () => preview(i)
    variants.append(b)
  })
  preview(0)
  $('#libCount').textContent = num(active+1) + ' / ' + num(items.length)
  for (const b of buttons) b.hidden = !items.some(item => item.id === b.dataset.entry)
  for(const b of buttons) {
    const selected = b.dataset.entry === current.id
    b.setAttribute('aria-pressed',String(selected))
    if(selected && near) reel.scrollTo({left:b.offsetLeft-(reel.clientWidth-b.offsetWidth)/2,behavior:reduced()?'instant':'smooth'})
  }
}
function filter(key) {
  items = key === 'applications' ? applications : resources.filter(r => key === 'all' || r.isPremium === (key === 'premium'))
  filters.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.libraryFilter === key)))
  select(0)
}
for(const b of filters) b.onclick = () => filter(b.dataset.libraryFilter)
for(const b of buttons) b.onclick = () => select(items.findIndex(item => item.id === b.dataset.entry))
$('#libBack').onclick = () => select(active-1)
$('#libNext').onclick = () => select(active+1)
reel.onkeydown = event => {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
  event.preventDefault()
  select(event.key === 'Home' ? 0 : event.key === 'End' ? items.length-1 : active+(event.key === 'ArrowLeft'?-1:1))
  reel.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
}
filter('all')
// The work gallery above is populated by the same bundle before this point.
if (location.hash === '#library' && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
  document.getElementById('library').scrollIntoView({behavior:'instant'})
}
const approach = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    near = true
    loadCell()
    approach.disconnect()
  }
},{rootMargin:'350px'})
approach.observe($('.shelfMount'))
