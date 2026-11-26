"use strict";

const $ = (id) => document.getElementById(id);
const tr = window.AtmosLocale?.t ?? ((message) => message);
const uiLocale = window.AtmosLocale?.locale ?? "pt-BR";
const uiLanguage = window.AtmosLocale?.language ?? "pt";
const iconPaths = {
  brand: '<path d="M5 16a4 4 0 1 1 1.3-7.8 5.7 5.7 0 0 1 10.8 1.1A3.5 3.5 0 1 1 18 16H5Z"/><path d="M8 20h8"/>',
  weather: '<path d="M7 18a4 4 0 1 1 1-7.9 6 6 0 0 1 11.4 1.4A3.3 3.3 0 0 1 19 18Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  bars: '<path d="M4 4v16h16M8 16v-4m5 4V8m5 8V5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  wind: '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2.5 2.5 0 1 1-2.5 2.5M4 16h7a2.5 2.5 0 1 1-2.5 2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.1"/>',
  activity: '<path d="M3 12h4l2-6 4 13 3-7h5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  locate: '<circle cx="12" cy="12" r="7"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/><circle cx="12" cy="12" r="2.3"/>',
  radar: '<path d="M20.1 8.4a9 9 0 1 1-4.5-4.5M16.2 9.9a4.7 4.7 0 1 1-2.1-2.1M12 12l8-8"/><circle cx="12" cy="12" r="1.2"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 10h18c0-3-3-3-3-10m-8 13a2.2 2.2 0 0 0 4 0"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6M20 5v6h-6"/>',
  up: '<path d="m7 13 5-5 5 5m-5-5v10"/>',
  down: '<path d="m7 11 5 5 5-5m-5 5V6"/>',
  thermometer: '<path d="M9 13.5V5a3 3 0 0 1 6 0v8.5a5 5 0 1 1-6 0ZM12 9v7"/><circle cx="12" cy="17" r="1.3"/>',
  pressure: '<path d="M5.6 18a8 8 0 1 1 12.8 0H5.6ZM12 7v1.5m-4.5 1 1 1m8-1-1 1M12 14l2.8-2.7"/><circle cx="12" cy="14" r="1"/>',
  eye: '<path d="M2.5 12s3.2-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.2 5.5-9.5 5.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  droplet: '<path d="M12 3C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-12Z"/><path d="M8 15a4 4 0 0 0 3 3.7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>',
  partly: '<path d="M11 8a4 4 0 1 1 6 4m-2-10v1m6 2-1 1m2 4h-1M8 5l1 1M6 19h11a3 3 0 1 0-.4-6 5 5 0 0 0-9.5.5A2.9 2.9 0 1 0 6 19Z"/>',
  rain: '<path d="M6.5 15.8a3.5 3.5 0 1 1 .5-7 5.5 5.5 0 0 1 10.5 1.2 3 3 0 1 1 .5 5.9h-1.5M8 17l-1 2m5-2-1.5 3m5-3-1 2"/>',
  storm: '<path d="M7 15a3.5 3.5 0 1 1 0-7 5.4 5.4 0 0 1 10.5 1.4A2.8 2.8 0 1 1 18 15m-5-2-3 4h4l-3 4"/>',
  snow: '<path d="M12 2v20M4 7l16 10M4 17 20 7m-10-3 2 2 2-2m-4 16 2-2 2 2"/>',
  fog: '<path d="M6 12a3 3 0 0 1 2-5 5 5 0 0 1 9 1 3 3 0 0 1 3 4M3 15h18M5 19h14"/>',
  moon: '<path d="M20 15a8 8 0 1 1-10.5-10.5A7 7 0 0 0 20 15Z"/>',
  "compass-arrow": '<path d="m12 3 5 16-5-3-5 3Z" fill="currentColor" stroke-width="1"/>',
  pause: '<path d="M9 5v14M15 5v14" stroke-width="2.5"/>',
  play: '<path d="m8 5 11 7-11 7Z" fill="currentColor"/>',
  sparkles: '<path d="M9 3v6M6 6h6m6 5v7m-3.5-3.5h7M6 14v5m-2.5-2.5h5"/>',
  speaker: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 1a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  "chevrons-left": '<path d="m11 6-6 6 6 6m8-12-6 6 6 6" stroke-width="2"/>',
  "chevrons-right": '<path d="m5 6 6 6-6 6m8-12 6 6-6 6" stroke-width="2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + iconPaths[name] + '</svg>';
}
document.querySelectorAll("[data-icon]").forEach((element) => { element.innerHTML = icon(element.dataset.icon); });

const saoPaulo = { id: 3448439, name: "São Paulo", admin1: "São Paulo", country: "Brasil", latitude: -23.5505, longitude: -46.6333, timezone: "America/Sao_Paulo" };
const presetCities = [
  saoPaulo,
  { id: 3451190, name: "Rio de Janeiro", admin1: "Rio de Janeiro", country: "Brasil", latitude: -22.9068, longitude: -43.1729 },
  { id: 3399415, name: "Fortaleza", admin1: "Ceará", country: "Brasil", latitude: -3.7172, longitude: -38.5431 },
  { id: 3470127, name: "Belo Horizonte", admin1: "Minas Gerais", country: "Brasil", latitude: -19.9208, longitude: -43.9378 },
  { id: 3469058, name: "Brasília", admin1: "Distrito Federal", country: "Brasil", latitude: -15.7939, longitude: -47.8828 },
  { id: 3390760, name: "Recife", admin1: "Pernambuco", country: "Brasil", latitude: -8.0539, longitude: -34.8811 },
  { id: 3464975, name: "Curitiba", admin1: "Paraná", country: "Brasil", latitude: -25.4296, longitude: -49.2713 }
];
const region = (city) => [city.admin1, city.country === "Brasil" ? tr("Brasil", "Brazil", "Brasil") : city.country]
  .filter(Boolean).join(", ") || tr("Coordenadas do dispositivo", "Device coordinates", "Coordenadas del dispositivo");
const localState = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem("atmos-" + key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("atmos-" + key, JSON.stringify(value)); }
    catch { /* The page works with persistent storage disabled. */ }
  }
};

const sidebar = $("sidebar");
const sidebarLayout = sidebar.closest(".layout");
const sidebarToggle = $("sidebar-toggle");
const sidebarPanel = $("sidebar-content");
const narrowSidebar = window.matchMedia("(max-width: 700px)");
let sidebarCollapsed = localState.get("sidebar-collapsed", false);
let mobileSidebarOpen = false;
let sidebarRenderSequence = 0;

async function revealSidebarLabels(mobile, sequence) {
  const target = mobile ? sidebarPanel : sidebarLayout;
  const property = mobile ? "grid-template-rows" : "grid-template-columns";
  const activeTransition = () => target.getAnimations?.().find((animation) =>
    animation.transitionProperty === property && animation.playState !== "finished" && animation.playState !== "idle"
  );
  const deadline = setTimeout(() => {
    if (sequence !== sidebarRenderSequence) return;
    activeTransition()?.finish();
    sidebar.classList.remove("is-opening");
  }, 680);
  try {
    while (sequence === sidebarRenderSequence) {
      target.getBoundingClientRect();
      const transition = activeTransition();
      if (!transition) {
        sidebar.classList.remove("is-opening");
        return;
      }
      // Resizing can replace the transition before it finishes.
      await transition.finished.catch(() => {});
    }
  } finally {
    clearTimeout(deadline);
  }
}

