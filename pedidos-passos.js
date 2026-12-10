document.querySelectorAll("[data-collapse-step]").forEach((button) => {
  const step = button.closest("details.step");
  const summary = step?.querySelector(":scope > summary");
  if (!summary) return;

  button.addEventListener("click", () => {
    step.open = false;
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ block: "nearest" });
  });

  button.hidden = false;
});
