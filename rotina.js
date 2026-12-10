const search = document.querySelector("#busca");
const stages = [...document.querySelectorAll(".routine-stage")];
const directory = document.querySelector("#rotina");
const preparation = document.querySelector("#preparacao");
const results = document.querySelector("#resultados");
const warehouses = [...document.querySelectorAll('[name="galpao"]')];
const clear = document.querySelector("#limpar-busca");
const resetWarehouse = document.querySelector("#mostrar-todos");
const state = document.querySelector("#estado-busca");
const hoursTitle = document.querySelector("#horarios-topo");
const spHours = document.querySelector('[data-hours="sp"]');
const jacareiHours = document.querySelector('[data-hours="jacarei"]');
const hoursBoard = document.querySelector(".hours-board");
const main = document.querySelector(".routine-main");
const hoursMarker = document.querySelector(".hours-marker");
const hoursDetail = document.querySelector("#detalhes-horarios");
const hoursSummary = document.querySelector("#resumo-horarios");
const hoursToggle = document.querySelector("#alternar-horarios");
const warehouseNote = document.querySelector("#escopo-galpao");
const narrowScreen = window.matchMedia("(max-width: 42rem)");
const storageKey = "barganhamix-consulta";
let hoursAreStuck = false;
let hoursPreference = null;

function normalize(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const procedures = [...document.querySelectorAll("[data-procedure]")].map((element) => {
  const stage = element.dataset.stage ||
    element.closest(".routine-stage").querySelector(".routine-stage-title").textContent.trim();
  const title = normalize(element.querySelector(".procedure-name").textContent);
  return {
    element,
    stage,
    title,
    pending: element.classList.contains("procedure-draft"),
    searchOnly: element.hasAttribute("data-search-only"),
    warehouses: element.dataset.warehouse.split(" "),
    words: normalize([element.textContent, stage, element.dataset.keywords].join(" ")).split(" "),
  };
});

function renderResults(matches, query) {
  const sorted = [...matches].sort((first, second) => {
    return Number(first.pending) - Number(second.pending) ||
      Number(second.title.includes(query)) - Number(first.title.includes(query));
  });

  results.replaceChildren(...sorted.map((item) => {
    const row = item.element.cloneNode(true);
    const meta = row.querySelector(".procedure-meta");
    row.removeAttribute("data-procedure");
    row.hidden = false;

    if (item.pending) {
      const status = document.createElement("span");
      status.className = "procedure-pending";
      status.textContent = "Em preparação";
      meta.append(status);
    } else {
      const context = document.createElement("span");
      context.className = "procedure-context";
      context.textContent = item.stage;
      meta.prepend(context);
    }
    return row;
  }));
}

function filterProcedures() {
  const location = warehouses.find((option) => option.checked).value;
  const query = normalize(search.value);
  const terms = query ? query.split(" ") : [];
  const searching = Boolean(query);
  const matches = procedures.filter((item) => {
    const belongsToWarehouse = !location || item.warehouses.includes(location);
    item.element.hidden = item.searchOnly || !belongsToWarehouse;
    return belongsToWarehouse && (searching || !item.searchOnly) &&
      terms.every((term) => item.words.some((word) => word.startsWith(term)));
  });

  for (const stage of stages) {
    stage.hidden = !stage.querySelector("[data-procedure]:not([hidden])");
    if (stage.hidden) stage.open = false;
  }

  const pendingCount = preparation.querySelectorAll("[data-procedure]:not([hidden])").length;
  directory.hidden = searching;
  preparation.hidden = searching || !pendingCount;
  clear.hidden = !search.value;
  resetWarehouse.hidden = Boolean(matches.length) || !location;
  warehouseNote.hidden = !location;

  results.hidden = !searching || !matches.length;
  if (searching) renderResults(matches, query);
  else results.replaceChildren();

  spHours.hidden = location === "jacarei";
  jacareiHours.hidden = location !== "jacarei";
  hoursTitle.textContent = location === "jacarei"
    ? "Horários de referência · Jacareí"
    : "Horários de referência · SP";
  hoursSummary.textContent = location === "jacarei"
    ? "Coleta a confirmar"
    : "Coletas Flex · 12h00 e 16h00 · dez. 2026";

  if (!matches.length) {
    state.textContent = "Nenhum procedimento encontrado. Tente outro termo.";
  } else if (searching) {
    state.textContent = matches.length === 1 ? "1 resultado" : matches.length + " resultados";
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
  const reservedHeight = !expanded && hoursAreStuck ? fullHeight - hoursBoard.offsetHeight : 0;
  main.style.setProperty("--hours-reserve", Math.max(0, reservedHeight) + "px");
  hoursToggle.setAttribute("aria-expanded", expanded);
  hoursToggle.textContent = expanded ? "Recolher" : "Ver horários";
}

function adaptHours() {
  hoursToggle.hidden = !narrowScreen.matches;
  const keepFocusedLinkVisible = hoursDetail.contains(document.activeElement);
  const expandOnMobile = hoursPreference ?? !hoursAreStuck;
  setHoursExpanded(!narrowScreen.matches || expandOnMobile || keepFocusedLinkVisible);
}

hoursToggle.addEventListener("click", () => {
  hoursPreference = hoursDetail.hidden;
  adaptHours();
});
narrowScreen.addEventListener("change", adaptHours);
window.addEventListener("scroll", () => {
  if (window.scrollY === 0 && (hoursPreference !== null || hoursAreStuck)) {
    hoursPreference = null;
    hoursAreStuck = false;
    adaptHours();
  }
}, { passive: true });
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
    const selected = warehouses.find((option) => option.value === saved.warehouse);
    if (selected) selected.checked = true;
    const stage = stages.find((item) => item.id === saved.stage);
    if (stage) stage.open = true;
  } catch {
    // Controls still work when session storage is unavailable.
  }
}

window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({
      query: search.value,
      warehouse: warehouses.find((option) => option.checked).value,
      stage: stages.find((stage) => stage.open)?.id,
    }));
  } catch {
    // The guide can be consulted without persistence.
  }
});

function clearSearch() {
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
resetWarehouse.addEventListener("click", () => {
  warehouses[0].checked = true;
  filterProcedures();
  search.focus();
});
document.querySelector(".warehouse-filter").addEventListener("change", filterProcedures);
restoreConsultation();
document.querySelector(".routine-tools").hidden = false;
filterProcedures();
