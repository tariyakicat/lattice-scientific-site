import { projectPath } from './prints.js'

(() => {
  'use strict';

  const marks = {
    close: '<path d="M5 5l14 14M19 5L5 19"/>',
    next: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
    previous: '<path d="M21 12H3m7-7-7 7 7 7"/>',
    open: '<path d="M5 19 19 5M6 5h13v13"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.75"/><path d="m16 16 5 5"/>',
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    plus: '<path d="M4 12h16M12 4v16"/>',
    minus: '<path d="M4 12h16"/>',
    fit: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  };
  const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${marks[name]}</svg>`;
  const action = (name, label, glyph) =>
    `<button class="lv-tool" type="button" data-action="${name}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`;
  const formatNumber = n => String(n).padStart(2, '0');
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const slugText = value => value.toLowerCase().replace(/[\s–—-]+/g, ' ').trim();
  const element = (tag, className, content) => {
    const node = document.createElement(tag);
    node.className = className;
    if (content != null) node.textContent = content;
    return node;
  };
  const button = (className, text) => {
    const node = element('button', className, text);
    node.type = 'button';
    return node;
  };

  let archive;
  let viewer;
  let currentList = [];
  let index = 0;
  let category = '';
  let results = [];
  let magnification = 1;
  let panX = 0;
  let panY = 0;
  let displayedImage;
  let widthAtFit = 0;
  let heightAtFit = 0;
  let stage;
  let dragOrigin;
  let pinch;
  const touches = new Map();
  const projects = new Set(document.querySelector('#printGrid').dataset.projects.split(' '));
  const getWorks = () => window.SCI_WORKS || [];
  // A cross-section by research area. Preserve the publication format on
  // every project, including the original multi-panel figures.
  const materialIds = [
    'janus-nanoparticles','bioinspired-dressing','fibre-nanosphere', 'nanozyme-signalling','magnetic-hydrogel-repair','acoustic-metasurface',
    'particle-matrix','particle-dispersion','hydrogel-volume','field-responsive-dressing','hydrogel-bone-interface',
    'zinc-membrane', 'epoxy-foam-process', 'nanoparticle-characterisation',
    'composite-fibre-interface', 'hydrogel-microstructure', 'bone-repair-microspheres',
    'machine-learning-materials', 'alginate-bead-surfaces', 'magnetic-wound-hydrogel',
    'hydrogel-catalysis', 'phototherapy-and-pyroptosis', 'eps-antibacterial',
    'biomaterials-mechanism', 'composite-repair'
  ];
  const materials = window.SCI_MATERIALS = Object.freeze(
    materialIds.map(id => getWorks().find(work => work.id === id)).filter(Boolean)
  );
  const current = () => currentList[index];
  const syncLock = () => document.documentElement.classList.toggle('lv-art-open', !!(archive?.open || viewer?.open));
  const close = dialog => {
    if (dialog?.open) dialog.close();
    syncLock();
  };
  const show = dialog => {
    if (!dialog.open) dialog.showModal();
    syncLock();
  };

  function createDialog(type, heading, markup) {
    const dialog = element('dialog', 'lv-art lv-' + type);
    dialog.setAttribute('aria-labelledby', heading);
    dialog.innerHTML = markup;
    dialog.querySelector('[data-action="close"]').addEventListener('click', () => close(dialog));
    dialog.addEventListener('close', syncLock);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close(dialog);
    });
    document.body.append(dialog);
    return dialog;
  }

  function createArchive() {
    archive = createDialog('archive', 'lv-index-title', `
      <header class="lv-bar">
        <div class="lv-bar-label">${icon('grid')} Lattice Visual <span>/</span> Portfolio</div>
        ${action('close', 'Close work index', 'close')}
      </header>
      <div class="lv-index-scroll">
        <div class="lv-index-head">
          <h2 id="lv-index-title">Work index</h2>
          <div class="lv-query">
            ${icon('search')}
            <input aria-label="Search projects and research fields" type="search" placeholder="Search work or field" autocomplete="off" spellcheck="false">
            ${action('clear', 'Clear search', 'close')}
          </div>
        </div>
        <div class="lv-categories" role="group" aria-label="Filter by project type"></div>
        <div class="lv-count" aria-live="polite" aria-atomic="true"></div>
        <div class="lv-cards"></div>
        <div class="lv-no-results" hidden>
          <p>No matching projects</p><button type="button" class="lv-inline">Clear all filters ${icon('next')}</button>
        </div>
      </div>`);

    const input = archive.querySelector('input');
    const clear = archive.querySelector('[data-action="clear"]');
    input.addEventListener('input', renderIndex);
    clear.addEventListener('click', () => {
      input.value = '';
      input.focus();
      renderIndex();
    });
    archive.querySelector('.lv-no-results button').addEventListener('click', () => window.openArchive());
    archive.querySelector('.lv-categories').addEventListener('click', event => {
      const choice = event.target.closest('button');
      if (!choice) return;
      category = choice.dataset.category;
      renderIndex();
    });
    archive.querySelector('.lv-cards').addEventListener('click', event => {
      const card = event.target.closest('.lv-card');
      if (card) window.openWork(card.dataset.id, results);
    });
  }

  function makeCard(work) {
    const card = button('lv-card');
    card.dataset.id = work.id;
    const paper = element('span', 'lv-paper');
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.width = work.width;
    img.height = work.height;
    img.src = work.thumb;
    img.addEventListener('error', () => { img.src = work.full; }, { once: true });
    paper.append(img);
    const legend = element('span', 'lv-card-label');
    const text = element('span', 'lv-card-copy');
    text.append(element('span', 'lv-kind', work.category), element('strong', 'lv-card-name', work.title));
    legend.append(text);
    legend.insertAdjacentHTML('beforeend', icon('open'));
    card.append(paper, legend);
    return card;
  }

  function renderIndex() {
    const query = slugText(archive.querySelector('input').value);
    const works = category === 'Materials' ? materials : getWorks();
    results = works.filter(work => {
      if (category && category !== 'Materials' && category !== work.category && !(category === 'Illustrations' && ['anatomical-eye','anatomical-brain','mitochondrial-response'].includes(work.id))) return false;
      if (!query) return true;
      const area = materials.includes(work) ? 'Materials' : '';
      const content = slugText([work.title, work.category, work.field, work.summary, area].join(' '));
      return query.split(' ').every(word => content.includes(word));
    });
    archive.querySelector('[data-action="clear"]').hidden = !query;
    archive.querySelectorAll('.lv-choice').forEach(choice => {
      choice.setAttribute('aria-pressed', String(choice.dataset.category === category));
    });
    archive.querySelector('.lv-count').textContent =
      `${results.length} ${results.length === 1 ? 'project' : 'projects'}`;
    archive.querySelector('.lv-cards').replaceChildren(...results.map(makeCard));
    archive.querySelector('.lv-no-results').hidden = results.length > 0;
  }

  window.openArchive = function openArchive(initialCategory) {
    if (!archive) createArchive();
    if (viewer?.open) close(viewer);
    const choices = ['', 'Materials', ...new Set(getWorks().map(work => work.category))];
    category = choices.includes(initialCategory) ? initialCategory : '';
    const buttons = choices.map(name => {
      const option = button('lv-choice', name || 'All work');
      option.dataset.category = name;
      return option;
    });
    archive.querySelector('.lv-categories').replaceChildren(...buttons);
    archive.querySelector('input').value = '';
    renderIndex();
    show(archive);
    archive.querySelector('.lv-index-scroll').scrollTop = 0;
    archive.querySelector('[data-action="close"]').focus({ preventScroll: true });
  };

  function createViewer() {
    viewer = createDialog('viewer', 'lv-view-title', `
      <header class="lv-bar">
        <button type="button" class="lv-archive-link">${icon('grid')} Work index</button>
        ${action('close', 'Close artwork', 'close')}
      </header>
      <div class="lv-view-content">
        <section class="lv-image-area" aria-label="Artwork">
          <div class="lv-stage">
            <div class="lv-loading" role="status"></div>
          </div>
          <div class="lv-zoom" role="group" aria-label="Artwork magnification">
            ${action('minus', 'Zoom out', 'minus')}
            <output class="lv-scale" aria-label="Zoom level"></output>
            ${action('plus', 'Zoom in', 'plus')}
            ${action('fit', 'Reset to fit', 'fit')}
          </div>
        </section>
        <article class="lv-description" aria-live="polite" aria-atomic="true">
          <p class="lv-kind"></p>
          <h2 id="lv-view-title"></h2>
          <p class="lv-field"></p>
          <p class="lv-summary"></p>
          <a class="lv-project" hidden>View project page ${icon('open')}</a>
          <button type="button" class="lv-discuss">Discuss similar work ${icon('open')}</button>
        </article>
      </div>
      <footer class="lv-view-nav">
        <button type="button" data-step="-1">${icon('previous')} Previous</button>
        <span class="lv-position"><b></b> / <span></span></span>
        <button type="button" data-step="1">Next ${icon('next')}</button>
      </footer>`);
    stage = viewer.querySelector('.lv-stage');
    viewer.querySelector('.lv-archive-link').addEventListener('click', () => {
      close(viewer);
      if (!archive?.open) window.openArchive();
    });
    viewer.querySelector('.lv-discuss').addEventListener('click', () => {
      const title = current().title;
      close(viewer);
      close(archive);
      window.startBrief(title);
    });
    viewer.querySelectorAll('[data-step]').forEach(control => {
      control.addEventListener('click', () => navigate(Number(control.dataset.step)));
    });
    viewer.querySelector('[data-action="minus"]').addEventListener('click', () => zoom(magnification / 1.5));
    viewer.querySelector('[data-action="plus"]').addEventListener('click', () => zoom(magnification * 1.5));
    viewer.querySelector('[data-action="fit"]').addEventListener('click', fit);
    viewer.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      switch (event.key) {
        case 'ArrowLeft': navigate(-1); break;
        case 'ArrowRight': navigate(1); break;
        case '=': case '+': zoom(magnification * 1.5); break;
        case '-': zoom(magnification / 1.5); break;
        case '0': fit(); break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
    });
    new ResizeObserver(() => {
      if (viewer.open) fit();
    }).observe(stage);
    installGestures();
  }

  function navigate(step) {
    if (currentList.length < 2) return;
    index = (index + step + currentList.length) % currentList.length;
    displayWork();
  }

  function displayWork() {
    const work = current();
    viewer.querySelector('.lv-description').querySelector('.lv-kind').textContent = work.category;
    viewer.querySelector('#lv-view-title').textContent = work.title;
    viewer.querySelector('.lv-field').textContent = work.field;
    viewer.querySelector('.lv-summary').textContent = work.summary;
    const project = viewer.querySelector('.lv-project');
    project.hidden = !projects.has(work.id);
    if (project.hidden) project.removeAttribute('href');
    else project.href = projectPath(work.id);
    viewer.querySelector('.lv-position b').textContent = formatNumber(index + 1);
    viewer.querySelector('.lv-position span').textContent = formatNumber(currentList.length);
    viewer.querySelectorAll('[data-step]').forEach(control => { control.disabled = currentList.length < 2; });
    viewer.querySelector('.lv-view-content').scrollTop = 0;
    viewer.querySelector('.lv-description').scrollTop = 0;

    const status = stage.querySelector('.lv-loading');
    status.textContent = 'Loading artwork…';
    displayedImage?.remove();
    const image = new Image();
    image.className = 'lv-full';
    image.alt = work.title;
    image.draggable = false;
    image.hidden = true;
    image.onload = () => {
      if (image !== displayedImage) return;
      image.hidden = false;
      status.textContent = '';
      paint();
    };
    image.onerror = () => {
      if (image !== displayedImage) return;
      image.onerror = null;
      image.src = work.thumb;
    };
    stage.parentElement.style.setProperty("--ratio",String(work.height/work.width));
    displayedImage = image;
    stage.append(image);
    fit();
    image.src = work.full;
  }

  window.openWork = function openWork(id, collection) {
    const works = getWorks();
    let list = Array.isArray(collection) && collection.length ? collection : works;
    let selected = list.findIndex(work => work.id === id);
    if (selected < 0) {
      list = works;
      selected = list.findIndex(work => work.id === id);
    }
    if (selected < 0) return;
    if (!viewer) createViewer();
    currentList = list;
    index = selected;
    show(viewer);
    displayWork();
    viewer.querySelector('[data-action="close"]').focus({ preventScroll: true });
  };

  function fit() {
    const work = current();
    const scale = Math.min(stage.clientWidth / work.width, stage.clientHeight / work.height);
    widthAtFit = work.width * scale;
    heightAtFit = work.height * scale;
    displayedImage.style.width = widthAtFit + 'px';
    displayedImage.style.height = heightAtFit + 'px';
    panX = panY = 0;
    magnification = 1;
    touches.clear();
    pinch = dragOrigin = null;
    paint();
  }

  function paint() {
    const xLimit = Math.max(0, (widthAtFit * magnification - stage.clientWidth) / 2);
    const yLimit = Math.max(0, (heightAtFit * magnification - stage.clientHeight) / 2);
    panX = clamp(panX, -xLimit, xLimit);
    panY = clamp(panY, -yLimit, yLimit);
    const left = (stage.clientWidth - widthAtFit) / 2 + panX;
    const top = (stage.clientHeight - heightAtFit) / 2 + panY;
    displayedImage.style.transform = `translate3d(${left}px,${top}px,0) scale(${magnification})`;
    stage.classList.toggle('is-magnified', magnification > 1);
    viewer.querySelector('.lv-scale').textContent = Math.round(magnification * 100) + '%';
    viewer.querySelector('[data-action="minus"]').disabled = magnification <= 1;
    viewer.querySelector('[data-action="plus"]').disabled = magnification >= 8;
  }

  function zoom(amount, x = 0, y = 0) {
    const adjusted = clamp(amount, 1, 8);
    const ratio = adjusted / magnification;
    panX = x - (x - panX) * ratio;
    panY = y - (y - panY) * ratio;
    magnification = adjusted;
    paint();
  }

  function installGestures() {
    function at(event) {
      const bounds = stage.getBoundingClientRect();
      return { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 };
    }
    function getPinch() {
      const [a, b] = touches.values();
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
    }
    stage.addEventListener('wheel', event => {
      event.preventDefault();
      const point = at(event);
      zoom(magnification * Math.exp(-event.deltaY * 0.002), point.x, point.y);
    }, { passive: false });
    stage.addEventListener('dblclick', event => {
      const point = at(event);
      if (magnification > 1) fit();
      else zoom(2.5, point.x, point.y);
    });
    stage.addEventListener('pointerdown', event => {
      if (event.button !== 0 || touches.size >= 2) return;
      stage.setPointerCapture(event.pointerId);
      const point = at(event);
      touches.set(event.pointerId, point);
      if (touches.size === 2) {
        pinch = getPinch();
        dragOrigin = null;
      } else {
        dragOrigin = point;
      }
    });
    stage.addEventListener('pointermove', event => {
      const previous = touches.get(event.pointerId);
      if (!previous) return;
      const point = at(event);
      touches.set(event.pointerId, point);
      if (touches.size === 2) {
        const focus = getPinch();
        panX += focus.x - pinch.x;
        panY += focus.y - pinch.y;
        zoom(magnification * focus.distance / pinch.distance, focus.x, focus.y);
        pinch = focus;
      } else if (magnification > 1) {
        panX += point.x - previous.x;
        panY += point.y - previous.y;
        paint();
      }
    });
    function endGesture(event) {
      if (!touches.delete(event.pointerId)) return;
      const swipe = dragOrigin && magnification === 1 && event.type === 'pointerup';
      if (swipe) {
        const point = at(event);
        const dx = point.x - dragOrigin.x;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(point.y - dragOrigin.y) * 1.5) navigate(dx < 0 ? 1 : -1);
      }
      pinch = dragOrigin = null;
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => stage.addEventListener(name, endGesture));
  }
})();
