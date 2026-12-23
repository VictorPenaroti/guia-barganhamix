const search = document.querySelector("#busca");
const stages = [
  ...document.querySelectorAll(".routine-stage:not([data-paused])"),
];
const availableStageNames = new Set(
  stages.map((stage) =>
    stage.querySelector(".routine-stage-title").textContent.trim(),
  ),
);
const directory = document.querySelector("#rotina");
const preparation = document.querySelector("#preparacao");
const results = document.querySelector("#resultados");
const clear = document.querySelector("#limpar-busca");
const state = document.querySelector("#estado-busca");
const hoursBoard = document.querySelector(".hours-board");
const main = document.querySelector(".routine-main");
const hoursMarker = document.querySelector(".hours-marker");
const hoursDetail = document.querySelector("#detalhes-horarios");
const hoursSummary = document.querySelector("#resumo-horarios");
const hoursToggle = document.querySelector("#alternar-horarios");
const narrowScreen = window.matchMedia("(max-width: 42rem)");
const storageKey = "barganhamix-consulta";
let hoursAreStuck = false;
let hoursPreference = null;

function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const procedures = [...document.querySelectorAll("[data-procedure]")].map(
  (element) => {
    const stage =
      element.dataset.stage ||
      element
        .closest(".routine-stage")
        .querySelector(".routine-stage-title")
        .textContent.trim();
    const title = normalize(
      element.querySelector(".procedure-name").textContent,
    );
    return {
      element,
      stage,
      available:
        element.hasAttribute("data-approved") ||
        (!element.closest("[data-paused]") && availableStageNames.has(stage)),
      title,
      pending: element.classList.contains("procedure-draft"),
      searchOnly: element.hasAttribute("data-search-only"),
      words: normalize(
        [element.textContent, stage, element.dataset.keywords].join(" "),
      ).split(" "),
    };
  },
);

function renderResults(matches, query, scores) {
  const sorted = [...matches].sort((first, second) => {
    return (
      scores.get(second) -
        scores.get(first) +
        5 * (Number(!first.available) - Number(!second.available)) ||
      Number(first.pending) - Number(second.pending)
    );
  });

  results.replaceChildren(
    ...sorted.map((item) => {
      const row = item.element.cloneNode(true);
      const meta = row.querySelector(".procedure-meta");
      row.removeAttribute("data-procedure");
      row.hidden = false;

      if (!item.available || item.pending) {
        row.className = "procedure procedure-draft";
        const title = document.createElement("span");
        title.textContent =
          item.element.querySelector(".procedure-name").textContent;
        const badge = document.createElement("span");
        badge.className = "review-tag";
        badge.textContent = item.pending ? "Em preparação" : "Em revisão";
        row.replaceChildren(title, badge);
        return row;
      }
      {
        const context = document.createElement("span");
        context.className = "procedure-context";
        context.textContent = item.stage;
        meta.prepend(context);
      }
      return row;
    }),
  );
}

function filterProcedures() {
  const query = normalize(search.value);
  const scores = new Map();
  const warehouse = document.querySelector("#local")?.value || "";
  const platform = document.querySelector("#canal")?.value || "";
  const searching = Boolean(query || warehouse || platform);
  const matches = procedures.filter((item) => {
    item.element.hidden = !item.available || item.searchOnly;
    if (
      warehouse &&
      !item.element.dataset.warehouse?.split(" ").includes(warehouse)
    )
      return false;
    const href = item.element.querySelector("a")?.getAttribute("href");
    const info = window.catalogo?.[href];
    const body =
      item.words.join(" ") +
      " " +
      (info?.terms || "") +
      " " +
      item.element.dataset.warehouse;
    if (
      platform &&
      !normalize(body + " " + item.title).includes(normalize(platform))
    )
      return false;
    const score =
      window.guiaBusca?.score(query, item.title, body) ??
      Number(normalize(body).includes(query));
    if (!score) return false;
    scores.set(item, score);
    return searching || !item.searchOnly;
  });

  for (const stage of stages) {
    stage.hidden = !stage.querySelector("[data-procedure]:not([hidden])");
    if (stage.hidden) stage.open = false;
  }

  const pendingCount = preparation.querySelectorAll(
    "[data-procedure]:not([hidden])",
  ).length;
  directory.hidden = searching;
  hoursBoard.hidden = searching;
  document.querySelector(".routine-favorites").hidden = searching;
  preparation.hidden = searching || !pendingCount;
  clear.hidden = !searching && !search.value;

  results.hidden = !searching || !matches.length;
  if (searching) {
    renderResults(matches, query, scores);
    for (const title of results.querySelectorAll(".procedure-name")) {
      const t = title.textContent;
      const term = query
        .split(" ")
        .find((x) => x.length >= 3 && normalize(t).includes(x));
      if (!term) continue;
      const i = normalize(t).indexOf(term);
      const mark = document.createElement("mark");
      mark.textContent = t.slice(i, i + term.length);
      title.replaceChildren(t.slice(0, i), mark, t.slice(i + term.length));
    }
  } else results.replaceChildren();

  if (!matches.length) {
    state.textContent = "Nenhum procedimento encontrado. Tente outro termo.";
  } else if (searching) {
    state.textContent =
      matches.length === 1 ? "1 resultado" : matches.length + " resultados";
  } else {
    state.textContent = "";
  }
}

