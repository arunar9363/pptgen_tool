const { themes, accentInk, slideLabels, audiences, slideCounts, listField, contentGroups, fitSlideText, slideTextStyles, slideWidth } = DeckKit;
const STORAGE_KEY = "code-ez-studio-v1";
const MAX_SLIDES = 30;
const MAX_BYTES = 5 * 1024 * 1024;

const exampleMarkdown = [
  "# Quarterly operating review",
  "",
  "Strategy, performance, and priorities for the next 90 days.",
  "",
  "## The quarter in brief",
  "- On-time delivery improved by 13 percentage points.",
  "- Four pilot teams adopted the new intake process.",
  "- Expansion depends on completing the staffing plan.",
  "",
  "## Delivery is trending up",
  "",
  "| Month | On-time delivery (%) |",
  "| --- | --- |",
  "| Jan | 72 |",
  "| Feb | 76 |",
  "| Mar | 79 |",
  "| Apr | 84 |",
  "| May | 85 |",
  "",
  "## One operating rhythm",
  "- Collect requests in a single intake queue.",
  "- Review capacity and deadlines every Monday.",
  "- Share delivery changes in the weekly update.",
  "",
  "## Next 90 days",
  "- Confirm staffing for the summer rollout.",
  "- Publish the pilot retrospective.",
  "- Review impact after the first expansion cycle.",
].join("\n");

const exampleDeck = {
  title: "Quarterly operating review",
  subtitle: "Strategy, performance, and priorities for the next 90 days.",
  slides: [
    { type: "title", title: "Quarterly operating review", subtitle: "Strategy, performance, and priorities for the next 90 days." },
    { type: "executive_summary", title: "The quarter in brief", bullets: [
      "On-time delivery improved by 13 percentage points.",
      "Four pilot teams adopted the new intake process.",
      "Expansion depends on completing the staffing plan.",
    ] },
    { type: "data_chart", title: "Delivery is trending up", categories: ["Jan", "Feb", "Mar", "Apr", "May"],
      series: [{ name: "On-time delivery (%)", values: [72, 76, 79, 84, 85] }],
      insight: "On-time delivery rose from 72% in January to 85% in May." },
    { type: "infographic_process", title: "One operating rhythm", steps: [
      { label: "Collect", description: "Collect requests in a single intake queue." },
      { label: "Review", description: "Review capacity and deadlines every Monday." },
      { label: "Share", description: "Share delivery changes in the weekly update." },
    ] },
    { type: "key_takeaways", title: "Next 90 days", bullets: [
      "Confirm staffing for the summer rollout.",
      "Publish the pilot retrospective.",
      "Review impact after the first expansion cycle.",
    ] },
  ],
};

function loadDraft() {
  const initial = {
    markdown: "", sourceName: "", deck: structuredClone(exampleDeck), theme: "editorial",
    audience: "general", count: 10, selected: 0, sourceVersion: 0, builtVersion: 0, example: true,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (typeof saved?.markdown !== "string" || !Array.isArray(saved.deck?.slides)
      || !saved.deck.slides.length || !saved.deck.slides.every((slide) => Object.hasOwn(slideLabels, slide?.type))) {
      return initial;
    }
    return {
      ...initial, ...saved,
      markdown: saved.example && saved.sourceVersion === 0 && saved.markdown === exampleMarkdown ? "" : saved.markdown,
      sourceName: typeof saved.sourceName === "string" ? saved.sourceName : "",
      theme: Object.hasOwn(themes, saved.theme) ? saved.theme : initial.theme,
      audience: Object.hasOwn(audiences, saved.audience) ? saved.audience : initial.audience,
      count: slideCounts.includes(saved.count) ? saved.count : initial.count,
      selected: Math.min(Math.max(0, Number(saved.selected) || 0), saved.deck.slides.length - 1),
    };
  } catch {
    return initial;
  }
}

const state = loadDraft();
const $ = (id) => document.getElementById(id);
const markdown = $("markdown");
const filmstrip = $("filmstrip");
let saveTimer;
let savingUnavailable = false;
let activeAction = "";
let downloadUrl;
let importRequest = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function fittedText(className, value, style) {
  const { text, fontSize, lineSpacing } = fitSlideText(value, style);
  const node = element("div", className, text);
  node.style.fontSize = (fontSize * 100 / (slideWidth * 72)) + "cqw";
  node.style.lineHeight = lineSpacing / fontSize;
  return node;
}

