(() => {
  const catalog = window.catalogo || {};
  const nav = document.querySelector(".guide-navigation");
  if (nav) {
    const mobile = matchMedia("(max-width:63.999rem)");
    const menu = element("button", "Menu", "menu-trigger");
    menu.setAttribute("aria-controls", "guide-navigation");
    function show(open) {
      menu.hidden = !mobile.matches;
      menu.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("menu-closed", mobile.matches && !open);
    }
    menu.onclick = () => show(menu.getAttribute("aria-expanded") !== "true");
    nav.before(menu);
    function closeMenuOnEscape(e) {
      if (mobile.matches && e.key === "Escape") {
        show(false);
        menu.focus();
      }
    }
    menu.addEventListener("keydown", closeMenuOnEscape);
    nav.addEventListener("keydown", closeMenuOnEscape);
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) show(false);
    });
    mobile.addEventListener("change", () => show(false));
    show(false);
  }
  const path = location.pathname.split("/").pop() || "index.html";
  const entries = Object.entries(catalog);
  const processes = window.processos || {};
  const destinations = { ...catalog, ...processes };
  const key = "barganhamix:favorites";
  function load(k) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      if (!Array.isArray(v)) return [];
      const urls = v.filter((x) => typeof x === "string");
      if (k !== key) return urls;
      return urls.map((url) => {
        if (url === "gobots.html#gobots-shopee") return "gobots.html#gobots-mercado-livre";
        return url.replace(/^pedidos\.html#(antes-de-comecar|contas-da-operacao|divisao-galpoes|processo-de-embalar|coleta-de-pedidos)$/, (_, id) => "informacoes-basicas.html#" + (id === "antes-de-comecar" ? "contas-da-operacao" : id));
      });
    } catch {
      return [];
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  }
  const favorites = new Set(load(key));
  function element(tag, label, cls) {
    const el = document.createElement(tag);
    el.textContent = label;
    if (cls) el.className = cls;
    return el;
  }
  const status =
    document.querySelector(".favorites-status") ||
    document.body.appendChild(element("div", "", "sr-message"));
  status.setAttribute("role", "status");
  function starIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(ns, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(ns, "path");
    shape.setAttribute("d", "M11.05 3.6 Q12 1.8 12.95 3.6 L15.45 8.45 L20.85 9.3 Q22.85 9.6 21.4 11.05 L17.55 14.9 L18.4 20.3 Q18.7 22.2 17 21.35 L12 18.85 L7 21.35 Q5.3 22.2 5.6 20.3 L6.45 14.9 L2.6 11.05 Q1.15 9.6 3.15 9.3 L8.55 8.45 Z");
    icon.append(shape);
    return icon;
  }
  document.getElementById("favoritos-titulo")?.prepend(starIcon());
  const sidebarFavorites = element("details", "", "sidebar-favorites");
  const sidebarTitle = element("summary", "Favoritos");
  sidebarTitle.append(starIcon());
  const sidebarList = element("ul", "");
  const sidebarEmpty = element("p", "Nenhum favorito salvo.");
  sidebarFavorites.append(sidebarTitle, sidebarList, sidebarEmpty);
  function star(url) {
    const button = element("button", "", "favorite-star");
    button.append(starIcon());
    button.dataset.favorite = url;
    button.type = "button";
    button.setAttribute("aria-label", processes[url].title + " nos favoritos");
    return button;
  }
  function refresh() {
    for (const b of document.querySelectorAll("[data-favorite]")) {
      const url = b.dataset.favorite;
      const active =
        favorites.has(url) ||
        processes[url].links.some((link) => favorites.has(link));
      b.title = active ? "Remover dos favoritos" : "Adicionar aos favoritos";
      b.setAttribute("aria-pressed", String(active));
    }
    const urls = [...favorites].filter(
      (u) => Object.hasOwn(destinations, u) && !destinations[u].review,
    );
    for (const [list, empty] of [
      [document.getElementById("favoritos-lista"), document.querySelector(".favorites-empty")],
      [sidebarList, sidebarEmpty],
    ]) {
      if (!list || !empty) continue;
      list.replaceChildren(
        ...urls.map((u) => {
          const li = element("li", ""),
            a = element("a", destinations[u].title);
          a.href = u;
          li.append(a);
          return li;
        }),
      );
      list.hidden = !urls.length;
      empty.hidden = !!urls.length;
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-favorite]");
    if (!b) return;
    e.preventDefault();
    const u = b.dataset.favorite;
    if (!Object.hasOwn(processes, u)) return;
    const added = b.getAttribute("aria-pressed") !== "true";
    if (added) favorites.add(u);
    else {
      favorites.delete(u);
      processes[u].links.forEach((link) => favorites.delete(link));
    }
    status.textContent =
      (added ? "Adicionado aos favoritos." : "Removido dos favoritos.") +
      (save(key, [...favorites]) ? "" : " Apenas nesta visita.");
    refresh();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const icon = b.firstElementChild;
      icon.getAnimations().forEach(animation => animation.cancel());
      icon.animate(
        [{ transform: "scale(.92)" }, { transform: added ? "scale(1.14)" : "scale(1)", offset: .62 }, { transform: "scale(1)" }],
        { duration: 200, easing: "cubic-bezier(.2, 0, 0, 1)" }
      );
    }
  });
  window.addEventListener("pageshow", refresh);
  window.addEventListener("storage", (e) => {
    if (e.key === key) {
      favorites.clear();
      load(key).forEach((u) => favorites.add(u));
      refresh();
    }
  });
  const main = document.querySelector(".tutorial-main");
  if (main && document.querySelector(".tutorial-steps")) {
    const related = entries.filter(([u]) => u.split("#")[0] === path);
    for (const [u, v] of related) {
      if (!v.review) continue;
      const target =
        document.getElementById(u.split("#")[1]) || main.querySelector("h1");
      if (!target || target.closest("[data-hide-review-labels]")) continue;
      const control = element("span", "Em revisão", "review-tag");
      if (target.classList.contains("step-body")) target.prepend(control);
      else target.after(control);
    }
    for (const body of main.querySelectorAll(".step-body[id]")) {
      const url = path + "#" + body.id;
      if (!Object.hasOwn(processes, url)) continue;
      const step = body.closest("details.step");
      step.querySelector(":scope > summary").append(star(url));
    }
  }
  refresh();
  const dialog = element("dialog", "", "palette");
  dialog.id = "atalhos";
  dialog.setAttribute("aria-label", "Buscar no guia");
  const field = element("input", ""),
    close = element("button", "Fechar"),
    list = element("div", "");
  field.type = "search";
  field.placeholder = "Buscar procedimento";
  field.setAttribute("aria-label", field.placeholder);
  const head = element("div", "", "palette-head");
  head.append(field, close);
  dialog.append(head, list);
  document.body.append(dialog);
  function render() {
    const matches = entries
      .map(([u, v]) => [
        u,
        v,
        score(
          field.value,
          v.title,
          [v.terms, v.keywords, v.warehouse].join(" "),
        ),
      ])
      .filter((x) => x[2] > 0)
      .sort(
        (a, b) => b[2] - a[2] + 5 * (Number(a[1].review) - Number(b[1].review)),
      );
    list.replaceChildren(
      ...matches.map(([u, v]) => {
        const row = element(
          v.review ? "p" : "a",
          v.title + (v.review ? " · Em revisão" : ""),
        );
        if (!v.review) row.href = u;
        return row;
      }),
    );
    if (!matches.length)
      list.append(element("p", "Nenhum resultado. Tente outro termo."));
  }
  close.onclick = () => dialog.close();
  list.onclick = (e) => {
    if (e.target.closest("a")) dialog.close();
  };
  field.oninput = render;
  function open() {
    render();
    dialog.showModal();
    field.focus();
    field.select();
  }
  nav?.append(sidebarFavorites);
  document.addEventListener("keydown", (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "k" &&
      !e.target.closest("input,textarea,select,[contenteditable]") &&
      !document.querySelector("dialog[open]")
    ) {
      e.preventDefault();
      open();
    }
  });
  dialog.onkeydown = (e) => {
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    const links = [...list.querySelectorAll("a")];
    if (!links.length) return;
    if (e.key === "Enter") {
      if (e.target === field) links[0].click();
      return;
    }
    e.preventDefault();
    const n = links.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1);
    (n < 0 ? field : links[n % links.length]).focus();
  };
  function norm(s) {
    return s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/nf-e/g, "nfe")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  const groups = [
    "ml meli mercado livre",
    "tiny olist erp",
    "nota nf nfe fiscal",
    "estoque inventario saldo",
    "etiqueta impressao printnode impressora",
    "sp sao paulo",
    "devolucao devolver retorno",
    "reembolso estorno",
    "motoboy motorista coleta",
    "faltando falta encontrado",
    "atrasado atraso",
    "separar separacao",
    "emitir emissao",
  ].map((g) => g.split(" "));
  function near(w, t) {
    if (t.length < 5 || Math.abs(w.length - t.length) > 1) return false;
    let i = 0;
    while (i < t.length && w[i] === t[i]) i++;
    return w.length === t.length
      ? w.slice(i + 1) === t.slice(i + 1) ||
          (w[i] === t[i + 1] &&
            w[i + 1] === t[i] &&
            w.slice(i + 2) === t.slice(i + 2))
      : w.slice(i + Number(w.length > t.length)) ===
          t.slice(i + Number(t.length > w.length));
  }
  const intents = [
    [
      /motoboy.*(passou|veio)|coleta.*(falhou|aconteceu)/,
      /coleta que nao aconteceu/,
    ],
    [/impressora|etiqueta.*saiu/, /impressao de etiqueta que nao saiu/],
    [/produto.*(faltando|encontrado)|falta de item/, /falta de item/],
    [/pedido.*atrasado/, /atraso no flex/],
    [/emitir.*(nota|nf)/, /conferir pedido e nota/],
    [/separar.*pedido/, /fila de separacao/],
  ];
  function score(q, title, body = "") {
    const query = norm(q);
    if (!query) return 1;
    if (
      intents.some(
        ([test, result]) => test.test(query) && result.test(norm(title)),
      )
    )
      return 100;
    const terms = query
      .split(" ")
      .filter(
        (t) =>
          !"a as o os de da do das dos em na no como meu minha um uma pra para nao"
            .split(" ")
            .includes(t),
      );
    if (!terms.length) return 0;
    const name = norm(title),
      words = name.split(" "),
      all = norm(body).split(" ");
    let points = 0,
      count = 0;
    for (const t of terms) {
      const group = groups.find((g) => g.includes(t)) || [];
      const match = (w) => (t.length < 3 ? w === t : w.startsWith(t));
      const n = words.some(match)
        ? 10
        : words.some((w) => group.includes(w))
          ? 6
          : all.some(match)
            ? 4
            : words.some((w) => near(w, t))
              ? 5
              : all.some((w) => group.includes(w) || near(w, t))
                ? 2
                : 0;
      points += n;
      if (n) count++;
    }
    return count >= Math.ceil(terms.length * 0.6)
      ? points + (name.includes(query) ? 25 : 0)
      : 0;
  }
  window.guiaBusca = { score, refresh };
})();
