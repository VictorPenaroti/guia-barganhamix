const stepSection = document.querySelector(".tutorial-steps");
const reference = document.querySelector(".tutorial-reference");
const tutorialSteps = [...stepSection.querySelectorAll("details.step")];
const index = document.createElement("nav");
index.className = "reference-card tutorial-index";
index.setAttribute("aria-labelledby", "tutorial-index-title");
const indexHeading = document.createElement("h2");
indexHeading.id = "tutorial-index-title";
indexHeading.textContent = "Etapas deste tutorial";
const indexList = document.createElement("ol");
index.append(indexHeading, indexList);

const progressBar = document.createElement("div");
progressBar.className = "tutorial-progress";
progressBar.setAttribute("aria-hidden", "true");
const progressFill = document.createElement("div");
progressBar.append(progressFill);
document.body.append(progressBar);

const backToTop = document.createElement("button");
backToTop.className = "tutorial-back-top";
backToTop.type = "button";
backToTop.setAttribute("aria-label", "Voltar ao início do tutorial");
backToTop.title = "Voltar ao início";
backToTop.hidden = true;
document.body.append(backToTop);

const tutorialMain = document.querySelector(".tutorial-main");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
backToTop.addEventListener("click", () => {
  tutorialMain.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "instant" : "smooth" });
});

const indexLinks = new Map();
let currentLink;
let readingFrame;
for (const step of tutorialSteps) {
  const summary = step.querySelector(":scope > summary");
  const body = step.querySelector(":scope > .step-body");
  let close = body.querySelector("[data-collapse-step]");
  if (!close) {
    const footer = document.createElement("div");
    footer.className = "tutorial-step-end";
    close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Recolher etapa");
    close.setAttribute("data-collapse-step", "");
    footer.append(close);
    body.append(footer);
  }
  close.hidden = false;
  close.addEventListener("click", () => {
    step.open = false;
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ block: "nearest" });
  });

  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = "#" + body.id;
  const label = summary.cloneNode(true);
  label.querySelectorAll(".step-number, [aria-hidden=true]").forEach((element) => element.remove());
  link.textContent = label.textContent.trim();
  item.append(link);
  indexList.append(item);
  indexLinks.set(step, link);
  step.addEventListener("toggle", queueReadingUpdate);
}

function updateReadingPosition() {
  readingFrame = undefined;
  const viewport = document.documentElement.clientHeight;
  const scrollLimit = document.documentElement.scrollHeight - viewport;
  const position = Math.max(0, window.scrollY);
  const fraction = scrollLimit > 0 ? Math.min(1, position / scrollLimit) : 0;
  progressFill.style.transform = "scaleX(" + fraction + ")";
  backToTop.hidden = position < Math.max(viewport * .75, 360);

  // Highlight the open topic when its panel is in the reading area.
  const readingLine = viewport * .66;
  let activeLink;
  for (const [step, link] of indexLinks) {
    if (!step.open) continue;
    const bounds = step.getBoundingClientRect();
    if (bounds.top <= readingLine && bounds.bottom > 12) activeLink = link;
  }
  if (activeLink !== currentLink) {
    currentLink?.removeAttribute("aria-current");
    activeLink?.setAttribute("aria-current", "location");
    currentLink = activeLink;
  }
}

function queueReadingUpdate() {
  if (readingFrame === undefined) readingFrame = requestAnimationFrame(updateReadingPosition);
}

function revealLinkedStep() {
  const target = document.getElementById(location.hash.slice(1));
  const step = target?.closest("details.step");
  if (step && !step.open) {
    step.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  }
}

const desktopIndex = window.matchMedia("(min-width: 57rem)");
function placeIndex() {
  if (!reference) return;
  if (desktopIndex.matches) reference.prepend(index);
  else stepSection.before(index);
}

desktopIndex.addEventListener("change", placeIndex);
window.addEventListener("scroll", queueReadingUpdate, { passive: true });
window.addEventListener("resize", queueReadingUpdate, { passive: true });
if ("ResizeObserver" in window) new ResizeObserver(queueReadingUpdate).observe(tutorialMain);
window.addEventListener("hashchange", revealLinkedStep);
index.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  const target = document.getElementById(link.hash.slice(1));
  if (target) target.closest("details.step").open = true;
});
placeIndex();
revealLinkedStep();
queueReadingUpdate();

const storedFavoritesKey = "barganhamix:favorites";
function readStoredFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(storedFavoritesKey) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Favorites saved through the old picker can be deselected on their original tab.
for (const step of tutorialSteps) {
  const body = step.querySelector(".step-body[id]");
  if (!body) continue;
  const href = "pedidos.html#" + body.id;
  if (!readStoredFavorites().includes(href)) continue;
  const summary = step.querySelector("summary");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tutorial-favorite";
  button.textContent = "★";
  button.setAttribute("aria-label", "Remover dos favoritos: " + summary.textContent.trim());
  button.addEventListener("click", () => {
    try {
      localStorage.setItem(storedFavoritesKey, JSON.stringify(readStoredFavorites().filter((saved) => saved !== href)));
      summary.focus();
      button.remove();
      step.classList.remove("has-tutorial-favorite");
    } catch {
      button.setAttribute("aria-label", "Não foi possível remover o favorito. Tente novamente.");
    }
  });
  step.classList.add("has-tutorial-favorite");
  const row = document.createElement("div");
  row.className = "tutorial-favorite-row";
  step.before(row);
  row.append(step, button);
}
