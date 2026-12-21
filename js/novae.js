/* NOVAE · Novae: the globe with the artists of each country.
   The js/*.js files are plain scripts that share one scope, loaded in order by index.html. */
'use strict';

/* ---------------- 9. Scopri ---------------- */
const startC = COUNTRIES[prefs.country] || COUNTRIES[0];
const globe = { ready: false, loading: false, idx: COUNTRIES.indexOf(startC), map: null };
// Points of interest: real places of art in each country (museums, street art, galleries, biennials)
const POIS = {
  Italia: [
    { name: 'Uffizi', type: 'Museo', city: 'Firenze', ll: [11.2553, 43.7678] },
    { name: 'Biennale', type: 'Biennale', city: 'Venezia', ll: [12.357, 45.43] },
    { name: 'Pinacoteca di Brera', type: 'Museo', city: 'Milano', ll: [9.1879, 45.4719] },
    { name: 'MAXXI', type: 'Arte contemporanea', city: 'Roma', ll: [12.4664, 41.9284] },
    { name: 'Murales di Orgosolo', type: 'Street art', city: 'Orgosolo', ll: [9.3536, 40.2063] },
    { name: 'Murales dei Quartieri Spagnoli', type: 'Street art', city: 'Napoli', ll: [14.2466, 40.8433] },
  ],
  Thailandia: [
    { name: 'Bangkok Art and Culture Centre', type: 'Galleria', city: 'Bangkok', ll: [100.53, 13.7467] },
    { name: 'MAIIAM', type: 'Arte contemporanea', city: 'Chiang Mai', ll: [99.0889, 18.771] },
    { name: 'Tempio Bianco', type: 'Luogo d\'arte', city: 'Chiang Rai', ll: [99.7631, 19.8244] },
  ],
  Giappone: [
    { name: 'teamLab Planets', type: 'Arte digitale', city: 'Tokyo', ll: [139.7895, 35.6491] },
    { name: 'Naoshima, l\'isola dell\'arte', type: 'Arte contemporanea', city: 'Naoshima', ll: [133.995, 34.46] },
    { name: 'Museo d\'arte di Kyoto', type: 'Museo', city: 'Kyoto', ll: [135.7826, 35.0124] },
  ],
  India: [
    { name: 'National Gallery of Modern Art', type: 'Museo', city: 'Nuova Delhi', ll: [77.2346, 28.61] },
    { name: 'CSMVS', type: 'Museo', city: 'Mumbai', ll: [72.8326, 18.9269] },
    { name: 'Kochi-Muziris Biennale', type: 'Biennale', city: 'Kochi', ll: [76.26, 9.9658] },
  ],
  Nigeria: [
    { name: 'Nike Art Gallery', type: 'Galleria', city: 'Lagos', ll: [3.492, 6.44] },
    { name: 'Bosco sacro di Osun', type: 'Luogo d\'arte', city: 'Osogbo', ll: [4.551, 7.755] },
    { name: 'Museo Nazionale', type: 'Museo', city: 'Benin City', ll: [5.623, 6.335] },
  ],
  Francia: [
    { name: 'Louvre', type: 'Museo', city: 'Parigi', ll: [2.3376, 48.8606] },
    { name: 'Fresque des Lyonnais', type: 'Street art', city: 'Lione', ll: [4.827, 45.768] },
    { name: 'MuCEM', type: 'Museo', city: 'Marsiglia', ll: [5.361, 43.2967] },
    { name: 'Fondation Maeght', type: 'Arte contemporanea', city: 'Saint-Paul-de-Vence', ll: [7.1146, 43.702] },
  ],
  Brasile: [
    { name: 'Beco do Batman', type: 'Street art', city: 'San Paolo', ll: [-46.6912, -23.5558] },
    { name: 'Museu do Amanhã', type: 'Museo', city: 'Rio de Janeiro', ll: [-43.1795, -22.894] },
    { name: 'Inhotim', type: 'Arte contemporanea', city: 'Brumadinho', ll: [-44.2236, -20.1236] },
  ],
  Messico: [
    { name: 'Museo Frida Kahlo', type: 'Museo', city: 'Città del Messico', ll: [-99.1626, 19.3551] },
    { name: 'Murales di Orozco', type: 'Street art', city: 'Guadalajara', ll: [-103.3366, 20.6766] },
    { name: 'MACO', type: 'Arte contemporanea', city: 'Oaxaca', ll: [-96.7253, 17.0627] },
  ],
};
// Events of each country: art fairs, biennials, festivals (real ones; the months are indicative)
const EVENTS = {
  Italia: [
    { name: 'Biennale Arte', when: 'aprile – novembre', city: 'Venezia', ll: [12.3575, 45.429] },
    { name: 'Artissima', when: 'novembre', city: 'Torino', ll: [7.667, 45.0322] },
    { name: 'Arte Fiera', when: 'febbraio', city: 'Bologna', ll: [11.3631, 44.5113] },
  ],
  Thailandia: [{ name: 'Bangkok Art Biennale', when: 'ottobre – febbraio', city: 'Bangkok', ll: [100.4916, 13.7516] }],
  Giappone: [{ name: 'Art Week Tokyo', when: 'novembre', city: 'Tokyo', ll: [139.7454, 35.6586] }],
  India: [{ name: 'India Art Fair', when: 'febbraio', city: 'Nuova Delhi', ll: [77.2731, 28.5534] }],
  Nigeria: [{ name: 'Art X Lagos', when: 'novembre', city: 'Lagos', ll: [3.4136, 6.4269] }],
  Francia: [
    { name: 'Art Basel Paris', when: 'ottobre', city: 'Parigi', ll: [2.3125, 48.8661] },
    { name: 'Rencontres d\'Arles', when: 'luglio – settembre', city: 'Arles', ll: [4.6278, 43.6768] },
  ],
  Brasile: [{ name: 'Bienal de São Paulo', when: 'settembre – dicembre', city: 'San Paolo', ll: [-46.6553, -23.5874] }],
  Messico: [{ name: 'Zona Maco', when: 'febbraio', city: 'Città del Messico', ll: [-99.2186, 19.4417] }],
};
// what the map shows: the rising artists (category colours), the places of art (white), the events (red); each can be switched off
const glayers = Object.assign({ nova: true, poi: true, event: true }, readJSON('novae.glayers', {}));
function syncLayers() {
  $$('.globe-layers [data-act="glayer"]').forEach(b => b.setAttribute('aria-pressed', String(!!glayers[b.dataset.v])));
  const g = $('#globe');
  g?.classList.toggle('no-nova', !glayers.nova); g?.classList.toggle('no-poi', !glayers.poi); g?.classList.toggle('no-event', !glayers.event);
  if (glayers.nova) kickNovae();
  if (globe.ready) {
    const kinds = [glayers.nova && 'nova', glayers.poi && 'place', glayers.event && 'event'].filter(Boolean);
    const f = kinds.length ? ['in', ['get', 'kind'], ['literal', kinds]] : ['==', ['get', 'kind'], ''];
    ['star-labels', 'star-boxes'].forEach(l => globe.map.getLayer(l) && globe.map.setFilter(l, f));
  }
}
function toggleLayer(v) {
  glayers[v] = !glayers[v]; store.set('novae.glayers', JSON.stringify(glayers));
  syncLayers();
  // places and events show close up: switching one on from far away flies to the chosen country
  if (glayers[v] && v !== 'nova' && globe.ready && !globe.labelsOn) zoomIn();
}
function openEvent(ev) {
  const c = COUNTRIES[globe.idx];
  openSheet(`<h3>${ev.name}</h3><div class="poi-sheet">
    <p class="poi-type"><i class="ph-light ph-calendar-blank"></i>${ev.when}<span><span>${ev.city}</span>, <span>${c.it}</span></span></p>
    <p class="x-note">Le date sono indicative: controlla sul sito dell'evento.</p>
  </div>`);
}
const POI_ICONS = { Museo: 'bank', 'Street art': 'spray-bottle', Galleria: 'frame-corners', Biennale: 'globe-hemisphere-west', 'Arte contemporanea': 'cube', 'Arte digitale': 'cpu', "Luogo d'arte": 'tree' };
function openPoi(p) {
  const c = COUNTRIES[globe.idx], ids = artistsIn(c);
  openSheet(`<h3>${p.name}</h3><div class="poi-sheet">
    <p class="poi-type"><i class="ph-light ph-${POI_ICONS[p.type] || 'star'}"></i>${p.type}<span><span>${p.city}</span>, <span>${c.it}</span></span></p>
    ${ids.length ? `<p class="x-note">Artisti NOVAE in ${c.it}</p><div class="country-artists">${ids.map(id => `<a class="c-artist" href="#artista/${id}" data-act="sheet-close"><span class="avatar-ring">${img(avatar(id), '')}${novaBadge(id)}</span>${ARTISTS[id].name.split(' ')[0]}</a>`).join('')}</div>` : ''}
  </div>`);
}
// the countries in alphabetical order (in the interface language), for the wheel under the globe
const ORDER = COUNTRIES.map((c, i) => i).sort((a, b) => T(COUNTRIES[a].it).localeCompare(T(COUNTRIES[b].it), LOCALE));
const stepCountry = d => { const n = ORDER.length, p = ORDER.indexOf(globe.idx); selectCountry(ORDER[(p + d + n) % n], d); };
function artistsIn(c) { return AIDS.filter(id => ARTISTS[id].country === c.it); }
function updateCountryUi() {
  const c = COUNTRIES[globe.idx];
  const ids = artistsIn(c);
  const works = WORKS.filter(w => ids.includes(w.a)).length;
  $('#countryName').textContent = c.it;
  const n = ORDER.length, p = ORDER.indexOf(globe.idx); // the one before and the one after, on the sides of the wheel
  $('#countryPrev').textContent = COUNTRIES[ORDER[(p - 1 + n) % n]].it;
  $('#countryNext').textContent = COUNTRIES[ORDER[(p + 1) % n]].it;
  $('#countryMeta').textContent = `${ids.length} ${ids.length === 1 ? 'artista' : 'artisti'}, ${works} opere`;
  $('#countryArtists').innerHTML = ids.map(id => `<a class="c-artist" href="#artista/${id}"><span class="avatar-ring">${img(avatar(id), '')}${novaBadge(id)}</span>${ARTISTS[id].name.split(' ')[0]}</a>`).join('');
}
/* The globe is a real map (MapLibre, globe projection, OpenStreetMap data from OpenFreeMap): spin it, pinch it,
   and zooming in goes from the planet to countries, cities and streets. The countries' shapes (world-atlas)
   are only used to tap a country and to light up the chosen one. */