function number(value) {
  return String(value).padStart(2, "0");
}

function setTheme(node, theme) {
  node.style.setProperty("--paper", "#" + theme.paper);
  node.style.setProperty("--slide-ink", "#" + theme.ink);
  node.style.setProperty("--accent", "#" + theme.accent);
  node.style.setProperty("--accent-ink", "#" + accentInk);
  node.style.setProperty("--slide-muted", "#" + theme.muted);
  node.style.setProperty("--slide-font", '"' + theme.font + '"');
}

function tablePreview(item) {
  const wrap = element("div", "slide-table-wrap");
  const table = element("table", "slide-table");
  const head = table.createTHead().insertRow();
  for (const header of item.headers) head.append(element("th", "", header));
  const body = table.createTBody();
  for (const row of item.rows) {
    const cells = body.insertRow();
    item.headers.forEach((_, index) => cells.insertCell().textContent = row[index] || "");
  }
  wrap.append(table);
  if (item.insight) wrap.append(element("p", "slide-insight", item.insight));
  return wrap;
}

function chartPreview(item) {
  const wrap = element("div", "slide-plot-wrap");
  const plot = element("div", "slide-plot");
  const values = item.series.flatMap((series) => series.values);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const fraction = (value) => ((value - min) / range * 100) + "%";
  const baseline = element("div", "plot-baseline");
  baseline.style.setProperty("--zero", fraction(0));
  plot.append(baseline);
  const colors = ["var(--accent)", "var(--slide-muted)", "#758866", "#a05f4e"];
  item.categories.forEach((label, category) => {
    const group = element("div", "plot-group");
    item.series.forEach((series, index) => {
      const value = series.values[category] || 0;
      const track = element("div", "plot-track");
      const bar = element("div", "plot-bar");
      bar.style.setProperty("--bar-start", fraction(Math.min(value, 0)));
      bar.style.setProperty("--bar-size", Math.abs(value) / range * 100 + "%");
      bar.style.setProperty("--bar-color", colors[index]);
      bar.title = series.name + " · " + label + " · " + value;
      track.append(bar);
      group.append(track);
    });
    group.append(element("span", "plot-label", label));
    plot.append(group);
  });
  wrap.append(plot);
  if (item.insight) wrap.append(element("p", "slide-insight", item.insight));
  return wrap;
}

function slidePreview(item, index) {
  const cover = item.type === "title" || item.type === "section_intro";
  const paper = element("div", cover ? "slide-paper is-cover" : "slide-paper");
  setTheme(paper, themes[state.theme]);
  const document = element("div", "slide-document");
  if (cover) {
    const art = element("div", "cover-art");
    art.setAttribute("aria-hidden", "true");
    for (const width of [89, 75, 61, 47, 33, 19]) {
      const ring = element("span");
      ring.style.setProperty("--ring-size", width + "%");
      art.append(ring);
    }
    paper.append(art);
  }
  document.append(element("span", "slide-kicker", slideLabels[item.type]));
  const body = element("div", cover ? "cover-copy" : "slide-body");
  body.append(fittedText("slide-headline", item.title || "Untitled slide", cover ? slideTextStyles.coverTitle : slideTextStyles.heading));
  if (cover) {
    if (item.subtitle) body.append(fittedText("slide-subtitle", item.subtitle, slideTextStyles.coverSubtitle));
  } else {
    const content = element("div", "slide-content");
    if (item.type === "data_table") content.append(tablePreview(item));
    else if (item.type === "data_chart") content.append(chartPreview(item));
    else {
      for (const [heading, values] of contentGroups(item)) {
        const section = element("section");
        if (heading) section.append(element("h4", "", heading));
        if (values?.length) {
          const list = element("ul");
          for (const value of values) list.append(element("li", "", value));
          section.append(list);
        }
        content.append(section);
      }
    }
    body.append(content);
  }
  document.append(body, element("span", "slide-folio", number(index + 1) + " / " + number(state.deck.slides.length)));
  paper.append(document);
  return paper;
}

function markSaved() {
  const dirty = state.sourceVersion !== state.builtVersion;
  $("save-status").dataset.dirty = dirty;
  $("save-status").lastElementChild.textContent = dirty ? "Markdown has changes"
    : state.example ? "Example deck"
    : savingUnavailable ? "Changes in this tab" : "Saved on this device";
}

