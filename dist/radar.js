(() => {
  "use strict";

  const tr = window.AtmosLocale?.t ?? ((message) => message);
  const locale = window.AtmosLocale?.locale ?? "pt-BR";
  const directions = tr("L SE S SO O NO N NE", "E SE S SW W NW N NE", "E SE S SO O NO N NE").split(" ");
  const cardinals = tr(
    "leste sudeste sul sudoeste oeste noroeste norte nordeste",
    "east southeast south southwest west northwest north northeast",
    "este sureste sur suroeste oeste noroeste norte noreste"
  ).split(" ");
  const find = (id) => document.getElementById(id);
  const panel = find("radar-panel");
  const mapElement = find("radar-map");
  const feedback = find("radar-map-feedback");
  const play = find("radar-play");
  const playIcon = find("radar-play-icon");
  const scrub = find("radar-scrubber");
  const clock = find("radar-time");
  const status = find("radar-status");
  const retry = find("radar-retry");
  const center = find("radar-center");
  if (![panel, mapElement, feedback, play, playIcon, scrub, clock, status, retry].every(Boolean)) return;

  const Leaflet = window.L;
  const rainMotion = window.AtmosRainMotion;
  const feed = "https://api.rainviewer.com/public/weather-maps.json";
  const tiles = "https://tilecache.rainviewer.com";
  const regionalZoom = 7;
  const tileSize = 256;
  const pollEvery = 4 * 60_000;
  const staleAfter = 25 * 60_000;
  const fadeOpacity = 0.75;

  const motionSummary = document.createElement("div");
  motionSummary.className = "radar-motion";
  motionSummary.id = "radar-motion";
  motionSummary.setAttribute("role", "status");
  const motionDirection = document.createElement("span");
  motionDirection.className = "radar-motion-direction";
  motionDirection.setAttribute("role", "img");
  const motionLabel = document.createElement("span");
  motionLabel.className = "radar-motion-label";
  motionSummary.append(motionDirection, motionLabel);
  panel.insertBefore(motionSummary, scrub.closest(".radar-timeline"));
  mapElement.setAttribute("aria-describedby", motionSummary.id);

  let visible = false;
  let city;
  let centeredKey;
  let timezone;
  let formatter;
  let map;
  let base;
  let cityMarker;
  let cityLabel;
  let frames = [];
  let index = 0;
  let current;
  let pending;
  let lastAttempt = 0;
  let lastSuccessful = 0;
  let feedError = false;
  let mapError = false;
  let frameError = false;
  let refreshRequest;
  let coverageRequest;
  let motionRequest;
  let motionReading;
  let motionLayer;
  let displayedMotion;
  let lastArrivalKey = null;
  let pollTimer;
  let loopTimer;
  let scrubTimer;
  let playing = false;
  const coverage = new Map();

  const active = () => visible && !document.hidden && Boolean(city);
  const selected = () => frames[index];
  const latest = () => frames.at(-1);

  function setTimezone(value) {
    if (value === timezone && formatter) return;
    const options = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    try {
      formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: value || "UTC" });
      timezone = value || "UTC";
    } catch {
      formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
      timezone = "UTC";
    }
  }

  function drawMotion(reading) {
    if (!motionLayer || reading === displayedMotion) return;
    displayedMotion = reading;
    motionLayer.clearLayers();
    if (!reading?.tracks.length) return;
    const zoom = rainMotion.projectionZoom;
    const origin = map.project([city.latitude, city.longitude], zoom);
    for (const track of reading.tracks) {
      const arrow = document.createElement("span");
      arrow.className = "radar-motion-arrow";
      arrow.style.setProperty("--bearing", Math.atan2(track.vy, track.vx) * 180 / Math.PI + "deg");
      const icon = Leaflet.divIcon({
        html: arrow, className: "radar-motion-marker", iconSize: [30, 30], iconAnchor: [15, 15]
      });
      const point = map.unproject(origin.add([track.x, track.y]), zoom);
      Leaflet.marker(point, { pane: "rainMotion", icon, interactive: false, keyboard: false }).addTo(motionLayer);
    }
  }

  function publishArrival(detail = null) {
    const key = detail && JSON.stringify([
      detail.city.key, detail.city.id, detail.city.name, detail.frameTime,
      detail.minimumMinutes, detail.maximumMinutes, detail.validUntil
    ]);
    if (key === lastArrivalKey) return;
    lastArrivalKey = key;
    document.dispatchEvent(new CustomEvent("atmos:radar-arrival", { detail }));
  }

  function updateMotionSummary(state, label, detail = label, reading = null) {
    const track = reading?.tracks[0];
    const angle = track ? Math.atan2(track.vy, track.vx) : 0;
    if (motionLabel.textContent !== label) motionLabel.textContent = label;
    if (motionSummary.title !== detail) motionSummary.title = detail;
    motionSummary.dataset.state = state;
    motionDirection.hidden = !track;
    if (track) {
      const point = (Math.round(angle / (Math.PI / 4)) + 8) % 8;
      const direction = directions[point];
      const cardinal = cardinals[point];
      if (motionDirection.textContent !== direction) motionDirection.textContent = direction;
      motionDirection.setAttribute("aria-label", tr(
        "Deslocamento para " + cardinal, "Moving " + cardinal, "Desplazamiento hacia el " + cardinal
      ));
      motionDirection.style.setProperty("--bearing", angle * 180 / Math.PI + "deg");
    }
    drawMotion(reading);
    if (state !== "arrival") publishArrival();
  }

  function updateMotion() {
    if (!active()) {
      drawMotion(null);
      publishArrival();
      return;
    }
    if (playing || (selected() && selected().time !== latest()?.time)) {
      updateMotionSummary("history", tr("Trajetória no último quadro", "Track on latest frame", "Trayectoria en la última imagen"));
      return;
    }
    if (!rainMotion || !Leaflet || feedError || (frameError && !pending)) {
      updateMotionSummary("unavailable", tr("Trajetória indisponível", "Track unavailable", "Trayectoria no disponible"));
      return;
    }
    const newest = latest();
    const now = Date.now();
    const frameTime = newest && newest.time * 1_000;
    const frameAge = newest && Math.max(0, (now - frameTime) / 60_000);
    if (coverage.get(city.key) === false) {
      updateMotionSummary("outside", tr("Fora da cobertura de trajetória", "Outside tracking coverage", "Fuera de la cobertura de seguimiento"));
      return;
    }
    if (newest && frameAge * 60_000 > staleAfter) {
      updateMotionSummary("stale", tr("Sem trajetória atualizada", "No recent track", "Sin trayectoria actualizada"), tr(
        "O último quadro disponível tem mais de 25 min.",
        "The latest available frame is more than 25 min old.",
        "La última imagen disponible tiene más de 25 min."
      ));
      return;
    }
    if (!newest || centeredKey !== city.key || current?.frame.time !== newest.time) {
      updateMotionSummary("loading", tr("Aguardando quadro atual…", "Waiting for current frame…", "Esperando la imagen actual…"));
      return;
    }
    const key = city.key + "|" + newest.path;
    if (motionReading?.key !== key) {
      updateMotionSummary("loading", tr("Analisando direção da chuva…", "Tracking rain movement…", "Analizando el movimiento de la lluvia…"));
      if (motionRequest?.key !== key) analyzeMotion(key);
      return;
    }

    const reading = motionReading.result;
    switch (reading.state) {
      case "arrival": {
        const first = Math.max(0, Math.floor((reading.minutes - frameAge - 8) / 5) * 5);
        const last = Math.min(60, Math.max(0, Math.ceil((reading.minutes - frameAge + 12) / 5) * 5));
        const validUntil = frameTime + Math.min(staleAfter, (reading.minutes + 12) * 60_000);
        const upcoming = last > 0 && validUntil > now;
        const range = first + "–" + last + " min";
        const label = !upcoming ? tr("Janela de chegada passou", "Arrival window has passed", "Pasó el intervalo de llegada")
          : first > 0 ? tr("Chegada ~" + range, "Arrival ~" + range, "Llegada ~" + range)
          : tr("Chegada possível até " + last + " min", "Possible arrival within " + last + " min", "Posible llegada en los próximos " + last + " min");
        updateMotionSummary("arrival", label, label + " · " + tr(
          "Estimativa pelo deslocamento observado da chuva, que pode mudar.",
          "Estimated from observed rain movement, which can change.",
          "Estimación basada en el movimiento observado de la lluvia, que puede cambiar."
        ), reading);
        publishArrival(upcoming ? {
          city: { ...city }, minimumMinutes: first, maximumMinutes: last, validUntil, frameTime
        } : null);
        break;
      }
      case "raining":
        updateMotionSummary("raining", tr("Chuva sobre a cidade", "Rain over the city", "Lluvia sobre la ciudad"), tr(
          "O último quadro mostra chuva perto do centro da cidade.",
          "The latest frame shows rain near the city center.",
          "La última imagen muestra lluvia cerca del centro de la ciudad."
        ), reading);
        break;
      case "no-route":
        updateMotionSummary("no-route", tr("Sem rota até a cidade", "Rain not heading toward the city", "La lluvia no se dirige a la ciudad"), tr(
          "O radar identificou a direção da chuva na região, sem trajetória até o centro na próxima hora.",
          "The radar detected rain moving in the area, with no track reaching the city center in the next hour.",
          "El radar detectó lluvia en movimiento en la zona, sin una trayectoria hacia el centro en la próxima hora."
        ), reading);
        break;
      case "uncertain":
        updateMotionSummary("uncertain", tr("Direção da chuva incerta", "Rain direction uncertain", "Dirección de la lluvia incierta"), tr(
          "Há ecos de chuva próximos, sem deslocamento claro entre os quadros.",
          "There are nearby rain echoes, with no clear motion between frames.",
          "Hay ecos de lluvia cercanos, sin un movimiento claro entre las imágenes."
        ));
        break;
      case "clear":
        updateMotionSummary("clear", tr("Sem ecos de chuva próximos", "No nearby rain echoes", "Sin ecos de lluvia cercanos"));
        break;
      case "outside":
        updateMotionSummary("outside", tr("Fora da cobertura de trajetória", "Outside tracking coverage", "Fuera de la cobertura de seguimiento"));
        break;
      default:
        updateMotionSummary("unavailable", tr("Trajetória indisponível", "Track unavailable", "Trayectoria no disponible"));
    }
  }

  function abortMotion() {
    motionRequest?.controller.abort();
    motionRequest = null;
  }

  async function analyzeMotion(key) {
    abortMotion();
    const controller = new AbortController();
    const record = { key, controller };
    motionRequest = record;
    const timeout = setTimeout(() => controller.abort(), 10_000);
    let result;
    try {
      result = await rainMotion.analyze(tiles, frames, city, controller.signal);
    } catch {
      result = { state: "unavailable", tracks: [] };
    } finally {
      clearTimeout(timeout);
    }
    if (motionRequest !== record) return;
    motionRequest = null;
    motionReading = { key, result };
    updateMotion();
  }

  function updateControls() {
    const action = playing ? tr("Pausar histórico do radar", "Pause radar history", "Pausar historial del radar")
      : tr("Reproduzir histórico do radar", "Play radar history", "Reproducir historial del radar");
    play.disabled = frames.length < 2;
    play.setAttribute("aria-label", action);
    play.title = action;
    playIcon.textContent = playing ? "Ⅱ" : "▶";
    scrub.disabled = frames.length < 2;
    scrub.max = String(Math.max(0, frames.length - 1));
    scrub.value = String(index);
    if (center) center.disabled = !map || !city;

    const shown = current?.frame;
    if (shown) {
      const instant = new Date(shown.time * 1000);
      const time = formatter.format(instant) + (timezone === "UTC" ? " UTC" : "");
      clock.textContent = time;
      clock.dateTime = instant.toISOString();
      clock.title = tr("Horário do quadro", "Frame time", "Hora de la imagen") + " · " + time + " · " + timezone;
    } else {
      clock.textContent = "—";
      clock.removeAttribute("datetime");
      clock.removeAttribute("title");
    }
    if (selected()) {
      const time = formatter.format(new Date(selected().time * 1000));
      scrub.setAttribute("aria-valuetext", time + (timezone === "UTC" ? " UTC" : ""));
    } else scrub.removeAttribute("aria-valuetext");

    const isStale = latest() && Date.now() - latest().time * 1000 > staleAfter;
    const notCovered = city && coverage.get(city.key) === false;
    const failed = !Leaflet || feedError || mapError || frameError;
    const loading = tr("Carregando radar…", "Loading radar…", "Cargando radar…");
    const label = !Leaflet ? tr("Mapa indisponível", "Map unavailable", "Mapa no disponible")
      : feedError ? (shown ? tr("Sem atualização", "No update", "Sin actualización") : tr("Radar indisponível", "Radar unavailable", "Radar no disponible"))
      : mapError ? tr("Mapa-base incompleto", "Base map incomplete", "Mapa base incompleto")
      : frameError ? tr("Radar incompleto", "Radar incomplete", "Radar incompleto")
      : notCovered ? tr("Fora da cobertura", "Outside coverage", "Fuera de cobertura")
      : isStale ? tr("Radar desatualizado", "Radar out of date", "Radar desactualizado")
      : shown ? (shown.time === latest()?.time ? tr("Último quadro", "Latest frame", "Última imagen") : tr("Histórico observado", "Past observations", "Historial observado"))
      : loading;
    if (status.textContent !== label) status.textContent = label;
    status.title = notCovered ? tr(
      "A máscara do provedor não indica cobertura de radar no centro da cidade.",
      "The coverage mask supplied by the provider shows no radar coverage in the city center.",
      "La máscara de cobertura del proveedor muestra que el radar no cubre el centro de la ciudad."
    ) : "";
    retry.hidden = !Leaflet || (!feedError && !frameError && !mapError && !isStale);

    const message = !Leaflet ? tr("O mapa não pôde ser carregado.", "Could not load the map.", "No se pudo cargar el mapa.")
      : notCovered ? tr("Cidade fora da cobertura de radar.", "City outside radar coverage.", "Ciudad fuera de la cobertura del radar.")
      : !shown && failed ? tr("O radar não pôde ser carregado.", "Could not load the radar.", "No se pudo cargar el radar.")
      : !shown ? loading
      : "";
    feedback.hidden = !message;
    if (feedback.textContent !== message) feedback.textContent = message;
    updateMotion();
  }

  function ensureMap() {
    if (map || !Leaflet) return;
    map = Leaflet.map(mapElement, {
      zoomControl: false, scrollWheelZoom: false, minZoom: 4, maxZoom: 10,
      maxBounds: [[-85, -180], [85, 180]], maxBoundsViscosity: 1,
      fadeAnimation: false
    });
    Leaflet.control.zoom({
      position: "topleft",
      zoomInTitle: tr("Aproximar mapa", "Zoom in", "Acercar mapa"),
      zoomOutTitle: tr("Afastar mapa", "Zoom out", "Alejar mapa")
    }).addTo(map);
    map.attributionControl.setPrefix(false);
    const motionPane = map.createPane("rainMotion");
    motionPane.style.zIndex = "500";
    motionPane.style.pointerEvents = "none";
    motionLayer = Leaflet.layerGroup().addTo(map);
    base = Leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      noWrap: true, className: "radar-base-tiles",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> '
        + tr("contributors", "contributors", "colaboradores")
    }).addTo(map);
    let baseErrors = 0;
    base.on("loading", () => { baseErrors = 0; });
    base.on("tileerror", () => { baseErrors++; });
    base.on("load", () => {
      mapError = baseErrors > 0;
      updateControls();
    });

    cityLabel = document.createElement("span");
    cityMarker = Leaflet.circleMarker([city.latitude, city.longitude], {
      radius: 5, color: "#fff", weight: 2, fillColor: "#1763ae", fillOpacity: 1,
      interactive: false
    }).addTo(map);
    cityMarker.bindTooltip(cityLabel, {
      permanent: true, direction: "top", offset: [0, -8],
      className: "radar-city-label", interactive: false
    });
  }

  function centerOnCity() {
    if (!map || !city) return;
    const point = [city.latitude, city.longitude];
    map.setView(point, regionalZoom, { animate: false });
    cityLabel.textContent = city.name;
    cityMarker.setLatLng(point);
    centeredKey = city.key;
  }

  async function checkCoverage() {
    if (!map || !active() || coverage.has(city.key) || coverageRequest || !window.createImageBitmap) return;
    const place = city;
    const controller = new AbortController();
    coverageRequest = controller;
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const point = map.project([place.latitude, place.longitude], regionalZoom);
    const x = Math.floor(point.x / tileSize);
    const y = Math.floor(point.y / tileSize);
    try {
      const response = await fetch(tiles + "/v2/coverage/0/256/7/" + x + "/" + y + "/0/0_0.png", {
        signal: controller.signal
      });
      if (!response.ok) return;
      const image = await createImageBitmap(await response.blob());
      try {
        if (controller.signal.aborted || image.width !== tileSize || image.height !== tileSize) return;
        const pixel = document.createElement("canvas");
        pixel.width = pixel.height = 1;
        const context = pixel.getContext("2d");
        const px = Math.floor(point.x - x * tileSize), py = Math.floor(point.y - y * tileSize);
        context.drawImage(image, px, py, 1, 1, 0, 0, 1, 1);
        coverage.set(place.key, context.getImageData(0, 0, 1, 1).data[3] < 128);
      } finally {
        image.close();
      }
    } catch {
      // Coverage is optional. Lack of a mask never implies a dry or unsupported city.
    } finally {
      clearTimeout(timeout);
      if (coverageRequest === controller) coverageRequest = null;
      if (active()) updateControls();
    }
  }

  function cancelPending() {
    if (!pending) return;
    const record = pending;
    pending = null;
    clearTimeout(record.timeout);
    record.layer.remove();
  }

  function finishFrame(record, timedOut = false) {
    if (pending === record) {
      pending = null;
      clearTimeout(record.timeout);
      if (record.loaded > 0) {
        record.layer.setOpacity(fadeOpacity);
        current?.layer.remove();
        current = record;
        frameError = timedOut || record.errors > 0;
      } else {
        record.layer.remove();
        frameError = true;
      }
      updateControls();
      schedulePlayback();
    } else if (current === record) {
      frameError = record.errors > 0;
      updateControls();
    }
  }

  function renderFrame(force = false) {
    const frame = selected();
    if (!active() || !map || !frame) return;
    if (!force && pending?.frame.path === frame.path) return;
    cancelPending();
    if (!force && current?.frame.path === frame.path) {
      updateControls();
      schedulePlayback();
      return;
    }
    const layer = Leaflet.tileLayer(tiles + frame.path + "/512/{z}/{x}/{y}/2/1_0.png", {
      noWrap: true, tileSize: 512, zoomOffset: -1, maxNativeZoom: regionalZoom + 1, maxZoom: 10, opacity: 0,
      keepBuffer: 0, updateWhenIdle: true, zIndex: 3
    });
    const record = { layer, frame, loaded: 0, errors: 0 };
    layer.on("loading", () => { record.loaded = record.errors = 0; });
    layer.on("tileload", () => { record.loaded++; });
    layer.on("tileerror", () => { record.errors++; });
    layer.on("load", () => finishFrame(record));
    record.timeout = setTimeout(() => finishFrame(record, true), 10_000);
    pending = record;
    layer.addTo(map);
  }

  function stopPlayback() {
    clearTimeout(loopTimer);
    loopTimer = undefined;
    playing = false;
    updateControls();
  }

  function schedulePlayback() {
    clearTimeout(loopTimer);
    if (!playing || !active() || pending || frames.length < 2) return;
    if (frameError) {
      stopPlayback();
      return;
    }
    loopTimer = setTimeout(() => {
      index = (index + 1) % frames.length;
      updateControls();
      renderFrame();
    }, index === frames.length - 1 ? 1_200 : 740);
  }

  function validateFrames(payload) {
    if (payload?.host !== tiles || !Array.isArray(payload.radar?.past)) return [];
    const valid = payload.radar.past.filter((frame) => frame && Number.isSafeInteger(frame.time) &&
      frame.time > 0 && frame.time < 4_000_000_000 && typeof frame.path === "string" &&
      /^\/v2\/radar\/[a-zA-Z0-9_-]{1,96}$/.test(frame.path));
    return [...new Map(valid.map((frame) => [frame.time, frame])).values()]
      .sort((a, b) => a.time - b.time).slice(-13);
  }

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!active() || !Leaflet) return;
    pollTimer = setTimeout(refreshFrames, Math.max(0, lastAttempt + pollEvery - Date.now()));
  }

  async function refreshFrames() {
    if (!active() || !Leaflet || refreshRequest) return;
    const controller = new AbortController();
    refreshRequest = controller;
    lastAttempt = Date.now();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(feed, { signal: controller.signal, cache: "no-cache" });
      if (!response.ok) throw new Error("Radar feed unavailable");
      const incoming = validateFrames(await response.json());
      if (!incoming.length) throw new Error("No radar frames");
      if (!active() || refreshRequest !== controller) return;
      const stamp = selected()?.time;
      const followsLatest = !stamp || (stamp === latest()?.time && !playing);
      frames = incoming;
      if (followsLatest) index = frames.length - 1;
      else {
        const nextIndex = frames.findIndex((frame) => frame.time >= stamp);
        index = nextIndex < 0 ? frames.length - 1 : nextIndex;
      }
      lastSuccessful = Date.now();
      feedError = false;
      updateControls();
      renderFrame();
    } catch {
      if (refreshRequest === controller && active()) {
        feedError = true;
        updateControls();
      }
    } finally {
      clearTimeout(timeout);
      if (refreshRequest === controller) {
        refreshRequest = null;
        schedulePoll();
      }
    }
  }

  function suspend() {
    clearTimeout(pollTimer);
    clearTimeout(scrubTimer);
    stopPlayback();
    cancelPending();
    refreshRequest?.abort();
    refreshRequest = null;
    coverageRequest?.abort();
    coverageRequest = null;
    abortMotion();
  }

  function resume() {
    if (!active()) return;
    ensureMap();
    if (map) {
      map.invalidateSize({ pan: false, animate: false });
      if (centeredKey !== city.key) centerOnCity();
      checkCoverage();
      if (frames.length) renderFrame();
      if (!lastSuccessful || Date.now() - lastAttempt >= pollEvery) refreshFrames();
      else schedulePoll();
    }
    updateControls();
  }

  play.addEventListener("click", () => {
    if (playing) {
      stopPlayback();
    } else if (frames.length > 1 && active()) {
      playing = true;
      if (index === frames.length - 1) index = 0;
      updateControls();
      renderFrame();
    }
  });

  scrub.addEventListener("input", () => {
    const next = Number(scrub.value);
    clearTimeout(scrubTimer);
    stopPlayback();
    index = next;
    updateControls();
    scrubTimer = setTimeout(renderFrame, 110);
  });

  retry.addEventListener("click", () => {
    if (!active()) return;
    motionReading = null;
    if (mapError) base?.redraw();
    if (frameError) renderFrame(true);
    refreshFrames();
  });

  center?.addEventListener("click", centerOnCity);
  new ResizeObserver(() => {
    if (map && active()) map.invalidateSize({ pan: false, animate: false });
  }).observe(mapElement);
  document.addEventListener("visibilitychange", () => {
    if (active()) resume();
    else suspend();
  });

  setTimezone();
  updateControls();

  window.AtmosRadar = {
    setVisible(value) {
      const next = Boolean(value);
      if (visible === next) return;
      visible = next;
      if (active()) resume();
      else suspend();
    },

    setCity(value, timeZone) {
      if (!value || !Number.isFinite(value.latitude) || !Number.isFinite(value.longitude)) return;
      const latitude = Math.max(-85, Math.min(85, value.latitude));
      const longitude = Math.max(-180, Math.min(180, value.longitude));
      const key = latitude + "," + longitude;
      const changed = city?.key !== key;
      if (changed || city.id !== value.id) publishArrival();
      city = { id: value.id, key, latitude, longitude, name: String(value.name || tr("Cidade selecionada", "Selected city", "Ciudad seleccionada")) };
      setTimezone(timeZone || value.timezone);
      if (changed) {
        clearTimeout(scrubTimer);
        stopPlayback();
        cancelPending();
        abortMotion();
        motionReading = null;
        coverageRequest?.abort();
        coverageRequest = null;
        index = Math.max(0, frames.length - 1);
        frameError = false;
      }
      if (active()) {
        if (!changed && cityLabel) cityLabel.textContent = city.name;
        resume();
      }
    }
  };
})();