function renderSidebar(animateLabelReveal = false) {
  const mobile = narrowSidebar.matches;
  const expanded = mobile ? mobileSidebarOpen : !sidebarCollapsed;
  const sequence = ++sidebarRenderSequence;
  const deferLabels = expanded && animateLabelReveal;
  const label = mobile
    ? (expanded ? tr("Fechar menu de cidades") : tr("Abrir menu de cidades"))
    : (expanded ? tr("Recolher barra lateral") : tr("Expandir barra lateral"));
  const symbol = mobile ? (expanded ? "close" : "menu") : (expanded ? "chevrons-left" : "chevrons-right");
  sidebar.classList.toggle("is-opening", deferLabels);
  document.body.classList.toggle("sidebar-collapsed", sidebarCollapsed);
  sidebar.classList.toggle("is-mobile-open", mobile && expanded);
  sidebarPanel.inert = mobile && !expanded;
  sidebarToggle.setAttribute("aria-expanded", String(expanded));
  sidebarToggle.setAttribute("aria-label", label);
  sidebarToggle.title = label;
  sidebarToggle.firstElementChild.innerHTML = icon(symbol);
  if (deferLabels) revealSidebarLabels(mobile, sequence);
}

function closeMobileSidebar() {
  if (!mobileSidebarOpen) return false;
  mobileSidebarOpen = false;
  renderSidebar();
  return true;
}

sidebarToggle.addEventListener("click", () => {
  if (narrowSidebar.matches) {
    mobileSidebarOpen = !mobileSidebarOpen;
  } else {
    sidebarCollapsed = !sidebarCollapsed;
    localState.set("sidebar-collapsed", sidebarCollapsed);
  }
  renderSidebar(true);
});
narrowSidebar.addEventListener("change", () => {
  const restoreFocus = narrowSidebar.matches && sidebarPanel.contains(document.activeElement);
  mobileSidebarOpen = false;
  renderSidebar();
  if (restoreFocus) sidebarToggle.focus({ preventScroll: true });
});
sidebar.addEventListener("click", (event) => {
  if (event.target.closest("a[href^='#']")) closeMobileSidebar();
});
document.addEventListener("click", (event) => {
  if (!event.composedPath().includes(sidebar)) closeMobileSidebar();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && closeMobileSidebar()) {
    event.preventDefault();
    sidebarToggle.focus();
  }
});
renderSidebar();
requestAnimationFrame(() => sidebar.classList.add("is-ready"));

const fullDateOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
const dateFormat = new Intl.DateTimeFormat(uiLocale, { ...fullDateOptions, timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat(uiLocale, { day: "numeric", month: "short", timeZone: "UTC" });
const shortWeekday = new Intl.DateTimeFormat(uiLocale, { weekday: "short", timeZone: "UTC" });
const numberFormat = new Intl.NumberFormat(uiLocale, { maximumFractionDigits: 1 });
const formatDay = (iso, formatter = dateFormat) => formatter.format(new Date(iso.slice(0, 10) + "T12:00:00Z"));
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const hour = (iso) => iso?.slice(11, 16) || "—";
const limit = (value, min, max) => Math.max(min, Math.min(max, value));
const heavyRainCodes = new Set([65, 67, 82]);
const weather = (code, isDay = 1) => {
  if (code === 0) return [isDay ? tr("Céu limpo", "Clear sky", "Cielo despejado") : tr("Noite limpa", "Clear night", "Noche despejada"), isDay ? "sun" : "moon"];
  if (code === 1 || code === 2) return [tr("Parcialmente nublado", "Partly cloudy", "Parcialmente nublado"), "partly"];
  if (code === 3) return [tr("Nublado", "Overcast", "Nublado"), "weather"];
  if (code === 45 || code === 48) return [tr("Neblina", "Fog", "Niebla"), "fog"];
  if (code === 75 || code === 86) return [tr("Neve intensa", "Heavy snow", "Nevada intensa"), "snow"];
  if ([71, 73, 77, 85].includes(code)) return [tr("Neve"), "snow"];
  if (code >= 95) return [tr("Trovoadas", "Thunderstorms", "Tormentas eléctricas"), "storm"];
  if (heavyRainCodes.has(code)) {
    const label = code === 67 ? tr("Chuva congelante forte", "Heavy freezing rain", "Lluvia engelante intensa") : tr("Chuva forte");
    return [label, "rain"];
  }
  if (code >= 80) return [tr("Pancadas de chuva", "Rain showers", "Chubascos"), "rain"];
  if (code >= 61) return [tr("Chuva"), "rain"];
  if (code >= 51) return [tr("Garoa", "Drizzle", "Llovizna"), "rain"];
  return [tr("Sem informação", "No data", "Sin datos"), "weather"];
};
const weatherIcon = ([text, name]) => '<span class="weather-icon ' + name + '" role="img" aria-label="' + text + '" title="' + text + '">' + icon(name) + '</span>';

const currentWeather = $("current-weather");
const weatherMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const skyByIcon = { sun: "clear", moon: "clear", partly: "partly", weather: "overcast", rain: "rain", storm: "storm", snow: "snow", fog: "fog" };
const snowflakes = [
  [8, 20, 6], [19, 36, 13], [27, 13, 4], [31, 52, 5], [38, 24, 8],
  [49, 18, 15], [53, 43, 6], [63, 30, 4], [68, 8, 7], [73, 48, 12],
  [81, 23, 13], [88, 37, 6], [94, 13, 10], [96, 58, 15], [104, 34, 8],
  [14, 60, 8], [4, 46, 11], [85, 55, 5]
];
$("glass-snow").append(...snowflakes.map(([left, top, size], index) => {
  const flake = document.createElement("span");
  flake.style.setProperty("--left", left + "%");
  flake.style.setProperty("--top", top + "%");
  flake.style.setProperty("--size", size + "px");
  flake.style.setProperty("--delay", (index % 7 * 130) + "ms");
  return flake;
}));

const rainScreen = $("rain-screen");
const rainToggle = $("rain-toggle");
const glassRain = window.GlassRain ? new window.GlassRain(rainScreen, currentWeather) : null;
const snowScreen = window.SnowScreen ? new window.SnowScreen($("snow-screen")) : null;
const effectsDialog = $("effects-dialog");
const demoPause = $("demo-motion");
const demoThunder = $("demo-thunder");
const demoStop = $("demo-stop");
const heatFlow = $("heat-flow");
const demoButtons = effectsDialog.querySelectorAll("[data-effect-demo]");
const demos = {
  rain: { label: tr("Chuva forte"), sky: "rain", weather_code: 65, wind_direction_10m: 265 },
  storm: { label: tr("Trovoada"), sky: "storm", weather_code: 95, wind_speed_10m: 42, wind_gusts_10m: 61, wind_direction_10m: 240 },
  wind: { label: tr("Rajadas"), sky: "partly", wind_speed_10m: 36, wind_gusts_10m: 54, wind_direction_10m: 265 },
  heat: { label: tr("Calor"), sky: "clear", temperature_2m: 36 },
  snow: { label: tr("Neve"), sky: "snow", weather_code: 73, wind_direction_10m: 260 },
  blizzard: { label: tr("Nevasca"), sky: "blizzard", weather_code: 75, wind_speed_10m: 61, wind_gusts_10m: 74, wind_direction_10m: 240 },
  hurricane: { label: tr("Furacão"), sky: "hurricane", wind_speed_10m: 76, wind_gusts_10m: 102, wind_direction_10m: 235 }
};
let demoMode = null;
let liveSky = "overcast";
let livePhase = "morning";
let liveWeather = {};
let weatherPaused = localState.get("weather-paused", localState.get("rain-paused", false));
let heatFrame;
let lastHeatUpdate = 0;

function isHeatScene(sky, weather) {
  return weather.is_day === 1 && (weather.temperature_2m >= 30 || weather.apparent_temperature >= 30) &&
    ["clear", "partly", "overcast", "fog"].includes(sky);
}

function heatStep(now) {
  if (now - lastHeatUpdate >= 40) {
    lastHeatUpdate = now;
    heatFlow.setAttribute("dx", (Math.sin(now / 570) * 4).toFixed(2));
    heatFlow.setAttribute("dy", (Math.sin(now / 685) * 19 + Math.sin(now / 307) * 5).toFixed(2));
  }
  heatFrame = requestAnimationFrame(heatStep);
}

function syncHeatMotion() {
  const { fxHeat, fxMotion } = document.body.dataset;
  if (fxHeat === "true" && fxMotion === "playing" && !document.hidden) {
    if (heatFrame === undefined) heatFrame = requestAnimationFrame(heatStep);
  } else {
    cancelAnimationFrame(heatFrame);
    heatFrame = undefined;
  }
}

function renderScreenWeather() {
  const demo = demos[demoMode];
  const baseSky = demo?.sky ?? liveSky;
  const weather = demo ? { is_day: 1, ...demo } : liveWeather;
  const speed = weather.wind_speed_10m ?? 0;
  const gust = weather.wind_gusts_10m ?? speed;
  const blowingSnow = baseSky === "snow" && [75, 86].includes(weather.weather_code) && Math.max(speed, gust) >= 56;
  const sky = blowingSnow ? "blizzard" : baseSky;
  const snowy = sky === "snow" || sky === "blizzard";
  const windy = speed >= 22 || gust >= 38;
  const hot = isHeatScene(sky, weather);
  const storm = sky === "storm" || sky === "hurricane";
  const raining = storm || sky === "rain";
  const heavy = storm || (raining && heavyRainCodes.has(weather.weather_code));
  const reduced = weatherMotion.matches;
  const body = document.body;
  if (body.dataset.fxSky === "storm" && sky !== "storm") stopThunder();
  body.dataset.fxSky = sky;
  body.dataset.fxPhase = demoMode === "heat" ? "afternoon" : livePhase;
  body.dataset.fxHeat = String(hot);
  body.dataset.fxHeavy = String(heavy);
  body.dataset.fxShake = storm ? sky : sky === "blizzard" ? "storm" : windy ? "wind" : "none";
  body.dataset.fxMotion = weatherPaused || reduced ? "paused" : "playing";

  const angle = ((weather.wind_direction_10m ?? 260) + 180) * Math.PI / 180;
  const east = Math.sin(angle);
  const south = -Math.cos(angle);
  body.style.setProperty("--push-x", (east * 8).toFixed(2) + "px");
  body.style.setProperty("--push-y", (south * 6).toFixed(2) + "px");
  syncHeatMotion();

  rainScreen.hidden = !(glassRain && raining);
  glassRain?.configure({ active: raining, strong: heavy || (raining && weather.weather_code >= 63),
    heavy, drift: east, scene: sky, paused: weatherPaused, reduced });
  snowScreen?.configure({ active: snowy, heavy: sky === "blizzard", drift: east, paused: weatherPaused, reduced });
  const hasEffect = raining || snowy || windy || hot || ["overcast", "fog"].includes(sky);
  rainToggle.hidden = !hasEffect || reduced;
  const label = weatherPaused ? tr("Retomar animações") : tr("Pausar animações");
  const controlIcon = icon(weatherPaused ? "play" : "pause");
  rainToggle.setAttribute("aria-label", label);
  rainToggle.title = label;
  rainToggle.firstElementChild.innerHTML = controlIcon;
  demoPause.hidden = reduced;
  demoPause.firstElementChild.innerHTML = controlIcon;
  demoPause.lastElementChild.textContent = label;
  demoThunder.hidden = sky !== "storm";
  demoStop.hidden = !demo;
  if (demo) {
    $("demo-label").textContent = demo.label + tr(" · simulação", " · demo", " · simulación");
    const effect = demo.label.toLocaleLowerCase(uiLocale);
    demoStop.setAttribute("aria-label", tr("Encerrar simulação de " + effect, "End " + effect + " demo", "Terminar simulación de " + effect));
  }
}

function toggleWeatherMotion() {
  weatherPaused = !weatherPaused;
  localState.set("weather-paused", weatherPaused);
  renderScreenWeather();
}

renderScreenWeather();
rainToggle.addEventListener("click", toggleWeatherMotion);
demoPause.addEventListener("click", toggleWeatherMotion);
weatherMotion.addEventListener("change", renderScreenWeather);
document.addEventListener("visibilitychange", syncHeatMotion);

let weatherFrame;
currentWeather.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || weatherMotion.matches || weatherPaused) return;
  cancelAnimationFrame(weatherFrame);
  weatherFrame = requestAnimationFrame(() => {
    const bounds = currentWeather.getBoundingClientRect();
    const x = limit((event.clientX - bounds.left) / bounds.width - 0.5, -0.5, 0.5);
    const y = limit((event.clientY - bounds.top) / bounds.height - 0.5, -0.5, 0.5);
    currentWeather.style.setProperty("--parallax-x", (x * 28) + "px");
    currentWeather.style.setProperty("--parallax-y", (y * 18) + "px");
    currentWeather.style.setProperty("--tilt-x", (-y * 11) + "deg");
    currentWeather.style.setProperty("--tilt-y", (x * 13) + "deg");
  });
});
currentWeather.addEventListener("pointerleave", () => {
  cancelAnimationFrame(weatherFrame);
  ["--parallax-x", "--parallax-y", "--tilt-x", "--tilt-y"].forEach((prop) => currentWeather.style.removeProperty(prop));
});

