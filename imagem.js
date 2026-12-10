const viewer = document.querySelector(".viewer");

if (viewer && typeof viewer.showModal === "function") {
  const image = viewer.querySelector("img");
  const viewport = viewer.querySelector(".viewer-scroll");
  const closeButton = viewer.querySelector("[data-close]");
  const zoomIn = viewer.querySelector("[data-zoom-in]");
  const zoomOut = viewer.querySelector("[data-zoom-out]");
  const zoomDisplay = viewer.querySelector("output");

  let zoom = 1;

  function renderZoom() {
    const imageRatio = image.naturalWidth / image.naturalHeight;
    const fittedWidth = Math.min(viewport.clientWidth, viewport.clientHeight * imageRatio);
    if (Number.isFinite(fittedWidth)) {
      image.style.setProperty("--image-width", fittedWidth * zoom + "px");
    }
    zoomDisplay.value = Math.round(zoom * 100) + "%";
    zoomIn.disabled = zoom >= 4;
    zoomOut.disabled = zoom <= 1;
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest(".print-link");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    zoom = 1;
    image.alt = link.querySelector("img")?.alt || "";
    viewer.querySelector("h2").textContent =
      link.closest("figure")?.querySelector("figcaption")?.textContent || "Print do tutorial";
    image.src = link.href;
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
    if (viewer.open) viewer.close();
  });
  zoomIn.addEventListener("click", () => {
    zoom = Math.min(4, zoom + .5);
    renderZoom();
    if (zoomIn.disabled) zoomOut.focus();
  });
  zoomOut.addEventListener("click", () => {
    zoom = Math.max(1, zoom - .5);
    renderZoom();
    if (zoomOut.disabled) zoomIn.focus();
  });
  closeButton.addEventListener("click", () => viewer.close());
}