function saveDraft() {
  window.clearTimeout(saveTimer);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    savingUnavailable = false;
  } catch {
    savingUnavailable = true;
  }
  markSaved();
}

function changeDraft() {
  state.example = false;
  markSaved();
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(saveDraft, 220);
}

function showNotice(message, error = false) {
  $("notice").hidden = !message;
  $("notice").textContent = message;
  $("notice").dataset.error = error;
}

function setView(source) {
  $("slides-view").hidden = source;
  $("source-view").hidden = !source;
  $("add-slide").hidden = source;
  $("deck-export").hidden = source;
  setPressed($("slides-tab"), !source);
  setPressed($("source-tab"), source);
}

function setInspector(slide) {
  $("deck-settings").hidden = slide;
  $("slide-settings").hidden = !slide;
  setPressed($("deck-tab"), !slide);
  setPressed($("slide-tab"), slide);
  if (slide) drawSlideSettings();
}

function setPressed(button, pressed) {
  button.classList.toggle("active", pressed);
  button.setAttribute("aria-pressed", String(pressed));
}

function drawSlide(reveal) {
  const item = state.deck.slides[state.selected];
  $("canvas").replaceChildren(slidePreview(item, state.selected));
  $("slide-position").textContent = number(state.selected + 1) + " / " + number(state.deck.slides.length);
  $("slide-caption").textContent = slideLabels[item.type] + " · " + (item.title || "Untitled slide");
  $("prev-slide").disabled = state.selected === 0;
  $("next-slide").disabled = state.selected === state.deck.slides.length - 1;
  Array.from(filmstrip.children).forEach((button, index) => button.setAttribute("aria-current", String(index === state.selected)));
  if (reveal) {
    const active = filmstrip.children[state.selected];
    const frame = filmstrip.getBoundingClientRect();
    const tile = active.getBoundingClientRect();
    if (tile.left < frame.left || tile.right > frame.right) {
      filmstrip.scrollLeft += tile.left - frame.left - 14;
    }
  }
}

function selectSlide(index) {
  if (index < 0 || index >= state.deck.slides.length || index === state.selected) return;
  state.selected = index;
  drawSlide(true);
  if (!$("slide-settings").hidden) drawSlideSettings();
  saveDraft();
}

function drawDeck() {
  const items = state.deck.slides.map((item, index) => {
    const button = element("button", "film-item");
    button.type = "button";
    button.title = item.title || "Untitled slide";
    button.setAttribute("aria-label", "Slide " + (index + 1) + ": " + button.title);
    button.addEventListener("click", () => selectSlide(index));
    const thumb = element("div", "thumb");
    thumb.setAttribute("aria-hidden", "true");
    thumb.append(slidePreview(item, index));
    const label = element("div", "thumb-label");
    label.append(element("span", "", number(index + 1)), element("span", "", slideLabels[item.type]));
    button.append(thumb, label);
    return button;
  });
  filmstrip.replaceChildren(...items);
  $("deck-count").textContent = state.deck.slides.length;
  $("document-name").textContent = state.deck.title || "Untitled presentation";
  $("add-slide").disabled = state.deck.slides.length >= MAX_SLIDES;
  drawSlide(true);
}

function updateSlide(field, value) {
  const item = state.deck.slides[state.selected];
  item[field] = value;
  const button = filmstrip.children[state.selected];
  button.title = item.title || "Untitled slide";
  button.setAttribute("aria-label", "Slide " + (state.selected + 1) + ": " + button.title);
  button.firstElementChild.replaceChildren(slidePreview(item, state.selected));
  drawSlide(false);
  changeDraft();
}

function addField(parent, label, value, update, { multiline = false, max = 240, rows = 3 } = {}) {
  const group = element("div", "setting-group");
  const name = element("label", "", label);
  const field = element(multiline ? "textarea" : "input");
  field.id = "slide-field-" + parent.childElementCount;
  name.htmlFor = field.id;
  field.maxLength = max;
  if (multiline) field.rows = rows;
  field.value = value || "";
  field.addEventListener("input", () => update(field.value));
  group.append(name, field);
  parent.append(group);
}

