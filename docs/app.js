"use strict";

const { topics, works } = globalThis.library;
const icons = {
  book: '<path d="M12 6v15m0-15c-3-2-6-2-10-1v14c4-1 7-1 10 2 3-3 6-3 10-2V5c-4-1-7-1-10 1Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  activity: '<path d="M2 12h4l3-7 5 14 3-7h5"/>',
  chart: '<path d="M3 3v18h18M8 16v-4m5 4V7m5 9v-6"/>',
  cycle: '<path d="M20 7a8 8 0 0 0-14-2L3 8m0-5v5h5m-4 9a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 14h8m-8 3h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
};
const kinds = {
  paper: ["研究论文", "blue"],
  survey: ["综述", "violet"],
  report: ["技术报告", "green"],
};
const sources = {
  external: "公开链接",
  folder: "桌面「论文」",
  agent: "Codex · Agent RSI",
  rl: "Codex · RL 后训练",
  arxiv: "arXiv · 作者原稿",
};
const workById = new Map(works.map((work) => [work.id, work]));
const storageKey = "robot-research-library-reading-list";
const state = { view: "all", kind: "all", query: "", sort: "curated", saved: readSaved() };
const search = document.querySelector("#search");
const list = document.querySelector("#works");
const brief = document.querySelector("#topic-brief");
const detail = document.querySelector("#detail");
let detailTrigger;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function icon(element, name) {
  element.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + "</svg>";
}

function readSaved() {
  try {
    const savedIds = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(savedIds)) return new Set(savedIds.filter((id) => workById.has(id)));
  } catch {
    // Reading list stays available for this tab when storage is unavailable.
  }
  return new Set();
}

function toggleSaved(id, button) {
  if (state.saved.has(id)) state.saved.delete(id);
  else state.saved.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...state.saved]));
  } catch {
    // Keep the in-memory reading list usable.
  }
  updateSaveButton(button, id);
  document.querySelector("#nav-saved").textContent = state.saved.size;
  if (state.view === "saved") {
    renderList();
    (list.querySelector(".work-title") || document.querySelector("#reset")).focus();
  }
}

function updateSaveButton(button, id) {
  const saved = state.saved.has(id);
  const action = saved ? "移出阅读清单" : "加入阅读清单";
  button.setAttribute("aria-pressed", String(saved));
  button.setAttribute("aria-label", action + "：" + workById.get(id).title);
  button.title = action;
}

function translationCount(work) {
  return work.files.filter(isTranslation).length;
}

function isTranslation([, label]) {
  return label === "中文译本" || label === "英中对照";
}

function counts(workList) {
  return workList.reduce((total, work) => total + work.files.length, 0);
}

function init() {
  document.querySelectorAll("[data-icon]").forEach((element) => icon(element, element.dataset.icon));
  document.querySelector("#nav-total").textContent = works.length;
  document.querySelector("#nav-saved").textContent = state.saved.size;
  const stats = document.querySelector("#stats");
  const translations = works.reduce((total, work) => total + translationCount(work), 0);
  const metrics = [[works.length, "篇文献"], [topics.length, "个方向"], [readings.length, "篇精读"]];
  if (!translations) document.querySelector('[data-kind="translation"]').hidden = true;
  for (const [value, label] of metrics) {
    const stat = node("span", "stat");
    stat.append(node("strong", "", value), document.createTextNode(label));
    stats.append(stat);
  }

  const sideTopics = document.querySelector("#side-topics");
  const cards = document.querySelector("#topic-grid");
  for (const topic of topics) {
    const count = works.filter((work) => work.topics.includes(topic.id)).length;
    const nav = node("button", "nav-item");
    nav.type = "button";
    nav.dataset.view = topic.id;
    nav.dataset.color = topic.color;
    nav.append(node("span", "topic-dot"), document.createTextNode(topic.name), node("span", "nav-count", count));
    sideTopics.append(nav);
    const card = node("button", "topic-card");
    card.type = "button";
    card.dataset.view = topic.id;
    card.dataset.color = topic.color;
    const top = node("span", "topic-card-top");
    const glyph = node("span", "topic-icon");
    icon(glyph, topic.icon);
    top.append(glyph, node("span", "topic-count", count + " 项"));
    card.append(top, node("strong", "", topic.name), node("small", "", topic.hint));
    cards.append(card);
  }

  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => selectView(button.dataset.view)));
  document.querySelectorAll("[data-kind]").forEach((button) => button.addEventListener("click", () => {
    state.kind = button.dataset.kind;
    renderList();
  }));
  document.querySelector("#sort").addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderList();
  });
  search.addEventListener("input", () => {
    state.query = search.value;
    renderList();
  });
  document.querySelector("#search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    document.querySelector("#library").scrollIntoView({ block: "start" });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.altKey && !event.ctrlKey && !event.metaKey && !detail.open && document.querySelector("#reading").hidden &&
        !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      event.preventDefault();
      search.focus();
    }
  });
  document.querySelector("#reset").addEventListener("click", () => {
    state.query = "";
    search.value = "";
    selectView("all");
    list.querySelector(".work-title")?.focus();
  });
  detail.querySelector(".close").addEventListener("click", () => detail.close());
  detail.addEventListener("close", () => detailTrigger?.focus());
  renderView();
}

function selectView(view) {
  if (location.hash.startsWith("#read")) location.hash = "home";
  state.view = view;
  state.kind = "all";
  renderView();
}

