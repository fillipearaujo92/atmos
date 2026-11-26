# Atmos

Painel meteorológico com previsão por hora e para os próximos sete dias, radar de chuva, alertas, qualidade do ar e fases da Lua.

## Executar no computador

Com Node.js instalado, abra um terminal e rode os comandos abaixo.

```sh
git clone https://github.com/fillipearaujo92/atmos.git
cd atmos
node servir.cjs
```

Abra o painel em [http://localhost:4182](http://localhost:4182). O servidor usa os módulos nativos do Node.js e serve os arquivos estáticos de `dist/`. A busca de cidades, a previsão atualizada e o radar usam endpoints públicos e dependem de internet.

## Usar o painel

- Busque ou salve uma cidade. O relógio mostra o horário local e permite alternar entre 24 horas e 12 horas (AM/PM). A opção de localização atual usa a permissão do navegador.
- Alterne entre o radar e a previsão horária. O radar mostra quadros recentes e, onde há cobertura, estima a trajetória da chuva.
- Abra os detalhes para consultar condições atmosféricas, precipitação, vento e qualidade do ar. O painel também exibe horários solares e fases da Lua.
- Explore os efeitos de tempo, incluindo neve e nevasca, e escolha português, inglês ou espanhol. O navegador guarda a preferência de idioma, a unidade e as cidades salvas.

## Fontes e bibliotecas

- Previsão, busca de cidades e qualidade do ar. [Open-Meteo](https://open-meteo.com/) e [Copernicus CAMS](https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts?tab=overview)
- Quadros de radar e cobertura. [RainViewer](https://www.rainviewer.com/)
- Mapa-base. [Colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright)
- Avisos meteorológicos oficiais no Brasil, acessíveis pelo painel. [INMET](https://avisos.inmet.gov.br/)
- Biblioteca de mapas. [Leaflet e licença BSD de duas cláusulas](dist/leaflet.LICENSE.txt)
- Cálculo lunar. [Astronomy Engine](https://github.com/cosinekitty/astronomy), com licença MIT no cabeçalho do [arquivo distribuído](dist/astronomy.browser.min.js)
