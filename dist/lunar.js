(() => {
  "use strict";

  const tr = window.AtmosLocale?.t ?? ((message) => message);
  const locale = window.AtmosLocale?.locale ?? "pt-BR";
  const phases = [
    tr("Lua nova", "New moon", "Luna nueva"),
    tr("Lua crescente", "Waxing crescent", "Luna creciente"),
    tr("Quarto crescente", "First quarter", "Cuarto creciente"),
    tr("Gibosa crescente", "Waxing gibbous", "Gibosa creciente"),
    tr("Lua cheia", "Full moon", "Luna llena"),
    tr("Gibosa minguante", "Waning gibbous", "Gibosa menguante"),
    tr("Quarto minguante", "Last quarter", "Cuarto menguante"),
    tr("Lua minguante", "Waning crescent", "Luna menguante")
  ];
  const principalPhases = [phases[0], phases[2], phases[4], phases[6]];
  const buttons = document.querySelectorAll("[data-astro-view]");
  const solarPanel = document.getElementById("solar-panel");
  const lunarPanel = document.getElementById("lunar-panel");
  const disc = document.getElementById("lunar-disc");
  const phaseLabel = document.getElementById("lunar-phase");
  const illuminationLabel = document.getElementById("lunar-illumination");
  const details = document.getElementById("moon-details");
  const dialog = document.getElementById("moon-dialog");
  const eventsList = document.getElementById("moon-phase-list");
  if (!solarPanel || !lunarPanel || !disc || !phaseLabel || !illuminationLabel || !details || !dialog || !eventsList) return;

  const engine = window.Astronomy;
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  let localTimezone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  let formatter = dateFormatter(localTimezone);
  let cachedEvents = [];

  function dateFormatter(timeZone) {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone
    });
  }

  function currentPhase(angle) {
    if (angle < 8 || angle >= 352) return phases[0];
    if (angle < 82) return phases[1];
    if (angle < 98) return phases[2];
    if (angle < 172) return phases[3];
    if (angle < 188) return phases[4];
    if (angle < 262) return phases[5];
    if (angle < 278) return phases[6];
    return phases[7];
  }

  function drawDisc(disc, angle, fraction) {
    const context = disc.getContext("2d");
    if (!context) return;
    const { width, height } = disc;
    const radius = Math.min(width, height) * 0.45;
    const image = context.createImageData(width, height);
    const sunZ = 2 * fraction - 1;
    const sunX = Math.sqrt(Math.max(0, 1 - sunZ * sunZ)) * (angle < 180 ? 1 : -1);
    const maria = [
      [-0.33, -0.26, 0.15, -44], [0.29, -0.05, 0.09, -37], [-0.09, 0.22, 0.05, -23],
      [0.33, 0.48, 0.02, 16], [-0.12, -0.65, 0.018, 22], [-0.50, 0.52, 0.03, -19]
    ];
    for (let row = 0; row < height; row++) {
      const y = (row + 0.5 - height / 2) / radius;
      for (let col = 0; col < width; col++) {
        const x = (col + 0.5 - width / 2) / radius;
        const radiusSquared = x * x + y * y;
        if (radiusSquared >= 1) continue;
        const z = Math.sqrt(1 - radiusSquared);
        const incidence = x * sunX + z * sunZ;
        const light = Math.max(0, Math.min(1, (incidence + 0.006) * 65));
        let texture = 10 * Math.sin(x * 29 + Math.sin(y * 25)) * Math.cos(y * 31);
        for (const [cx, cy, spread, depth] of maria) {
          texture += depth * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / spread);
        }
        const brightness = 28 + 12 * z + (162 + texture) * light * (0.87 + 0.13 * Math.max(0, incidence));
        const pixel = (row * width + col) * 4;
        image.data[pixel] = brightness;
        image.data[pixel + 1] = brightness + 7;
        image.data[pixel + 2] = brightness + 15;
        image.data[pixel + 3] = Math.min(255, (1 - radiusSquared) * radius * 145);
      }
    }
    context.putImageData(image, 0, 0);
  }

  function eventsAfter(date) {
    if (cachedEvents.length && cachedEvents[0].time.date > date) return cachedEvents;
    const events = [engine.SearchMoonQuarter(date)];
    while (events.length < 4) events.push(engine.NextMoonQuarter(events.at(-1)));
    cachedEvents = events;
    return events;
  }

  function renderCalendar() {
    try {
      const rows = eventsAfter(new Date()).map(({ quarter, time }) => {
        const row = document.createElement("div");
        const name = document.createElement("dt");
        const value = document.createElement("dd");
        const instant = document.createElement("time");
        name.textContent = principalPhases[quarter];
        instant.dateTime = time.date.toISOString();
        instant.textContent = formatter.format(time.date);
        value.append(instant);
        row.append(name, value);
        return row;
      });
      eventsList.replaceChildren(...rows);
    } catch {
      const row = document.createElement("div");
      const name = document.createElement("dt");
      const value = document.createElement("dd");
      name.textContent = tr("Próximas fases", "Upcoming phases", "Próximas fases");
      value.textContent = tr("Indisponíveis", "Unavailable", "No disponibles");
      row.append(name, value);
      eventsList.replaceChildren(row);
    }
  }

  function renderSummary() {
    try {
      const now = new Date();
      const angle = engine.MoonPhase(now);
      const fraction = engine.Illumination(engine.Body.Moon, now).phase_fraction;
      phaseLabel.textContent = currentPhase(angle);
      illuminationLabel.textContent = percent.format(fraction) + tr(" iluminada", " illuminated", " iluminada");
      details.disabled = false;
      drawDisc(disc, angle, fraction);
    } catch {
      phaseLabel.textContent = tr("Fase indisponível", "Phase unavailable", "Fase no disponible");
      illuminationLabel.textContent = "";
      details.disabled = true;
    }
  }

  function selectView(view) {
    const showMoon = view === "moon";
    solarPanel.hidden = showMoon;
    lunarPanel.hidden = !showMoon;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.astroView === view)));
    if (showMoon) renderSummary();
  }

  function refreshMoon() {
    if (document.hidden || lunarPanel.hidden) return;
    renderSummary();
    if (dialog.open) renderCalendar();
  }

  buttons.forEach(button => button.addEventListener("click", () => selectView(button.dataset.astroView)));
  details.addEventListener("click", () => {
    renderCalendar();
    if (!dialog.open) dialog.showModal();
  });
  document.getElementById("close-moon")?.addEventListener("click", () => dialog.close());
  document.addEventListener("visibilitychange", refreshMoon);
  setInterval(refreshMoon, 60000);
  window.AtmosMoon = {
    setTimezone(timezone) {
      if (!timezone || timezone === localTimezone) return;
      try {
        formatter = dateFormatter(timezone);
        localTimezone = timezone;
        if (dialog.open) renderCalendar();
      } catch {
        // Keep the previous local timezone if the forecast supplies an unsupported one.
      }
    }
  };

  selectView("solar");
})();
