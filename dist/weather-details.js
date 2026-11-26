(() => {
  const tr = window.AtmosLocale?.t ?? ((message) => message);
  const locale = window.AtmosLocale?.locale ?? "pt-BR";
  const trigger = document.getElementById("weather-details-trigger");
  if (!trigger) return;

  const dialog = document.createElement("dialog");
  dialog.className = "weather-details-dialog";
  dialog.id = "weather-details-dialog";
  dialog.setAttribute("aria-labelledby", "weather-details-title");
  dialog.innerHTML = [
    '<header class="weather-details-header">',
    '  <div><p class="eyebrow" id="weather-details-city"></p>',
    '  <h2 id="weather-details-title">' + tr("Detalhes da previsão", "Forecast details", "Detalles del pronóstico") + '</h2>',
    '  <p class="weather-details-reference" id="weather-details-reference"></p></div>',
    '  <button type="button" class="tool-button weather-details-close" aria-label="' + tr("Fechar detalhes da previsão", "Close forecast details", "Cerrar detalles del pronóstico") + '" autofocus>',
    '    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    '  </button>',
    '</header>',
    '<div class="weather-details-tabs" role="tablist" aria-label="' + tr("Detalhes meteorológicos", "Weather details", "Detalles meteorológicos") + '">',
    '  <button type="button" role="tab" id="weather-details-tab-atmosphere" aria-controls="weather-details-atmosphere" aria-selected="true">' + tr("Atmosfera", "Atmosphere", "Atmósfera") + '</button>',
    '  <button type="button" role="tab" id="weather-details-tab-rain" aria-controls="weather-details-rain" aria-selected="false" tabindex="-1">' + tr("Chuva e vento", "Rain and wind", "Lluvia y viento") + '</button>',
    '  <button type="button" role="tab" id="weather-details-tab-air" aria-controls="weather-details-air" aria-selected="false" tabindex="-1">' + tr("Qualidade do ar", "Air quality", "Calidad del aire") + '</button>',
    '</div>',
    '<div class="weather-details-scroll">',
    '  <section role="tabpanel" id="weather-details-atmosphere" aria-labelledby="weather-details-tab-atmosphere" tabindex="0"></section>',
    '  <section role="tabpanel" id="weather-details-rain" aria-labelledby="weather-details-tab-rain" tabindex="0" hidden></section>',
    '  <section role="tabpanel" id="weather-details-air" aria-labelledby="weather-details-tab-air" tabindex="0" hidden></section>',
    '</div>',
    '<footer class="weather-details-footer">' + tr("Previsões de modelos", "Model forecasts", "Pronósticos de modelos") + ' · <a href="https://open-meteo.com/en/docs" target="_blank" rel="noopener noreferrer">Open-Meteo</a></footer>'
  ].join("\n");
  document.body.append(dialog);
  trigger.setAttribute("aria-controls", dialog.id);

  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  const panels = [...dialog.querySelectorAll('[role="tabpanel"]')];
  const scrollArea = dialog.querySelector(".weather-details-scroll");
  const cityLabel = dialog.querySelector("#weather-details-city");
  const reference = dialog.querySelector("#weather-details-reference");
  const airCache = new Map();
  const airLife = 30 * 60 * 1000;
  const airFields = "european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,dust";
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const shortDate = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const atTime = tr(" às ", " at ", " a las ");
  const bearings = ["N", "NE", tr("L", "E", "E"), "SE", "S", tr("SO", "SW", "SO"), tr("O", "W", "O"), tr("NO", "NW", "NO")];
  const airLevels = [
    tr("Boa", "Good", "Buena"),
    tr("Razoável", "Fair", "Aceptable"),
    tr("Moderada", "Moderate", "Moderada"),
    tr("Ruim", "Poor", "Mala"),
    tr("Muito ruim", "Very poor", "Muy mala"),
    tr("Extremamente ruim", "Extremely poor", "Extremadamente mala")
  ];
  const uvLevels = [
    tr("Baixo", "Low", "Bajo"),
    tr("Moderado", "Moderate", "Moderado"),
    tr("Alto", "High", "Alto"),
    tr("Muito alto", "Very high", "Muy alto"),
    tr("Extremo", "Extreme", "Extremo")
  ];
  const uvThresholds = [3, 6, 8, 11];

  let context = {};
  let tabIndex = 0;
  let opener;
  let airRequest;
  let airRequestKey;

  function node(name, content, className) {
    const element = document.createElement(name);
    if (className) element.className = className;
    if (content != null) element.textContent = content;
    return element;
  }

  function metric(value, unit = "") {
    return Number.isFinite(value) ? number.format(value) + (unit ? "\u00a0" + unit : "") : "—";
  }

  function clock(iso) {
    return typeof iso === "string" && iso.length >= 16 ? iso.slice(11, 16) : "—";
  }

  function day(iso, formatter = shortDate) {
    if (typeof iso !== "string") return "—";
    const date = new Date(iso.slice(0, 10) + "T12:00:00Z");
    return Number.isFinite(date.getTime()) ? formatter.format(date) : "—";
  }

  function duration(seconds) {
    if (!Number.isFinite(seconds)) return "—";
    const minutes = Math.max(0, Math.round(seconds / 60));
    return Math.floor(minutes / 60) + " h " + (minutes % 60) + " min";
  }

  function temperature(celsius) {
    if (!Number.isFinite(celsius)) return "—";
    const fahrenheit = context.tempUnit === "F";
    return metric(fahrenheit ? celsius * 1.8 + 32 : celsius, fahrenheit ? "°F" : "°C");
  }

  function direction(degrees) {
    if (!Number.isFinite(degrees)) return "—";
    return bearings[Math.round(((degrees % 360) + 360) % 360 / 45) % bearings.length] + " · " + metric(degrees, "°");
  }

  function uvCategory(value) {
    if (!Number.isFinite(value)) return "";
    return uvLevels[uvThresholds.filter((threshold) => value >= threshold).length];
  }

  function localTime(iso, start) {
    return typeof iso === "string" && iso.slice(0, 10) !== start?.slice(0, 10)
      ? day(iso) + " · " + clock(iso)
      : clock(iso);
  }

  function outlookPoint(hourly, time) {
    const firstFuture = hourly?.time?.findIndex((slot) => slot > time) ?? -1;
    if (firstFuture >= 0) return { previous: firstFuture - 1, next: firstFuture };
    return { previous: (hourly?.time?.length || 0) - 1, next: hourly?.time?.length || 0 };
  }

  function section(panel, title, note = "") {
    panel.append(node("h3", title, "weather-details-section-title"));
    if (note) panel.append(node("p", note, "weather-details-note"));
  }

  function grid(panel, items) {
    const list = node("dl", null, "weather-details-grid");
    for (const [label, value, note] of items) {
      const entry = node("div", null, "weather-details-metric");
      entry.append(node("dt", label), node("dd", value));
      if (note && value !== "—") entry.append(node("dd", note, "weather-details-metric-note"));
      list.append(entry);
    }
    panel.append(list);
  }

  function table(panel, label, headers, rows) {
    const wrap = node("div", null, "weather-details-table-wrap");
    const table = node("table", null, "weather-details-table");
    table.setAttribute("aria-label", label);
    const head = table.createTHead().insertRow();
    headers.forEach((name) => {
      const heading = node("th", name);
      heading.scope = "col";
      head.append(heading);
    });
    const body = table.createTBody();
    rows.forEach(([name, ...values]) => {
      const row = body.insertRow();
      const heading = node("th", name);
      heading.scope = "row";
      row.append(heading, ...values.map((value) => node("td", value)));
    });
    wrap.append(table);
    panel.append(wrap);
  }

  function message(panel, label) {
    const status = node("p", label, "weather-details-message");
    status.setAttribute("role", "status");
    panel.replaceChildren(status);
  }

  function renderAtmosphere(panel, forecast) {
    const { current, daily, hourly } = forecast;
    const today = daily.time.indexOf(current.time.slice(0, 10));
    const { previous } = outlookPoint(hourly, current.time);
    const currentHour = clock(hourly.time[previous]);
    const humidity = metric(current.relative_humidity_2m, "%");
    const visibility = hourly.visibility?.[previous];
    const uv = hourly.uv_index?.[previous];
    const maxUV = daily.uv_index_max?.[today];
    const hourNote = tr("Às ", "At ", "A las ") + currentHour;
    section(panel, tr("Condições locais", "Local conditions", "Condiciones locales"));
    grid(panel, [
      [tr("Temperatura", "Temperature", "Temperatura"), temperature(current.temperature_2m)],
      [tr("Sensação térmica", "Feels like", "Sensación térmica"), temperature(current.apparent_temperature)],
      [tr("Umidade relativa", "Relative humidity", "Humedad relativa"), humidity],
      [tr("Ponto de orvalho", "Dew point", "Punto de rocío"), temperature(hourly.dew_point_2m?.[previous]), hourNote],
      [tr("Visibilidade", "Visibility", "Visibilidad"), Number.isFinite(visibility) ? metric(visibility / 1000, "km") : "—", hourNote],
      [tr("Pressão local", "Surface pressure", "Presión en superficie"), metric(current.surface_pressure, "hPa")],
      [tr("Pressão ao nível do mar", "Sea-level pressure", "Presión al nivel del mar"), metric(current.pressure_msl, "hPa")],
      [tr("Cobertura de nuvens", "Cloud cover", "Nubosidad"), metric(current.cloud_cover, "%")]
    ]);
    section(panel, tr("Camadas de nuvens às ", "Cloud layers at ", "Capas de nubes a las ") + currentHour);
    grid(panel, [
      [tr("Nuvens baixas", "Low clouds", "Nubes bajas"), metric(hourly.cloud_cover_low?.[previous], "%"), tr("Até 3 km", "Up to 3 km", "Hasta 3 km")],
      [tr("Nuvens médias", "Mid-level clouds", "Nubes medias"), metric(hourly.cloud_cover_mid?.[previous], "%"), tr("De 3 a 8 km", "3–8 km", "De 3 a 8 km")],
      [tr("Nuvens altas", "High clouds", "Nubes altas"), metric(hourly.cloud_cover_high?.[previous], "%"), tr("Acima de 8 km", "Above 8 km", "Por encima de 8 km")]
    ]);
    section(panel, tr("Sol e radiação hoje", "Sun and radiation today", "Sol y radiación de hoy"));
    grid(panel, [
      [tr("Índice UV às ", "UV index at ", "Índice UV a las ") + currentHour, metric(uv), uvCategory(uv)],
      [tr("Máximo de UV no dia", "Daily UV maximum", "Índice UV máximo del día"), metric(maxUV), uvCategory(maxUV)],
      [tr("Nascer do Sol", "Sunrise", "Amanecer"), clock(daily.sunrise?.[today])],
      [tr("Pôr do Sol", "Sunset", "Atardecer"), clock(daily.sunset?.[today])],
      [tr("Duração do dia", "Daylight duration", "Duración del día"), duration(daily.daylight_duration?.[today])],
      [tr("Tempo com sol direto", "Direct sunshine duration", "Duración de sol directo"), duration(daily.sunshine_duration?.[today])]
    ]);
  }

  function renderPrecipitation(panel, forecast) {
    const { current, daily, hourly } = forecast;
    const today = Math.max(0, daily.time.indexOf(current.time.slice(0, 10)));
    const { next } = outlookPoint(hourly, current.time);
    const hours = hourly.time.slice(next, next + 24);
    const series = (key) => hours.map((_, offset) => hourly[key]?.[next + offset]);
    const complete = (values) => values.length === 24 && values.every(Number.isFinite);
    const sum = (key) => {
      const values = series(key);
      return complete(values) ? values.reduce((total, value) => total + value, 0) : null;
    };
    const peak = (key) => {
      const values = series(key);
      if (!complete(values)) return { value: null, note: "" };
      const value = Math.max(...values);
      const note = value > 0 ? tr("Até ", "Through ", "Hasta ") + localTime(hours[values.indexOf(value)], current.time) : "";
      return { value, note };
    };
    const precip = peak("precipitation");
    const probability = peak("precipitation_probability");
    const gust = peak("wind_gusts_10m");
    const cape = peak("cape");
    const interval = current.interval;
    const windDirection = direction(current.wind_direction_10m);
    section(panel, tr("Condições locais", "Local conditions", "Condiciones locales"));
    grid(panel, [
      [tr("Volume recente", "Recent precipitation", "Precipitación reciente"), metric(current.precipitation, "mm"), Number.isFinite(interval) ? tr("Últimos ", "Last ", "Últimos ") + Math.round(interval / 60) + " min" : ""],
      [tr("Vento", "Wind", "Viento"), metric(current.wind_speed_10m, "km/h"), windDirection === "—" ? "" : tr("De ", "From ", "Del ") + windDirection],
      [tr("Rajada", "Wind gust", "Racha de viento"), metric(current.wind_gusts_10m, "km/h")]
    ]);
    section(panel, tr("Próximas 24 horas", "Next 24 hours", "Próximas 24 horas"),
      tr("Totais e probabilidades se referem à hora anterior ao horário indicado.", "Totals and probabilities refer to the hour before the time shown.", "Los totales y las probabilidades corresponden a la hora anterior a la indicada."));
    grid(panel, [
      [tr("Precipitação acumulada", "Total precipitation", "Precipitación acumulada"), metric(sum("precipitation"), "mm")],
      [tr("Chuva de larga escala", "Large-scale rain", "Lluvia a gran escala"), metric(sum("rain"), "mm")],
      [tr("Pancadas", "Showers", "Chubascos"), metric(sum("showers"), "mm")],
      [tr("Maior volume em 1 hora", "Peak hourly precipitation", "Máxima precipitación en una hora"), metric(precip.value, "mm"), precip.note],
      [tr("Maior chance de precipitação", "Highest precipitation chance", "Mayor probabilidad de precipitación"), metric(probability.value, "%"), probability.note],
      [tr("Maior rajada", "Strongest wind gust", "Racha máxima"), metric(gust.value, "km/h"), gust.note],
      [tr("CAPE máximo", "Maximum CAPE", "CAPE máximo"), metric(cape.value, "J/kg"), tr("Energia disponível para convecção", "Convective available potential energy", "Energía potencial convectiva disponible")]
    ]);
    if (hours.length) {
      table(panel, tr("Chuva e vento hora a hora", "Hourly rain and wind", "Lluvia y viento por hora"),
        [tr("Até", "Through", "Hasta"), tr("Volume (mm)", "Amount (mm)", "Volumen (mm)"), tr("Chance (%)", "Chance (%)", "Probabilidad (%)"), tr("Rajada (km/h)", "Gust (km/h)", "Racha (km/h)")],
        hours.map((time, offset) => [
          localTime(time, offset > 0 ? hours[offset - 1] : current.time),
          metric(hourly.precipitation?.[next + offset]),
          metric(hourly.precipitation_probability?.[next + offset]),
          metric(hourly.wind_gusts_10m?.[next + offset])
        ]));
    }
    section(panel, tr("Próximos 7 dias", "Next 7 days", "Próximos 7 días"),
      tr("A chance e a rajada correspondem aos maiores valores de cada dia.", "Chance and gusts show the highest values for each day.", "La probabilidad y las rachas muestran los valores máximos de cada día."));
    table(panel, tr("Chuva e vento por dia", "Daily rain and wind", "Lluvia y viento por día"),
      [tr("Dia", "Day", "Día"), "Total (mm)", tr("Chance (%)", "Chance (%)", "Probabilidad (%)"), tr("Horas de chuva", "Rain hours", "Horas de lluvia"), tr("Rajada (km/h)", "Gust (km/h)", "Racha (km/h)"), tr("Vento de", "Wind from", "Viento del")],
      daily.time.slice(today, today + 7).map((date, offset) => {
        const index = today + offset;
        return [
          day(date, weekday),
          metric(daily.precipitation_sum?.[index]),
          metric(daily.precipitation_probability_max?.[index]),
          metric(daily.precipitation_hours?.[index]),
          metric(daily.wind_gusts_10m_max?.[index]),
          direction(daily.wind_direction_10m_dominant?.[index])
        ];
      }));
  }

  function airBand(value) {
    if (!Number.isFinite(value)) return -1;
    const band = [20, 40, 60, 80, 100].findIndex((limit) => value <= limit);
    return band < 0 ? airLevels.length - 1 : band;
  }

  function renderAir(panel, data) {
    const { current, hourly } = data;
    const index = current.european_aqi;
    const band = airBand(index);
    section(panel, tr("Qualidade do ar", "Air quality", "Calidad del aire"),
      tr("Estimativa regional do modelo CAMS Global (~45 km).", "Regional estimate from the CAMS Global model (~45 km).", "Estimación regional del modelo CAMS Global (~45 km)."));
    const badge = node("div", null, "weather-details-air-badge");
    badge.dataset.band = band;
    const reading = node("div");
    reading.append(node("strong", metric(index)), node("span", band < 0 ? tr("Índice indisponível", "Index unavailable", "Índice no disponible") : airLevels[band]));
    badge.append(reading, node("p", tr("Índice europeu (EAQI)", "European Air Quality Index (EAQI)", "Índice europeo (EAQI)") + " · " + day(current.time) + atTime + clock(current.time)));
    panel.append(badge);
    section(panel, tr("Concentração de poluentes", "Pollutant concentrations", "Concentraciones de contaminantes"));
    grid(panel, [
      [tr("Partículas finas PM₂,₅", "Fine particles PM₂.₅", "Partículas finas PM₂,₅"), metric(current.pm2_5, "µg/m³")],
      [tr("Partículas PM₁₀", "Particles PM₁₀", "Partículas PM₁₀"), metric(current.pm10, "µg/m³")],
      [tr("Ozônio (O₃)", "Ozone (O₃)", "Ozono (O₃)"), metric(current.ozone, "µg/m³")],
      [tr("Dióxido de nitrogênio (NO₂)", "Nitrogen dioxide (NO₂)", "Dióxido de nitrógeno (NO₂)"), metric(current.nitrogen_dioxide, "µg/m³")],
      [tr("Dióxido de enxofre (SO₂)", "Sulfur dioxide (SO₂)", "Dióxido de azufre (SO₂)"), metric(current.sulphur_dioxide, "µg/m³")],
      [tr("Monóxido de carbono (CO)", "Carbon monoxide (CO)", "Monóxido de carbono (CO)"), metric(current.carbon_monoxide, "µg/m³")],
      [tr("Poeira mineral", "Mineral dust", "Polvo mineral"), metric(current.dust, "µg/m³")]
    ]);
    const { next } = outlookPoint(hourly, current.time);
    const outlook = hourly?.time?.slice(next, next + 24) ?? [];
    const samples = outlook
      .map((time, offset) => [time, hourly.european_aqi?.[next + offset]])
      .filter((_, offset) => offset % 3 === 0);
    if (samples.some(([, value]) => Number.isFinite(value))) {
      section(panel, tr("EAQI nas próximas 24 horas", "EAQI for the next 24 hours", "EAQI para las próximas 24 horas"),
        tr("Horários locais, em intervalos de 3 horas.", "Local times, at 3-hour intervals.", "Horas locales, en intervalos de 3 horas."));
      const points = node("ul", null, "weather-details-air-chart");
      const maximum = Math.max(100, ...samples.map(([, value]) => Number.isFinite(value) ? value : 0));
      samples.forEach(([time, value]) => {
        const point = node("li");
        const bar = node("span", null, "weather-details-air-bar");
        bar.setAttribute("aria-hidden", "true");
        bar.dataset.band = airBand(value);
        bar.style.setProperty("--ea-height", Number.isFinite(value) ? Math.max(4, value / maximum * 100) + "%" : "0%");
        const timeLabel = node("span", clock(time), "weather-details-air-hour");
        timeLabel.setAttribute("aria-label", day(time) + atTime + clock(time));
        point.append(node("strong", metric(value)), bar, timeLabel);
        points.append(point);
      });
      panel.append(points);
    }
    const source = node("p", tr("Dados de qualidade do ar", "Air quality data", "Datos de calidad del aire") + " · ", "weather-details-note weather-details-source");
    const link = node("a", "Copernicus CAMS");
    link.href = "https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts?tab=overview";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    source.append(link);
    panel.append(source);
  }

  function airKey(city) {
    return city && Number.isFinite(city.latitude) && Number.isFinite(city.longitude)
      ? city.latitude + "," + city.longitude
      : "";
  }

  function stopAir() {
    airRequest?.abort();
    airRequest = undefined;
    airRequestKey = undefined;
  }

  async function loadAir(panel) {
    const city = context.city;
    const key = airKey(city);
    if (!key) {
      message(panel, tr("Selecione uma cidade para consultar a qualidade do ar.", "Select a city to check air quality.", "Selecciona una ciudad para consultar la calidad del aire."));
      return;
    }
    const cached = airCache.get(key);
    if (cached && Date.now() - cached.received < airLife) {
      renderAir(panel, cached.data);
      return;
    }
    message(panel, tr("Consultando qualidade do ar…", "Loading air quality…", "Consultando la calidad del aire…"));
    if (airRequestKey === key) return;
    stopAir();
    const request = new AbortController();
    airRequest = request;
    airRequestKey = key;
    const params = new URLSearchParams({
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: "auto",
      forecast_days: "3",
      domains: "cams_global",
      current: airFields,
      hourly: "european_aqi"
    });
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)]);
      const response = await fetch("https://air-quality-api.open-meteo.com/v1/air-quality?" + params, { signal });
      if (!response.ok) throw new Error("Resposta HTTP " + response.status);
      const data = await response.json();
      if (!data?.current?.time || !airFields.split(",").some((field) => Number.isFinite(data.current[field]))) {
        throw new Error("Previsão de qualidade do ar incompleta");
      }
      if (request.signal.aborted) return;
      if (airCache.size >= 20) airCache.delete(airCache.keys().next().value);
      airCache.set(key, { data, received: Date.now() });
      if (dialog.open && tabIndex === 2 && airKey(context.city) === key) {
        panel.replaceChildren();
        renderAir(panel, data);
      }
    } catch {
      if (request.signal.aborted || !dialog.open || tabIndex !== 2 || airKey(context.city) !== key) return;
      message(panel, tr("Qualidade do ar indisponível no momento.", "Air quality is currently unavailable.", "La calidad del aire no está disponible en este momento."));
      const retry = node("button", tr("Tentar novamente", "Try again", "Volver a intentar"), "weather-details-retry");
      retry.type = "button";
      retry.addEventListener("click", () => {
        panel.focus();
        void loadAir(panel);
      });
      panel.append(retry);
    } finally {
      if (airRequest === request) {
        airRequest = undefined;
        airRequestKey = undefined;
      }
    }
  }

  function render(focus = false) {
    const { city, forecast, live } = context;
    cityLabel.textContent = city?.name || tr("Cidade selecionada", "Selected city", "Ciudad seleccionada");
    const time = forecast?.current?.time;
    reference.textContent = time
      ? (live === false
        ? tr("Previsão salva de ", "Saved forecast from ", "Pronóstico guardado del ")
        : tr("Previsão para ", "Forecast for ", "Pronóstico para el ")) + day(time) + atTime + clock(time)
      : tr("Aguardando dados meteorológicos", "Waiting for weather data", "Esperando datos meteorológicos");
    tabs.forEach((tab, index) => {
      const selected = index === tabIndex;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });
    const panel = panels[tabIndex];
    panel.replaceChildren();
    if (tabIndex === 2) void loadAir(panel);
    else if (!forecast?.current?.time) message(panel, tr("Previsão indisponível no momento.", "The forecast is currently unavailable.", "El pronóstico no está disponible en este momento."));
    else if (tabIndex === 0) renderAtmosphere(panel, forecast);
    else renderPrecipitation(panel, forecast);
    if (focus) {
      scrollArea.scrollTop = 0;
      tabs[tabIndex].focus();
    }
  }

  function switchTab(index) {
    if (tabIndex !== index) {
      tabIndex = index;
      render(true);
    }
  }

  function open(button = trigger) {
    if (dialog.open) return;
    opener = button;
    tabIndex = 0;
    render();
    scrollArea.scrollTop = 0;
    dialog.showModal();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => switchTab(index));
    tab.addEventListener("keydown", (event) => {
      const moves = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (!Object.prototype.hasOwnProperty.call(moves, event.key)) return;
      event.preventDefault();
      switchTab(moves[event.key]);
    });
  });
  dialog.querySelector(".weather-details-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    stopAir();
    const target = opener?.getClientRects?.().length ? opener : trigger;
    target.focus({ preventScroll: true });
  });
  trigger.addEventListener("click", () => open(trigger));

  window.AtmosWeatherDetails = {
    open,
    setContext(next) {
      const changedCity = airKey(next.city) !== airKey(context.city);
      context = next;
      if (changedCity) stopAir();
      if (dialog.open) render();
    }
  };
})();