function renderWeatherScene(current, conditionIcon) {
  liveSky = skyByIcon[conditionIcon] || "overcast";
  liveWeather = current;
  currentWeather.dataset.sky = liveSky;
  currentWeather.dataset.period = current.is_day === 1 ? "day" : "night";
  currentWeather.dataset.heat = String(isHeatScene(liveSky, current));
  renderScreenWeather();
}

function setEffectDemo(mode) {
  stopThunder();
  demoMode = mode;
  demoButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.effectDemo === mode)));
  $("demo-audio-status").textContent = "";
  renderScreenWeather();
}

demoButtons.forEach((button) => button.addEventListener("click", () => {
  setEffectDemo(button.dataset.effectDemo);
  effectsDialog.close();
}));
$("effects-trigger").addEventListener("click", () => effectsDialog.showModal());
$("close-effects").addEventListener("click", () => effectsDialog.close());
demoStop.addEventListener("click", () => {
  setEffectDemo(null);
  $("effects-trigger").focus({ preventScroll: true });
});

let thunderContext;
let thunderSource;
let thunderBuffer;
let thunderRequest = 0;
function stopThunder() {
  thunderRequest++;
  thunderSource?.stop();
  thunderSource = undefined;
}

demoThunder.addEventListener("click", async () => {
  const status = $("demo-audio-status");
  try {
    stopThunder();
    const request = thunderRequest;
    thunderContext ??= new AudioContext();
    await thunderContext.resume();
    if (request !== thunderRequest || document.body.dataset.fxSky !== "storm") return;
    const seconds = 4.5;
    if (!thunderBuffer) {
      thunderBuffer = thunderContext.createBuffer(1, Math.round(seconds * thunderContext.sampleRate), thunderContext.sampleRate);
      const samples = thunderBuffer.getChannelData(0);
      let bass = 0;
      for (let index = 0; index < samples.length; index++) {
        const noise = Math.random() * 2 - 1;
        bass = .975 * bass + .025 * noise;
        const time = index / thunderContext.sampleRate;
        samples[index] = bass * 3.1 + noise * (.045 + .25 * Math.exp(-time * 8));
      }
    }
    const source = thunderContext.createBufferSource();
    const filter = thunderContext.createBiquadFilter();
    const gain = thunderContext.createGain();
    const now = thunderContext.currentTime;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 2.1);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.linearRampToValueAtTime(.52, now + .12);
    gain.gain.linearRampToValueAtTime(.39, now + .63);
    gain.gain.exponentialRampToValueAtTime(.001, now + seconds);
    source.buffer = thunderBuffer;
    source.connect(filter).connect(gain).connect(thunderContext.destination);
    source.addEventListener("ended", () => { if (thunderSource === source) thunderSource = undefined; }, { once: true });
    source.start();
    thunderSource = source;
    status.textContent = "";
    effectsDialog.close();
  } catch {
    status.textContent = tr("O áudio está indisponível neste navegador.", "Audio is unavailable in this browser.", "El audio no está disponible en este navegador.");
  }
});

