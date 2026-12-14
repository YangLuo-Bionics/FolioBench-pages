"use strict";

const splitDefaults = { columns: 50, "reader-nav": 210, "library-nav": 230 };

function preference(id) {
  try {
    const stored = localStorage.getItem("foliobench-layout-" + id);
    if (stored !== null && Number.isFinite(Number(stored))) return Number(stored);
  } catch {
    // Resizing remains available when browser storage is disabled.
  }
  return splitDefaults[id];
}

function savePreference(id, value) {
  try {
    localStorage.setItem("foliobench-layout-" + id, String(value));
  } catch {
    // The current page already uses the selected width.
  }
}

function installSplitter({ id, reference, placements, label, unit, bounds }) {
  let value = preference(id);
  let activePointer = null;
  const handles = placements.map(({ element, position }, index) => {
    const handle = document.createElement("div");
    handle.className = "width-handle width-handle-" + id;
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-label", label);
    handle.setAttribute("aria-orientation", "vertical");
    if (index === 0) handle.tabIndex = 0;
    element.insertAdjacentElement(position, handle);
    return handle;
  });

  function update(next) {
    const [min, max] = bounds(reference.getBoundingClientRect().width);
    value = Math.max(min, Math.min(max, Math.round(next)));
    reference.style.setProperty("--width-" + id, value + unit);
    for (const handle of handles) {
      handle.setAttribute("aria-valuemin", String(min));
      handle.setAttribute("aria-valuemax", String(max));
      handle.setAttribute("aria-valuenow", String(value));
      handle.setAttribute("aria-valuetext", value + (unit === "px" ? " 像素" : "%"));
    }
  }

  for (const handle of handles) {
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || activePointer !== null) return;
      event.preventDefault();
      activePointer = { id: event.pointerId, x: event.clientX, value };
      handle.setPointerCapture(event.pointerId);
      document.documentElement.classList.add("adjusting-width");
    });
    handle.addEventListener("pointermove", (event) => {
      if (event.pointerId !== activePointer?.id) return;
      const delta = event.clientX - activePointer.x;
      update(activePointer.value + (unit === "px" ? delta : delta * 100 / reference.clientWidth));
    });
    handle.addEventListener("lostpointercapture", () => {
      activePointer = null;
      document.documentElement.classList.remove("adjusting-width");
      savePreference(id, value);
    });
    handle.addEventListener("dblclick", () => {
      update(splitDefaults[id]);
      savePreference(id, value);
    });
    handle.addEventListener("keydown", (event) => {
      const step = unit === "px" ? 16 : 5;
      const next = {
        ArrowLeft: value - step,
        ArrowRight: value + step,
        Home: -Infinity,
        End: Infinity,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      update(next);
      savePreference(id, value);
    });
  }
  const resize = () => update(preference(id));
  resize();
  window.addEventListener("resize", resize);
}

const libraryLayout = document.querySelector(".layout");
if (libraryLayout) {
  installSplitter({
    id: "library-nav",
    reference: libraryLayout,
    placements: [{ element: libraryLayout.querySelector(".sidebar"), position: "afterend" }],
    label: "调整文献库侧栏宽度",
    unit: "px",
    bounds: (width) => [175, Math.max(175, Math.min(390, Math.floor(width * 0.36)))],
  });
}

const readerLayout = document.querySelector(".reader-layout");
if (readerLayout) {
  const main = readerLayout.querySelector(".reader-main");
  installSplitter({
    id: "reader-nav",
    reference: readerLayout,
    placements: [{ element: readerLayout.querySelector(".reader-toc"), position: "afterend" }],
    label: "调整章节侧栏宽度",
    unit: "px",
    bounds: (width) => [135, Math.max(135, Math.min(360, Math.floor(width * 0.29)))],
  });
  const rows = [...main.querySelectorAll(".language-labels, .pair")];
  installSplitter({
    id: "columns",
    reference: main,
    placements: rows.map((row) => ({ element: row.firstElementChild, position: "afterend" })),
    label: "调整英中对照栏宽",
    unit: "%",
    bounds: (width) => {
      const min = Math.min(45, Math.max(25, Math.ceil(21000 / Math.max(1, width))));
      return [min, 100 - min];
    },
  });
}
