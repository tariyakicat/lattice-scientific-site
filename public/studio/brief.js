(() => {
  const projectTypes = [
    "Graphical abstract", "Mechanism diagram", "Scientific illustration",
    "Multi-panel figure", "Materials visualisation", "Poster or slides",
    "Figure design", "Data visualization", "Presentation design", "Research poster", "Other"
  ];
  const icon = (paths, size = 20) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">${paths}</svg>`;
  const closeIcon = icon('<path d="m6 6 12 12M6 18 18 6"/>');
  const arrow = icon('<path d="M3 12h17m-7-7 7 7-7 7"/>');
  const edit = icon('<path d="M20 12H4m7 7-7-7 7-7"/>', 17);
  const file = icon('<path d="M5 2.5h9l5 5v14H5zM14 3v5h5M9 12h6m-6 4h4"/>', 17);
  const sheet = document.createElement("dialog");
  sheet.className = "lv-brief";
  sheet.setAttribute("aria-labelledby", "lv-brief-title");
  sheet.setAttribute("aria-describedby", "lv-brief-help");
  sheet.innerHTML = `
    <div class="lv-brief__sheet">
      <header class="lv-brief__bar">
        <span class="lv-brief__eyebrow">${file} Project brief</span>
        <button type="button" class="lv-brief__close" aria-label="Close project brief" data-close>${closeIcon}</button>
      </header>
      <div class="lv-brief__scroll">
        <h2 id="lv-brief-title" tabindex="-1"><span data-heading>Start a project</span><span class="lv-brief__period">.</span></h2>
        <p id="lv-brief-help">Review your project details before sending them to the studio.</p>
        <form id="lv-brief-editor" method="dialog">
          <div class="lv-brief__reference" hidden>
            <div><span class="lv-brief__micro">Reference</span><p data-reference></p></div>
            <button type="button" aria-label="Remove reference" data-remove>${closeIcon}</button>
          </div>
          <input type="text" name="website" hidden tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="lv-brief__field">Your name
            <input type="text" name="name" autocomplete="name" maxlength="120" required placeholder="Full name">
          </label>
          <label class="lv-brief__field">Email
            <input type="email" name="email" placeholder="you@university.edu" spellcheck="false" autocomplete="email" maxlength="254" required>
          </label>
          <div class="lv-brief__pair">
            <label class="lv-brief__field">Project type
              <span class="lv-brief__select">
                <select name="projectType" required>
                  <option value="" selected disabled>Select a format</option>
                  ${projectTypes.map(type => `<option>${type}</option>`).join("")}
                </select>
                ${icon('<path d="m6 9 6 6 6-6"/>', 17)}
              </span>
            </label>
            <label class="lv-brief__field">
              <span>Deadline <span class="lv-brief__optional">(optional)</span></span>
              <input name="deadline" type="date">
            </label>
          </div>
          <label class="lv-brief__field">
            <span>Audience or target journal <span class="lv-brief__optional">(optional)</span></span>
            <input name="target" maxlength="210" placeholder="Who will see the work?">
          </label>
          <label class="lv-brief__field">
            <span>Where will it be used? <span class="lv-brief__optional">(optional)</span></span>
            <input name="channel" maxlength="240" placeholder="Paper, presentation, website or other setting">
          </label>
          <label class="lv-brief__field">Project overview
            <textarea name="overview" rows="5" maxlength="5000" placeholder="What should the figure explain? Include your audience, target journal or any materials you already have." required></textarea>
          </label>
          <label class="lv-brief__field">
            <span>Attachments <span class="lv-brief__optional">(optional)</span></span>
            <input type="file" name="files" multiple aria-describedby="lv-brief-files">
            <span id="lv-brief-files" class="lv-brief__optional">Up to 3 files, 3 MB each and 4 MB in total. Please omit personal medical data.</span>
          </label>
          <button type="button" class="lv-brief__back" data-clear hidden>Remove attachments</button>
        </form>
        <dl class="lv-brief__review" hidden></dl>
      </div>
      <footer class="lv-brief__footer">
        <button class="lv-brief__back" type="button" data-edit hidden>${edit} Edit brief</button>
        <button class="lv-brief__primary" form="lv-brief-editor" type="submit" data-review>Review brief ${arrow}</button>
        <button class="lv-brief__primary" type="button" data-send hidden>Send enquiry ${arrow}</button>
        <button class="lv-brief__primary" type="button" data-done hidden>Done</button>
        <span class="lv-brief__status" role="status"></span>
      </footer>
    </div>`;
  const find = selector => sheet.querySelector(selector);
  const form = find("form");
  const fields = form.elements;
  const review = find("dl");
  const reference = find("[data-reference]");
  const refBlock = find(".lv-brief__reference");
  const status = find('[role="status"]');
  const scroller = find(".lv-brief__scroll");
  const title = find("h2");
  let previousFocus;
  let previousOverflow;
  const send = find("[data-send]");
  const editButton = find("[data-edit]");
  const done = find("[data-done]");
  const clearFiles = find("[data-clear]");
  const close = find("[data-close]");
  const help = find("#lv-brief-help");
  const intro = help.textContent;
  const nameField = fields.namedItem("name");
  const uploads = fields.namedItem("files");
  let draft = null;
  let sending = false;

  function display(mode) {
    const reviewing = mode === "review";
    const sent = mode === "sent";
    form.hidden = find("[data-review]").hidden = reviewing || sent;
    review.hidden = editButton.hidden = send.hidden = !reviewing;
    done.hidden = !sent;
    find("[data-heading]").textContent = sent ? "Enquiry sent" : reviewing ? "Your brief" : "Start a project";
    help.textContent = sent ? "Thanks for getting in touch. We’ll review your brief and reply by email."
      : reviewing ? "Check the details and attachments below. Select Send enquiry to email the studio at contact@latticevisual.com."
      : intro;
    if (!reviewing) {
      draft = null;
      review.replaceChildren();
    }
    status.textContent = "";
    scroller.scrollTop = 0;
    if (sheet.open) title.focus({ preventScroll: true });
  }

  function updateReference(text) {
    reference.textContent = text;
    refBlock.hidden = !text;
  }

  function checkFiles() {
    const files = [...uploads.files];
    clearFiles.hidden = !files.length;
    const mb = 1024 * 1024;
    const message = files.length > 3 ? "Please attach up to three files."
      : files.some(file => !file.size) ? "Please remove empty files."
      : files.some(file => file.size > 3 * mb) ? "Each file must be 3 MB or smaller."
      : files.reduce((sum, file) => sum + file.size, 0) > 4 * mb ? "Combined file size must be 4 MB or smaller." : "";
    uploads.setCustomValidity(message);
    return !message;
  }

  uploads.addEventListener("change", () => { if (!checkFiles()) uploads.reportValidity(); });
  clearFiles.addEventListener("click", () => { uploads.value = ""; checkFiles(); uploads.focus(); });
  for (const input of [nameField, fields.email, fields.overview]) {
    input.addEventListener("input", () => input.setCustomValidity(""));
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (sending || form.hidden) return;
    const overview = fields.overview.value.trim();
    const name = nameField.value.trim();
    const email = fields.email.value.trim();
    nameField.setCustomValidity(name ? "" : "Please enter your name.");
    fields.email.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "" : "Please enter a valid email address.");
    fields.overview.setCustomValidity(overview ? "" : "Please add a short project overview.");
    checkFiles();
    if (!form.reportValidity()) return;

    const ref = reference.textContent;
    const deadline = fields.deadline.value;
    const audience = fields.target.value.trim();
    const channel = fields.channel.value.trim();
    const type = fields.projectType.value;
    const attachments = [...uploads.files];
    const rows = [
      ["Name", name], ["Email", email], ["Project type", type], ["Reference", ref],
      ["Deadline", deadline], ["Audience or target journal", audience], ["Where it will be used", channel],
      ["Project overview", overview], ["Attachments", attachments.map(file => file.name).join("\n")]
    ];
    review.replaceChildren();
    for (const [label, value] of rows) {
      if (!value) continue;
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = label;
      detail.textContent = value;
      review.append(term, detail);
    }
    // Capture exactly the reviewed fields. Keep the draft in this dialog only.
    draft = new FormData();
    draft.set("name", name);
    draft.set("email", email);
    draft.set("projectType", type);
    draft.set("website", fields.website.value);
    draft.set("target", [audience, deadline && "Deadline " + deadline].filter(Boolean).join(" · "));
    draft.set("channel", channel);
    draft.set("message", ref ? "Reference: " + ref + "\n\n" + overview : overview);
    for (const file of attachments) draft.append("files", file, file.name);
    display("review");
  });

  editButton.onclick = () => display("edit");
  find("[data-remove]").onclick = () => {
    updateReference("");
    nameField.focus();
  };
  send.onclick = async () => {
    if (sending || !draft || send.hidden) return;
    sending = send.disabled = editButton.disabled = close.disabled = true;
    status.textContent = "Sending your enquiry…";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch("/api/contact", {
        method: "POST", body: draft, mode: "same-origin", redirect: "error", signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || result?.ok !== true) {
        status.textContent = result?.error || "We couldn’t send the enquiry. Please email contact@latticevisual.com.";
        return;
      }
      form.reset();
      checkFiles();
      updateReference("");
      display("sent");
    } catch {
      status.textContent = "We couldn’t confirm delivery. Your details are still here. Please check with contact@latticevisual.com.";
    } finally {
      clearTimeout(timer);
      sending = send.disabled = editButton.disabled = close.disabled = false;
    }
  };
  done.onclick = close.onclick = () => { if (!sending) sheet.close(); };
  sheet.addEventListener("cancel", event => { if (sending) event.preventDefault(); });
  sheet.addEventListener("click", event => {
    if (event.target === sheet && !sending) sheet.close();
  });
  sheet.addEventListener("close", () => {
    if (sheet.open) return;
    display("edit");
    document.documentElement.style.overflow = previousOverflow;
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  });

  window.startBrief = (referenceTitle = "") => {
    if (sheet.open || sending) return;
    if (!sheet.isConnected) document.body.appendChild(sheet);
    const text = typeof referenceTitle === "string" ? referenceTitle.trim().slice(0, 200) : "";
    updateReference(text);
    if (text) {
      const type = projectTypes.find(name => name.toLowerCase() === text.toLowerCase());
      const item = window.SCI_WORKS?.find(item => item.title === text);
      const formats = {
        "Graphical Abstracts": "Graphical abstract", "Mechanism Diagrams": "Mechanism diagram",
        "Figures": "Scientific illustration", "Multi-panel figures": "Multi-panel figure",
        "Posters": "Research poster", "Slides": "Presentation design", "Data Visualization": "Data visualization"
      };
      if (type) fields.projectType.value = type;
      else if (item) fields.projectType.value = window.SCI_MATERIALS?.includes(item)
        ? "Materials visualisation" : formats[item.category] || "Other";
    }
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    fields.deadline.min = today.toISOString().slice(0, 10);
    display("edit");
    previousFocus = document.activeElement;
    previousOverflow = document.documentElement.style.overflow;
    sheet.showModal();
    document.documentElement.style.overflow = "hidden";
    title.focus({ preventScroll: true });
  };

  // Preserve the existing links from the portfolio, applications and resource pages.
  const applications = new Map([
    ["health-education", ["Health communication", "Health education handout, presentation or social content"]],
    ["plant-biology-lesson", ["Education & learning materials", "Classroom slides, worksheets or online course"]],
    ["environmental-technology", ["Product & technology communication", "Product website, project report or partner presentation"]]
  ]);
  function openLinkedBrief() {
    if (sheet.open) return;
    const params = new URLSearchParams(location.search);
    const app = window.SCI_LIBRARY?.applications?.find(item => item.id === params.get("application"));
    const resource = window.SCI_LIBRARY?.resources?.find(item => item.id === params.get("resource"));
    const work = params.get("work")?.trim().slice(0, 150);
    const ref = app?.shortTitle || resource?.title || work;
    if (!ref && location.hash !== "#contact") return;
    window.startBrief(ref || "");
    if (app && applications.has(app.id)) {
      const [type, channel] = applications.get(app.id);
      if (![...fields.projectType.options].some(opt => opt.value === type)) fields.projectType.add(new Option(type, type));
      fields.projectType.value = type;
      fields.channel.value = channel;
    } else if (work && !resource && projectTypes.includes(params.get("service"))) {
      fields.projectType.value = params.get("service");
    }
  }
  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", openLinkedBrief, { once: true });
  else openLinkedBrief();
  window.addEventListener("hashchange", () => { if (location.hash === "#contact") openLinkedBrief(); });
})();