function editLines(parent, label, entries, update, limit) {
  addField(parent, label, (entries || []).join("\n"), (value) => {
    const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
    update(lines.slice(0, limit));
  }, { multiline: true, max: 1440, rows: Math.min(limit, 4) });
}

function editColumns(fields, slide, columns) {
  for (const [side, heading, points] of columns) {
    addField(fields, side + " heading", slide[heading], (value) => updateSlide(heading, value));
    editLines(fields, side + " points · one per line", slide[points], (values) => {
      updateSlide(points, values.map((value) => value.slice(0, 240)));
    }, 4);
  }
}

function drawSlideSettings() {
  const slide = state.deck.slides[state.selected];
  const fields = $("slide-fields");
  fields.replaceChildren();
  $("edit-slide-label").textContent = number(state.selected + 1) + " · " + slideLabels[slide.type];
  $("move-left").disabled = state.selected === 0;
  $("move-right").disabled = state.selected === state.deck.slides.length - 1;
  $("delete-slide").disabled = state.deck.slides.length < 2;
  $("duplicate-slide").disabled = state.deck.slides.length >= MAX_SLIDES;
  addField(fields, "Title", slide.title, (value) => updateSlide("title", value), { max: 160 });
  if (["title", "section_intro"].includes(slide.type)) {
    addField(fields, "Subtitle", slide.subtitle, (value) => updateSlide("subtitle", value), { multiline: true });
  } else if (["data_chart", "data_table"].includes(slide.type)) {
    addField(fields, "Takeaway", slide.insight, (value) => updateSlide("insight", value), { multiline: true });
  } else if (slide.type === "content_two_col") {
    editColumns(fields, slide, [["Left", "left_heading", "left_bullets"], ["Right", "right_heading", "right_bullets"]]);
  } else if (slide.type === "infographic_comparison") {
    editColumns(fields, slide, [["Left", "left_label", "left_points"], ["Right", "right_label", "right_points"]]);
  } else if (slide.type === "infographic_process") {
    const steps = (slide.steps || []).map(({ label, description }) => description ? label + " | " + description : label);
    editLines(fields, "Steps · title | description", steps, (lines) => {
      updateSlide("steps", lines.map((line) => {
        const separator = line.indexOf("|");
        return separator === -1 ? { label: line.slice(0, 100), description: "" }
          : { label: line.slice(0, separator).trim().slice(0, 100), description: line.slice(separator + 1).trim().slice(0, 240) };
      }));
    }, 5);
  } else if (["agenda", "executive_summary", "content_bullets", "key_takeaways", "conclusion"].includes(slide.type)) {
    const field = listField(slide);
    if (slide.type === "conclusion") addField(fields, "Main message", slide.main_message, (value) => updateSlide("main_message", value));
    editLines(fields, "Points · one per line", slide[field], (values) => {
      updateSlide(field, values.map((value) => value.slice(0, 240)));
    }, 6);
  }
  addField(fields, "Speaker notes", slide.notes, (value) => updateSlide("notes", value), { multiline: true, max: 4000 });
}

function moveSlide(offset) {
  const destination = state.selected + offset;
  if (destination < 0 || destination >= state.deck.slides.length) return;
  const [slide] = state.deck.slides.splice(state.selected, 1);
  state.deck.slides.splice(destination, 0, slide);
  state.selected = destination;
  drawDeck();
  drawSlideSettings();
  changeDraft();
}

function insertSlide(slide) {
  if (state.deck.slides.length >= MAX_SLIDES) return;
  state.deck.slides.splice(state.selected + 1, 0, slide);
  state.selected += 1;
  setView(false);
  drawDeck();
  setInspector(true);
  changeDraft();
  $("slide-field-0").focus();
}

function drawOutline() {
  const list = $("outline-list");
  const nodes = [];
  let offset = 0;
  let fence = "";
  for (const [index, line] of state.markdown.split("\n").entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker && !fence) fence = marker;
    else if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = "";
    else if (!fence) {
      const heading = line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (heading && nodes.length < 80) {
        const start = offset;
        const link = element("button", "outline-link", heading[2]);
        link.type = "button";
        link.dataset.level = Math.min(heading[1].length, 3);
        link.addEventListener("click", () => {
          markdown.focus();
          markdown.setSelectionRange(start, start + line.length);
          markdown.scrollTop = index * parseFloat(getComputedStyle(markdown).lineHeight) - 20;
        });
        nodes.push(link);
      }
    }
    offset += line.length + 1;
  }
  list.replaceChildren(...(nodes.length ? nodes : [element("p", "", "Markdown headings appear here.")]));
  const words = state.markdown.trim().match(/\S+/g)?.length || 0;
  const wordCount = words.toLocaleString() + (words === 1 ? " word" : " words");
  $("source-meta").textContent = state.sourceName ? state.sourceName + " · " + wordCount : wordCount;
}