function renderView() {
  const topic = topics.find(({ id }) => id === state.view);
  const label = topic?.name || (state.view === "saved" ? "阅读清单" : "文献库");
  document.querySelector("#breadcrumb").textContent = label;
  document.querySelector("#library-title").textContent = state.view === "all" ? "全部文献" : label;
  document.querySelectorAll("[data-view]").forEach((button) => {
    const active = button.dataset.view === state.view;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  brief.hidden = !topic;
  brief.replaceChildren();
  if (topic) {
    const picks = node("div", "picks");
    for (const id of topic.picks) {
      const work = workById.get(id);
      if (!work) continue;
      const button = node("button", "", work.title);
      button.addEventListener("click", () => openDetail(work, button));
      picks.append(button);
    }
    brief.append(node("strong", "", "方向摘要与推荐阅读"), node("p", "", topic.summary), picks);
  }
  renderList();
}

function matchesQuery(work, query) {
  const fields = [
    notesById.get(work.id)?.title || "", work.title, work.subtitle, work.creator, work.reference, work.summary, work.note,
    ...work.tags, ...work.topics.map((id) => topics.find((topic) => topic.id === id).name),
    ...work.files.flatMap(([filename, label, , source]) => [filename, label, sources[source]]),
    ...kinds[work.kind],
  ].join(" ").toLowerCase();
  return query.every((term) => fields.includes(term));
}

function renderList() {
  const query = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible = works.filter((work) => {
    const inView = state.view === "all" || (state.view === "saved" ? state.saved.has(work.id) : work.topics.includes(state.view));
    const inKind = state.kind === "all" || (state.kind === "translation" ? translationCount(work) : state.kind === work.kind);
    return inView && inKind && matchesQuery(work, query);
  });
  if (state.sort === "recent") visible.sort((a, b) => b.date.localeCompare(a.date));
  if (state.sort === "title") visible.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
  document.querySelectorAll("[data-kind]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.kind === state.kind)));
  list.replaceChildren(...visible.map(workRow));
  const files = state.kind === "translation" ? visible.reduce((total, work) => total + translationCount(work), 0) : counts(visible);
  document.querySelector("#results").textContent = visible.length + " 项文献 · " + files + " 个阅读入口";
  document.querySelector("#empty").hidden = visible.length > 0;
  document.querySelector("#empty-text").textContent = state.view === "saved" && !state.saved.size
    ? "点文献旁的书签，把它加入阅读清单。"
    : "可以更换关键词或调整文献类型。";
}

function fileLink(file, text = file[1]) {
  const link = node("a", "file-link", text);
  link.href = file[0].startsWith("https://") ? file[0] : "documents/" + file[0];
  if (file[1] !== "英中对照") {
    link.target = "_blank";
    link.rel = "noopener";
  }
  link.classList.toggle("translation", isTranslation(file));
  return link;
}

function badge(kind) {
  const [label, color] = kinds[kind];
  const element = node("span", "badge", label);
  element.dataset.color = color;
  return element;
}

function workRow(work) {
  const row = node("li", "work");
  const glyph = node("div", "file-icon");
  glyph.dataset.color = kinds[work.kind][1];
  icon(glyph, "file");
  const body = node("div", "work-body");
  const heading = node("div", "work-top");
  const button = node("button", "work-title", work.title);
  button.type = "button";
  button.addEventListener("click", () => openDetail(work, button));
  heading.append(button, badge(work.kind));
  if (notesById.has(work.id)) {
    const read = node("button", "note-link", "精读");
    read.onclick = () => { location.hash = "read/" + work.id; };
    heading.append(read);
  }
  const meta = node("div", "meta", [work.creator, work.reference, work.date].join(" · "));
  body.append(heading, meta, node("p", "work-summary", work.summary));

  const actions = node("div", "work-actions");
  const editions = state.kind === "translation" ? work.files.filter(isTranslation) : work.files;
  for (const file of editions) actions.append(fileLink(file));
  const save = node("button", "icon-button");
  save.type = "button";
  icon(save, "bookmark");
  updateSaveButton(save, work.id);
  save.addEventListener("click", () => toggleSaved(work.id, save));
  actions.append(save);
  row.append(glyph, body, actions);
  return row;
}

function openDetail(work, trigger) {
  detailTrigger = trigger;
  const container = document.querySelector("#detail-content");
  const title = node("h2", "", work.title);
  title.id = "detail-title";
  const chips = node("div", "chips");
  const labels = [...work.topics.map((id) => topics.find((topic) => topic.id === id).name), ...work.tags];
  chips.append(...labels.map((label) => node("span", "chip", label)));
  const editions = node("div", "editions");
  for (const file of work.files) {
    const [name, label, pages, source] = file;
    const meta = [name.endsWith(".pdf") ? "PDF" : "HTML", pages && pages + " 页", sources[source]].filter(Boolean).join(" · ");
    const edition = node("div", "edition");
    const description = node("div", "");
    description.append(node("strong", "", label), node("small", "", meta));
    const link = fileLink(file, "打开文件");
    link.setAttribute("aria-label", "打开" + work.title + "的" + label);
    edition.append(description, link);
    editions.append(edition);
  }
  container.replaceChildren(
    badge(work.kind), title, node("p", "subtitle", work.subtitle),
    node("div", "meta", [work.creator, work.reference, work.date].join(" · ")), chips,
    node("h3", "", "内容摘要"), node("p", "", work.summary),
    node("h3", "", "与项目的关联"), node("p", "", work.note),
    node("h3", "", "原文与相关文件"), editions,
  );
  detail.showModal();
}

init();
setupDesk();