const myLocationName = tr("Minha localização", "My location", "Mi ubicación");
const localizeDeviceCity = (place) => String(place.id).startsWith("geo:") ? { ...place, name: myLocationName } : place;
let city = localizeDeviceCity(localState.get("city", saoPaulo));
let favorites = localState.get("favorites", presetCities.slice(0, 3)).map(localizeDeviceCity);
let tempUnit = localState.get("unit", "C");
let forecast;
let forecastIsLive = false;
let savedForecastLoading = false;
const savedForecast = new Map();
let series = "temperature";
let chartFocus = -1;
let lockedHour = -1;
let forecastRequest = 0;
let forecastController;
let lastForecastAttempt = 0;
let visibleDay;
let chartPoints = [];
let hours = [];

const convertTemp = (value) => tempUnit === "F" ? value * 1.8 + 32 : value;
const temp = (value) => Number.isFinite(value) ? Math.round(convertTemp(value)) + "°" : "—";
const percent = (value) => Number.isFinite(value) ? Math.round(value) + "%" : "—";
const windDirections = tr(
  ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"],
  ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"],
  ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"]
);
const fromDirection = (value) => windDirections[((Math.round(value / 45) % 8) + 8) % 8];
const fromWind = (value) => tr("De ", "From ", "Del ") + fromDirection(value);

const cityClock = $("city-clock");
const cityClockTime = $("city-local-time");
const cityClockDigits = $("city-clock-digits");
const cityClockPeriod = $("city-clock-period");
const cityClockPicker = $("city-clock-format");
const cityDate = $("city-date");
let clockHour12 = localState.get("clock-hour-12", uiLanguage === "en");
let clockZone;
let clockFormat;
let clockDateFormat;
let clockTimer;

function renderCityClock() {
  clearTimeout(clockTimer);
  if (!clockFormat) return;
  const now = new Date();
  const parts = clockFormat.formatToParts(now);
  const digits = parts.filter(({ type }) => type === "hour" || type === "minute").map(({ value }) => value).join(":");
  const period = parts.find(({ type }) => type === "dayPeriod")?.value.replace(/[\s.]/g, "").toUpperCase();
  const date = capitalize(clockDateFormat.format(now));
  cityClockDigits.textContent = digits;
  cityClockPeriod.textContent = period || "";
  cityClockPeriod.hidden = !period;
  cityClockTime.dateTime = now.toISOString();
  if (cityDate.textContent !== date) cityDate.textContent = date;
  if (!document.hidden) clockTimer = setTimeout(renderCityClock, 60_000 - Date.now() % 60_000 + 25);
}

function setCityClockZone(timeZone) {
  clockZone = timeZone;
  clockFormat = undefined;
  clockDateFormat = undefined;
  if (timeZone) {
    try {
      clockFormat = new Intl.DateTimeFormat(uiLocale, {
        hour: clockHour12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: clockHour12 ? "h12" : "h23", timeZone
      });
      clockDateFormat = new Intl.DateTimeFormat(uiLocale, { ...fullDateOptions, timeZone });
    } catch { /* Leave the clock hidden when a saved forecast lacks a valid time zone. */ }
  }
  cityClock.hidden = !clockFormat;
  renderCityClock();
}

function renderClockFormatSetting() {
  cityClockPicker.value = clockHour12 ? "12" : "24";
  $("city-clock-format-value").textContent = cityClockPicker.value + "h";
}

renderClockFormatSetting();
cityClockPicker.addEventListener("change", () => {
  clockHour12 = cityClockPicker.value === "12";
  localState.set("clock-hour-12", clockHour12);
  renderClockFormatSetting();
  setCityClockZone(clockZone);
});

function setNotice(message = "") {
  $("notice").textContent = message;
  $("notice").hidden = !message;
}
function setStatus(message, state = "") {
  $("data-status").textContent = message;
  $("status-dot").className = state;
}

function renderCity() {
  window.AtmosWeatherAlerts?.setCity(city);
  window.AtmosRadar?.setCity(city, forecast?.timezone);
  $("city-name").textContent = city.name;
  $("city-region").textContent = region(city);
  document.title = city.name + " • Atmos";
  const saved = favorites.some((item) => item.id === city.id);
  const action = saved ? tr("Remover dos favoritos") : tr("Salvar cidade nos favoritos");
  const favorite = $("favorite");
  favorite.setAttribute("aria-pressed", String(saved));
  favorite.setAttribute("aria-label", action);
  favorite.title = action;
  const list = $("saved-cities");
  const focusedCity = list.contains(document.activeElement) ? document.activeElement.dataset.cityId : null;
  list.replaceChildren();
  if (!favorites.length) {
    const empty = document.createElement("p");
    empty.className = "saved-empty";
    empty.textContent = tr("Use a estrela para salvar uma cidade.", "Use the star to save a city.", "Usa la estrella para guardar una ciudad.");
    list.append(empty);
  }
  const nameCounts = new Map();
  favorites.forEach(({ name }) => nameCounts.set(name, (nameCounts.get(name) || 0) + 1));
  favorites.forEach((item) => {
    const button = document.createElement("button");
    const pin = document.createElement("span");
    const copy = document.createElement("span");
    const name = document.createElement("strong");
    const selected = item.id === city.id;
    const sameName = nameCounts.get(item.name) > 1;
    const location = region(item);
    button.className = "saved-city";
    button.type = "button";
    button.setAttribute("aria-label", sameName ? item.name + ", " + location : item.name);
    button.setAttribute("aria-pressed", String(selected));
    button.dataset.cityId = item.id;
    button.title = item.name + " · " + location;
    pin.className = "saved-pin";
    const words = item.name.trim().split(/\s+/);
    pin.dataset.initials = words.length > 1
      ? (words[0][0] + words.at(-1)[0]).toLocaleUpperCase(uiLocale)
      : item.name.slice(0, 2).toLocaleUpperCase(uiLocale);
    pin.innerHTML = icon("pin");
    copy.className = "saved-copy";
    name.textContent = item.name;
    copy.append(name);
    if (sameName) {
      const subtitle = document.createElement("small");
      subtitle.textContent = location;
      copy.append(subtitle);
    }
    const reading = document.createElement("span");
    reading.className = "saved-reading";
    reading.setAttribute("aria-hidden", "true");
    button.append(pin, copy, reading);
    button.addEventListener("click", () => {
      if (closeMobileSidebar()) $("city-name").focus({ preventScroll: true });
      loadCity(item);
    });
    list.append(button);
    if (button.dataset.cityId === focusedCity) button.focus({ preventScroll: true });
  });
  renderSavedForecast();
}

function renderSavedForecast() {
  const now = Date.now();
  $("saved-cities").querySelectorAll(".saved-city").forEach((button) => {
    const cached = savedForecast.get(button.dataset.cityId);
    const active = button.getAttribute("aria-pressed") === "true";
    const current = active && forecastIsLive ? forecast?.current : cached?.expires > now ? cached.current : null;
    const reading = button.querySelector(".saved-reading");
    if (!Number.isFinite(current?.temperature_2m)) {
      reading.replaceChildren();
      button.removeAttribute("aria-description");
      return;
    }
    const [description, symbol] = weather(current.weather_code, current.is_day);
    const temperature = temp(current.temperature_2m);
    reading.innerHTML = '<span class="saved-weather ' + symbol + '">' + icon(symbol) + '</span><span>' + temperature + '</span>';
    button.setAttribute("aria-description", description + ", " + temperature + tempUnit);
  });
}

