"use strict";

const buttons = [...document.querySelectorAll(".reader-modes button")];
for (const button of buttons) {
  button.addEventListener("click", () => {
    const anchor = [...document.querySelectorAll(".pair")].find(
      (section) => section.getBoundingClientRect().bottom > 100,
    );
    const inArticle = window.scrollY > (document.querySelector(".reader-hero").offsetTop + 120);
    document.body.dataset.mode = button.dataset.mode;
    for (const option of buttons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    if (inArticle && anchor) anchor.scrollIntoView({ block: "start" });
  });
}

if (window.matchMedia("(max-width: 740px)").matches) {
  const toc = document.querySelector(".reader-toc details");
  toc.open = false;
  toc.addEventListener("click", (event) => {
    if (event.target.closest("a")) toc.open = false;
  });
}
