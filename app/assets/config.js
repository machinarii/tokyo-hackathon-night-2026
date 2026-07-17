// RENKEI configuration.
// Set a Mapbox token to use live Mapbox GL tiles; leave empty to use the
// built-in schematic SVG map (works fully offline — the demo-safe default).
window.RENKEI_CONFIG = {
  mapboxToken: '',
  // 1 real second = 1 simulated minute while in emergency mode.
  simMinutesPerSecond: 1,
};