async function refreshSavedForecast() {
  if (savedForecastLoading) return;
  const now = Date.now();
  const locations = favorites.filter((item) => item.id !== city.id &&
    Number.isFinite(item.latitude) && Number.isFinite(item.longitude) &&
    !(savedForecast.get(String(item.id))?.expires > now)).slice(0, 8);
  if (!locations.length) return;
  savedForecastLoading = true;
  try {
    const query = new URLSearchParams({
      latitude: locations.map((item) => item.latitude).join(","),
      longitude: locations.map((item) => item.longitude).join(","),
      current: "temperature_2m,weather_code,is_day",
      forecast_days: "1"
    });
    const response = await getJSON("https://api.open-meteo.com/v1/forecast?" + query, AbortSignal.timeout(8000));
    const data = Array.isArray(response) ? response : [response];
    if (data.length !== locations.length) return;
    data.forEach(({ current }, index) => {
      if (Number.isFinite(current?.temperature_2m)) {
        savedForecast.set(String(locations[index].id), { current, expires: Date.now() + 15 * 60 * 1000 });
      }
    });
    renderSavedForecast();
  } catch { /* Saved cities remain selectable when their summaries are unavailable. */ }
  finally { savedForecastLoading = false; }
}
function renderUnits() {
  document.querySelectorAll("[data-temp-unit]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.tempUnit === tempUnit));
  });
}

const forecastFields = {
  current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,surface_pressure,cloud_cover,precipitation",
  hourly: "temperature_2m,precipitation_probability,wind_speed_10m,weather_code,is_day,precipitation,rain,showers,wind_gusts_10m,visibility,dew_point_2m,uv_index,cloud_cover_low,cloud_cover_mid,cloud_cover_high,cape",
  daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,daylight_duration,sunshine_duration,wind_gusts_10m_max,precipitation_hours,wind_direction_10m_dominant"
};
function forecastURL(location) {
  const query = new URLSearchParams({
    latitude: location.latitude, longitude: location.longitude,
    timezone: "auto", forecast_days: "8", ...forecastFields
  });
  return "https://api.open-meteo.com/v1/forecast?" + query;
}
async function getJSON(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Resposta HTTP " + response.status);
  return response.json();
}
function usable(data) {
  return typeof data?.current?.time === "string" && data.hourly?.time?.length >= 24 && data.daily?.time?.length >= 7;
}
async function loadCity(target, refresh = false, quiet = false) {
  if (!refresh && forecast && target.id === city.id && forecastController === undefined) return;
  forecastController?.abort();
  forecastController = new AbortController();
  lastForecastAttempt = Date.now();
  const request = ++forecastRequest;
  const signal = AbortSignal.any([forecastController.signal, AbortSignal.timeout(10000)]);
  if (!quiet) {
    $("refresh").disabled = true;
    $("dashboard").setAttribute("aria-busy", "true");
    setStatus(target.id === city.id ? tr("Consultando previsão")
      : tr("Consultando " + target.name, "Loading " + target.name, "Cargando " + target.name));
    setNotice();
  }
  try {
    let data;
    let live = true;
    try {
      data = await getJSON(forecastURL(target), signal);
      if (!usable(data)) throw new Error("Resposta incompleta");
      localState.set("weather-" + target.id, data);
    } catch (error) {
      if (request !== forecastRequest) return;
      if (quiet) return;
      live = false;
      data = localState.get("weather-" + target.id, null);
      if (!usable(data) && target.id === saoPaulo.id) {
        data = await getJSON("assets/sao-paulo.json", AbortSignal.timeout(4000)).catch(() => null);
      }
      if (!usable(data)) throw error;
    }
    if (request !== forecastRequest) return;
    city = target;
    forecast = data;
    setCityClockZone(data.timezone || city.timezone);
    forecastIsLive = live;
    if (live) savedForecast.set(String(city.id), { current: data.current, expires: Date.now() + 15 * 60 * 1000 });
    if (!quiet) {
      chartFocus = -1;
      lockedHour = -1;
      localState.set("city", city);
      renderCity();
    } else {
      window.AtmosRadar?.setCity(city, forecast.timezone);
      renderSavedForecast();
    }
    renderForecast();
    refreshSavedForecast();
    setStatus(live ? tr("Atualizado às ", "Updated at ", "Actualizado a las ") + hour(data.current.time)
      : tr("Dados de ", "Data from ", "Datos del ") + formatDay(data.current.time, shortDate), live ? "live" : "stale");
    setNotice(live ? "" : tr(
      "A consulta ao vivo está indisponível. Exibindo a previsão salva para " + city.name + ".",
      "Live data is unavailable. Showing the saved forecast for " + city.name + ".",
      "La consulta en directo no está disponible. Mostrando el pronóstico guardado para " + city.name + "."
    ));
  } catch {
    if (request !== forecastRequest) return;
    if (!forecast && target.id !== saoPaulo.id) {
      await loadCity(saoPaulo, true);
      return;
    }
    setStatus(forecast ? tr("Previsão anterior", "Previous forecast", "Pronóstico anterior")
      : tr("Serviço indisponível", "Service unavailable", "Servicio no disponible"), "stale");
    setNotice(tr(
      "Não foi possível consultar a previsão de " + target.name + ". Tente novamente em instantes.",
      "The forecast for " + target.name + " could not be loaded. Try again shortly.",
      "No se pudo cargar el pronóstico de " + target.name + ". Inténtalo de nuevo en un momento."
    ));
    if (!forecast) {
      $("current-condition").textContent = tr("Previsão indisponível", "Forecast unavailable", "Pronóstico no disponible");
      if (!clockDateFormat) cityDate.textContent = "";
    }
  } finally {
    if (request === forecastRequest) {
      forecastController = undefined;
      $("refresh").disabled = false;
      $("dashboard").setAttribute("aria-busy", "false");
    }
  }
}

function minutesOfDay(iso) {
  return iso ? Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16)) : NaN;
}

function lightPhase(now, sunset, isDay) {
  if (now >= sunset - 50 && now <= sunset + 25) return "dusk";
  if (isDay === 0) return "night";
  return now < 12 * 60 ? "morning" : "afternoon";
}

function renderMetricValue(id, value, unit = "") {
  const element = $(id);
  const available = Number.isFinite(value);
  element.textContent = available ? numberFormat.format(value) : "—";
  if (available && unit) {
    const suffix = document.createElement("small");
    suffix.textContent = unit;
    element.append(" ", suffix);
  }
}

