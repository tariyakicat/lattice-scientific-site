(() => {
  "use strict";
  const $ = (q, r = document) => r.querySelector(q),
    $$ = (q) => [...document.querySelectorAll(q)];
  $$("[data-i]").forEach((el) => (el.outerHTML = window.IC[el.dataset.i]));
  const nav = $(".header"),
    burger = $(".burger"),
    root = document.documentElement;
  function menu(on) {
    nav.classList.toggle("open", on);
    burger.setAttribute("aria-expanded", on);
    burger.setAttribute("aria-label", on ? "Close menu" : "Open menu");
    burger.innerHTML = window.IC[on ? "X" : "Menu"];
  }
  burger.onclick = () => menu(!nav.classList.contains("open"));
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("open") && !e.composedPath().includes(burger))
      menu(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") menu(false);
  });
  $$("[data-brief]").forEach((b) => (b.onclick = () => window.startBrief()));
  const motion = $(".motion");
  motion.onclick = () => {
    const on = root.classList.toggle("still");
    motion.setAttribute("aria-pressed", on);
    motion.textContent = on ? "Enable motion" : "Reduce motion";
  };

  const list = $("#articleRows");
  if (list) {
    const normalize = (s) =>
      s
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        // Keep “e-poster” together so a bare “e” cannot match print guides.
        .replace(/\be ?posters?\b/g, "eposter")
        .trim();
    const posterTerms = (text) =>
      text
        .replace(/\b(?:digital|electronic) (?:(?:research|scientific) )?posters?\b/g, "eposter")
        .replace(/\btelevisions?\b/g, "tv")
        .replace(/\b(poster|screen|tv)s\b/g, "$1")
        .replace(/\b(e?poster) (?:presentations? )?(?:in|on) (?=tv\b|screen\b)/g, "$1 ");
    const search = $("#blogQuery");
    const topic = $("#blogTopic");
    const lead = $("#leadPost");
    const rows = [...list.children].map((row) => {
      const keywords = normalize(row.dataset.keywords);
      return {
        row,
        title: normalize($("strong", row).textContent),
        keywords: keywords + " " + posterTerms(keywords),
        tags: row.dataset.tags.split(" "),
      };
    });
    // Old topic and tag URLs remain usable. A tag shows up in the search field
    // so visitors can remove it without having to edit the URL.
    const params = new URL(location.href).searchParams;
    const initialTag = params.get("tag");
    let tag = rows.some((item) => item.tags.includes(initialTag))
      ? initialTag
      : "";
    const category = params.get("category");
    if ([...topic.options].some((option) => option.value === category))
      topic.value = category;
    if (tag) search.value = tag.replaceAll("-", " ");
    else if (params.has("q")) search.value = params.get("q");

    function filter() {
      const query = normalize(search.value);
      // An exact title takes precedence over broader topic synonyms.
      const terms = rows.some((item) => item.title === query)
        ? [query]
        : posterTerms(query).split(" ");
      const specific = !!(topic.value || search.value.trim());
      let count = 0;
      lead.hidden = specific;
      for (const { row, keywords, tags } of rows) {
        const matchesTopic =
          !topic.value || row.dataset.category === topic.value;
        const matchesSearch = tag
          ? tags.includes(tag)
          : terms.every((term) => keywords.includes(term));
        const match = matchesTopic && matchesSearch;
        if (match) count++;
        row.hidden = !match || (!specific && row.hasAttribute("data-featured"));
      }
      $("#indexLabel").textContent = specific
        ? "Search results"
        : "Article index";
      $("#blogCount").textContent =
        count + (count === 1 ? " article" : " articles");
      $(".noEntries").hidden = !!count;
      progress();
    }
    function update() {
      filter();
      const url = new URL(location.href);
      for (const [key, value] of Object.entries({
        category: topic.value,
        tag,
        q: tag ? "" : search.value.trim(),
      })) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(history.state, "", url);
    }
    topic.onchange = update;
    search.oninput = () => {
      tag = "";
      update();
    };
    $("#clearPosts").onclick = () => {
      search.value = topic.value = tag = "";
      update();
      search.focus({ preventScroll: true });
    };
    addEventListener("pageshow", filter);
  }
  const contents = $(".contents details"),
    topics = $$(".prose h2"),
    links = $$(".contents nav a");
  if (contents) {
    const small = matchMedia("(max-width:880px)");
    contents.open = !small.matches;
    small.addEventListener("change", () => (contents.open = !small.matches));
    for (const link of links)
      link.onclick = () => {
        if (small.matches) contents.open = false;
      };
    for (const table of $$(".prose table")) {
      if (!table.parentElement.classList.contains("blog-table-wrap")) {
        const frame = document.createElement("div");
        frame.className = "blog-table-wrap";
        table.before(frame);
        frame.append(table);
      }
      table.parentElement.tabIndex = 0;
    }
  }
  function progress() {
    nav.style.setProperty(
      "--portion",
      Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)),
    );
    if (!topics.length) return;
    let here = -1;
    for (let i = 0; i < topics.length; i++)
      if (topics[i].getBoundingClientRect().top < nav.clientHeight + 115)
        here = i;
    links.forEach((a, i) =>
      i === here
        ? a.setAttribute("aria-current", "location")
        : a.removeAttribute("aria-current"),
    );
  }
  addEventListener("scroll", progress, { passive: true });
  progress();
})();
