// RENKEI map layer.
// Default: schematic SVG of the Tokyo operating area — fully offline,
// deliberately styled as a control-board schematic (not a failed geo map).
// If RENKEI_CONFIG.mapboxToken is set, Mapbox GL is loaded instead and the
// same markers/polygons are projected onto real tiles.

(function () {
  'use strict';
  const D = window.RENKEI_DATA;

  const STATUS_COLOR = {
    green: 'var(--ok)', yellow: 'var(--warn)', red: 'var(--alarm)',
  };

  // Schematic coordinate → approximate lng/lat (used only in Mapbox mode).
  function toLngLat(x, y) {
    return [139.45 + (x / 100) * 0.55, 35.82 - (y / 64) * 0.36];
  }

  function svgMap(el, opts) {
    const em = opts.emergency;
    const sel = opts.selected || null;
    const statusOf = opts.statusOf; // (entity, kind) -> green|yellow|red
    const ns = 'http://www.w3.org/2000/svg';

    const bPts = D.buildings.map((b) => {
      const st = statusOf(b, 'building');
      const isSel = sel === b.id;
      return `<g class="mk mk-b ${isSel ? 'sel' : ''}" data-id="${b.id}" transform="translate(${b.x},${b.y})">
        <rect x="-1.1" y="-1.1" width="2.2" height="2.2" rx="0.35" fill="${STATUS_COLOR[st]}"></rect>
        ${isSel ? '<rect x="-2" y="-2" width="4" height="4" rx="0.7" class="sel-ring"></rect>' : ''}
      </g>`;
    }).join('');

    const sPts = D.sites.map((s) => {
      const st = em && D.inHazard(s) ? 'red' : s.crane ? 'yellow' : 'green';
      return `<g class="mk mk-s" data-id="${s.id}" transform="translate(${s.x},${s.y})">
        <path d="M0,-1.4 L1.3,1.1 L-1.3,1.1 Z" fill="none" stroke="${STATUS_COLOR[st]}" stroke-width="0.45"></path>
      </g>`;
    }).join('');

    const shPts = opts.shipments === false ? '' : D.shipments.map((sh) => {
      const frozen = em && D.inHazard(sh) && sh.category !== 'scaffold';
      return `<g class="mk mk-sh" data-id="${sh.id}" transform="translate(${sh.x},${sh.y})">
        <circle r="0.65" fill="${frozen ? 'var(--tx-dim)' : 'var(--accent-soft)'}"></circle>
        ${frozen ? '<line x1="-1" y1="-1" x2="1" y2="1" stroke="var(--tx-dim)" stroke-width="0.3"></line>' : ''}
      </g>`;
    }).join('');

    const hazard = em ? `
      <polygon points="${D.HAZARD_POLY.map((p) => p.join(',')).join(' ')}" class="hazard-poly"></polygon>
      <g class="epicenter">
        <circle cx="${D.EPICENTER.x}" cy="${D.EPICENTER.y}" r="1" class="epi-core"></circle>
        <line x1="${D.EPICENTER.x - 0.8}" y1="${D.EPICENTER.y - 0.8}" x2="${D.EPICENTER.x + 0.8}" y2="${D.EPICENTER.y + 0.8}" class="epi-x"></line>
        <line x1="${D.EPICENTER.x - 0.8}" y1="${D.EPICENTER.y + 0.8}" x2="${D.EPICENTER.x + 0.8}" y2="${D.EPICENTER.y - 0.8}" class="epi-x"></line>
        <circle cx="${D.EPICENTER.x}" cy="${D.EPICENTER.y}" r="4" class="epi-ring r1"></circle>
        <circle cx="${D.EPICENTER.x}" cy="${D.EPICENTER.y}" r="4" class="epi-ring r2"></circle>
        <circle cx="${D.EPICENTER.x}" cy="${D.EPICENTER.y}" r="4" class="epi-ring r3"></circle>
      </g>` : '';

    const freeze = em && opts.freezeOutline ? `
      <polygon points="${D.HAZARD_POLY.map((p) => p.join(',')).join(' ')}" class="freeze-poly"></polygon>` : '';

    el.innerHTML = `
    <svg viewBox="0 0 100 64" class="schematic" role="img" aria-label="東京エリア 資産マップ (schematic)">
      <defs>
        <pattern id="dotgrid" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.14" fill="var(--map-grid)"></circle>
        </pattern>
      </defs>
      <rect width="100" height="64" fill="url(#dotgrid)"></rect>
      <!-- Tokyo Bay -->
      <path d="M58,64 L57,52 C57,46 62,45 66,47 L74,50 C80,52 84,50 88,52 L100,56 L100,64 Z" class="bay"></path>
      <!-- rivers: Tama / Sumida / Arakawa / Meguro -->
      <path d="M2,62 C18,56 30,52 40,50 C48,48.5 52,50 58,54" class="river"></path>
      <path d="M61,6 C60,14 59.5,22 60,28 C60.4,34 58.5,40 57.5,46" class="river minor"></path>
      <path d="M72,4 C71,12 72,20 73.5,27 C74.8,33 76,38 77,44" class="river minor"></path>
      <path d="M40,44 C42,47 45,50 48,52" class="river minor"></path>
      <!-- ward boundary hints -->
      <path d="M30,20 C34,28 33,38 28,46 M56,14 C55,22 56,30 55,38 M46,46 C52,48 58,47 62,44" class="wardline"></path>
      <!-- expressways: C1 loop / Bayshore / Route 3 / Route 4 / Route 6 -->
      <circle cx="52" cy="29" r="5" class="hwy"></circle>
      <path d="M52,50 C60,48 68,47 76,48 C84,49 92,51 99,53" class="hwy"></path>
      <path d="M49,32 C44,36 38,40 30,44 C22,48 12,52 4,56" class="hwy"></path>
      <path d="M54,25 C60,21 68,16 78,11 C84,8 90,6 96,4" class="hwy"></path>
      <path d="M56,27 C62,26 70,25 78,25 C86,25 92,26 99,27" class="hwy"></path>
      <!-- major roads: Koshu-kaido / Kannana loop / Meguro-dori / Mito-kaido -->
      <path d="M47,28 C38,26 26,24 14,23 C10,22.6 6,22.4 2,22.3" class="road"></path>
      <path d="M46,8 C33,12 24,22 22,33 C20,43 24,53 32,60" class="road"></path>
      <path d="M50,34 C46,38 42,42 36,46" class="road"></path>
      <path d="M55,22 C50,16 46,12 42,7" class="road"></path>
      <!-- rail: Yamanote loop / Chuo line / Tokaido / Sobu -->
      <ellipse cx="46" cy="34" rx="10" ry="11" class="rail"></ellipse>
      <path d="M2,29 C14,28 26,27.5 36,27.5 C42,27.5 48,28.4 52,29" class="rail"></path>
      <path d="M50,42 C52,47 54,52 55,58" class="rail"></path>
      <path d="M56,28 C66,27.2 78,27 92,27.5" class="rail"></path>
      ${hazard}${freeze}
      <g class="labels">
        <text x="40" y="32.4">渋谷</text>
        <text x="39" y="24">新宿</text>
        <text x="52" y="26.4">千代田</text>
        <text x="66" y="34">江東</text>
        <text x="18" y="44.4">世田谷</text>
        <text x="48" y="47">品川</text>
        <text x="76" y="30">江戸川</text>
        <text x="78" y="58">東京湾 <tspan class="en">TOKYO BAY</tspan></text>
        ${em ? `<text x="${D.EPICENTER.x - 6}" y="${D.EPICENTER.y + 7.5}" class="epi-label">震源 M6.5</text>` : ''}
      </g>
      ${shPts}${sPts}${bPts}
    </svg>
    <div class="map-tag">${em ? '<span class="live">LIVE</span> 震度分布 × 資産' : 'SCHEMATIC · 30棟 / 10現場 / 20輸送'}</div>`;

    el.querySelectorAll('.mk-b').forEach((g) => {
      g.addEventListener('click', () => opts.onSelect && opts.onSelect(g.dataset.id));
    });
  }

  function mapboxMap(el, opts) {
    // Live tiles: load Mapbox GL once, then project the same data.
    const token = (window.RENKEI_CONFIG || {}).mapboxToken;
    if (!window.mapboxgl && !document.getElementById('mbgl')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css';
      document.head.appendChild(l);
      const sc = document.createElement('script');
      sc.id = 'mbgl'; sc.src = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js';
      sc.onload = () => mapboxMap(el, opts);
      sc.onerror = () => svgMap(el, opts); // degrade gracefully
      document.head.appendChild(sc);
      return;
    }
    if (!window.mapboxgl) return; // still loading
    if (!el._mb) {
      window.mapboxgl.accessToken = token;
      const map = new window.mapboxgl.Map({
        container: el, style: 'mapbox://styles/mapbox/dark-v11',
        center: [139.7, 35.66], zoom: 10.4, attributionControl: false,
      });
      el._mb = map;
      map.on('load', () => renderMb(el, opts));
      return;
    }
    renderMb(el, opts);
  }

  function renderMb(el, opts) {
    const map = el._mb;
    if (!map.isStyleLoaded()) { map.once('idle', () => renderMb(el, opts)); return; }
    (el._markers || []).forEach((m) => m.remove());
    el._markers = D.buildings.map((b) => {
      const d = document.createElement('div');
      d.className = 'mb-marker st-' + opts.statusOf(b, 'building');
      d.addEventListener('click', () => opts.onSelect && opts.onSelect(b.id));
      return new window.mapboxgl.Marker(d).setLngLat(toLngLat(b.x, b.y)).addTo(map);
    });
    const polyId = 'hazard';
    if (opts.emergency && !map.getSource(polyId)) {
      map.addSource(polyId, { type: 'geojson', data: {
        type: 'Feature', geometry: { type: 'Polygon',
          coordinates: [D.HAZARD_POLY.concat([D.HAZARD_POLY[0]]).map((p) => toLngLat(p[0], p[1]))] } } });
      map.addLayer({ id: polyId, type: 'fill', source: polyId,
        paint: { 'fill-color': '#c73e1d', 'fill-opacity': 0.14 } });
      map.flyTo({ center: toLngLat(D.EPICENTER.x, D.EPICENTER.y), zoom: 10.8 });
    }
  }

  window.RENKEI_MAP = {
    render(el, opts) {
      const token = (window.RENKEI_CONFIG || {}).mapboxToken;
      if (token && navigator.onLine) mapboxMap(el, opts);
      else svgMap(el, opts);
    },
  };
})();