function renderForecast() {
  if (!forecast) return;
  const { current, hourly, daily } = forecast;
  window.AtmosMoon?.setTimezone(forecast.timezone);
  const rawTime = current.time;
  const today = Math.max(0, daily.time.indexOf(rawTime.slice(0, 10)));
  const rise = daily.sunrise[today], set = daily.sunset[today];
  const localMinute = minutesOfDay(rawTime);
  const sunriseMinute = minutesOfDay(rise), sunsetMinute = minutesOfDay(set);
  livePhase = lightPhase(localMinute, sunsetMinute, current.is_day);
  if (!clockDateFormat) cityDate.textContent = capitalize(formatDay(rawTime));
  $("conditions-date").textContent = capitalize(formatDay(rawTime, shortDate));
  $("current-time").textContent = hour(rawTime);
  $("current-temperature").innerHTML = Number.isFinite(current.temperature_2m)
    ? Math.round(convertTemp(current.temperature_2m)) + "<small>°" + tempUnit + "</small>"
    : "—";
  const [conditionLabel, conditionIcon] = weather(current.weather_code, current.is_day);
  $("current-condition").textContent = conditionLabel;
  renderWeatherScene(current, conditionIcon);
  $("current-max").textContent = temp(daily.temperature_2m_max[today]);
  $("current-min").textContent = temp(daily.temperature_2m_min[today]);
  $("current-feels").textContent = temp(current.apparent_temperature);
  $("humidity-value").textContent = percent(current.relative_humidity_2m);
  $("humidity-gauge").style.setProperty("--fill", Number.isFinite(current.relative_humidity_2m) ? percent(current.relative_humidity_2m) : "0%");
  const windSpeed = current.wind_speed_10m;
  renderMetricValue("wind-value", Number.isFinite(windSpeed) ? Math.round(windSpeed) : null, "km/h");
  const direction = current.wind_direction_10m;
  $("wind-note").textContent = Number.isFinite(direction) ? fromWind(direction) : tr("Velocidade atual");
  $("wind-arrow").style.setProperty("--wind", (Number.isFinite(direction) ? direction : 0) + "deg");
  renderMetricValue("pressure-value", current.pressure_msl, "hPa");
  renderMetricValue("uv-value", daily.uv_index_max?.[today]);
  const visibilitySlot = hourly.time.findLastIndex((value) => value <= rawTime);
  const visibility = hourly.visibility?.[visibilitySlot];
  const visibilityInKm = visibility >= 1000;
  renderMetricValue("visibility-value", visibilityInKm ? visibility / 1000 : visibility, visibilityInKm ? "km" : "m");
  $("visibility-note").textContent = Number.isFinite(visibility)
    ? tr("Previsão ", "Forecast at ", "Pronóstico a las ") + hour(hourly.time[visibilitySlot])
    : tr("Previsão por hora");
  $("sunrise").textContent = hour(rise);
  $("sunset").textContent = hour(set);
  const daylight = sunsetMinute - sunriseMinute;
  const position = daylight > 0 ? limit((localMinute - sunriseMinute) / daylight, 0, 1) : 0.5;
  $("sun-marker").hidden = !(daylight > 0);
  $("sun-marker").style.setProperty("--sun-x", (position * 100) + "%");
  $("sun-marker").style.setProperty("--sun-y", (100 - 94 * Math.sqrt(1 - (2 * position - 1) ** 2)) + "%");
  let firstHour = hourly.time.findIndex((value) => value >= rawTime);
  if (firstHour < 0) firstHour = 0;
  hours = hourly.time.slice(firstHour, firstHour + 24).map((time, index) => {
    const slot = firstHour + index;
    return {
      time, temperature: hourly.temperature_2m[slot], rain: hourly.precipitation_probability[slot],
      wind: hourly.wind_speed_10m[slot], condition: weather(hourly.weather_code[slot], hourly.is_day[slot])
    };
  });
  renderHours();
  drawChart();
  renderWeek(today);
  if ($("day-dialog").open && daily.time[visibleDay]) renderDay(visibleDay);
  window.AtmosWeatherDetails?.setContext({ city, forecast, tempUnit, live: forecastIsLive });
  window.AtmosWeatherAlerts?.setForecast(forecast, forecastIsLive);
}

function renderWeek(start) {
  const { daily } = forecast;
  const lows = daily.temperature_2m_min.slice(start, start + 7).filter(Number.isFinite);
  const highs = daily.temperature_2m_max.slice(start, start + 7).filter(Number.isFinite);
  const min = lows.length ? Math.min(...lows) : 0;
  const span = highs.length ? Math.max(Math.max(...highs) - min, 1) : 1;
  const list = $("week-list");
  list.replaceChildren();
  daily.time.slice(start, start + 7).forEach((iso, index) => {
    const slot = start + index;
    const low = daily.temperature_2m_min[slot], high = daily.temperature_2m_max[slot];
    const condition = weather(daily.weather_code[slot]);
    const day = index === 0 ? tr("Hoje", "Today", "Hoy") : capitalize(formatDay(iso, shortWeekday).replace(".", ""));
    const row = document.createElement("button");
    row.className = "week-row";
    row.type = "button";
    const rangeText = tr(", mínima ", ", low ", ", mínima ") + temp(low) + tr(", máxima ", ", high ", ", máxima ") + temp(high);
    row.setAttribute("aria-label", day + ", " + condition[0] + rangeText + tr(". Ver detalhes", ". View details", ". Ver detalles"));
    row.innerHTML = '<span class="week-day">' + day + "</span>" + weatherIcon(condition) +
      '<span class="week-min">' + temp(low) + '</span><span class="range-track"><span></span></span><span class="week-max">' + temp(high) + "</span>";
    const range = row.querySelector(".range-track");
    range.style.setProperty("--offset", (Number.isFinite(low) ? (low - min) / span * 100 : 0) + "%");
    range.style.setProperty("--length", (Number.isFinite(low) && Number.isFinite(high) ? Math.max(2, (high - low) / span * 100) : 0) + "%");
    row.addEventListener("click", () => {
      renderDay(slot);
      $("day-dialog").showModal();
    });
    list.append(row);
  });
}

function renderDay(index) {
  visibleDay = index;
  const { daily } = forecast;
  $("day-dialog-city").textContent = city.name;
  $("day-dialog-title").textContent = capitalize(formatDay(daily.time[index]));
  const condition = weather(daily.weather_code[index]);
  const measurement = (value, unit) => Number.isFinite(value) ? numberFormat.format(value) + unit : "—";
  const windDirection = daily.wind_direction_10m_dominant?.[index];
  const details = [
    [tr("Temperatura mínima", "Low temperature", "Temperatura mínima"), temp(daily.temperature_2m_min[index])],
    [tr("Temperatura máxima", "High temperature", "Temperatura máxima"), temp(daily.temperature_2m_max[index])],
    [tr("Chance de precipitação", "Precipitation chance", "Probabilidad de precipitación"), percent(daily.precipitation_probability_max[index])],
    [tr("Precipitação estimada", "Expected precipitation", "Precipitación estimada"), measurement(daily.precipitation_sum[index], " mm")],
    [tr("Horas com precipitação", "Hours with precipitation", "Horas con precipitación"), measurement(daily.precipitation_hours?.[index], " h")],
    [tr("Vento máximo", "Peak wind", "Viento máximo"), measurement(daily.wind_speed_10m_max[index], " km/h")],
    [tr("Rajada máxima", "Peak gust", "Ráfaga máxima"), measurement(daily.wind_gusts_10m_max?.[index], " km/h")],
    [tr("Vento predominante", "Prevailing wind", "Viento predominante"), Number.isFinite(windDirection) ? fromWind(windDirection) : "—"],
    [tr("Índice UV máximo", "Peak UV index", "Índice UV máximo"), measurement(daily.uv_index_max?.[index], "")],
    [tr("Nascer do sol"), hour(daily.sunrise[index])],
    [tr("Pôr do sol"), hour(daily.sunset[index])]
  ];
  $("day-dialog-content").innerHTML = '<p class="dialog-condition">' + weatherIcon(condition) + condition[0] + '</p><dl class="dialog-data">' +
    details.map(([label, value]) => "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>").join("") + "</dl>";
}

const seriesInfo = {
  temperature: { label: tr("Temperatura"), color: "#4a8fd2", fill: "#81b9ec66", unit: () => "°" + tempUnit, step: () => tempUnit === "C" ? 3 : 5 },
  rain: { label: tr("Chance de chuva", "Rain chance", "Probabilidad de lluvia"), color: "#407ebf", fill: "#75a6e373", unit: () => "%", step: () => 25 },
  wind: { label: tr("Vento"), color: "#31856f", fill: "#63b6a66e", unit: () => " km/h", step: () => 5 }
};
function getValue(item) {
  const value = item[series];
  if (!Number.isFinite(value)) return null;
  return series === "temperature" ? convertTemp(value) : value;
}
function formatValue(value) {
  return Number.isFinite(value) ? Math.round(value) + seriesInfo[series].unit() : "—";
}

function renderHours() {
  const strip = $("hours");
  strip.replaceChildren();
  hours.forEach((item, index) => {
    if (index % 4 !== 0) return;
    const label = hour(item.time);
    const value = formatValue(getValue(item));
    const button = document.createElement("button");
    button.className = "hour-item";
    button.type = "button";
    button.setAttribute("aria-label", label + ", " + item.condition[0] + ", " + seriesInfo[series].label + " " + value);
    button.dataset.hourIndex = index;
    button.setAttribute("aria-pressed", String(chartFocus === index));
    button.innerHTML = "<span>" + label + "</span>" + weatherIcon(item.condition) + "<strong>" + value + "</strong>";
    button.addEventListener("click", () => setChartFocus(chartFocus === index ? -1 : index));
    strip.append(button);
  });
}
function setChartFocus(index, selected = true) {
  chartFocus = index;
  $("hours").querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", String(selected && Number(button.dataset.hourIndex) === index));
  });
  drawChart();
}

