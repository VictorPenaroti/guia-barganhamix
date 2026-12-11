(() => {
  const root = document.documentElement;
  const key = "barganhamix-tema";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function readTheme() {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  let theme = readTheme() === "dark" ? "dark" : "light";
  root.dataset.theme = theme;

  document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector(".header-inner");
    if (!header) return;

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "theme-switch";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-label", "Modo escuro");
    toggle.innerHTML = `
      <span class="theme-track" aria-hidden="true">
        <span class="theme-thumb">
          <svg class="theme-sun" viewBox="0 0 24 24" focusable="false">
            <circle cx="12" cy="12" r="3.7"/>
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>
          </svg>
          <svg class="theme-moon" viewBox="0 0 24 24" focusable="false">
            <path d="M19 15.1a7.7 7.7 0 0 1-10.2-10.2A8.1 8.1 0 1 0 19 15.1Z"/>
            <path d="M17.5 3.5v4m-2-2h4m1 4v2m-1-1h2"/>
          </svg>
        </span>
      </span>`;

    function applyTheme() {
      const dark = theme === "dark";
      root.dataset.theme = theme;
      toggle.setAttribute("aria-checked", String(dark));
      toggle.title = dark ? "Ativar modo claro" : "Ativar modo escuro";
    }

    applyTheme();
    header.append(toggle);

    const supportsFade = typeof document.startViewTransition === "function";
    if (!supportsFade) root.classList.add("theme-fade");
    let transition;

    toggle.addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(key, theme);
      } catch {
        // Keep the current page usable without saving the preference.
      }

      if (!supportsFade || reducedMotion.matches) {
        applyTheme();
        return;
      }

      transition?.skipTransition();
      transition = document.startViewTransition(applyTheme);
    });

    window.addEventListener("storage", (event) => {
      if (event.key !== key && event.key !== null) return;
      theme = event.newValue === "dark" ? "dark" : "light";
      applyTheme();
    });

    window.addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      const savedTheme = readTheme();
      if (savedTheme === "light" || savedTheme === "dark") {
        theme = savedTheme;
        applyTheme();
      }
    });
  }, { once: true });
})();
