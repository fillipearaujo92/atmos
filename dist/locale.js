(() => {
  "use strict";

  const locales = { pt: "pt-BR", en: "en-US", es: "es-ES" };
  const key = "atmos-language";
  const url = new URL(location.href);
  let savedLanguage;
  try { savedLanguage = localStorage.getItem(key); }
  catch { /* URL selection also works when storage is unavailable. */ }
  const shareLanguage = url.searchParams.get("lang");
  const language = Object.hasOwn(locales, shareLanguage) ? shareLanguage
    : Object.hasOwn(locales, savedLanguage) ? savedLanguage : "pt";

  const staticCopy = new Map([
    ["Hora local", ["Local time", "Hora local"]],
    ["Formato da hora local", ["Local time format", "Formato de la hora local"]],
    ["24 horas", ["24-hour", "24 horas"]],
    ["12 horas (AM/PM)", ["12-hour (AM/PM)", "12 horas (AM/PM)"]],
    ["Atmos — Previsão do tempo", ["Atmos — Weather forecast", "Atmos — Pronóstico del tiempo"]],
    ["Radar de chuva, previsão por hora, próximos sete dias e qualidade do ar para a sua cidade.", ["Rain radar, hourly and seven-day forecasts, and air quality for your city.", "Radar de lluvia, pronóstico por hora y para siete días, y calidad del aire para tu ciudad."]],
    ["Menu lateral", ["Sidebar", "Barra lateral"]],
    ["Atmos, início do painel", ["Atmos, dashboard home", "Atmos, inicio del panel"]],
    ["Recolher barra lateral", ["Collapse sidebar", "Contraer barra lateral"]],
    ["Expandir barra lateral", ["Expand sidebar", "Expandir barra lateral"]],
    ["Fechar menu de cidades", ["Close city menu", "Cerrar menú de ciudades"]],
    ["Abrir menu de cidades", ["Open city menu", "Abrir menú de ciudades"]],
    ["Cidades salvas", ["Saved cities", "Ciudades guardadas"]],
    ["Buscar uma cidade para salvar", ["Search for a city to save", "Buscar una ciudad para guardar"]],
    ["Buscar cidade", ["Search city", "Buscar ciudad"]],
    ["Abrir dados do tempo", ["Open weather details", "Abrir datos del tiempo"]],
    ["Dados do tempo", ["Weather details", "Datos del tiempo"]],
    ["Previsão e qualidade do ar", ["Forecast and air quality", "Pronóstico y calidad del aire"]],
    ["Fonte dos dados meteorológicos, Open-Meteo", ["Weather data source, Open-Meteo", "Fuente de datos meteorológicos, Open-Meteo"]],
    ["Fonte dos dados meteorológicos", ["Weather data source", "Fuente de datos meteorológicos"]],
    ["Meu painel", ["My dashboard", "Mi panel"]],
    ["Cidades encontradas", ["Cities found", "Ciudades encontradas"]],
    ["Alertas meteorológicos", ["Weather alerts", "Alertas meteorológicas"]],
    ["Usar minha localização", ["Use my location", "Usar mi ubicación"]],
    ["Unidade de temperatura", ["Temperature unit", "Unidad de temperatura"]],
    ["Idioma", ["Language", "Idioma"]],
    ["SÃO PAULO, BRASIL", ["SÃO PAULO, BRAZIL", "SÃO PAULO, BRASIL"]],
    ["Carregando data local…", ["Loading local date…", "Cargando la fecha local…"]],
    ["Consultando previsão", ["Loading forecast", "Cargando pronóstico"]],
    ["Atualizar previsão", ["Refresh forecast", "Actualizar pronóstico"]],
    ["Remover dos favoritos", ["Remove from favorites", "Quitar de favoritos"]],
    ["Salvar cidade nos favoritos", ["Save city to favorites", "Guardar ciudad en favoritos"]],
    ["Ver efeitos do tempo", ["View weather effects", "Ver efectos del tiempo"]],
    ["Efeitos", ["Effects", "Efectos"]],
    ["Encerrar simulação", ["End simulation", "Terminar simulación"]],
    ["Tempo agora", ["Weather now", "Tiempo actual"]],
    ["Pausar animações", ["Pause animations", "Pausar animaciones"]],
    ["Retomar animações", ["Resume animations", "Reanudar animaciones"]],
    ["Carregando previsão", ["Loading forecast", "Cargando pronóstico"]],
    ["Sensação térmica", ["Feels like", "Sensación térmica"]],
    ["Radar de chuva", ["Rain radar", "Radar de lluvia"]],
    ["Exibição do painel de precipitação", ["Precipitation panel view", "Vista del panel de precipitación"]],
    ["Por hora", ["Hourly", "Por hora"]],
    ["Mapa do radar de chuva", ["Rain radar map", "Mapa del radar de lluvia"]],
    ["Centralizar radar na cidade", ["Center radar on the city", "Centrar el radar en la ciudad"]],
    ["Centralizar na cidade", ["Center on the city", "Centrar en la ciudad"]],
    ["Reproduzir histórico do radar", ["Play radar history", "Reproducir historial del radar"]],
    ["Horário do quadro de radar", ["Radar frame time", "Hora de la imagen del radar"]],
    ["Carregando radar", ["Loading radar", "Cargando radar"]],
    ["Recarregar", ["Retry", "Reintentar"]],
    ["Previsão para as próximas 24 horas", ["Forecast for the next 24 hours", "Pronóstico para las próximas 24 horas"]],
    ["Indicador da previsão por hora", ["Hourly forecast metric", "Indicador del pronóstico por hora"]],
    ["Temperatura", ["Temperature", "Temperatura"]],
    ["Chuva", ["Rain", "Lluvia"]],
    ["Vento", ["Wind", "Viento"]],
    ["Gráfico da previsão por hora", ["Hourly forecast chart", "Gráfico del pronóstico por hora"]],
    ["Horários em destaque", ["Highlighted forecast times", "Horarios destacados"]],
    ["Próximos 7 dias", ["Next 7 days", "Próximos 7 días"]],
    ["Previsão diária", ["Daily forecast", "Pronóstico diario"]],
    ["Condições de hoje", ["Today's conditions", "Condiciones de hoy"]],
    ["Mais dados", ["More data", "Más datos"]],
    ["Umidade do ar", ["Humidity", "Humedad del aire"]],
    ["Umidade relativa", ["Relative humidity", "Humedad relativa"]],
    ["Velocidade atual", ["Current speed", "Velocidad actual"]],
    ["Pressão", ["Pressure", "Presión"]],
    ["Nível do mar", ["Sea level", "Nivel del mar"]],
    ["Índice UV", ["UV index", "Índice UV"]],
    ["Máximo de hoje", ["Today's peak", "Máximo de hoy"]],
    ["Visibilidade", ["Visibility", "Visibilidad"]],
    ["Previsão por hora", ["Hourly forecast", "Pronóstico por hora"]],
    ["Sol e Lua", ["Sun and Moon", "Sol y Luna"]],
    ["Informações astronômicas", ["Astronomy information", "Información astronómica"]],
    ["Sol", ["Sun", "Sol"]],
    ["Lua", ["Moon", "Luna"]],
    ["Nascer do sol", ["Sunrise", "Salida del sol"]],
    ["Nascer", ["Rise", "Salida"]],
    ["Pôr do sol", ["Sunset", "Puesta del sol"]],
    ["Pôr", ["Set", "Puesta"]],
    ["Ver próximas fases da Lua", ["View upcoming moon phases", "Ver próximas fases lunares"]],
    ["Horários locais da cidade selecionada.", ["Times shown in the selected city's time zone.", "Horarios locales de la ciudad seleccionada."]],
    ["Fonte: Open-Meteo", ["Source: Open-Meteo", "Fuente: Open-Meteo"]],
    ["Chuva se aproximando", ["Rain approaching", "Lluvia acercándose"]],
    ["Ver alertas", ["View alerts", "Ver alertas"]],
    ["Fechar aviso de chegada de chuva", ["Dismiss rain arrival notice", "Cerrar aviso de llegada de lluvia"]],
    ["Fechar aviso de localização", ["Dismiss location notice", "Cerrar aviso de ubicación"]],
    ["Fechar alertas meteorológicos", ["Close weather alerts", "Cerrar alertas meteorológicas"]],
    ["Próximas 6 horas", ["Next 6 hours", "Próximas 6 horas"]],
    ["Previsão Open-Meteo", ["Open-Meteo forecast", "Pronóstico de Open-Meteo"]],
    ["Avisos oficiais do INMET", ["Official INMET warnings", "Avisos oficiales del INMET"]],
    ["Fechar detalhes", ["Close details", "Cerrar detalles"]],
    ["Fases da Lua", ["Moon phases", "Fases de la Luna"]],
    ["Fechar fases da Lua", ["Close moon phases", "Cerrar fases de la Luna"]],
    ["Demonstração", ["Demo", "Demostración"]],
    ["Efeitos do tempo", ["Weather effects", "Efectos del tiempo"]],
    ["Fechar demonstração", ["Close demo", "Cerrar demostración"]],
    ["Escolher efeito", ["Choose effect", "Elegir efecto"]],
    ["Chuva forte", ["Heavy rain", "Lluvia intensa"]],
    ["Trovoada", ["Thunderstorm", "Tormenta eléctrica"]],
    ["Rajadas", ["Gusts", "Ráfagas"]],
    ["Calor", ["Heat", "Calor"]],
    ["Furacão", ["Hurricane", "Huracán"]],
    ["Neve", ["Snow", "Nieve"]],
    ["Nevasca", ["Blizzard", "Ventisca"]],
    ["Ouvir trovão", ["Hear thunder", "Oír trueno"]],
    ["N", ["N", "N"]],
    ["L", ["E", "E"]],
    ["O", ["W", "O"]]
  ]);

  function t(pt, en, es) {
    if (language === "pt") return pt;
    const pair = staticCopy.get(pt);
    return (language === "en" ? en ?? pair?.[0] : es ?? pair?.[1]) ?? pt;
  }

  window.AtmosLocale = { language, locale: locales[language], t };
  document.documentElement.lang = locales[language];

  if (language !== "pt") {
    document.title = t(document.title);
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = t(description.content);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const original = node.nodeValue.trim();
      const translated = t(original);
      if (translated !== original) node.nodeValue = node.nodeValue.replace(original, translated);
    }
    for (const element of document.querySelectorAll("[aria-label], [title], [placeholder]")) {
      for (const attribute of ["aria-label", "title", "placeholder"]) {
        const value = element.getAttribute(attribute);
        if (value && t(value) !== value) element.setAttribute(attribute, t(value));
      }
    }
  }

  const picker = document.getElementById("language-select");
  if (picker) {
    picker.value = language;
    document.getElementById("language-code").textContent = language.toUpperCase();
    picker.addEventListener("change", () => {
      if (picker.value === language || !Object.hasOwn(locales, picker.value)) return;
      let stored = false;
      try {
        localStorage.setItem(key, picker.value);
        stored = true;
      } catch { /* Fall through to the URL when storage is unavailable. */ }
      if (stored && !shareLanguage) location.reload();
      else {
        url.searchParams.set("lang", picker.value);
        location.replace(url.href);
      }
    });
  }
})();