const MAP_FONT = ['Noto Sans Regular'];
const nameField = ['coalesce', ['get', LANG === 'en' ? 'name:en' : 'name:it'], ['get', 'name:latin'], ['get', 'name']]; // Bangkok, not กรุงเทพ
const mapStyle = () => ({
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  projection: { type: 'globe' },
  sky: { 'atmosphere-blend': 0 }, // no blue halo: the globe sits in NOVAE's own starry sky
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
    attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#1b1b1a' } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'fill-color': '#0c0c0c' } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', minzoom: 9, paint: { 'fill-color': '#1f211e' } },
    { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': '#242423', 'fill-outline-color': '#2e2d2b' } },
    { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12,
      filter: ['match', ['get', 'class'], ['minor', 'service', 'track', 'path'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#3a3937', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, .5, 18, 9] } },
    { id: 'road-major', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 6,
      filter: ['match', ['get', 'class'], ['primary', 'secondary', 'tertiary', 'trunk'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#55534f', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 6, .4, 18, 14] } },
    { id: 'road-motorway', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 4,
      filter: ['==', ['get', 'class'], 'motorway'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#6e6c68', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 4, .4, 18, 16] } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10, filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': '#3a3937', 'line-width': 1, 'line-dasharray': [2, 2] } },
    { id: 'border', type: 'line', source: 'omt', 'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#8c8a86', 'line-opacity': .45, 'line-width': ['interpolate', ['linear'], ['zoom'], 0, .6, 8, 1.2] } },
    { id: 'street-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 15,
      layout: { 'symbol-placement': 'line', 'text-field': nameField, 'text-font': MAP_FONT, 'text-size': 11 },
      paint: { 'text-color': '#85837e', 'text-halo-color': '#141414', 'text-halo-width': 1.5 } },
    { id: 'town', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 9, filter: ['match', ['get', 'class'], ['town', 'village', 'suburb'], true, false],
      layout: { 'text-field': nameField, 'text-font': MAP_FONT, 'text-size': 11 },
      paint: { 'text-color': '#85837e', 'text-halo-color': '#141414', 'text-halo-width': 1.5 } },
    { id: 'city', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 4.5, filter: ['==', ['get', 'class'], 'city'],
      layout: { 'text-field': nameField, 'text-font': MAP_FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 11, 12, 15] },
      paint: { 'text-color': '#b4b2ad', 'text-halo-color': '#141414', 'text-halo-width': 1.5 } },
  ],
});
// rising artists' star colours (from CAT_COLORS) and smooth 3.5s/colour crossfade for multi-category artists
const STAR_STEP_MS = 3500;
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const artistCats = id => {
  const counts = new Map();
  for (const w of WORKS) if (authorOf(w, id)) {
    const d = discOf(w.disc);
    if (CAT_COLORS[d]) counts.set(d, (counts.get(d) || 0) + 1);
  }
  const cols = [...counts.keys()].sort((x, y) => counts.get(y) - counts.get(x)).map(d => CAT_COLORS[d]);
  return cols.length ? cols : ['#d61c40'];
};
let novaRaf = 0;
function tickNovae() {
  novaRaf = 0;
  if (!globe.novas?.length || reduceMotion || document.body.dataset.screen !== 'novae' || !glayers.nova || document.hidden) return;
  const t = performance.now() / STAR_STEP_MS;
  for (const s of globe.novas) {
    if (s.n < 2) continue;
    const pos = (t + s.phase) % s.n, k = pos | 0, f = pos - k, a = s.rgb[k], b = s.rgb[(k + 1) % s.n];
    const r = (a[0] + (b[0] - a[0]) * f + .5) | 0, g = (a[1] + (b[1] - a[1]) * f + .5) | 0, bl = (a[2] + (b[2] - a[2]) * f + .5) | 0;
    if (r === s.lr && g === s.lg && bl === s.lb) continue;
    s.lr = r; s.lg = g; s.lb = bl;
    s.svg.style.color = `rgb(${r},${g},${bl})`;
  }
  novaRaf = requestAnimationFrame(tickNovae);
}
const kickNovae = () => {
  if (!novaRaf && globe.novas?.some(s => s.n > 1) && !reduceMotion && document.body.dataset.screen === 'novae' && glayers.nova && !document.hidden)
    novaRaf = requestAnimationFrame(tickNovae);
};
// WebGL symbol layer data for all star labels (updated only at init and on country change)
function starLabelData() {
  const it = COUNTRIES[globe.idx].it;
  return {
    type: 'FeatureCollection',
    features: [
      ...(globe.novas || []).filter(n => n.country === it).map(n => ({ type: 'Feature', geometry: { type: 'Point', coordinates: n.ll }, properties: { kind: 'nova', pri: 0, label: ARTISTS[n.id].handle } })),
      ...(EVENTS[it] || []).map((p, idx) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p.ll }, properties: { kind: 'event', pri: 1, idx, label: T(p.name) } })),
      ...(POIS[it] || []).map((p, idx) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: p.ll }, properties: { kind: 'place', pri: 2, idx, label: T(p.name) } })),
    ],
  };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) kickNovae(); });
