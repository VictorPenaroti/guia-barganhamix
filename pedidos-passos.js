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
  window.scrollTo({
    top: 0,
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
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
  label
    .querySelectorAll(".step-number, [aria-hidden=true]")
    .forEach((element) => element.remove());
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
  backToTop.hidden = position < Math.max(viewport * 0.75, 360);

  // Highlight the open topic when its panel is in the reading area.
  const readingLine = viewport * 0.66;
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
  if (readingFrame === undefined)
    readingFrame = requestAnimationFrame(updateReadingPosition);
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
if ("ResizeObserver" in window)
  new ResizeObserver(queueReadingUpdate).observe(tutorialMain);
window.addEventListener("hashchange", revealLinkedStep);
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]:not([target]):not([download])');
  if (!link?.hash) return;
  const target = document.getElementById(link.hash.slice(1));
  const step = target?.closest("details.step");
  if (step) step.open = true;
});
placeIndex();
let restored = false;
queueReadingUpdate();

const readingKey = "guia:leitura:" + location.pathname;
window.addEventListener("pagehide", () => {
  try {
    const opened = tutorialSteps
      .filter((s) => s.open)
      .map((s) => s.querySelector(".step-body").id);
    sessionStorage.setItem(
      readingKey,
      JSON.stringify({ opened, position: scrollY, hash: location.hash }),
    );
  } catch {}
});
if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  try {
    const saved = JSON.parse(sessionStorage.getItem(readingKey));
    if (saved?.hash === location.hash && Array.isArray(saved.opened)) {
      for (const step of tutorialSteps)
        step.open = saved.opened.includes(step.querySelector(".step-body").id);
      restored = true;
      const abort = new AbortController();
      const stop = () => abort.abort();
      for (const type of ["wheel","pointerdown","keydown","touchstart","hashchange"])
        window.addEventListener(type, stop, {signal:abort.signal, once:true});
      window.addEventListener("pageshow", () => {
        const restore = () => {
          if (!abort.signal.aborted && location.hash === saved.hash)
            window.scrollTo({ top: saved.position, behavior: "instant" });
        };
        requestAnimationFrame(restore);
        // O navegador ainda pode posicionar a âncora na primeira pintura.
        setTimeout(() => {restore();stop()},180);
      }, { once:true });
    }
  } catch {}
}

if(!restored) revealLinkedStep();