function setMarkdown(value, sourceName = state.sourceName) {
  if (state.markdown === value && state.sourceName === sourceName) return;
  state.markdown = value;
  state.sourceName = sourceName;
  state.sourceVersion += 1;
  markdown.value = value;
  drawOutline();
  changeDraft();
  updateActionButtons();
}

function drawControls() {
  const themeOptions = Object.entries(themes).map(([key, theme]) => {
    const button = element("button", "theme-button");
    button.type = "button";
    button.setAttribute("aria-pressed", String(state.theme === key));
    const preview = element("span", "theme-preview");
    setTheme(preview, theme);
    button.append(preview, element("span", "theme-name", theme.label));
    button.addEventListener("click", () => {
      if (state.theme === key) return;
      state.theme = key;
      document.querySelectorAll(".theme-button").forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
      drawDeck();
      changeDraft();
    });
    return button;
  });
  $("theme-options").replaceChildren(...themeOptions);
  const lengths = slideCounts.map((count) => {
    const button = element("button", "", String(count));
    button.type = "button";
    button.setAttribute("aria-label", count + " slides");
    button.setAttribute("aria-pressed", String(state.count === count));
    button.addEventListener("click", () => {
      state.count = count;
      Array.from($("length-options").children).forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
      changeDraft();
    });
    return button;
  });
  $("length-options").replaceChildren(...lengths);
  $("audience").value = state.audience;
  $("deck-title").value = state.deck.title;
}

async function post(path, data) {
  const multipart = data instanceof FormData;
  const issue = await fetch(path, {
    method: "POST",
    headers: multipart ? {} : { "Content-Type": "application/json" },
    body: multipart ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(90_000),
  });
  if (issue.ok) return issue;
  const result = await issue.json().catch(() => null);
  throw new Error(result?.error || (issue.status === 413 ? "The Markdown exceeds the 5 MB request limit." : "The request failed. Try again."));
}

function updateActionButtons() {
  const building = activeAction === "build";
  $("build-button").disabled = Boolean(activeAction) || !state.markdown.trim();
  $("build-button").setAttribute("aria-busy", String(building));
  $("build-spinner").hidden = !building;
  $("build-label").textContent = building ? "Building PPT…" : "Build PPT";
  $("import-button").disabled = Boolean(activeAction);
  $("export-button").disabled = Boolean(activeAction);
}