const forecastViews = document.querySelectorAll("[data-forecast-view]");
const forecastCard = $("por-hora");
const narrowForecast = window.matchMedia("(max-width: 540px)");

function positionForecastCard() {
  const mobile = narrowForecast.matches;
  const sibling = mobile ? currentWeather.previousElementSibling : currentWeather.nextElementSibling;
  if (sibling === forecastCard) return;
  const focused = forecastCard.contains(document.activeElement) ? document.activeElement : null;
  if (mobile) currentWeather.before(forecastCard);
  else currentWeather.after(forecastCard);
  focused?.focus({ preventScroll: true });
}

narrowForecast.addEventListener("change", positionForecastCard);

function setForecastView(view) {
  const radar = view !== "hourly";
  $("radar-panel").hidden = !radar;
  $("hourly-panel").hidden = radar;
  $("hourly-title").textContent = radar ? tr("Radar de chuva") : tr("Previsão por hora");
  forecastViews.forEach((button) => {
    const active = button.dataset.forecastView === (radar ? "radar" : "hourly");
    button.setAttribute("aria-pressed", String(active));
  });
  window.AtmosRadar?.setVisible(radar);
  if (!radar) drawChart();
}

forecastViews.forEach((button) => button.addEventListener("click", () => {
  const view = button.dataset.forecastView;
  localState.set("forecast-view", view);
  setForecastView(view);
}));

function drawChart() {
  const canvas = $("chart-canvas");
  const box = canvas.getBoundingClientRect();
  const width = Math.floor(box.width), height = Math.floor(box.height);
  if (!width || !height || !hours.length) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const info = seriesInfo[series];
  const chartStyle = getComputedStyle(canvas);
  const chartColor = (property, fallback) => chartStyle.getPropertyValue(property).trim() || fallback;
  const values = hours.map(getValue);
  const valid = values.filter(Number.isFinite);
  const step = info.step();
  const defaultMin = Math.floor((Math.min(...valid) - 0.5) / step) * step;
  let min = series === "temperature" && valid.length ? defaultMin : 0;
  const topValue = valid.length ? Math.max(...valid) : 0;
  let max = series === "rain" ? 100 : Math.max(Math.ceil((topValue + 0.5) / step) * step, min + step * 3);
  if (series === "temperature" && max - min > step * 4) {
    min = Math.floor(min / (step * 2)) * step * 2;
    max = Math.ceil(max / (step * 2)) * step * 2;
  }
  const left = 35, top = 13, right = width - 10, bottom = height - 24;
  const axisUnit = series === "rain" ? "%" : series === "temperature" ? "°" : "";
  const yFor = (value) => bottom - ((value - min) / (max - min)) * (bottom - top);
  ctx.font = '11px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = chartColor("--chart-ink", "#536c86");
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let tick = 0; tick <= 4; tick++) {
    const value = min + (max - min) * tick / 4;
    const y = yFor(value);
    ctx.strokeStyle = chartColor("--chart-horizontal-grid", "#ccd9e655");
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.fillText(Math.round(value) + axisUnit, left - 7, y);
  }
  chartPoints = values.map((value, index) => ({
    x: left + index / Math.max(1, values.length - 1) * (right - left), y: value === null ? null : yFor(value)
  }));
  ctx.textAlign = "center";
  const labelWidth = ctx.measureText(hour(hours[0].time)).width + 10;
  const labelStep = Math.max(5, Math.ceil((hours.length - 1) * labelWidth / Math.max(1, right - left)));
  for (let index = 0; index < hours.length; index += labelStep) {
    const x = chartPoints[index].x;
    ctx.strokeStyle = chartColor("--chart-vertical-grid", "#cbd8e66e");
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    ctx.fillText(hour(hours[index].time), x, height - 9);
  }

  const segments = [];
  let segment = [];
  chartPoints.forEach((point) => {
    if (point.y === null && segment.length) {
      segments.push(segment);
      segment = [];
    } else if (point.y !== null) segment.push(point);
  });
  if (segment.length) segments.push(segment);
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, info.fill);
  gradient.addColorStop(1, chartColor("--chart-fill-end", "#eef5fd15"));
  segments.forEach((points) => {
    const first = points[0], last = points.at(-1);
    function trace() {
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      points.slice(1).forEach((point, index) => {
        const previous = points[index];
        const middle = (previous.x + point.x) / 2;
        ctx.bezierCurveTo(middle, previous.y, middle, point.y, point.x, point.y);
      });
    }
    trace();
    ctx.lineTo(last.x, bottom);
    ctx.lineTo(first.x, bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    trace();
    ctx.lineWidth = 2.25;
    ctx.strokeStyle = info.color;
    ctx.stroke();
  });
  canvas.setAttribute("aria-label", info.label + tr(" nas próximas horas. ", " in the coming hours. ", " en las próximas horas. ") + hours.map((item) =>
    hour(item.time) + " " + formatValue(getValue(item))).join(", "));
  const point = chartPoints[chartFocus];
  const tooltip = $("chart-tooltip");
  tooltip.hidden = !point || point.y === null;
  if (!tooltip.hidden) {
    ctx.beginPath();
    ctx.moveTo(point.x, top);
    ctx.lineTo(point.x, bottom);
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = info.color;
    ctx.fill();
    tooltip.textContent = hour(hours[chartFocus].time) + " · " + formatValue(values[chartFocus]);
    tooltip.style.left = limit(point.x - tooltip.offsetWidth / 2, 0, width - tooltip.offsetWidth) + "px";
    tooltip.style.top = limit(point.y - 30, 0, height - 23) + "px";
  }
}

const queryInput = $("city-query");
const resultsList = $("search-results");
let searchTimer;
let searchRequest = 0;
let searchController;
let searchOptions = [];
let searchFocus = -1;

function showSearchOptions(options, message) {
  searchOptions = options;
  searchFocus = -1;
  queryInput.removeAttribute("aria-activedescendant");
  resultsList.replaceChildren();
  options.forEach((option, index) => {
    const item = document.createElement("div");
    const labels = document.createElement("span");
    const name = document.createElement("strong");
    const location = document.createElement("small");
    item.id = "search-option-" + index;
    item.className = "search-option";
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", "false");
    item.innerHTML = icon("pin");
    name.textContent = option.name;
    location.textContent = region(option);
    labels.append(name, location);
    item.append(labels);
    item.addEventListener("pointerdown", (event) => event.preventDefault());
    item.addEventListener("click", () => chooseCity(index));
    resultsList.append(item);
  });
  if (!options.length) {
    const detail = document.createElement("div");
    detail.className = "search-message";
    detail.setAttribute("role", "presentation");
    detail.textContent = message;
    resultsList.append(detail);
  }
  $("search-feedback").textContent = options.length ? options.length + tr(" cidades encontradas.", " cities found.", " ciudades encontradas.") : message;
  resultsList.hidden = false;
  queryInput.setAttribute("aria-expanded", "true");
}
function stopSearch() {
  clearTimeout(searchTimer);
  searchRequest++;
  searchController?.abort();
  resultsList.hidden = true;
  queryInput.setAttribute("aria-expanded", "false");
  queryInput.removeAttribute("aria-activedescendant");
}
function chooseCity(index) {
  const selected = searchOptions[index];
  if (!selected) return;
  queryInput.value = "";
  stopSearch();
  queryInput.blur();
  loadCity(selected);
}
function highlightResult(index) {
  searchFocus = (index + searchOptions.length) % searchOptions.length;
  resultsList.querySelectorAll('[role="option"]').forEach((item, position) => {
    item.setAttribute("aria-selected", String(position === searchFocus));
  });
  queryInput.setAttribute("aria-activedescendant", "search-option-" + searchFocus);
}
function prepareSearch(immediate = false) {
  clearTimeout(searchTimer);
  searchController?.abort();
  const request = ++searchRequest;
  const term = queryInput.value.trim();
  if (term.length < 2) {
    showSearchOptions(term ? [] : presetCities.slice(0, 5), tr("Digite pelo menos duas letras.", "Type at least two letters.", "Escribe al menos dos letras."));
    return;
  }
  showSearchOptions([], tr("Buscando cidades…", "Searching for cities…", "Buscando ciudades…"));
  const normalize = (text) => text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const search = async () => {
    searchController = new AbortController();
    const params = new URLSearchParams({ name: term, count: "8", language: uiLanguage, format: "json" });
    try {
      const data = await getJSON("https://geocoding-api.open-meteo.com/v1/search?" + params,
        AbortSignal.any([searchController.signal, AbortSignal.timeout(8000)]));
      if (request !== searchRequest) return;
      showSearchOptions(data.results || [], tr("Nenhuma cidade encontrada.", "No cities found.", "No se encontraron ciudades."));
    } catch {
      if (request !== searchRequest) return;
      const matches = presetCities.filter((item) => normalize(item.name).startsWith(normalize(term)));
      showSearchOptions(matches, tr("Busca indisponível. Tente novamente em instantes.", "Search unavailable. Try again shortly.", "Búsqueda no disponible. Inténtalo de nuevo en un momento."));
    }
  };
  if (immediate) search();
  else searchTimer = setTimeout(search, 250);
}

