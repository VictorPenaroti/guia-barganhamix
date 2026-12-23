const viewer = document.querySelector(".viewer");

if (viewer && typeof viewer.showModal === "function") {
  const image = viewer.querySelector("img");
  const viewport = viewer.querySelector(".viewer-scroll");
  const closeButton = viewer.querySelector("[data-close]");
  const zoomIn = viewer.querySelector("[data-zoom-in]");
  const zoomOut = viewer.querySelector("[data-zoom-out]");
  const zoomDisplay = viewer.querySelector("output");

  let zoom = 1,
    opener,
    stockPrint;
  const reset = document.createElement("button"),
    original = document.createElement("a");
  reset.textContent = "100%";
  reset.setAttribute("aria-label", "Redefinir zoom");
  original.textContent = "Original";
  original.target = "_blank";
  original.rel = "noopener";
  zoomDisplay.parentNode.append(reset, original);
  reset.onclick = () => {
    zoom = 1;
    renderZoom();
    viewport.scrollTo(0, 0);
  };
  viewer.onclose = () => opener?.focus({ preventScroll: true });
  viewer.onkeydown = (e) => {
    if (e.key === "+" || e.key === "=") zoomIn.click();
    if (e.key === "-") zoomOut.click();
    if (e.key === "0") reset.click();
  };

  function renderZoom() {
    if (stockPrint) {
      stockPrint.style.setProperty("--image-width", viewport.clientWidth * zoom + "px");
    } else {
      const imageRatio = image.naturalWidth / image.naturalHeight;
      const fittedWidth = Math.min(
        viewport.clientWidth,
        viewport.clientHeight * imageRatio,
      );
      if (Number.isFinite(fittedWidth)) {
        image.style.setProperty("--image-width", fittedWidth * zoom + "px");
      }
    }
    zoomDisplay.value = Math.round(zoom * 100) + "%";
    zoomIn.disabled = zoom >= 4;
    zoomOut.disabled = zoom <= 1;
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest(".print-link");
    if (
      !link ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    event.preventDefault();
    opener = link;
    original.href = link.href;
    zoom = 1;
    image.alt = link.querySelector("img")?.alt || "";
    viewer.querySelector("h2").textContent =
      link.closest("figure")?.querySelector("figcaption")?.textContent ||
      "Print do tutorial";
    stockPrint?.remove();
    stockPrint = link.querySelector(".stock-print")?.cloneNode(true);
    image.hidden = Boolean(stockPrint);
    if (stockPrint) viewport.append(stockPrint);
    else image.src = link.href;
    viewer.showModal();
    viewport.scrollTo(0, 0);
    renderZoom();
    closeButton.focus();
  });

  image.addEventListener("load", renderZoom);
  window.addEventListener("resize", () => {
    if (viewer.open) renderZoom();
  });
  image.addEventListener("error", () => {
    if (viewer.open && !stockPrint)
      viewer.querySelector("h2").textContent =
        "Não foi possível carregar a imagem. Tente abrir o original.";
  });
  zoomIn.addEventListener("click", () => {
    zoom = Math.min(4, zoom + 0.5);
    renderZoom();
    if (zoomIn.disabled) zoomOut.focus();
  });
  zoomOut.addEventListener("click", () => {
    zoom = Math.max(1, zoom - 0.5);
    renderZoom();
    if (zoomOut.disabled) zoomIn.focus();
  });
  closeButton.addEventListener("click", () => viewer.close());
}