function setHoursExpanded(expanded) {
  hoursDetail.hidden = false;
  hoursSummary.hidden = true;
  hoursBoard.classList.remove("is-collapsed");
  const fullHeight = hoursBoard.offsetHeight;

  hoursDetail.hidden = !expanded;
  hoursSummary.hidden = expanded;
  hoursBoard.classList.toggle("is-collapsed", !expanded);
  // Reserve the lost height at the bottom so the list stays against the compact board.
  const reservedHeight =
    !expanded && hoursAreStuck ? fullHeight - hoursBoard.offsetHeight : 0;
  main.style.setProperty("--hours-reserve", Math.max(0, reservedHeight) + "px");
  hoursToggle.setAttribute("aria-expanded", expanded);
  hoursToggle.textContent = expanded ? "Recolher" : "Ver horários";
}

function adaptHours() {
  hoursToggle.hidden = !narrowScreen.matches;
  const keepFocusedLinkVisible = hoursDetail.contains(document.activeElement);
  const expandOnMobile = hoursPreference ?? !hoursAreStuck;
  setHoursExpanded(
    !narrowScreen.matches || expandOnMobile || keepFocusedLinkVisible,
  );
}

hoursToggle.addEventListener("click", () => {
  hoursPreference = hoursDetail.hidden;
  adaptHours();
});
narrowScreen.addEventListener("change", adaptHours);
window.addEventListener(
  "scroll",
  () => {
    if (window.scrollY === 0 && (hoursPreference !== null || hoursAreStuck)) {
      hoursPreference = null;
      hoursAreStuck = false;
      adaptHours();
    }
  },
  { passive: true },
);
if ("IntersectionObserver" in window) {
  const hoursObserver = new IntersectionObserver(([entry]) => {
    const stuck = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
    if (stuck !== hoursAreStuck) {
      hoursAreStuck = stuck;
      adaptHours();
    }
  });
  hoursObserver.observe(hoursMarker);
}
adaptHours();

function restoreConsultation() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    search.value = typeof saved.query === "string" ? saved.query : "";
    const stage = stages.find((item) => item.id === saved.stage);
    if (stage) stage.open = true;
  } catch {
    // Controls still work when session storage is unavailable.
  }
}

window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        query: search.value,
        stage: stages.find((stage) => stage.open)?.id,
      }),
    );
  } catch {
    // The guide can be consulted without persistence.
  }
});

function clearSearch() {
  document
    .querySelectorAll(".filters select")
    .forEach((s) => (s.selectedIndex = 0));
  search.value = "";
  filterProcedures();
  search.focus();
}

search.addEventListener("input", filterProcedures);
search.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && search.value) {
    event.preventDefault();
    clearSearch();
  }
});
clear.addEventListener("click", clearSearch);
restoreConsultation();
document.querySelector(".routine-tools").hidden = false;

document
  .querySelectorAll(".filters select")
  .forEach((el) => el.addEventListener("change", filterProcedures));
filterProcedures();
