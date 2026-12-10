import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

function PrintViewer() {
  const [selection, setSelection] = useState(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [fittedWidth, setFittedWidth] = useState(null);
  const dialog = useRef(null);
  const viewport = useRef(null);
  const image = useRef(null);
  const opener = useRef(null);
  const closeButton = useRef(null);
  const zoomIn = useRef(null);
  const zoomOut = useRef(null);

  useEffect(() => {
    function openPrint(event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = event.target.closest?.("a.print-link");
      if (!link) return;

      event.preventDefault();
      opener.current = link;
      setFittedWidth(null);
      setZoom(MIN_ZOOM);
      setSelection({
        src: link.href,
        alt: link.querySelector("img")?.alt || "",
        caption: link.closest("figure")?.querySelector("figcaption")?.textContent || "Print do tutorial",
      });
    }

    document.addEventListener("click", openPrint);
    return () => document.removeEventListener("click", openPrint);
  }, []);

  const fitImage = useCallback(() => {
    const print = image.current;
    const frame = viewport.current;
    if (!dialog.current?.open || !print?.naturalWidth || !frame) return;

    const ratio = print.naturalWidth / print.naturalHeight;
    setFittedWidth(Math.min(frame.clientWidth, frame.clientHeight * ratio));
  }, []);

  useLayoutEffect(() => {
    if (!selection) return;

    const modal = dialog.current;
    if (!modal.open) modal.showModal();
    viewport.current.scrollTo(0, 0);
    closeButton.current.focus();
    fitImage();

    window.addEventListener("resize", fitImage);
    return () => window.removeEventListener("resize", fitImage);
  }, [selection, fitImage]);

  function closeViewer() {
    if (dialog.current.open) dialog.current.close();
  }

  function restoreFocus() {
    setSelection(null);
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  }

  function changeZoom(delta) {
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    if (nextZoom === MAX_ZOOM) zoomOut.current.focus();
    if (nextZoom === MIN_ZOOM) zoomIn.current.focus();
    setZoom(nextZoom);
  }

  return (
    <dialog ref={dialog} className="viewer" aria-labelledby="viewer-title" onClose={restoreFocus}>
      <div className="viewer-panel">
        <header className="viewer-bar">
          <h2 id="viewer-title">{selection?.caption || "Print do tutorial"}</h2>
          <button ref={closeButton} type="button" onClick={closeViewer}>Fechar</button>
        </header>
        <div ref={viewport} className="viewer-scroll" tabIndex={0}>
          {selection && (
            <img
              ref={image}
              src={selection.src}
              alt={selection.alt}
              style={fittedWidth === null ? undefined : { "--image-width": fittedWidth * zoom + "px" }}
              onLoad={fitImage}
              onError={closeViewer}
            />
          )}
        </div>
        <div className="viewer-controls" aria-label="Controles de ampliação">
          <button ref={zoomOut} type="button" aria-label="Reduzir imagem" disabled={zoom <= MIN_ZOOM} onClick={() => changeZoom(-ZOOM_STEP)}>−</button>
          <output aria-live="polite">{Math.round(zoom * 100)}%</output>
          <button ref={zoomIn} type="button" aria-label="Ampliar imagem" disabled={zoom >= MAX_ZOOM} onClick={() => changeZoom(ZOOM_STEP)}>+</button>
        </div>
      </div>
    </dialog>
  );
}

const viewer = document.getElementById("visualizador-pedidos");
if (viewer && typeof HTMLDialogElement !== "undefined" && typeof HTMLDialogElement.prototype.showModal === "function") {
  createRoot(viewer).render(<PrintViewer />);
}

