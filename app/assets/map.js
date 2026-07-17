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

  // Base layers from real OpenStreetMap geometry (basemap.js): Tokyo Bay
  // coastline + islands, and the Shuto Expressway network.
  function baseLayers() {
    const B = window.RENKEI_BASEMAP;
    if (!B) return '';
    return `
      <path d="${B.water}" class="bay"></path>
      ${B.islands.map((p) => `<path d="${p}" class="island"></path>`).join('')}
      ${B.coast.map((p) => `<path d="${p}" class="coastline"></path>`).join('')}
      <g class="roadnet">${B.roads.map((p) => `<path d="${p}"></path>`).join('')}</g>
      <ellipse cx="46" cy="34" rx="10" ry="11" class="rail"></ellipse>`;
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
      ${baseLayers()}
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