queryInput.addEventListener("focus", () => prepareSearch());
queryInput.addEventListener("input", () => prepareSearch());
queryInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !resultsList.hidden) {
    event.preventDefault();
    stopSearch();
    return;
  }
  if (event.key === "Tab") stopSearch();
  if (!resultsList.hidden && searchOptions.length && ["ArrowDown", "ArrowUp"].includes(event.key)) {
    event.preventDefault();
    highlightResult(event.key === "ArrowDown" ? searchFocus + 1 : searchFocus < 0 ? searchOptions.length - 1 : searchFocus - 1);
  }
});
$("city-search").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!resultsList.hidden && searchOptions.length && (searchFocus >= 0 || queryInput.value.trim().length >= 2)) {
    chooseCity(Math.max(searchFocus, 0));
  } else prepareSearch(true);
});
document.addEventListener("pointerdown", (event) => {
  if (!$("city-search").contains(event.target)) stopSearch();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    queryInput.focus();
  }
});
if (/Mac|iPhone|iPad/.test(navigator.platform)) $("search-shortcut").textContent = "⌘ K";
function openCitySearch() {
  closeMobileSidebar();
  queryInput.focus();
  queryInput.scrollIntoView({ block: "nearest" });
}
$("add-city").addEventListener("click", openCitySearch);

const locationToast = $("location-toast");
const locationAnnouncement = $("location-toast-announcement");
const geolocateButton = $("geolocate");
let locationToastTimer;

function dismissLocationToast() {
  clearTimeout(locationToastTimer);
  const returnFocus = locationToast.contains(document.activeElement);
  locationToast.hidden = true;
  locationAnnouncement.textContent = "";
  if (returnFocus) geolocateButton.focus({ preventScroll: true });
}

function scheduleLocationToast() {
  clearTimeout(locationToastTimer);
  if (!locationToast.hidden && !locationToast.matches(":hover, :focus-within")) {
    locationToastTimer = setTimeout(dismissLocationToast, 8000);
  }
}

function showLocationToast(message) {
  $("location-toast-message").textContent = message;
  locationToast.hidden = false;
  locationAnnouncement.textContent = message + tr(" Você pode buscar pela cidade.", " You can search for a city.", " Puedes buscar por ciudad.");
  scheduleLocationToast();
}

$("location-toast-close").addEventListener("click", dismissLocationToast);
$("location-toast-search").addEventListener("click", () => {
  openCitySearch();
  dismissLocationToast();
});
locationToast.addEventListener("pointerenter", scheduleLocationToast);
locationToast.addEventListener("pointerleave", scheduleLocationToast);
locationToast.addEventListener("focusin", scheduleLocationToast);
locationToast.addEventListener("focusout", () => queueMicrotask(scheduleLocationToast));
locationToast.addEventListener("keydown", (event) => {
  if (event.key === "Escape") dismissLocationToast();
});

$("favorite").addEventListener("click", () => {
  const alreadySaved = favorites.some((item) => item.id === city.id);
  favorites = alreadySaved ? favorites.filter((item) => item.id !== city.id) : [...favorites, city];
  localState.set("favorites", favorites);
  renderCity();
  refreshSavedForecast();
});
$("sidebar-details").addEventListener("click", (event) => {
  const opener = closeMobileSidebar() ? sidebarToggle : event.currentTarget;
  opener.focus({ preventScroll: true });
  window.AtmosWeatherDetails?.open(opener);
});
$("refresh").addEventListener("click", () => loadCity(city, true));
geolocateButton.addEventListener("click", () => {
  dismissLocationToast();
  if (!navigator.geolocation) {
    showLocationToast(tr("O navegador não disponibiliza a localização.", "Location is unavailable in this browser.", "La ubicación no está disponible en este navegador."));
    return;
  }
  geolocateButton.disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    geolocateButton.disabled = false;
    const latitude = Number(coords.latitude.toFixed(3));
    const longitude = Number(coords.longitude.toFixed(3));
    loadCity({ id: "geo:" + latitude + "," + longitude, name: myLocationName, latitude, longitude });
  }, () => {
    geolocateButton.disabled = false;
    showLocationToast(tr("Não foi possível acessar a localização.", "Could not access your location.", "No se pudo acceder a tu ubicación."));
  }, { timeout: 9000, maximumAge: 600000 });
});

document.querySelectorAll("[data-temp-unit]").forEach((button) => {
  button.addEventListener("click", () => {
    tempUnit = button.dataset.tempUnit;
    localState.set("unit", tempUnit);
    renderUnits();
    renderSavedForecast();
    renderForecast();
  });
});
document.querySelectorAll("[data-series]").forEach((button) => {
  button.addEventListener("click", () => {
    series = button.dataset.series;
    document.querySelectorAll("[data-series]").forEach((tab) => tab.setAttribute("aria-pressed", String(tab === button)));
    renderHours();
    drawChart();
  });
});
const chart = $("chart");
$("hours").addEventListener("click", () => { lockedHour = chartFocus; });
chart.addEventListener("pointermove", (event) => {
  if (!chartPoints.length || event.pointerType === "touch") return;
  const x = event.clientX - chart.getBoundingClientRect().left;
  const first = chartPoints[0].x;
  const last = chartPoints.at(-1).x;
  const index = limit(Math.round((x - first) / Math.max(1, last - first) * (chartPoints.length - 1)), 0, chartPoints.length - 1);
  if (chartFocus !== index) setChartFocus(index, false);
});
chart.addEventListener("pointerleave", () => setChartFocus(lockedHour));
new ResizeObserver(drawChart).observe(chart);
document.fonts?.ready.then(drawChart);

$("close-day").addEventListener("click", () => $("day-dialog").close());

renderUnits();
positionForecastCard();
setForecastView(location.hash === "#por-hora" ? "hourly" : localState.get("forecast-view", "radar"));
renderCity();
setCityClockZone(city.timezone || (city.id === saoPaulo.id ? saoPaulo.timezone : undefined));
loadCity(city, true);

function refreshForecastWhenVisible() {
  if (!document.hidden && !forecastController && Date.now() - lastForecastAttempt >= 15 * 60_000) {
    loadCity(city, true, true);
  }
}
setInterval(refreshForecastWhenVisible, 60_000);
document.addEventListener("visibilitychange", refreshForecastWhenVisible);
document.addEventListener("visibilitychange", renderCityClock);