const worldZoom = () => Math.log2(($('#globe').clientWidth * .44 * 2 * Math.PI) / 512); // the whole globe fills its box
// target zoom of "Avvicinati al paese" for the current country (cached on country change & resize, never inside zoom)
function updateCountryZoom() {
  if (!globe.ready) return;
  const wz = worldZoom(), cam = globe.map.cameraForBounds(countryBox(COUNTRIES[globe.idx]), { padding: 40, maxZoom: 9 });
  globe.cz = Math.max(wz + .8, cam?.zoom ?? wz + 2);
}
async function initGlobe() {
  updateCountryUi();
  if (globe.ready || globe.loading) { globe.map?.resize(); updateCountryZoom(); globe.syncOut?.(true); kickNovae(); return; }
  globe.loading = true;
  try {
    loadCss(LIBS.maplibreCss);
    await Promise.all([loadScript(LIBS.maplibre), loadScript(LIBS.topojson)]);
    const world = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then(r => r.json());
    const feats = topojson.feature(world, world.objects.countries).features;
    globe.feats = feats;
    const c = COUNTRIES[globe.idx];
    const map = globe.map = new maplibregl.Map({
      container: 'globe', style: mapStyle(), center: c.c, zoom: worldZoom(), minZoom: worldZoom() - .3, maxZoom: 18,
      attributionControl: false, renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    });
    map.touchZoomRotate.disableRotation();
    await new Promise((res, rej) => { map.once('load', res); map.once('error', e => (globe.ready ? null : rej(e))); });
    // the countries (tap) and the chosen one (red, softly glowing)
    map.addSource('countries', { type: 'geojson', data: { type: 'FeatureCollection', features: feats } });
    map.addLayer({ id: 'country-hit', type: 'fill', source: 'countries', paint: { 'fill-color': 'rgba(0,0,0,0)' } }, 'border');
    map.addLayer({ id: 'country-sel', type: 'fill', source: 'countries', filter: ['==', ['get', 'name'], ''], paint: { 'fill-color': 'rgba(179,18,47,.12)', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 8, 0] } }, 'border');
    map.addLayer({ id: 'country-glow', type: 'line', source: 'countries', filter: ['==', ['get', 'name'], ''],
      paint: { 'line-color': '#d61c40', 'line-width': 6, 'line-blur': 5, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, .55, 9, 0] } });
    map.addLayer({ id: 'country-line', type: 'line', source: 'countries', filter: ['==', ['get', 'name'], ''],
      paint: { 'line-color': '#d61c40', 'line-width': 2, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7, 1, 10, .35] } });
    // stars where the rising artists (Novae) are, coloured by their category (crossfading when they have several)
    const r = rng(9);
    const novas = COUNTRIES.flatMap(k => artistsIn(k).filter(id => NOVAE.has(id)).map(id => ({ id, country: k.it, ll: [k.c[0] + (r() - .5) * 6, k.c[1] + (r() - .5) * 4] })));
    globe.novas = novas.map((n, i) => {
      const rgb = artistCats(n.id).map(hexRgb), el = document.createElement('div');
      el.className = 'poi nova'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<svg viewBox="0 0 22 22"><use href="#star4"/></svg>';
      const svg = $('svg', el);
      svg.style.color = `rgb(${rgb[0][0]},${rgb[0][1]},${rgb[0][2]})`;
      new maplibregl.Marker({ element: el, anchor: 'center', opacityWhenCovered: '0' }).setLngLat(n.ll).addTo(map);
      return { id: n.id, country: n.country, el, ll: n.ll, svg, rgb, n: rgb.length, phase: ((i * 0.61803398875) % 1) * rgb.length, lr: rgb[0][0], lg: rgb[0][1], lb: rgb[0][2] };
    });
    // GPU-synced WebGL labels + a transparent 24x24 star collision layer placed above them so all stars reserve space before any label is placed
    map.addImage('star-box', { width: 24, height: 24, data: new Uint8Array(24 * 24 * 4) }, { pixelRatio: 1 });
    map.addSource('star-labels', { type: 'geojson', data: starLabelData() });
    map.addLayer({
      id: 'star-labels', type: 'symbol', source: 'star-labels',
      layout: {
        'text-field': ['get', 'label'], 'text-font': MAP_FONT, 'text-size': ['interpolate', ['linear'], ['zoom'], 3, 12, 6, 13],
        'text-max-width': 8, 'text-line-height': 1.15, 'text-justify': 'center',
        'text-anchor': 'top', 'text-offset': [0, 1.4], 'text-padding': 4, 'symbol-sort-key': ['get', 'pri'],
        'text-optional': true, 'text-allow-overlap': false, 'text-ignore-placement': false,
        'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'viewport',
      },
      paint: {
        'text-color': ['match', ['get', 'kind'], 'event', '#ee9fae', '#fff'],
        'text-halo-color': '#141414', 'text-halo-width': 1.8, 'text-halo-blur': .4,
        'text-opacity': 0, 'text-opacity-transition': { duration: reduceMotion ? 0 : 300 },
      },
    });
    map.addLayer({
      id: 'star-boxes', type: 'symbol', source: 'star-labels',
      layout: {
        'icon-image': 'star-box', 'icon-padding': 0, 'icon-allow-overlap': true, 'icon-ignore-placement': false,
        'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport',
      },
    });
    // one button, two jobs: zoomed in it goes back to the world, at world level it zooms in on the chosen country
    const out = document.createElement('button');
    out.className = 'globe-out icon-btn';
    $('.globe-wrap').append(out);
    const hitLabel = pt => globe.labelsOn && map.getLayer('star-labels')
      ? map.queryRenderedFeatures(pt, { layers: ['star-labels'] }).filter(f => f.properties.kind !== 'nova').sort((a, b) => a.properties.pri - b.properties.pri)[0] || null
      : null;
    map.on('click', e => {
      const f = hitLabel(e.point);
      if (f) {
        const it = COUNTRIES[globe.idx].it, { kind, idx } = f.properties;
        const item = (kind === 'event' ? EVENTS[it] : POIS[it])?.[idx];
        if (item) (kind === 'event' ? openEvent : openPoi)(item);
        return;
      }
      const cf = map.queryRenderedFeatures(e.point, { layers: ['country-hit'] })[0];
      if (!cf) return;
      const i = COUNTRIES.findIndex(k => k.en === cf.properties.name);
      if (i > -1) selectCountry(i); else toast('Ancora nessun artista in questo paese');
    });
    const syncCursor = e => {
      map.getCanvas().style.cursor = (hitLabel(e.point) || map.queryRenderedFeatures(e.point, { layers: ['country-hit'] }).length) ? 'pointer' : '';
    };
    map.on('mouseenter', 'country-hit', syncCursor);
    map.on('mouseleave', 'country-hit', syncCursor);
    map.on('mouseenter', 'star-labels', syncCursor);
    map.on('mouseleave', 'star-labels', syncCursor);
    let lastNs = '';
    const syncOut = (force = false) => {
      const z = map.getZoom(), wz = worldZoom(), cz = globe.cz || wz + 2;
      const span = Math.max(.8, cz - wz);
      // scale rising-artist stars gently from world view (0.72) to country view (1.0) via one CSS var on #globe
      const ns = (.72 + Math.min(1, Math.max(0, (z - wz) / span)) * .28).toFixed(2);
      if (ns !== lastNs) { lastNs = ns; $('#globe')?.style.setProperty('--ns', ns); }
      const labelsOn = z >= cz - .35;
      const starsOn = labelsOn || z >= wz + span * .58;
      if (force || out.dataset.zoomed !== String(starsOn)) {
        out.dataset.zoomed = starsOn; out.dataset.act = starsOn ? 'globe-out' : 'globe-in';
        out.setAttribute('aria-label', starsOn ? 'Torna al globo' : 'Avvicinati al paese');
        out.innerHTML = `<i class="ph-light ph-${starsOn ? 'globe-hemisphere-west' : 'magnifying-glass-plus'}"></i>`;
        const curIt = COUNTRIES[globe.idx].it;
        $$('.poi:not(.nova)', $('#globe')).forEach(p => p.classList.toggle('far', !starsOn));
        globe.novas?.forEach(n => n.el.classList.toggle('far', starsOn && n.country !== curIt));
      }
      if (force || globe.labelsOn !== labelsOn) {
        globe.labelsOn = labelsOn;
        if (map.getLayer('star-labels')) map.setPaintProperty('star-labels', 'text-opacity', labelsOn ? 1 : 0);
      }
    };
    map.on('zoom', () => syncOut());
    map.on('resize', () => { updateCountryZoom(); syncOut(true); });
    globe.syncOut = syncOut;
    globe.ready = true;
    updateCountryZoom();
    syncLayers();
    syncOut(true);
    selectCountry(globe.idx);
    kickNovae();
    $('#globeMsg').textContent = '';
  } catch {
    $('#globeMsg').textContent = navigator.onLine ? 'Non riesco a caricare il globo' : 'Mappa non disponibile offline';
  } finally { globe.loading = false; }
}
// the chosen country's places of art and events: stars shown once you zoom in (labels live on the WebGL layer)
function showPois() {
  globe.pois?.forEach(m => m.remove());
  const it = COUNTRIES[globe.idx].it;
  const mk = (p, kind, open) => {
    const el = document.createElement('button');
    el.className = `poi ${kind}`;
    el.setAttribute('aria-label', `${p.name}, ${kind === 'event' ? p.when : T(p.type)}`);
    el.innerHTML = '<svg viewBox="0 0 22 22" aria-hidden="true"><use href="#star4"/></svg>';
    el.addEventListener('click', e => { e.stopPropagation(); open(p); });
    return new maplibregl.Marker({ element: el, anchor: 'center', opacityWhenCovered: '0' }).setLngLat(p.ll).addTo(globe.map); // behind the globe: not there at all
  };
  globe.pois = [...(POIS[it] || []).map(p => mk(p, 'place', openPoi)), ...(EVENTS[it] || []).map(p => mk(p, 'event', openEvent))];
  updateCountryZoom();
  globe.map?.getSource('star-labels')?.setData(starLabelData());
  globe.syncOut?.(true);
}
// the chosen country, with its places: the box to fit when zooming in (only the land near its centre: France without French Guiana)
function countryBox(c) {
  const f = globe.feats.find(x => x.properties.name === c.en);
  const polys = !f ? [] : f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const near = ring => { const n = ring.length, lon = ring.reduce((s, p) => s + p[0], 0) / n, lat = ring.reduce((s, p) => s + p[1], 0) / n; return Math.hypot(lon - c.c[0], lat - c.c[1]) < 18; };
  const pts = polys.filter(p => near(p[0])).flatMap(p => p[0]).concat((POIS[c.it] || []).map(q => q.ll));
  if (!pts.length) return [[c.c[0] - 4, c.c[1] - 4], [c.c[0] + 4, c.c[1] + 4]];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}
