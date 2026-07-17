<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>GRP Resilience OS — 災害対応ダッシュボード</title>
<style>
  /* ===== Reset & Base ===== */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg-0: #0d1117;
    --bg-1: #161b22;
    --bg-2: #1c2330;
    --bg-3: #242d3a;
    --border: #30363d;
    --border-lit: #484f58;
    --txt-0: #e6edf3;
    --txt-1: #8b949e;
    --txt-2: #6e7681;
    --green: #3fb950;
    --green-bg: rgba(63,185,80,0.12);
    --amber: #d29922;
    --amber-bg: rgba(210,153,34,0.12);
    --red: #f85149;
    --red-bg: rgba(248,81,73,0.12);
    --blue: #58a6ff;
    --blue-bg: rgba(88,166,255,0.12);
    --mono: "SFMono-Regular", "Consolas", "Liberation Mono", "Menlo", monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif;
  }
  html, body { height: 100%; }
  body {
    font-family: var(--sans);
    background: var(--bg-0);
    color: var(--txt-0);
    font-size: 14px;
    line-height: 1.45;
    overflow: hidden;
  }

  /* ===== Layout ===== */
  #app { display: flex; flex-direction: column; height: 100vh; }

  /* ===== Top Bar ===== */
  .topbar {
    display: flex; align-items: center; gap: 20px;
    padding: 10px 18px;
    background: var(--bg-1);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .logo {
    font-weight: 800; font-size: 17px; letter-spacing: 0.5px;
    display: flex; align-items: center; gap: 8px;
    white-space: nowrap;
  }
  .logo .mark {
    width: 26px; height: 26px; border-radius: 6px;
    background: linear-gradient(135deg, var(--blue), #1f6feb);
    display: grid; place-items: center; font-size: 13px; color: #fff;
  }
  .logo .sub { font-size: 10px; color: var(--txt-2); font-weight: 500; }

  .mode-pill {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 5px 14px; border-radius: 20px;
    font-weight: 700; font-size: 12px; letter-spacing: 1px;
    border: 1px solid;
    white-space: nowrap;
  }
  .mode-pill.normal { color: var(--green); border-color: var(--green); background: var(--green-bg); }
  .mode-pill.emergency { color: var(--red); border-color: var(--red); background: var(--red-bg); animation: pulseRed 1.4s ease-in-out infinite; }
  @keyframes pulseRed {
    0%, 100% { box-shadow: 0 0 0 0 rgba(248,81,73,0.4); }
    50% { box-shadow: 0 0 0 6px rgba(248,81,73,0); }
  }
  .mode-pill .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
  .mode-pill.emergency .dot { animation: blink 1s steps(2) infinite; }
  @keyframes blink { 50% { opacity: 0.3; } }

  .clock {
    font-family: var(--mono); font-size: 14px; color: var(--txt-1);
    white-space: nowrap;
  }
  .clock .t { color: var(--txt-0); font-weight: 700; }
  .clock .label { font-size: 10px; color: var(--txt-2); display: block; }

  .topbar-spacer { flex: 1; }

  /* ===== Role Switcher ===== */
  .role-tabs { display: flex; gap: 2px; }
  .role-tab {
    padding: 7px 13px; border-radius: 7px 7px 0 0;
    background: transparent; border: 1px solid transparent;
    border-bottom: none; cursor: pointer;
    color: var(--txt-1); font-size: 12px; font-family: var(--sans);
    display: flex; flex-direction: column; align-items: center; gap: 1px;
    transition: background 0.15s, color 0.15s;
  }
  .role-tab .en { font-size: 10px; color: var(--txt-2); font-weight: 500; }
  .role-tab:hover { background: var(--bg-2); color: var(--txt-0); }
  .role-tab.active { background: var(--bg-2); color: var(--txt-0); border-color: var(--border-lit); border-bottom-color: var(--bg-0); position: relative; top: 1px; }
  .role-tab.active .en { color: var(--blue); }

  /* ===== Main Content ===== */
  .main {
    flex: 1; overflow: hidden; display: flex; flex-direction: column;
    background: var(--bg-0);
  }
  .screen { display: none; flex: 1; overflow: auto; padding: 18px; flex-direction: column; }
  .screen.active { display: flex; }

  /* ===== Screen Header ===== */
  .screen-head {
    display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px;
    border-bottom: 1px solid var(--border); padding-bottom: 12px;
    flex-shrink: 0;
  }
  .screen-head h2 { font-size: 18px; font-weight: 700; }
  .screen-head .en { font-size: 12px; color: var(--txt-2); }
  .screen-head .badge {
    margin-left: auto; font-size: 11px; color: var(--txt-1);
    font-family: var(--mono); background: var(--bg-2);
    padding: 3px 10px; border-radius: 4px; border: 1px solid var(--border);
  }

  /* ===== HQ Layout ===== */
  .hq-grid {
    display: grid;
    grid-template-columns: 1fr 360px;
    grid-template-rows: auto auto 1fr;
    gap: 14px;
    flex: 1;
    min-height: 0;
  }

  /* ===== Cards ===== */
  .card {
    background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 10px; overflow: hidden;
  }
  .card-head {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-bottom: 1px solid var(--border);
    font-size: 12px; font-weight: 700; letter-spacing: 0.3px;
    color: var(--txt-0); text-transform: uppercase;
  }
  .card-head .jp { color: var(--txt-1); font-weight: 500; margin-left: 6px; text-transform: none; }
  .card-head .count {
    margin-left: auto; font-family: var(--mono); font-size: 11px;
    color: var(--txt-2); background: var(--bg-2);
    padding: 2px 8px; border-radius: 4px;
  }
  .card-body { padding: 12px 14px; }

  /* ===== Controller Identity Banner ===== */
  .controller-banner {
    display: flex; align-items: stretch; gap: 0;
    background: linear-gradient(135deg, var(--bg-1), var(--bg-2));
    border: 1px solid var(--border-lit); border-radius: 10px;
    margin-bottom: 10px; overflow: hidden; flex-shrink: 0;
  }
  .cb-section {
    padding: 10px 16px; display: flex; flex-direction: column; gap: 2px;
    border-right: 1px solid var(--border); flex: 1;
  }
  .cb-section:last-child { border-right: none; }
  .cb-label {
    font-size: 9px; font-weight: 700; letter-spacing: 1px;
    text-transform: uppercase; color: var(--txt-2);
  }
  .cb-value { font-size: 14px; font-weight: 700; color: var(--txt-0); }
  .cb-sub { font-size: 10px; color: var(--txt-2); }
  .cb-section.controller {
    background: linear-gradient(135deg, rgba(88,166,255,0.08), transparent);
    flex: 0.7;
  }
  .cb-section.controller .cb-value { color: var(--blue); }
  .cb-section.controller .cb-icon {
    font-size: 22px; line-height: 1; margin-bottom: 2px;
  }
  .cb-section.pending .cb-value { font-family: var(--mono); }
  .cb-section.pending.has-pending .cb-value { color: var(--amber); animation: blink 1.5s infinite; }

  /* ===== STPA Flaw Legend ===== */
  .stpa-legend {
    display: flex; gap: 8px; margin-bottom: 10px; flex-shrink: 0;
  }
  .stpa-item {
    flex: 1; background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 8px; padding: 6px 10px;
    display: flex; align-items: center; gap: 8px;
    transition: border-color 0.2s, background 0.2s;
  }
  .stpa-item .si-icon { font-size: 16px; flex-shrink: 0; }
  .stpa-item .si-text { display: flex; flex-direction: column; gap: 0; }
  .stpa-item .si-rule { font-family: var(--mono); font-size: 10px; font-weight: 700; }
  .stpa-item .si-name { font-size: 11px; font-weight: 600; color: var(--txt-0); }
  .stpa-item .si-desc { font-size: 9px; color: var(--txt-2); }
  .stpa-item.miss { border-color: rgba(248,81,73,0.3); }
  .stpa-item.miss .si-icon { color: var(--red); }
  .stpa-item.miss .si-rule { color: var(--red); }
  .stpa-item.miss.active { border-color: var(--red); background: var(--red-bg); }
  .stpa-item.conflict { border-color: rgba(210,153,34,0.3); }
  .stpa-item.conflict .si-icon { color: var(--amber); }
  .stpa-item.conflict .si-rule { color: var(--amber); }
  .stpa-item.conflict.active { border-color: var(--amber); background: var(--amber-bg); }
  .stpa-item.mismatch { border-color: rgba(188,140,255,0.3); }
  .stpa-item.mismatch .si-icon { color: #bc8cff; }
  .stpa-item.mismatch .si-rule { color: #bc8cff; }
  .stpa-item.mismatch.active { border-color: #bc8cff; background: rgba(188,140,255,0.1); }

  /* ===== Control Loop Cards ===== */
  .loops-card { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; }
  .loops-body { padding: 8px; overflow-y: auto; flex: 1; }
  .loop-card {
    background: var(--bg-2); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px 14px; margin-bottom: 6px;
    display: grid; grid-template-columns: 170px 1fr 120px;
    gap: 14px; align-items: center;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .loop-card:last-child { margin-bottom: 0; }
  .loop-card:hover { border-color: var(--border-lit); }
  .loop-card.st-ok { border-left: 3px solid var(--green); }
  .loop-card.st-overdue {
    border-left: 3px solid var(--red);
    box-shadow: inset 0 0 30px rgba(248,81,73,0.06);
    animation: alertPulse 2.5s ease-in-out infinite;
  }
  .loop-card.st-conflict {
    border-left: 3px solid var(--amber);
    box-shadow: inset 0 0 30px rgba(210,153,34,0.06);
    animation: alertPulse 2.5s ease-in-out infinite;
  }

  .loop-info { display: flex; flex-direction: column; gap: 2px; }
  .loop-info .li-top { display: flex; align-items: center; gap: 6px; }
  .loop-info .li-name { font-size: 12px; font-weight: 600; }
  .loop-info .li-en { font-size: 10px; color: var(--txt-2); }
  .loop-info .li-action { font-size: 10px; color: var(--txt-1); margin-top: 2px; }

  .company-tag {
    display: inline-block; padding: 2px 7px; border-radius: 4px;
    font-size: 9px; font-weight: 700; white-space: nowrap;
  }
  .co-bm { color: var(--blue); background: var(--blue-bg); }
  .co-pm { color: #bc8cff; background: rgba(188,140,255,0.12); }
  .co-const { color: var(--amber); background: var(--amber-bg); }
  .co-proc { color: var(--green); background: var(--green-bg); }

  /* ===== Lifecycle Pipeline ===== */
  .pipeline {
    display: flex; align-items: center; gap: 0;
  }
  .pl-node {
    display: flex; flex-direction: column; align-items: center; gap: 3px;
    position: relative; z-index: 1;
  }
  .pl-dot {
    width: 18px; height: 18px; border-radius: 50%;
    border: 2px solid var(--txt-2); background: var(--bg-2);
    display: grid; place-items: center; transition: all 0.3s;
  }
  .pl-dot.done {
    border-color: var(--green); background: var(--green);
  }
  .pl-dot.done::after { content: "\2713"; color: #fff; font-size: 10px; font-weight: 700; }
  .pl-dot.active {
    border-color: var(--blue); background: var(--blue-bg);
    box-shadow: 0 0 10px var(--blue); animation: plPulse 1.5s infinite;
  }
  @keyframes plPulse {
    0%,100% { box-shadow: 0 0 6px var(--blue); }
    50% { box-shadow: 0 0 14px var(--blue); }
  }
  .pl-label {
    font-size: 8px; font-family: var(--mono); font-weight: 600;
    color: var(--txt-2); text-transform: uppercase;
  }
  .pl-label.done { color: var(--green); }
  .pl-label.active { color: var(--blue); }
  .pl-conn {
    flex: 1; height: 2px; background: var(--border); min-width: 12px;
    position: relative; margin: 0 -1px; margin-bottom: 14px;
  }
  .pl-conn.done { background: var(--green); }

  /* ===== Deadline Bar ===== */
  .loop-right {
    display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
  }
  .deadline-bar {
    width: 100%; height: 5px; background: var(--bg-3); border-radius: 3px;
    overflow: hidden; position: relative;
  }
  .deadline-fill {
    height: 100%; border-radius: 3px; transition: width 0.5s, background 0.3s;
  }
  .deadline-fill.ok { background: var(--green); }
  .deadline-fill.warn { background: var(--amber); }
  .deadline-fill.crit { background: var(--red); }
  .deadline-fill.overdue { background: var(--red); animation: blink 1s infinite; }
  .deadline-fill.none { background: var(--txt-2); opacity: 0.3; }
  .deadline-text {
    font-family: var(--mono); font-size: 10px; color: var(--txt-1);
  }
  .deadline-text.warn { color: var(--amber); }
  .deadline-text.crit { color: var(--red); font-weight: 700; }
  .deadline-text.overdue { color: var(--red); font-weight: 700; }

  .status-dot { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; font-size: 10px; }
  .status-dot::before { content: ""; width: 8px; height: 8px; border-radius: 50%; }
  .st-ok::before { background: var(--green); box-shadow: 0 0 6px var(--green); }
  .st-overdue { color: var(--red); }
  .st-overdue::before { background: var(--red); box-shadow: 0 0 6px var(--red); animation: blink 1.2s infinite; }
  .st-conflict { color: var(--amber); }
  .st-conflict::before { background: var(--amber); box-shadow: 0 0 6px var(--amber); animation: blink 1.2s infinite; }
  .st-pending { color: var(--txt-1); }
  .st-pending::before { background: var(--txt-2); }

  .countdown { font-family: var(--mono); font-size: 11px; }
  .countdown.warn { color: var(--amber); }
  .countdown.crit { color: var(--red); font-weight: 700; }

  /* ===== Alerts ===== */
  .alerts-card { grid-column: 2; grid-row: 1; }
  .alert-item {
    border-left: 3px solid; padding: 10px 12px; margin-bottom: 8px;
    border-radius: 0 6px 6px 0; background: var(--bg-2);
    animation: alertPulse 2s ease-in-out infinite;
  }
  .alert-item:last-child { margin-bottom: 0; }
  .alert-item.miss { border-color: var(--red); background: var(--red-bg); }
  .alert-item.conflict { border-color: var(--amber); background: var(--amber-bg); }
  .alert-item.mismatch { border-color: #bc8cff; background: rgba(188,140,255,0.1); }
  @keyframes alertPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.82; } }
  .alert-item .ai-head {
    display: flex; align-items: center; gap: 6px; margin-bottom: 3px;
  }
  .alert-item .ai-icon { font-size: 14px; }
  .alert-item .ai-rule {
    font-family: var(--mono); font-size: 10px; font-weight: 700;
    padding: 1px 6px; border-radius: 3px;
  }
  .alert-item.miss .ai-rule { background: var(--red); color: #fff; }
  .alert-item.conflict .ai-rule { background: var(--amber); color: #fff; }
  .alert-item.mismatch .ai-rule { background: #bc8cff; color: #fff; }
  .alert-item .ai-flaw {
    font-size: 9px; font-weight: 600; color: var(--txt-2); text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .alert-item .ai-title { font-weight: 700; font-size: 12px; margin: 2px 0; }
  .alert-item .ai-desc { font-size: 11px; color: var(--txt-1); }

  .empty-hint { color: var(--txt-2); font-size: 12px; padding: 8px 0; font-style: italic; }

  /* ===== Arbitration ===== */
  .arb-card { grid-column: 2; grid-row: 2; }
  .arb-item {
    background: var(--bg-2); border: 1px solid var(--border-lit);
    border-radius: 8px; padding: 12px; margin-bottom: 10px;
    border-left: 3px solid var(--amber);
  }
  .arb-item:last-child { margin-bottom: 0; }
  .arb-item .arb-badge {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 9px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.5px; color: var(--amber);
    background: var(--amber-bg); padding: 2px 8px; border-radius: 3px;
    margin-bottom: 6px; animation: blink 1.5s infinite;
  }
  .arb-item .arb-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
  .arb-item .arb-desc { font-size: 11px; color: var(--txt-1); margin-bottom: 10px; }
  .arb-actions { display: flex; gap: 8px; }
  .btn {
    padding: 6px 16px; border-radius: 6px; border: 1px solid var(--border-lit);
    background: var(--bg-3); color: var(--txt-0); cursor: pointer;
    font-size: 12px; font-weight: 600; font-family: var(--sans);
    transition: all 0.15s;
  }
  .btn:hover { border-color: var(--txt-1); }
  .btn-approve { background: var(--green-bg); color: var(--green); border-color: var(--green); }
  .btn-approve:hover { background: rgba(63,185,80,0.2); }
  .btn-reject { background: var(--red-bg); color: var(--red); border-color: var(--red); }
  .btn-reject:hover { background: rgba(248,81,73,0.2); }
  .btn:disabled { opacity: 0.4; cursor: default; }

  /* ===== Event Log ===== */
  .log-card { grid-column: 1 / span 2; grid-row: 3; min-height: 0; display: flex; flex-direction: column; }
  .log-body { overflow-y: auto; max-height: 220px; padding: 6px 0; }
  .log-entry {
    display: flex; gap: 12px; padding: 5px 14px; font-size: 12px;
    border-bottom: 1px solid rgba(48,54,61,0.5);
  }
  .log-entry .ts { font-family: var(--mono); color: var(--txt-2); white-space: nowrap; flex-shrink: 0; }
  .log-entry .ico { width: 16px; text-align: center; flex-shrink: 0; }
  .log-entry .msg { color: var(--txt-0); }
  .log-entry .msg .tag { font-family: var(--mono); font-size: 10px; padding: 1px 5px; border-radius: 3px; margin-right: 5px; }
  .tag-evt { background: var(--blue-bg); color: var(--blue); }
  .tag-uca { background: var(--red-bg); color: var(--red); }
  .tag-res { background: var(--green-bg); color: var(--green); }

  /* ===== Timeline Scrubber ===== */
  .timeline-bar {
    flex-shrink: 0; background: var(--bg-1); border-top: 1px solid var(--border);
    padding: 10px 18px; display: flex; align-items: center; gap: 14px;
  }
  .tl-btn {
    width: 34px; height: 34px; border-radius: 7px; border: 1px solid var(--border-lit);
    background: var(--bg-2); color: var(--txt-0); cursor: pointer;
    display: grid; place-items: center; font-size: 14px;
    transition: all 0.15s;
  }
  .tl-btn:hover { border-color: var(--blue); color: var(--blue); }
  .tl-track {
    flex: 1; height: 8px; background: var(--bg-3); border-radius: 4px;
    position: relative; cursor: pointer;
  }
  .tl-fill {
    position: absolute; left: 0; top: 0; height: 100%;
    background: linear-gradient(90deg, var(--blue), #1f6feb);
    border-radius: 4px; transition: width 0.3s linear;
  }
  .tl-marker {
    position: absolute; top: -3px; width: 3px; height: 14px;
    background: var(--txt-2); border-radius: 2px; transform: translateX(-50%);
  }
  .tl-marker.fired { background: var(--green); }
  .tl-marker.next { background: var(--amber); }
  .tl-thumb {
    position: absolute; top: -6px; width: 4px; height: 20px;
    background: #fff; border-radius: 2px; transform: translateX(-50%);
    box-shadow: 0 0 8px rgba(255,255,255,0.5); transition: left 0.3s linear;
  }
  .tl-time { font-family: var(--mono); font-size: 12px; color: var(--txt-1); white-space: nowrap; min-width: 60px; }
  .tl-label { font-size: 11px; color: var(--txt-2); white-space: nowrap; }

  /* ===== HQ Action Bar ===== */
  .hq-actionbar {
    display: flex; align-items: center; gap: 12px; margin-bottom: 16px;
    flex-shrink: 0;
  }
  .stat-tiles { display: flex; gap: 10px; flex: 1; }
  .stat-tile {
    flex: 1; background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 12px;
    display: flex; flex-direction: column; gap: 1px;
  }
  .stat-tile .num { font-size: 18px; font-weight: 800; font-family: var(--mono); }
  .stat-tile .lbl { font-size: 10px; color: var(--txt-2); text-transform: uppercase; letter-spacing: 0.5px; }
  .stat-tile .en { font-size: 9px; color: var(--txt-2); }
  .stat-tile.ok .num { color: var(--green); }
  .stat-tile.overdue .num { color: var(--red); }
  .stat-tile.conflict .num { color: var(--amber); }
  .stat-tile.pending .num { color: var(--txt-1); }

  /* ===== Emergency Confirm Banner ===== */
  .emg-banner {
    display: none;
    background: linear-gradient(135deg, rgba(248,81,73,0.18), rgba(248,81,73,0.06));
    border: 1px solid var(--red); border-radius: 10px;
    padding: 16px 20px; margin-bottom: 16px;
    align-items: center; gap: 16px;
    animation: alertPulse 1.5s ease-in-out infinite;
  }
  .emg-banner.show { display: flex; }
  .emg-banner .icon { font-size: 28px; flex-shrink: 0; }
  .emg-banner .text { flex: 1; }
  .emg-banner .text .ttl { font-size: 15px; font-weight: 700; color: var(--red); }
  .emg-banner .text .desc { font-size: 12px; color: var(--txt-1); margin-top: 2px; }
  .emg-banner .auto-cd {
    font-family: var(--mono); font-size: 12px; color: var(--amber);
    white-space: nowrap; margin-right: 4px;
  }
  .btn-confirm-emg {
    padding: 10px 24px; border-radius: 8px; border: 1px solid var(--red);
    background: var(--red); color: #fff; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: var(--sans);
    white-space: nowrap; transition: all 0.15s; flex-shrink: 0;
  }
  .btn-confirm-emg:hover { background: #ff6258; box-shadow: 0 0 12px rgba(248,81,73,0.4); }

  /* ===== Stand-down & After-action Buttons ===== */
  .btn-standdown {
    padding: 8px 20px; border-radius: 8px; border: 1px solid var(--amber);
    background: var(--amber-bg); color: var(--amber); cursor: pointer;
    font-size: 12px; font-weight: 700; font-family: var(--sans);
    white-space: nowrap; transition: all 0.15s; display: none;
  }
  .btn-standdown.show { display: inline-block; }
  .btn-standdown:hover { background: rgba(210,153,34,0.2); }
  .btn-standdown.pulse { animation: pulseAmber 1.2s infinite; }
  @keyframes pulseAmber {
    0%,100% { box-shadow: 0 0 0 0 rgba(210,153,34,0.4); }
    50% { box-shadow: 0 0 0 6px rgba(210,153,34,0); }
  }
  .btn-afteraction {
    padding: 8px 20px; border-radius: 8px; border: 1px solid var(--blue);
    background: var(--blue-bg); color: var(--blue); cursor: pointer;
    font-size: 12px; font-weight: 700; font-family: var(--sans);
    white-space: nowrap; display: none;
  }
  .btn-afteraction.show { display: inline-block; }
  .btn-afteraction:hover { background: rgba(88,166,255,0.2); }

  /* ===== Modal ===== */
  .modal-overlay {
    display: none; position: fixed; inset: 0;
    background: rgba(0,0,0,0.65); backdrop-filter: blur(4px);
    z-index: 100; align-items: center; justify-content: center;
  }
  .modal-overlay.show { display: flex; }
  .modal {
    background: var(--bg-1); border: 1px solid var(--border-lit);
    border-radius: 12px; width: 520px; max-width: 90vw;
    box-shadow: 0 20px 60px rgba(0,0,0,0.5);
  }
  .modal-head {
    padding: 16px 20px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px;
  }
  .modal-head h3 { font-size: 16px; font-weight: 700; }
  .modal-head .en { font-size: 12px; color: var(--txt-2); }
  .modal-body { padding: 20px; }
  .modal-foot {
    padding: 14px 20px; border-top: 1px solid var(--border);
    display: flex; justify-content: flex-end; gap: 10px;
  }
  .checklist-item {
    display: flex; align-items: center; gap: 12px;
    padding: 12px; border: 1px solid var(--border); border-radius: 8px;
    margin-bottom: 8px; cursor: pointer; transition: all 0.15s;
  }
  .checklist-item:hover { border-color: var(--border-lit); background: var(--bg-2); }
  .checklist-item.checked { border-color: var(--green); background: var(--green-bg); }
  .checklist-item .cb {
    width: 22px; height: 22px; border-radius: 5px;
    border: 2px solid var(--txt-2); display: grid; place-items: center;
    flex-shrink: 0; transition: all 0.15s;
  }
  .checklist-item.checked .cb { border-color: var(--green); background: var(--green); }
  .checklist-item.checked .cb::after { content: "\2713"; color: #fff; font-size: 14px; font-weight: 700; }
  .checklist-item .ci-text { flex: 1; }
  .checklist-item .ci-jp { font-size: 13px; font-weight: 600; }
  .checklist-item .ci-en { font-size: 11px; color: var(--txt-2); }
  .modal-progress {
    font-size: 12px; color: var(--txt-1); margin-bottom: 12px;
    font-family: var(--mono);
  }

  /* ===== After-Action Panel ===== */
  .afteraction-panel {
    display: none; background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 10px; overflow: hidden; margin-bottom: 16px;
  }
  .afteraction-panel.show { display: block; }
  .aa-timeline { list-style: none; padding: 12px 16px; }
  .aa-entry {
    display: flex; gap: 14px; padding: 8px 0;
    border-bottom: 1px solid rgba(48,54,61,0.5);
    font-size: 12px;
  }
  .aa-entry:last-child { border-bottom: none; }
  .aa-entry .ts { font-family: var(--mono); color: var(--txt-2); white-space: nowrap; min-width: 70px; }
  .aa-entry .uca { font-family: var(--mono); font-size: 10px; padding: 1px 6px; border-radius: 3px; white-space: nowrap; }
  .aa-entry .uca.yes { background: var(--red-bg); color: var(--red); }
  .aa-entry .uca.no { background: var(--bg-3); color: var(--txt-2); }
  .aa-entry .msg { color: var(--txt-0); }

  /* ===== Placeholder screens ===== */
  .placeholder {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    flex: 1; color: var(--txt-2); gap: 8px;
  }
  .placeholder .icon { font-size: 42px; opacity: 0.3; }
  .placeholder .ttl { font-size: 16px; font-weight: 600; color: var(--txt-1); }
  .placeholder .sub { font-size: 12px; }
</style>
</head>
<body>
<div id="app">
  <!-- ===== TOP BAR ===== -->
  <div class="topbar">
    <div class="logo">
      <span class="mark">GRP</span>
      <div>
        <div>GRP Resilience OS</div>
        <div class="sub">災害対応統合管制システム</div>
      </div>
    </div>
    <div id="modePill" class="mode-pill normal">
      <span class="dot"></span><span id="modeText">NORMAL</span>
    </div>
    <div class="clock">
      <span class="label">SIM CLOCK</span>
      <span class="t" id="simClock">T+00:00</span>
    </div>
    <div class="topbar-spacer"></div>
    <div class="role-tabs" id="roleTabs">
      <button class="role-tab active" data-role="hq">
        <span>本社 危機対策本部</span><span class="en">HQ Commander</span>
      </button>
      <button class="role-tab" data-role="bm">
        <span>ビルマネジメント</span><span class="en">BM Dispatcher</span>
      </button>
      <button class="role-tab" data-role="pm">
        <span>プロパティマネジメント</span><span class="en">PM Tenant Coord.</span>
      </button>
      <button class="role-tab" data-role="const">
        <span>建設 構造チーム</span><span class="en">Construction Eng.</span>
      </button>
      <button class="role-tab" data-role="proc">
        <span>調達物流</span><span class="en">Procurement</span>
      </button>
    </div>
  </div>

  <!-- ===== MAIN ===== -->
  <div class="main">
    <!-- HQ SCREEN -->
    <div class="screen active" id="screen-hq">
      <div class="screen-head">
        <h2>危機対策本部 — 制御ループ健全性マトリクス</h2>
        <span class="en">HQ Commander / Control-Loop Health Matrix</span>
        <span class="badge" id="hqBadge">全ループ健全</span>
      </div>

      <!-- Controller identity banner -->
      <div class="controller-banner" id="controllerBanner">
        <div class="cb-section controller">
          <div class="cb-icon">🎛</div>
          <div class="cb-label">CONTROLLER / 管制者</div>
          <div class="cb-value">危機対策本部</div>
          <div class="cb-sub">HQ Commander</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">AUTHORITY / 管制権限</div>
          <div class="cb-value">全社統括</div>
          <div class="cb-sub">Group-wide oversight · 4 companies</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">MONITORING / 監視ループ</div>
          <div class="cb-value" id="cbLoopCount">7</div>
          <div class="cb-sub">Feedback channels</div>
        </div>
        <div class="cb-section pending" id="cbPending">
          <div class="cb-label">PENDING DECISIONS / 待機判断</div>
          <div class="cb-value" id="cbPendingCount">0</div>
          <div class="cb-sub">Arbitration required</div>
        </div>
      </div>

      <!-- STPA flaw legend -->
      <div class="stpa-legend">
        <div class="stpa-item miss" id="legend-miss">
          <span class="si-icon">⏱</span>
          <div class="si-text">
            <span class="si-rule">UCA-2</span>
            <span class="si-name">MISSING FEEDBACK</span>
            <span class="si-desc">フィードバック期限切れ / Deadline expired</span>
          </div>
        </div>
        <div class="stpa-item conflict" id="legend-conflict">
          <span class="si-icon">⚡</span>
          <div class="si-text">
            <span class="si-rule">UCA-4</span>
            <span class="si-name">CONFLICTING CONTROL</span>
            <span class="si-desc">相反する制御アクション / Opposing actions</span>
          </div>
        </div>
        <div class="stpa-item mismatch" id="legend-mismatch">
          <span class="si-icon">◈</span>
          <div class="si-text">
            <span class="si-rule">UCA-6</span>
            <span class="si-name">PROCESS-MODEL MISMATCH</span>
            <span class="si-desc">状態と現地報告が矛盾 / State contradicts field</span>
          </div>
        </div>
      </div>

      <!-- Emergency confirm banner -->
      <div class="emg-banner" id="emgBanner">
        <span class="icon">⚠</span>
        <div class="text">
          <div class="ttl">M6.5 地震検知 — 震度5強 / Earthquake detected</div>
          <div class="desc">危機対策本部を起動し、緊急モードへ移行しますか？ / Confirm emergency mode?</div>
        </div>
        <span class="auto-cd" id="emgAutoCd">自動確認まで 5s</span>
        <button class="btn-confirm-emg" id="emgConfirmBtn">確認 CONFIRM</button>
      </div>

      <!-- Action bar: stat tiles + stand-down -->
      <div class="hq-actionbar">
        <div class="stat-tiles" id="statTiles"></div>
        <button class="btn-standdown" id="standdownBtn">解除宣言 STAND-DOWN</button>
        <button class="btn-afteraction" id="afterActionBtn">事後レポート After-Action</button>
      </div>

      <!-- After-action panel (shown after stand-down) -->
      <div class="afteraction-panel" id="afterActionPanel">
        <div class="card-head">
          事後アクションタイムライン
          <span class="jp">After-Action Timeline</span>
        </div>
        <ul class="aa-timeline" id="aaTimeline"></ul>
      </div>

      <!-- Main HQ grid -->
      <div class="hq-grid" id="hqGrid">
        <div class="card loops-card">
          <div class="card-head">
            制御ループ — フィードバック & 制御アクション
            <span class="jp">Control Loops / Feedback & Control Actions</span>
          </div>
          <div class="loops-body" id="loopsBody"></div>
        </div>

        <div class="card alerts-card">
          <div class="card-head">
            アラート
            <span class="jp">Active Alerts</span>
            <span class="count" id="alertCount">0</span>
          </div>
          <div class="card-body" id="alertBody">
            <div class="empty-hint">No active alerts — all loops nominal.</div>
          </div>
        </div>

        <div class="card arb-card">
          <div class="card-head">
            仲裁要求
            <span class="jp">Pending Arbitration</span>
            <span class="count" id="arbCount">0</span>
          </div>
          <div class="card-body" id="arbBody">
            <div class="empty-hint">No arbitration needed.</div>
          </div>
        </div>

        <div class="card log-card">
          <div class="card-head">
            イベントログ
            <span class="jp">Event Log</span>
            <span class="count" id="logCount">0</span>
          </div>
          <div class="log-body" id="logBody"></div>
        </div>
      </div>
    </div>

    <!-- Stand-down checklist modal -->
    <div class="modal-overlay" id="standdownModal">
      <div class="modal">
        <div class="modal-head">
          <h3>解除チェックリスト</h3>
          <span class="en">Stand-Down Checklist</span>
        </div>
        <div class="modal-body">
          <div class="modal-progress" id="sdProgress">0 / 3 完了</div>
          <div id="sdChecklist"></div>
        </div>
        <div class="modal-foot">
          <button class="btn" id="sdCancel">キャンセル Cancel</button>
          <button class="btn btn-approve" id="sdComplete" disabled>解除完了 COMPLETE</button>
        </div>
      </div>
    </div>

    <!-- BM SCREEN (placeholder) -->
    <div class="screen" id="screen-bm">
      <div class="placeholder">
        <div class="icon">🏢</div>
        <div class="ttl">ビルマネジメント防災センター</div>
        <div class="sub">BM Dispatcher — Coming next</div>
      </div>
    </div>

    <!-- PM SCREEN (placeholder) -->
    <div class="screen" id="screen-pm">
      <div class="placeholder">
        <div class="icon">👥</div>
        <div class="ttl">プロパティマネジメント</div>
        <div class="sub">PM Tenant Coordinator — Coming next</div>
      </div>
    </div>

    <!-- Construction SCREEN (placeholder) -->
    <div class="screen" id="screen-const">
      <div class="placeholder">
        <div class="icon">🏗️</div>
        <div class="ttl">建設 構造チーム</div>
        <div class="sub">Construction Engineer — Coming next</div>
      </div>
    </div>

    <!-- Procurement SCREEN (placeholder) -->
    <div class="screen" id="screen-proc">
      <div class="placeholder">
        <div class="icon">📦</div>
        <div class="ttl">調達物流</div>
        <div class="sub">Procurement Controller — Coming next</div>
      </div>
    </div>
  </div>

  <!-- ===== TIMELINE SCRUBBER ===== -->
  <div class="timeline-bar">
    <button class="tl-btn" id="tlPlay" title="再生 / 一時停止">⏸</button>
    <button class="tl-btn" id="tlNext" title="次のイベントへ">⏭</button>
    <button class="tl-btn" id="tlReset" title="リセット">↺</button>
    <div class="tl-track" id="tlTrack">
      <div class="tl-fill" id="tlFill"></div>
      <div class="tl-thumb" id="tlThumb"></div>
    </div>
    <span class="tl-time" id="tlTime">T+00:00 / T+120:00</span>
  </div>
</div>

<script>
"use strict";

/* ================================================================
   STATE — single source of truth, re-rendered per role
   ================================================================ */
const SIM_DURATION = 120; // simulated minutes

const state = {
  mode: "NORMAL",          // NORMAL | EMERGENCY | STAND_DOWN
  simTime: 0,              // minutes since T+0
  playing: true,
  speed: 1,                // 1 real second = 1 simulated minute
  currentRole: "hq",

  // companies in the real-estate group
  companies: {
    bm:    { name: "ビルマネジメント",   en: "BM",        tag: "co-bm" },
    pm:    { name: "プロパティマネジメント", en: "PM",        tag: "co-pm" },
    const: { name: "建設 構造チーム",     en: "Construction", tag: "co-const" },
    proc:  { name: "調達物流",           en: "Procurement", tag: "co-proc" },
  },

  // control-loop matrix rows
  loops: [
    { id: "L1", co: "bm",    channel: "B-03 被害報告",      en: "B-03 damage report",       action: "Site inspection dispatched",     life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 3, deadline: 10,  status: "ok" },
    { id: "L2", co: "bm",    channel: "B-07 被害報告",      en: "B-07 damage report",       action: "Awaiting field report",           life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: 60,  status: "ok" },
    { id: "L3", co: "bm",    channel: "ビル群 健全性",      en: "Building fleet health",    action: "Triage queue monitoring",         life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 1, deadline: null,status: "ok" },
    { id: "L4", co: "pm",    channel: "テナント安否",       en: "Tenant safety status",     action: "Guidance broadcast pending",      life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 1, deadline: null,status: "ok" },
    { id: "L5", co: "const", channel: "現地調査依頼",      en: "Site survey request",      action: "Dispatched to B-07",              life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
    { id: "L6", co: "const", channel: "緊急資材発注",      en: "Emergency material order",  action: "Shoring materials",               life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
    { id: "L7", co: "proc",  channel: "調達フリーズ",      en: "Procurement freeze",       action: "Zone-A freeze active",            life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
  ],

  alerts: [],      // {id, type, rule, title, desc}
  arbitrations: [],// {id, title, desc, resolved}
  events: [],      // {ts, type, msg}
  firedEvents: new Set(),

  emergencyPending: false,
  emergencyAutoSecs: 5,
  _emgTimer: null,
  standdownOpen: false,
  standdownChecks: [
    { id: "po",      jp: "調達フリーズを解除",       en: "Unfreeze all POs",         checked: false },
    { id: "inc",     jp: "全インシデントをクローズ",  en: "Close all incidents",      checked: false },
    { id: "tenants", jp: "テナントへ安全通報",        en: "All-clear to tenants",     checked: false },
  ],
  afterActionVisible: false,

  // BM buildings — 30 total, 8 affected after earthquake
  buildings: generateBuildings(),

  // field reports submitted by BM
  fieldReports: [],

  // BM-selected building in the form
  bmFormBuilding: "B-01",
  bmFormDamage: 2,
};

function generateBuildings() {
  const names = [
    "東京タワー前ビル", "芝浦オフィスタワー", "田町ステーションビル", "品川シーサイドビル",
    "大崎ブライトコア", "五反田PMタワー", "三田国際ビル", "高輪ゲートウェイタワー",
    "泉岳寺ビルディング", "白金台レジデンス", "麻布十番ステーション", "六本木ヒルズモリ",
    "西麻布ビルディング", "広尾ガーデンヒルズ", "恵比寿ガーデンプレイス", "代官山アドレス",
    "中目黒キングスガーデン", "目黒セントラルビル", "自由が丘レジデンス", "二子玉川ライズ",
    "三軒茶屋カルチェ", "駒沢大学ステーション", "池尻大橋ビルディング", "中目黒オーバル",
    "青山ツインビル", "表参道ヒルズ", "原宿キャスト", "渋谷ストリーム",
    "渋谷マークシティ", "新宿三井ビル",
  ];
  const affected = ["B-03","B-07","B-12","B-15","B-18","B-22","B-25","B-29"];
  const arr = [];
  for (let i = 0; i < 30; i++) {
    const id = "B-" + String(i + 1).padStart(2, "0");
    const isAffected = affected.includes(id);
    const priority = isAffected ? Math.floor(Math.random() * 35) + 60 : Math.floor(Math.random() * 40) + 10;
    arr.push({
      id,
      name: names[i],
      affected: isAffected,
      reported: false,
      damageLevel: null,
      priority,
      reportDeadline: isAffected ? 60 : null,
      reportIssuedAt: null,
    });
  }
  // sort by priority descending
  arr.sort((a, b) => b.priority - a.priority);
  // reassign ids after sort to maintain B-01..B-30 naming
  return arr;
}

/* ================================================================
   SCRIPTED TIMELINE — each entry fires once when simTime >= t
   ================================================================ */
const timeline = [
  { t: 1,  id: "quake",     label: "M6.5 地震検知",     fn: evQuake },
  { t: 3,  id: "bmQueue",   label: "BMキュー生成",      fn: evBmQueue },
  { t: 10, id: "b03report", label: "B-03 被害報告",     fn: evB03Report },
  { t: 60, id: "b07overdue",label: "B-07 期限切れ",     fn: evB07Overdue },
  { t: 60.5,id:"constReq",  label: "建設へ依頼",        fn: evConstRequest },
  { t: 62, id: "constAccept", label: "建設 受諾",       fn: evConstAccept },
  { t: 75, id: "matOrder",  label: "緊急資材発注",      fn: evMaterialOrder },
  { t: 76, id: "conflict",  label: "制御競合",          fn: evConflict },
  { t: 95, id: "mismatch",  label: "プロセスモデル不整合", fn: evMismatch },
  { t: 120,id: "standdown", label: "解除",             fn: evStandDown },
];

/* ================================================================
   TIMELINE EVENT HANDLERS
   ================================================================ */
function evQuake() {
  state.emergencyPending = true;
  state.emergencyAutoSecs = 5;
  // pause sim while waiting for HQ to confirm emergency mode
  state._wasPlaying = state.playing;
  state.playing = false;
  document.getElementById("tlPlay").textContent = "▶";
  log("evt", "M6.5 地震を検知 — 震度5強 — 緊急モード確認待ち");
  if (state._emgTimer) clearInterval(state._emgTimer);
  state._emgTimer = setInterval(() => {
    state.emergencyAutoSecs--;
    renderEmergencyBanner();
    if (state.emergencyAutoSecs <= 0) {
      clearInterval(state._emgTimer);
      state._emgTimer = null;
      if (state.emergencyPending) confirmEmergency();
    }
  }, 1000);
}

function evBmQueue() {
  log("evt", "BMトリアージキュー生成 — 30棟中8棟が影響圏");
  updateLoop("L2", { status: "ok", lifeIdx: 0, deadline: 60 });
}

function evB03Report() {
  log("res", "B-03 被害報告: 損傷レベル2 — ループL1 完了");
  updateLoop("L1", { status: "ok", lifeIdx: 3 });
}

function evB07Overdue() {
  addAlert({
    type: "miss", rule: "UCA-2",
    title: "B-07 被害報告 期限切れ",
    desc: "60分のフィードバック期限が経過 — フィードバック未提供",
  });
  updateLoop("L2", { status: "overdue" });
  log("uca", "UCA-2: MISSING FEEDBACK — B-07 被害報告が期限超過");
}

function evConstRequest() {
  log("evt", "システム自動エスカレーション: B-07 現地調査を建設チームへ依頼");
  updateLoop("L5", { status: "ok", lifeIdx: 0, action: "B-07 site survey — awaiting accept" });
}

function evConstAccept() {
  log("res", "建設チームがB-07調査依頼を受諾 — エスカレーション解消");
  updateLoop("L5", { status: "ok", lifeIdx: 1 });
  removeAlertByRule("UCA-2");
  updateLoop("L2", { status: "ok", lifeIdx: 1 });
}

function evMaterialOrder() {
  log("evt", "建設チーム: 緊急支保工資材を発注 (Zone-A 内ベンダー)");
  updateLoop("L6", { status: "ok", lifeIdx: 1 });
}

function evConflict() {
  addAlert({
    type: "conflict", rule: "UCA-4",
    title: "制御アクション競合",
    desc: "建設の緊急発注 vs 調達フリーズ — 同一ゾーンに対する相反する制御",
  });
  updateLoop("L6", { status: "conflict" });
  updateLoop("L7", { status: "conflict" });
  addArbitration({
    id: "arb-1",
    title: "緊急資材発注の例外承認",
    desc: "建設チームの支保工資材発注は調達フリーズ(Zone-A)と競合。例外として承認しますか？",
  });
  log("uca", "UCA-4: CONFLICTING CONTROL ACTIONS — 緊急発注 vs フリーズ");
}

function evMismatch() {
  addAlert({
    type: "mismatch", rule: "UCA-6",
    title: "プロセスモデル不整合",
    desc: "PMのテナント指示(状態: 安全)が最新現地報告(要避難)と矛盾 — 再発行が必要",
  });
  updateLoop("L4", { status: "conflict" });
  log("uca", "UCA-6: PROCESS-MODEL MISMATCH — テナント状態が現地報告と矛盾");
}

function evStandDown() {
  log("evt", "状況安定 — 解除宣言可能 / Stand-down available");
  // pulse the stand-down button to draw attention
  const btn = document.getElementById("standdownBtn");
  btn.classList.add("pulse");
}

/* ================================================================
   STATE MUTATORS
   ================================================================ */
function setMode(m) {
  state.mode = m;
  const pill = document.getElementById("modePill");
  const text = document.getElementById("modeText");
  pill.className = "mode-pill " + (m === "EMERGENCY" ? "emergency" : "normal");
  text.textContent = m;
}

function updateLoop(id, patch) {
  const loop = state.loops.find(l => l.id === id);
  if (loop) Object.assign(loop, patch);
}

function addAlert(a) {
  if (!state.alerts.find(x => x.rule === a.rule)) {
    state.alerts.push(a);
  }
}

function removeAlertByRule(rule) {
  state.alerts = state.alerts.filter(a => a.rule !== rule);
}

function addArbitration(a) {
  if (!state.arbitrations.find(x => x.id === a.id)) {
    state.arbitrations.push(a);
  }
}

function resolveArbitration(id, approved) {
  const arb = state.arbitrations.find(a => a.id === id);
  if (arb) {
    arb.resolved = true;
    if (id === "arb-1") {
      removeAlertByRule("UCA-4");
      updateLoop("L6", { status: "ok", lifeIdx: 2 });
      updateLoop("L7", { status: "ok", lifeIdx: 2 });
      log(approved ? "res" : "uca",
        approved ? "仲裁: 例外承認 — 緊急発注を許可、監査ログ記録"
                 : "仲裁: 却下 — フリーズ維持");
    }
    state.arbitrations = state.arbitrations.filter(a => a.id !== id);
    render();
  }
}

function resolveAllArbitrations() {
  state.arbitrations = [];
}

function log(type, msg) {
  state.events.unshift({ ts: state.simTime, type, msg });
}

/* ================================================================
   HQ ACTIONS — emergency confirm, stand-down, after-action
   ================================================================ */
function confirmEmergency() {
  if (!state.emergencyPending) return;
  state.emergencyPending = false;
  if (state._emgTimer) { clearInterval(state._emgTimer); state._emgTimer = null; }
  setMode("EMERGENCY");
  log("evt", "危機対策本部を起動 — 緊急モードへ移行 / Emergency mode activated");
  // show stand-down button (pulses at T+120)
  document.getElementById("standdownBtn").classList.add("show");
  // resume sim if it was playing before the banner
  if (state._wasPlaying) {
    state.playing = true;
    document.getElementById("tlPlay").textContent = "⏸";
  }
  render();
}

function openStanddown() {
  state.standdownOpen = true;
  // un-pulse the button once opened
  document.getElementById("standdownBtn").classList.remove("pulse");
  renderStanddownModal();
  document.getElementById("standdownModal").classList.add("show");
}

function toggleCheck(id) {
  const item = state.standdownChecks.find(c => c.id === id);
  if (item) item.checked = !item.checked;
  renderStanddownModal();
}

function completeStanddown() {
  const allChecked = state.standdownChecks.every(c => c.checked);
  if (!allChecked) return;

  state.standdownOpen = false;
  document.getElementById("standdownModal").classList.remove("show");
  document.getElementById("standdownBtn").classList.remove("show", "pulse");

  // resolve remaining alerts
  removeAlertByRule("UCA-4");
  removeAlertByRule("UCA-6");
  resolveAllArbitrations();
  updateLoop("L4", { status: "ok", lifeIdx: 3 });
  updateLoop("L6", { status: "ok", lifeIdx: 3 });
  updateLoop("L7", { status: "ok", lifeIdx: 3 });
  setMode("NORMAL");
  log("res", "解除宣言 — 全インシデントクローズ、テナントへ安全通報");

  // show after-action button + panel
  state.afterActionVisible = true;
  document.getElementById("afterActionBtn").classList.add("show");
  document.getElementById("afterActionPanel").classList.add("show");
  renderAfterAction();
  render();
}

/* ================================================================
   RENDER — HQ screen
   ================================================================ */
function fmtCountdown(deadline, loopId) {
  if (deadline === null) return `<span class="countdown">—</span>`;
  const remaining = deadline - state.simTime;
  if (remaining <= 0) {
    return `<span class="countdown crit">OVERDUE</span>`;
  }
  const cls = remaining <= 10 ? "crit" : remaining <= 25 ? "warn" : "";
  const m = Math.floor(remaining);
  const s = Math.floor((remaining % 1) * 60);
  return `<span class="countdown ${cls}">${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}</span>`;
}

function fmtLife(loop) {
  const steps = ["ISSUED", "ACK", "EXEC", "VERIFIED"];
  let html = `<span class="pipeline">`;
  steps.forEach((s, i) => {
    let dotCls = "", lblCls = "";
    if (i < loop.lifeIdx) { dotCls = "done"; lblCls = "done"; }
    else if (i === loop.lifeIdx) { dotCls = "active"; lblCls = "active"; }
    html += `<span class="pl-node">
      <span class="pl-dot ${dotCls}"></span>
      <span class="pl-label ${lblCls}">${s}</span>
    </span>`;
    if (i < steps.length - 1) {
      const connCls = i < loop.lifeIdx ? "done" : "";
      html += `<span class="pl-conn ${connCls}"></span>`;
    }
  });
  html += `</span>`;
  return html;
}

function fmtDeadlineBar(deadline) {
  if (deadline === null) {
    return `<div class="deadline-bar"><div class="deadline-fill none" style="width:100%"></div></div>
            <span class="deadline-text">— no deadline</span>`;
  }
  const remaining = deadline - state.simTime;
  if (remaining <= 0) {
    return `<div class="deadline-bar"><div class="deadline-fill overdue" style="width:100%"></div></div>
            <span class="deadline-text overdue">OVERDUE</span>`;
  }
  const total = deadline;
  const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
  const cls = remaining <= 10 ? "crit" : remaining <= 25 ? "warn" : "ok";
  const txtCls = remaining <= 10 ? "crit" : remaining <= 25 ? "warn" : "";
  const m = Math.floor(remaining);
  const s = Math.floor((remaining % 1) * 60);
  return `<div class="deadline-bar"><div class="deadline-fill ${cls}" style="width:${pct}%"></div></div>
          <span class="deadline-text ${txtCls}">${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")} left</span>`;
}

function statusLabel(loop) {
  switch (loop.status) {
    case "ok":       return `<span class="status-dot st-ok">OK</span>`;
    case "overdue":  return `<span class="status-dot st-overdue">OVERDUE</span>`;
    case "conflict": return `<span class="status-dot st-conflict">CONFLICT</span>`;
    case "pending":  return `<span class="status-dot st-pending">PENDING</span>`;
    default:         return `<span class="status-dot st-pending">—</span>`;
  }
}

function renderLoops() {
  const body = document.getElementById("loopsBody");
  body.innerHTML = state.loops.map(loop => {
    const co = state.companies[loop.co];
    return `<div class="loop-card st-${loop.status}">
      <div class="loop-info">
        <div class="li-top">
          <span class="company-tag ${co.tag}">${co.en}</span>
          <span class="li-name">${loop.channel}</span>
        </div>
        <div class="li-en">${loop.en}</div>
        <div class="li-action">${loop.action}</div>
      </div>
      <div>${fmtLife(loop)}</div>
      <div class="loop-right">
        ${fmtDeadlineBar(loop.deadline)}
        ${statusLabel(loop)}
      </div>
    </div>`;
  }).join("");
}

function renderControllerBanner() {
  const pending = state.arbitrations.length;
  document.getElementById("cbLoopCount").textContent = state.loops.length;
  document.getElementById("cbPendingCount").textContent = pending;
  document.getElementById("cbPending").classList.toggle("has-pending", pending > 0);
}

function renderSTPALegend() {
  const types = state.alerts.map(a => a.type);
  document.getElementById("legend-miss").classList.toggle("active", types.includes("miss"));
  document.getElementById("legend-conflict").classList.toggle("active", types.includes("conflict"));
  document.getElementById("legend-mismatch").classList.toggle("active", types.includes("mismatch"));
}

function renderAlerts() {
  const body = document.getElementById("alertBody");
  document.getElementById("alertCount").textContent = state.alerts.length;
  if (state.alerts.length === 0) {
    body.innerHTML = `<div class="empty-hint">No active alerts — all loops nominal.</div>`;
    return;
  }
  const flawNames = {
    miss: "MISSING FEEDBACK",
    conflict: "CONFLICTING CONTROL",
    mismatch: "PROCESS-MODEL MISMATCH",
  };
  const icons = { miss: "⏱", conflict: "⚡", mismatch: "◈" };
  body.innerHTML = state.alerts.map(a => `
    <div class="alert-item ${a.type}">
      <div class="ai-head">
        <span class="ai-icon">${icons[a.type] || "⚠"}</span>
        <span class="ai-rule">${a.rule}</span>
        <span class="ai-flaw">${flawNames[a.type] || ""}</span>
      </div>
      <div class="ai-title">${a.title}</div>
      <div class="ai-desc">${a.desc}</div>
    </div>
  `).join("");
}

function renderArbitration() {
  const body = document.getElementById("arbBody");
  document.getElementById("arbCount").textContent = state.arbitrations.length;
  if (state.arbitrations.length === 0) {
    body.innerHTML = `<div class="empty-hint">No arbitration needed.</div>`;
    return;
  }
  body.innerHTML = state.arbitrations.map(a => `
    <div class="arb-item">
      <div class="arb-badge">⚡ DECISION REQUIRED / 要判断</div>
      <div class="arb-title">${a.title}</div>
      <div class="arb-desc">${a.desc}</div>
      <div class="arb-actions">
        <button class="btn btn-approve" onclick="resolveArbitration('${a.id}', true)">承認 APPROVE</button>
        <button class="btn btn-reject" onclick="resolveArbitration('${a.id}', false)">却下 REJECT</button>
      </div>
    </div>
  `).join("");
}

function renderLog() {
  const body = document.getElementById("logBody");
  document.getElementById("logCount").textContent = state.events.length;
  body.innerHTML = state.events.map(e => {
    const icon = e.type === "uca" ? "⚠" : e.type === "res" ? "✓" : "•";
    const tag = e.type === "uca" ? `<span class="tag tag-uca">UCA</span>`
              : e.type === "res" ? `<span class="tag tag-res">RES</span>`
              : `<span class="tag tag-evt">EVT</span>`;
    return `<div class="log-entry">
      <span class="ts">T+${fmtTime(e.ts)}</span>
      <span class="ico">${icon}</span>
      <span class="msg">${tag}${e.msg}</span>
    </div>`;
  }).join("");
}

function renderHQBadge() {
  const badge = document.getElementById("hqBadge");
  const overdue = state.loops.filter(l => l.status === "overdue").length;
  const conflict = state.loops.filter(l => l.status === "conflict").length;
  if (overdue + conflict === 0) {
    badge.textContent = "全ループ健全 / All loops nominal";
    badge.style.color = "var(--green)";
  } else {
    badge.textContent = `${overdue} OVERDUE · ${conflict} CONFLICT`;
    badge.style.color = "var(--red)";
  }
}

function renderStats() {
  const ok = state.loops.filter(l => l.status === "ok").length;
  const overdue = state.loops.filter(l => l.status === "overdue").length;
  const conflict = state.loops.filter(l => l.status === "conflict").length;
  const pending = state.loops.filter(l => l.status === "pending").length;
  const tiles = [
    { cls: "ok",       num: ok,       jp: "健全",   en: "OK" },
    { cls: "overdue",  num: overdue,  jp: "期限切れ", en: "OVERDUE" },
    { cls: "conflict", num: conflict, jp: "競合",   en: "CONFLICT" },
    { cls: "pending",  num: pending,  jp: "保留",   en: "PENDING" },
  ];
  document.getElementById("statTiles").innerHTML = tiles.map(t =>
    `<div class="stat-tile ${t.cls}">
      <span class="num">${t.num}</span>
      <span class="lbl">${t.jp}</span>
      <span class="en">${t.en}</span>
    </div>`
  ).join("");
}

function renderEmergencyBanner() {
  const banner = document.getElementById("emgBanner");
  const cd = document.getElementById("emgAutoCd");
  if (state.emergencyPending) {
    banner.classList.add("show");
    cd.textContent = `自動確認まで ${state.emergencyAutoSecs}s`;
  } else {
    banner.classList.remove("show");
  }
}

function renderStanddownModal() {
  const list = document.getElementById("sdChecklist");
  const done = state.standdownChecks.filter(c => c.checked).length;
  const total = state.standdownChecks.length;
  document.getElementById("sdProgress").textContent = `${done} / ${total} 完了`;
  list.innerHTML = state.standdownChecks.map(c => `
    <div class="checklist-item ${c.checked ? "checked" : ""}" onclick="toggleCheck('${c.id}')">
      <div class="cb"></div>
      <div class="ci-text">
        <div class="ci-jp">${c.jp}</div>
        <div class="ci-en">${c.en}</div>
      </div>
    </div>
  `).join("");
  document.getElementById("sdComplete").disabled = (done < total);
}

function renderAfterAction() {
  const body = document.getElementById("aaTimeline");
  // events are newest-first; reverse for chronological display
  const chrono = [...state.events].reverse();
  body.innerHTML = chrono.map(e => {
    const ucaTag = e.type === "uca"
      ? `<span class="uca yes">UCA</span>`
      : `<span class="uca no">—</span>`;
    return `<li class="aa-entry">
      <span class="ts">T+${fmtTime(e.ts)}</span>
      ${ucaTag}
      <span class="msg">${e.msg}</span>
    </li>`;
  }).join("");
}

function render() {
  renderLoops();
  renderAlerts();
  renderArbitration();
  renderLog();
  renderHQBadge();
  renderStats();
  renderEmergencyBanner();
  renderControllerBanner();
  renderSTPALegend();
  renderTimeline();
}

/* ================================================================
   TIMELINE SCRUBBER
   ================================================================ */
function fmtTime(t) {
  const m = Math.floor(t);
  const s = Math.floor((t % 1) * 60);
  return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
}

function renderTimeline() {
  const pct = Math.min(100, (state.simTime / SIM_DURATION) * 100);
  document.getElementById("tlFill").style.width = pct + "%";
  document.getElementById("tlThumb").style.left = pct + "%";
  document.getElementById("tlTime").textContent =
    `T+${fmtTime(state.simTime)} / T+${fmtTime(SIM_DURATION)}`;
}

function buildTimelineMarkers() {
  const track = document.getElementById("tlTrack");
  timeline.forEach(ev => {
    const m = document.createElement("div");
    m.className = "tl-marker";
    m.id = "marker-" + ev.id;
    m.style.left = (ev.t / SIM_DURATION) * 100 + "%";
    m.title = ev.label;
    track.appendChild(m);
  });
}

function updateTimelineMarkers() {
  timeline.forEach(ev => {
    const m = document.getElementById("marker-" + ev.id);
    if (!m) return;
    m.className = "tl-marker" + (state.firedEvents.has(ev.id) ? " fired" : "");
  });
}

/* ================================================================
   SIMULATION LOOP
   ================================================================ */
let lastTick = performance.now();

function simTick(now) {
  if (state.playing) {
    const dt = (now - lastTick) / 1000; // real seconds
    state.simTime += dt * state.speed;
    if (state.simTime >= SIM_DURATION) {
      state.simTime = SIM_DURATION;
      state.playing = false;
      document.getElementById("tlPlay").textContent = "▶";
    }
    // fire timeline events
    timeline.forEach(ev => {
      if (state.simTime >= ev.t && !state.firedEvents.has(ev.id)) {
        state.firedEvents.add(ev.id);
        ev.fn();
        render();
      }
    });
    updateTimelineMarkers();
    // update clock display every frame
    document.getElementById("simClock").textContent = "T+" + fmtTime(state.simTime);
    renderTimeline();
  }
  lastTick = now;
  requestAnimationFrame(simTick);
}

/* ================================================================
   ROLE SWITCHING
   ================================================================ */
document.getElementById("roleTabs").addEventListener("click", e => {
  const tab = e.target.closest(".role-tab");
  if (!tab) return;
  const role = tab.dataset.role;
  state.currentRole = role;
  document.querySelectorAll(".role-tab").forEach(t =>
    t.classList.toggle("active", t === tab));
  document.querySelectorAll(".screen").forEach(s =>
    s.classList.toggle("active", s.id === "screen-" + role));
});

/* ================================================================
   TIMELINE CONTROLS
   ================================================================ */
document.getElementById("tlPlay").addEventListener("click", () => {
  if (state.simTime >= SIM_DURATION) {
    resetSim();
    return;
  }
  state.playing = !state.playing;
  document.getElementById("tlPlay").textContent = state.playing ? "⏸" : "▶";
});

document.getElementById("tlNext").addEventListener("click", () => {
  const next = timeline.find(ev => !state.firedEvents.has(ev.id));
  if (next) {
    state.simTime = next.t;
    state.firedEvents.add(next.id);
    next.fn();
    // if we've jumped past the quake and emergency is still pending, auto-confirm
    if (state.emergencyPending && state.simTime >= 2) {
      confirmEmergency();
    }
    render();
    updateTimelineMarkers();
    document.getElementById("simClock").textContent = "T+" + fmtTime(state.simTime);
  }
});

document.getElementById("tlReset").addEventListener("click", resetSim);

/* ================================================================
   HQ ACTION BUTTONS
   ================================================================ */
document.getElementById("emgConfirmBtn").addEventListener("click", confirmEmergency);

document.getElementById("standdownBtn").addEventListener("click", openStanddown);

document.getElementById("sdCancel").addEventListener("click", () => {
  state.standdownOpen = false;
  document.getElementById("standdownModal").classList.remove("show");
});

document.getElementById("sdComplete").addEventListener("click", completeStanddown);

document.getElementById("afterActionBtn").addEventListener("click", () => {
  const panel = document.getElementById("afterActionPanel");
  panel.classList.toggle("show");
  if (panel.classList.contains("show")) renderAfterAction();
});

document.getElementById("tlTrack").addEventListener("click", e => {
  const rect = e.currentTarget.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  state.simTime = Math.max(0, Math.min(SIM_DURATION, pct * SIM_DURATION));
  // re-evaluate which events should have fired
  state.firedEvents.clear();
  // reset loop states to baseline
  resetLoopStates();
  timeline.forEach(ev => {
    if (state.simTime >= ev.t) {
      state.firedEvents.add(ev.id);
      ev.fn();
    }
  });
  // if we've scrubbed past the quake and emergency is still pending, auto-confirm
  if (state.emergencyPending && state.simTime >= 2) {
    confirmEmergency();
  }
  render();
  updateTimelineMarkers();
  document.getElementById("simClock").textContent = "T+" + fmtTime(state.simTime);
});

function resetLoopStates() {
  state.loops = [
    { id: "L1", co: "bm",    channel: "B-03 被害報告",      en: "B-03 damage report",       action: "Site inspection dispatched",     life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 3, deadline: 10,  status: "ok" },
    { id: "L2", co: "bm",    channel: "B-07 被害報告",      en: "B-07 damage report",       action: "Awaiting field report",           life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: 60,  status: "ok" },
    { id: "L3", co: "bm",    channel: "ビル群 健全性",      en: "Building fleet health",    action: "Triage queue monitoring",         life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 1, deadline: null,status: "ok" },
    { id: "L4", co: "pm",    channel: "テナント安否",       en: "Tenant safety status",     action: "Guidance broadcast pending",      life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 1, deadline: null,status: "ok" },
    { id: "L5", co: "const", channel: "現地調査依頼",      en: "Site survey request",      action: "Dispatched to B-07",              life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
    { id: "L6", co: "const", channel: "緊急資材発注",      en: "Emergency material order",  action: "Shoring materials",               life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
    { id: "L7", co: "proc",  channel: "調達フリーズ",      en: "Procurement freeze",       action: "Zone-A freeze active",            life: ["ISSUED","ACK","EXEC","VERIFIED"], lifeIdx: 0, deadline: null,status: "ok" },
  ];
  state.alerts = [];
  state.arbitrations = [];
  state.events = [];
  state.emergencyPending = false;
  state.emergencyAutoSecs = 5;
  if (state._emgTimer) { clearInterval(state._emgTimer); state._emgTimer = null; }
  state.standdownChecks.forEach(c => c.checked = false);
  state.standdownOpen = false;
  state.afterActionVisible = false;
  setMode("NORMAL");
  // reset UI visibility
  document.getElementById("emgBanner").classList.remove("show");
  document.getElementById("standdownBtn").classList.remove("show", "pulse");
  document.getElementById("standdownModal").classList.remove("show");
  document.getElementById("afterActionBtn").classList.remove("show");
  document.getElementById("afterActionPanel").classList.remove("show");
}

function resetSim() {
  state.simTime = 0;
  state.playing = true;
  state.firedEvents.clear();
  resetLoopStates();
  document.getElementById("tlPlay").textContent = "⏸";
  document.getElementById("simClock").textContent = "T+00:00";
  render();
  updateTimelineMarkers();
}

/* ================================================================
   INIT
   ================================================================ */
buildTimelineMarkers();
render();
requestAnimationFrame(simTick);
</script>
</body>
</html>
