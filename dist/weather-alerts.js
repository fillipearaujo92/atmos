(() => {
  "use strict";

  const tr = window.AtmosLocale?.t ?? ((message) => message);
  const approachingRain = tr("Chuva se aproximando", "Rain approaching", "Lluvia acercándose");
  const byId = (id) => document.getElementById(id);
  const trigger = byId("weather-alert-trigger");
  if (!trigger) return;

  const dialog = byId("weather-alert-dialog");
  const list = byId("weather-alert-list");
  const count = byId("weather-alert-count");
  const toast = byId("radar-arrival-toast");
  const toastText = byId("radar-arrival-message");
  const announcement = byId("radar-arrival-announcement");
  const hour = 60 * 60_000;
  const stormCodes = new Set([95, 96, 97, 99]);
  const strongGust = 60;
  const episodes = new Map();
  let city;
  let forecast;
  let arrival;
  let toastTimer;
  let expiryTimer;

  function weatherTime(value, offset) {
    return typeof value === "string" ? Date.parse(value + "Z") - offset * 1_000 : NaN;
  }

  function forecastAlerts(now) {
    const current = forecast?.current;
    const hourly = forecast?.hourly;
    const offset = forecast?.utc_offset_seconds;
    const reference = weatherTime(current?.time, offset);
    if (!Number.isFinite(reference) || now - reference > 1.5 * hour || reference - now > 0.25 * hour) return null;

    const format = (instant) => {
      const local = new Date(instant + offset * 1_000).toISOString();
      const today = new Date(now + offset * 1_000).toISOString();
      const time = local.slice(11, 16);
      return local.slice(0, 10) === today.slice(0, 10) ? time : time + tr(" de amanhã", " tomorrow", " de mañana");
    };
    const isStormNow = now - reference <= 0.5 * hour && stormCodes.has(current.weather_code);
    const gustNow = now - reference <= 0.5 * hour && current.wind_gusts_10m >= strongGust
      ? current.wind_gusts_10m : 0;
    let stormTime;
    let windEnd;
    let peak = gustNow;
    hourly?.time?.forEach((slot, index) => {
      const instant = weatherTime(slot, offset);
      if (!Number.isFinite(instant) || instant <= now || instant > now + 6 * hour) return;
      if (stormTime === undefined && stormCodes.has(hourly.weather_code?.[index])) stormTime = instant;
      const gust = hourly.wind_gusts_10m?.[index];
      if (gust >= strongGust) {
        windEnd ??= instant;
        peak = Math.max(peak, gust);
      }
    });

    const alerts = [];
    if (isStormNow || stormTime !== undefined) {
      const message = isStormNow ? tr(
        "Trovoadas nas condições atuais estimadas.",
        "Thunderstorms indicated in the estimated current conditions.",
        "Las condiciones actuales estimadas indican tormentas eléctricas."
      ) : tr(
        "Trovoadas previstas por volta de " + format(stormTime) + ".",
        "Thunderstorms expected around " + format(stormTime) + ".",
        "Se esperan tormentas eléctricas alrededor de las " + format(stormTime) + "."
      );
      alerts.push({
        kind: "storm",
        title: tr("Risco de tempestade", "Thunderstorm risk", "Riesgo de tormenta"),
        message,
        source: tr("Previsão · Open-Meteo", "Forecast · Open-Meteo", "Pronóstico · Open-Meteo")
      });
    }
    if (peak >= strongGust) {
      const start = windEnd - hour;
      const period = gustNow >= strongGust ? tr(
        "Rajadas fortes nas condições atuais estimadas.",
        "Strong gusts indicated in the estimated current conditions.",
        "Las condiciones actuales estimadas indican rachas fuertes."
      ) : start <= now ? tr(
        "Rajadas fortes previstas até " + format(windEnd) + ".",
        "Strong gusts expected until " + format(windEnd) + ".",
        "Se esperan rachas fuertes hasta las " + format(windEnd) + "."
      ) : tr(
        "Rajadas fortes previstas entre " + format(start) + " e " + format(windEnd) + ".",
        "Strong gusts expected from " + format(start) + " to " + format(windEnd) + ".",
        "Se esperan rachas fuertes entre las " + format(start) + " y las " + format(windEnd) + "."
      );
      const speed = Math.round(peak) + " km/h";
      alerts.push({
        kind: "wind",
        title: tr("Vento forte", "Strong wind", "Viento fuerte"),
        message: period + " " + tr(
          "Pico estimado de " + speed + " nas próximas 6 horas.",
          "Estimated peak of " + speed + " over the next 6 hours.",
          "Máximo estimado de " + speed + " en las próximas 6 horas."
        ),
        source: tr(
          "Previsão · Open-Meteo · Rajadas a partir de 60 km/h",
          "Forecast · Open-Meteo · Gusts of 60 km/h or more",
          "Pronóstico · Open-Meteo · Rachas de 60 km/h o más"
        )
      });
    }
    return alerts;
  }

  function arrivalMessage(reading, now = Date.now()) {
    const elapsed = Math.floor((now - reading.receivedAt) / 60_000);
    const minimum = Math.max(0, reading.minimumMinutes - elapsed);
    const maximum = Math.max(1, reading.maximumMinutes - elapsed);
    const name = reading.city.name;
    const range = minimum + "–" + maximum + " min";
    return minimum > 0 ? tr(
      "Chegada estimada em " + range + " em " + name + ".",
      "Rain may reach " + name + " in " + range + ".",
      "La lluvia podría llegar a " + name + " en " + range + "."
    ) : tr(
      "Chegada estimada em até " + maximum + " min em " + name + ".",
      "Rain may reach " + name + " within " + maximum + " min.",
      "La lluvia podría llegar a " + name + " en los próximos " + maximum + " min."
    );
  }

  function card({ kind, title, message, source }) {
    const item = document.createElement("article");
    item.className = "weather-alert-item";
    item.dataset.kind = kind;
    const symbol = document.createElement("span");
    symbol.className = "location-toast-icon";
    symbol.setAttribute("aria-hidden", "true");
    const svg = document.querySelector('[data-icon="' + kind + '"] svg');
    if (svg) symbol.append(svg.cloneNode(true));
    const content = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    const metadata = document.createElement("small");
    metadata.textContent = source;
    content.append(heading, paragraph, metadata);
    item.append(symbol, content);
    return item;
  }

  function render() {
    const now = Date.now();
    const weather = forecastAlerts(now);
    const items = weather ? [...weather] : [];
    if (arrival?.validUntil > now) {
      items.unshift({
        kind: "radar", title: approachingRain, message: arrivalMessage(arrival, now),
        source: tr(
          "Estimativa pelo deslocamento observado · RainViewer",
          "Estimate based on observed motion · RainViewer",
          "Estimación basada en el movimiento observado · RainViewer"
        )
      });
    }
    count.hidden = !items.length;
    count.textContent = String(items.length);
    trigger.classList.toggle("has-alerts", items.length > 0);
    const warning = items.length === 1 ? tr("aviso", "alert", "aviso") : tr("avisos", "alerts", "avisos");
    trigger.setAttribute("aria-label", tr("Alertas meteorológicos", "Weather alerts", "Alertas meteorológicas") +
      (items.length ? ", " + items.length + " " + warning : ""));
    if (!dialog.open) return;
    if (items.length) {
      list.replaceChildren(...items.map(card));
    } else {
      const empty = document.createElement("p");
      empty.className = "weather-alert-empty";
      empty.textContent = weather ? tr(
        "A previsão está sem indicação de tempestade ou vento forte para este período.",
        "The forecast shows no thunderstorms or strong winds during this period.",
        "El pronóstico no indica tormentas ni viento fuerte en este periodo."
      ) : tr(
        "Previsão atual indisponível para avaliar tempestade e vento forte.",
        "The current forecast is unavailable for assessing thunderstorms or strong winds.",
        "El pronóstico actual no está disponible para evaluar tormentas ni viento fuerte."
      );
      list.replaceChildren(empty);
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    if (toast.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    toast.hidden = true;
    announcement.textContent = "";
  }

  function resetArrival() {
    clearTimeout(expiryTimer);
    const hadArrival = Boolean(arrival);
    arrival = undefined;
    hideToast();
    if (hadArrival) render();
  }

  function scheduleToast() {
    clearTimeout(toastTimer);
    if (!toast.hidden && !toast.matches(":hover, :focus-within")) {
      toastTimer = setTimeout(hideToast, 12_000);
    }
  }

  document.addEventListener("atmos:radar-arrival", ({ detail }) => {
    if (!detail) {
      resetArrival();
      return;
    }
    if (String(city?.id) !== String(detail.city?.id)) return;
    const now = Date.now();
    if (!(detail.maximumMinutes > 0 && detail.validUntil > now)) {
      resetArrival();
      return;
    }
    for (const [key, expires] of episodes) if (expires <= now) episodes.delete(key);
    const key = String(city.id);
    const existing = episodes.get(key);
    episodes.set(key, Math.max(existing ?? 0, detail.validUntil));
    arrival = { ...detail, receivedAt: now };
    clearTimeout(expiryTimer);
    expiryTimer = setTimeout(resetArrival, detail.validUntil - now);
    const message = arrivalMessage(arrival);
    if (!existing) {
      toastText.textContent = message;
      toast.hidden = false;
      announcement.textContent = approachingRain + ". " + message;
      scheduleToast();
    } else if (!toast.hidden) {
      toastText.textContent = message;
    }
    render();
  });

  function openAlerts() {
    dialog.showModal();
    render();
  }

  trigger.addEventListener("click", openAlerts);
  byId("weather-alert-close").addEventListener("click", () => dialog.close());
  byId("radar-arrival-close").addEventListener("click", hideToast);
  byId("radar-arrival-alerts").addEventListener("click", () => {
    hideToast();
    openAlerts();
  });
  for (const event of ["pointerenter", "pointerleave", "focusin"]) toast.addEventListener(event, scheduleToast);
  toast.addEventListener("focusout", () => queueMicrotask(scheduleToast));
  toast.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideToast();
  });

  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  setInterval(() => { if (!document.hidden) render(); }, 60_000);

  window.AtmosWeatherAlerts = {
    setCity(next) {
      if (city?.id !== next.id) {
        forecast = undefined;
        resetArrival();
      }
      city = next;
      byId("weather-alert-city").textContent = next.name;
      byId("weather-alert-inmet").hidden = !/^(brasil|brazil)$/i.test(next.country ?? "");
      render();
    },
    setForecast(data, live) {
      forecast = live ? data : undefined;
      render();
    }
  };
})();