async function downloadDeck(deck, theme, filename) {
  const response = await post("/api/export", { deck, theme });
  const blob = await response.blob();
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = URL.createObjectURL(blob);
  const name = (filename || deck.title || "Presentation").trim().replace(/[<>:"/\\|?*\x00-\x1f]/g, "-");
  const link = $("download-again");
  link.href = downloadUrl;
  link.download = (name || "Presentation") + ".pptx";
  $("build-result-text").textContent = link.download + " is ready · " + deck.slides.length + (deck.slides.length === 1 ? " slide" : " slides");
  $("build-result").hidden = false;
  link.click();
}

async function buildPPT() {
  if (activeAction || !state.markdown.trim()) return;
  const { sourceName, sourceVersion, theme } = state;
  const input = new FormData();
  input.append("mdFile", new Blob([state.markdown], { type: "text/markdown" }), sourceName || "Presentation.md");
  input.append("sourceName", sourceName);
  input.append("count", state.count);
  input.append("audience", state.audience);
  activeAction = "build";
  updateActionButtons();
  $("build-result").hidden = true;
  showNotice("Building slides from " + (sourceName || "your Markdown") + "…");

  try {
    const response = await post("/api/plan", input);
    const deck = await response.json();
    showNotice("Preparing your PowerPoint…");
    await downloadDeck(deck, theme, sourceName.replace(/\.(md|markdown|txt)$/i, ""));
    state.deck = deck;
    state.builtVersion = sourceVersion;
    state.selected = 0;
    $("deck-title").value = deck.title;
    if (sourceVersion === state.sourceVersion) setView(false);
    setInspector(false);
    drawDeck();
    changeDraft();
    showNotice("");
  } catch (error) {
    showNotice(error.message || "Could not build PowerPoint.", true);
  } finally {
    activeAction = "";
    updateActionButtons();
  }
}

async function exportDeck() {
  if (activeAction) return;
  const button = $("export-button");
  const original = button.innerHTML;
  activeAction = "export";
  updateActionButtons();
  button.textContent = "Exporting…";
  showNotice("");
  try {
    await downloadDeck(state.deck, state.theme);
  } catch (error) {
    showNotice(error.message || "Could not export PowerPoint.", true);
  } finally {
    button.innerHTML = original;
    activeAction = "";
    updateActionButtons();
  }
}

async function importFile(file) {
  if (!file || activeAction) return;
  const request = ++importRequest;
  if (!/\.(md|markdown|txt)$/i.test(file.name)) return showNotice("Choose a Markdown or plain-text file.", true);
  if (file.size > MAX_BYTES) return showNotice("Choose a file up to 5 MB.", true);
  let text;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let encoding = "utf-8";
    if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = "utf-16le";
    if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = "utf-16be";
    text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    if (request === importRequest) showNotice("Could not read this file. Save it as UTF-8 Markdown and try again.", true);
    return;
  }
  if (request !== importRequest || activeAction) return;
  if (!text.trim()) return showNotice("This Markdown file is empty.", true);
  setMarkdown(text, file.name);
  setView(true);
  $("build-result").hidden = true;
  showNotice(file.name + " is ready. Click Build PPT.");
}

$("import-button").addEventListener("click", () => $("file-input").click());
$("file-input").addEventListener("change", (event) => {
  importFile(event.target.files[0]);
  event.target.value = "";
});
const workspace = $("workspace");
workspace.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  workspace.classList.add("is-drop-target");
});
workspace.addEventListener("dragleave", (event) => {
  if (!workspace.contains(event.relatedTarget)) workspace.classList.remove("is-drop-target");
});
workspace.addEventListener("drop", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  workspace.classList.remove("is-drop-target");
  importFile(event.dataTransfer.files[0]);
});
$("slides-tab").addEventListener("click", () => setView(false));
$("source-tab").addEventListener("click", () => setView(true));
$("deck-tab").addEventListener("click", () => setInspector(false));
$("slide-tab").addEventListener("click", () => setInspector(true));
$("restore-example").addEventListener("click", () => {
  setMarkdown(exampleMarkdown, "");
  showNotice("");
});
markdown.addEventListener("input", () => setMarkdown(markdown.value));
markdown.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    buildPPT();
  }
});
$("audience").addEventListener("change", (event) => {
  state.audience = event.target.value;
  changeDraft();
});
$("deck-title").addEventListener("input", (event) => {
  state.deck.title = event.target.value;
  $("document-name").textContent = state.deck.title || "Untitled presentation";
  changeDraft();
});
$("prev-slide").addEventListener("click", () => selectSlide(state.selected - 1));
$("next-slide").addEventListener("click", () => selectSlide(state.selected + 1));
$("move-left").addEventListener("click", () => moveSlide(-1));
$("move-right").addEventListener("click", () => moveSlide(1));
$("add-slide").addEventListener("click", () => insertSlide({ type: "content_bullets", title: "Untitled slide", bullets: [] }));
$("duplicate-slide").addEventListener("click", () => insertSlide(structuredClone(state.deck.slides[state.selected])));
$("delete-slide").addEventListener("click", () => {
  if (state.deck.slides.length < 2) return;
  state.deck.slides.splice(state.selected, 1);
  state.selected = Math.min(state.selected, state.deck.slides.length - 1);
  drawDeck();
  drawSlideSettings();
  changeDraft();
});
$("build-button").addEventListener("click", buildPPT);
$("export-button").addEventListener("click", exportDeck);
window.addEventListener("pagehide", saveDraft);

markdown.value = state.markdown;
drawOutline();
drawControls();
drawDeck();
markSaved();
setView(state.example || state.sourceVersion !== state.builtVersion);
updateActionButtons();
