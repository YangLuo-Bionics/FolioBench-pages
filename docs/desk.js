const notesById = new Map(readings.map(note => [note.id, note]));

function noteLink(note, label) {
  const link = node("a", "note-link", label);
  link.href = "#read/" + note.id;
  return link;
}

function renderReading() {
  const panel = document.querySelector("#reading");
  const note = notesById.get(location.hash.split("/")[1]);
  const overview = location.hash === "#read";
  const reading = overview || (location.hash.startsWith("#read/") && note);
  panel.hidden = !reading;
  document.querySelector(".page").hidden = !!reading;
  document.querySelector("#search-form").hidden = !!reading;
  document.querySelector("#read-nav").classList.toggle("active", !!reading);
  if (!reading) {
    renderView();
    return;
  }
  document.querySelectorAll("[data-view]").forEach(button => {
    button.classList.remove("active");
    button.setAttribute("aria-pressed", "false");
  });
  document.querySelector("#breadcrumb").textContent = "论文精读";
  panel.replaceChildren();
  const back = node("a", "back", overview ? "返回文献库" : "全部精读");
  back.href = overview ? "#home" : "#read";
  panel.append(back);
  if (overview) {
    panel.append(node("h1", "", "论文精读"));
    for (const entry of readings) {
      const card = noteLink(entry, "");
      card.append(node("small", "", workById.get(entry.id).title), node("h2", "", entry.title), node("p", "", entry.lead));
      panel.append(card);
    }
  } else {
    const paper = workById.get(note.id);
    panel.append(node("div", "kicker", paper.title + "   /   论文精读"), node("h1", "", note.title), node("p", "lead", note.lead));
    note.sections.forEach(([heading,...paragraphs], index) => {
      panel.append(node("h2", "", heading), ...paragraphs.map(text => node("p", "", text)));
      if (note.chart?.after === index) {
        const figure = node("figure", "");
        figure.append(node("figcaption", "", note.chart.label));
        for (const [label, value] of note.chart.rows) {
          const row = node("div", "measure");
          const bar = node("span", "");
          bar.style.width = value + "%";
          row.append(node("span", "", label), bar, node("strong", "", value + "%"));
          figure.append(row);
        }
        panel.append(figure);
      }
    });
    panel.append(node("p", "citation", note.citation), fileLink(paper.files[0]));
  }
  panel.querySelector("h1").tabIndex = -1;
  panel.querySelector("h1").focus({preventScroll:true});
}

function setupDesk() {
  const featured = readings[0];
  document.querySelector("#read-count").textContent = readings.length;
  document.querySelector("#spotlight").append(noteLink(featured, "本期精读   ·   " + workById.get(featured.id).title + "　" + featured.title));
  window.addEventListener("hashchange", () => {
    renderReading();
    window.scrollTo(0, 0);
  });
  renderReading();
}

const terrain = document.querySelector("#landscape");
terrain.innerHTML = '<circle cx="315" cy="82" r="55" fill="#ef995b"/>';
for (let i = 0; i < 47; i++) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const y = 147 + i * 3.3;
  path.setAttribute("d", `M0 ${y+60} Q90 ${y+50} 165 ${y-18} T310 ${y-15} Q360 ${y+5-i*2} 420 ${y-40-i*1.7} T550 ${y-65} V320 H0Z`);
  path.setAttribute("fill", "#123e37");
  path.setAttribute("stroke", i % 6 ? "#74b8a1" : "#e0e6bd");
  path.setAttribute("stroke-width", ".85");
  terrain.append(path);
}