function zoomOut() { if (globe.ready) globe.map.flyTo({ zoom: worldZoom(), duration: reduceMotion ? 0 : 1300 }); }
function zoomIn() { if (globe.ready) globe.map.fitBounds(countryBox(COUNTRIES[globe.idx]), { padding: 40, maxZoom: 9, duration: reduceMotion ? 0 : 1300 }); }
// dir: the wheel's direction (1 = next, -1 = previous), for its little slide
function selectCountry(i, dir) {
  globe.idx = (i + COUNTRIES.length) % COUNTRIES.length;
  prefs.country = globe.idx; savePrefs();
  updateCountryUi();
  const wh = $('#countryWheel');
  wh.classList.remove('slide-l', 'slide-r'); void wh.offsetWidth;
  if (dir) wh.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
  if (!globe.ready) return;
  const c = COUNTRIES[globe.idx], map = globe.map, is = ['==', ['get', 'name'], c.en];
  ['country-sel', 'country-glow', 'country-line'].forEach(l => map.setFilter(l, is));
  showPois();
  // turn to it, keeping the zoom; from far away it stays a globe, close up it flies there
  map.flyTo({ center: c.c, zoom: Math.min(map.getZoom(), worldZoom() + 3), duration: reduceMotion ? 0 : 1300 });
}
// swipe the wheel to run through the countries: one step every 56px dragged
{
  const wh = $('#countryWheel');
  let x0 = null, dragged = false;
  wh.addEventListener('pointerdown', e => { x0 = e.clientX; dragged = false; });
  wh.addEventListener('pointermove', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (!dragged && Math.abs(dx) > 8) { dragged = true; try { wh.setPointerCapture(e.pointerId); } catch { /* gone */ } }
    if (Math.abs(dx) >= 56) { stepCountry(dx < 0 ? 1 : -1); x0 = e.clientX; }
  });
  const end = () => { x0 = null; };
  wh.addEventListener('pointerup', end); wh.addEventListener('pointercancel', end);
  wh.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true); // a swipe isn't a tap
}
