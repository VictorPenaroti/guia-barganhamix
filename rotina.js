const search = document.querySelector("#busca");
const stages = [...document.querySelectorAll(".routine-stage:not([data-paused])")];
const availableStageNames = new Set(stages.map((stage) => stage.querySelector(".routine-stage-title").textContent.trim()));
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
const searchFillers = new Set(["a", "as", "o", "os", "da", "de", "do", "das", "dos", "em", "no", "na", "como", "meu", "minha", "pra", "para"]);
const storageKey = "barganhamix-consulta";
let hoursAreStuck = false;
let hoursPreference = null;

function normalize(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function differsByOneEdit(word, term) {
  if (term.length < 5 || Math.abs(word.length - term.length) > 1) return false;
  const index = [...term].findIndex((letter, position) => letter !== word[position]);
  if (index < 0) return word.length !== term.length;
  const left = term.slice(index);
  const right = word.slice(index);
  if (term.length > word.length) return left.slice(1) === right;
  if (term.length < word.length) return left === right.slice(1);
  return left.slice(1) === right.slice(1) ||
    (left[0] === right[1] && left[1] === right[0] && left.slice(2) === right.slice(2));
}

const procedures = [...document.querySelectorAll("[data-procedure]")].map((element) => {
  const stage = element.dataset.stage ||
    element.closest(".routine-stage").querySelector(".routine-stage-title").textContent.trim();
  const title = normalize(element.querySelector(".procedure-name").textContent);
  return {
    element,
    stage,
    available: availableStageNames.has(stage),
    title,
    pending: element.classList.contains("procedure-draft"),
    searchOnly: element.hasAttribute("data-search-only"),
    words: normalize([element.textContent, stage, element.dataset.keywords].join(" ")).split(" "),
  };
});

function renderResults(matches, query, scores) {
  const sorted = [...matches].sort((first, second) => {
    return Number(first.pending) - Number(second.pending) ||
      Number(second.title.includes(query)) - Number(first.title.includes(query)) ||
      scores.get(second) - scores.get(first);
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
  const query = normalize(search.value);
  const tokens = query ? query.split(" ") : [];
  const meaningfulTerms = tokens.filter((term) => !searchFillers.has(term));
  const terms = meaningfulTerms.length ? meaningfulTerms : tokens;
  const scores = new Map();
  const searching = Boolean(query);
  const matches = procedures.filter((item) => {
    item.element.hidden = !item.available || item.searchOnly;
    if (!item.available) return false;
    let score = 0;
    for (const term of terms) {
      if (item.words.some((word) => word.startsWith(term))) score += 2;
      else if (item.words.some((word) => differsByOneEdit(word, term))) score += 1;
      else return false;
    }
    scores.set(item, score);
    return searching || !item.searchOnly;
  });

  for (const stage of stages) {
    stage.hidden = !stage.querySelector("[data-procedure]:not([hidden])");
    if (stage.hidden) stage.open = false;
  }

  const pendingCount = preparation.querySelectorAll("[data-procedure]:not([hidden])").length;
  directory.hidden = searching;
  preparation.hidden = searching || !pendingCount;
  clear.hidden = !search.value;

  results.hidden = !searching || !matches.length;
  if (searching) renderResults(matches, query, scores);
  else results.replaceChildren();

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
restoreConsultation();
document.querySelector(".routine-tools").hidden = false;

const favorites = document.querySelector(".routine-favorites");
const favoritesList = favorites.querySelector("#favoritos-lista");
const favoritesStatus = favorites.querySelector(".favorites-status");
const favoritesEmpty = favorites.querySelector(".favorites-empty");
const favoritesKey = "barganhamix:favorites";
// Keep the four destinations offered by the previous favorites picker.
const favoriteTitles = new Map([
  ["pedidos.html#antes-de-comecar", "Antes de começar"],
  ["pedidos.html#separacao-tiny", "Separar pedidos na Tiny"],
  ["pedidos.html#processo-de-embalar", "Processo de embalar"],
  ["pedidos.html#coleta-de-pedidos", "Coleta de pedidos"],
]);
const selectedFavorites = new Set();

function updateFavoriteStar(button) {
  const href = button.dataset.favorite;
  const selected = selectedFavorites.has(href);
  button.setAttribute("aria-pressed", String(selected));
  button.setAttribute("aria-label", favoriteTitles.get(href) + " nos favoritos");
  button.title = selected ? "Remover dos favoritos" : "Adicionar aos favoritos";
  button.firstElementChild.textContent = selected ? "★" : "☆";
}

function createFavoriteStar(href) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "favorite-star";
  button.dataset.favorite = href;
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  button.append(icon);
  updateFavoriteStar(button);
  return button;
}

for (const item of procedures) {
  if (!item.available || item.pending) continue;
  const link = item.element.querySelector("a.procedure-row[href]");
  if (!link) continue;
  const href = link.getAttribute("href");
  favoriteTitles.set(href, link.querySelector(".procedure-name").textContent.trim());
  item.element.classList.add("procedure-with-favorite");
  link.after(createFavoriteStar(href));
}

try {
  const saved = JSON.parse(localStorage.getItem(favoritesKey) || "[]");
  if (Array.isArray(saved)) {
    saved.filter((href) => favoriteTitles.has(href)).forEach((href) => selectedFavorites.add(href));
  }
} catch {
  // Favorites remain available for this visit if storage cannot be read.
}

function renderFavorites() {
  const items = [...selectedFavorites].map((href) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = href;
    link.textContent = favoriteTitles.get(href);
    item.append(link);
    return item;
  });
  favoritesList.replaceChildren(...items);
  favoritesList.hidden = items.length === 0;
  favoritesEmpty.hidden = items.length > 0;
  main.querySelectorAll(".procedure-with-favorite > .favorite-star").forEach(updateFavoriteStar);
}

main.addEventListener("click", (event) => {
  const button = event.target.closest(".favorite-star");
  if (!button) return;
  const href = button.dataset.favorite;
  const added = !selectedFavorites.delete(href);
  if (added) selectedFavorites.add(href);
  renderFavorites();
  favoritesStatus.textContent = added ? "Adicionado aos favoritos." : "Removido dos favoritos.";
  try {
    localStorage.setItem(favoritesKey, JSON.stringify([...selectedFavorites]));
  } catch {
    favoritesStatus.textContent += " A alteração vale apenas para esta visita.";
  }
});

renderFavorites();
filterProcedures();
