const scheduleLabel = document.querySelector("[data-next-schedule]");
const scheduleEntries = [...document.querySelectorAll("[data-event]")].sort(
  (first, second) => first.dataset.event.localeCompare(second.dataset.event),
);
const scheduleClock = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function highlightNextSchedule() {
  if (!scheduleLabel || !scheduleEntries.length) return;
  const parts = Object.fromEntries(
    scheduleClock.formatToParts().map(({ type, value }) => [type, value]),
  );
  const todayTime = parts.hour + ":" + parts.minute;
  const weekend = /^(sáb|dom)/.test(parts.weekday);
  const next = weekend
    ? undefined
    : scheduleEntries.find((entry) => entry.dataset.event >= todayTime);

  for (const entry of scheduleEntries)
    entry.classList.toggle("is-next-schedule", Boolean(next && entry.dataset.event === next.dataset.event));

  scheduleLabel.hidden = false;
  if (next) {
    const time = next.dataset.event.replace(":", "h");
    const description = scheduleEntries
      .filter((entry) => entry.dataset.event === next.dataset.event)
      .map((entry) => entry.dataset.short || entry.querySelector("dd, span").textContent.trim())
      .join(" / ");
    const prefix =
      scheduleLabel.dataset.nextSchedule === "compact"
        ? "Próximo · "
        : "Próximo horário de referência · ";
    const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    scheduleLabel.textContent =
      (minutes(next.dataset.event) - minutes(todayTime) <= 15
        ? "Em até 15 min · "
        : prefix) +
      time +
      " · " +
      description;
  } else {
    scheduleLabel.textContent = weekend
      ? "Fim de semana · confirme a operação com a Expedição."
      : "Horários de referência de hoje encerrados.";
  }
}

highlightNextSchedule();
window.setInterval(highlightNextSchedule, 15000);
document.addEventListener("visibilitychange", highlightNextSchedule);
