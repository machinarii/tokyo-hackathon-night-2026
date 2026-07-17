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

  /* ===== BM Screen Layout ===== */
  .bm-grid {
    display: grid;
    grid-template-columns: 1fr 340px;
    grid-template-rows: auto 1fr;
    gap: 14px;
    flex: 1;
    min-height: 0;
  }

  /* ===== BM Stat Tiles ===== */
  .bm-stats { display: flex; gap: 10px; margin-bottom: 14px; flex-shrink: 0; }
  .bm-stat {
    flex: 1; background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 8px; padding: 10px 14px;
    display: flex; flex-direction: column; gap: 1px;
  }
  .bm-stat .num { font-size: 20px; font-weight: 800; font-family: var(--mono); }
  .bm-stat .lbl { font-size: 10px; color: var(--txt-2); text-transform: uppercase; letter-spacing: 0.5px; }
  .bm-stat .en { font-size: 9px; color: var(--txt-2); }
  .bm-stat.affected .num { color: var(--red); }
  .bm-stat.reported .num { color: var(--green); }
  .bm-stat.pending .num { color: var(--amber); }
  .bm-stat.overdue .num { color: var(--red); }

  /* ===== BM Triage Queue ===== */
  .triage-card { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; }
  .triage-head {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-bottom: 1px solid var(--border);
    font-size: 12px; font-weight: 700; text-transform: uppercase;
  }
  .triage-head .jp { color: var(--txt-1); font-weight: 500; margin-left: 6px; text-transform: none; }
  .triage-body { overflow-y: auto; flex: 1; padding: 6px; }

  .bldg-row {
    display: grid;
    grid-template-columns: 50px 1fr 80px 110px 90px;
    gap: 10px; align-items: center;
    background: var(--bg-2); border: 1px solid var(--border);
    border-left: 3px solid var(--txt-2);
    border-radius: 6px; padding: 8px 12px; margin-bottom: 4px;
    transition: border-color 0.2s;
  }
  .bldg-row:hover { border-color: var(--border-lit); }
  .bldg-row.affected { border-left-color: var(--red); }
  .bldg-row.reported { border-left-color: var(--green); opacity: 0.75; }
  .bldg-row.overdue {
    border-left-color: var(--red);
    box-shadow: inset 0 0 20px rgba(248,81,73,0.08);
    animation: alertPulse 2.5s ease-in-out infinite;
  }
  .bldg-row.unaffected { opacity: 0.4; }
  .bldg-row.unaffected:hover { opacity: 0.6; }

  .bldg-id { font-family: var(--mono); font-size: 12px; font-weight: 700; }
  .bldg-name { font-size: 12px; font-weight: 600; }
  .bldg-name .sub { font-size: 10px; color: var(--txt-2); font-weight: 400; }

  .prio-score {
    font-family: var(--mono); font-size: 14px; font-weight: 700; text-align: center;
    padding: 2px 8px; border-radius: 4px;
  }
  .prio-score.high { color: var(--red); background: var(--red-bg); }
  .prio-score.med { color: var(--amber); background: var(--amber-bg); }
  .prio-score.low { color: var(--txt-2); background: var(--bg-3); }

  .bldg-countdown { display: flex; flex-direction: column; gap: 3px; }
  .bldg-cd-bar {
    height: 4px; background: var(--bg-3); border-radius: 2px; overflow: hidden;
  }
  .bldg-cd-fill { height: 100%; border-radius: 2px; transition: width 0.5s; }
  .bldg-cd-fill.ok { background: var(--green); }
  .bldg-cd-fill.warn { background: var(--amber); }
  .bldg-cd-fill.crit { background: var(--red); }
  .bldg-cd-fill.overdue { background: var(--red); animation: blink 1s infinite; }
  .bldg-cd-fill.none { background: var(--txt-2); opacity: 0.2; }
  .bldg-cd-text {
    font-family: var(--mono); font-size: 9px; color: var(--txt-1);
  }
  .bldg-cd-text.warn { color: var(--amber); }
  .bldg-cd-text.crit { color: var(--red); font-weight: 700; }
  .bldg-cd-text.overdue { color: var(--red); font-weight: 700; }

  .bldg-status {
    font-size: 10px; font-weight: 700; text-align: center;
    padding: 3px 8px; border-radius: 4px; white-space: nowrap;
  }
  .bldg-status.unconfirmed { color: var(--amber); background: var(--amber-bg); }
  .bldg-status.reported { color: var(--green); background: var(--green-bg); }
  .bldg-status.overdue { color: var(--red); background: var(--red-bg); }
  .bldg-status.unaffected { color: var(--txt-2); background: var(--bg-3); }
  .bldg-damage {
    font-family: var(--mono); font-size: 11px; font-weight: 700; margin-left: 4px;
  }

  /* ===== BM Field Report Form ===== */
  .report-card { grid-column: 2; grid-row: 1; }
  .report-form { padding: 14px; }
  .form-group { margin-bottom: 14px; }
  .form-label {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.5px; color: var(--txt-2); margin-bottom: 6px;
    display: flex; align-items: center; gap: 6px;
  }
  .form-label .jp { color: var(--txt-1); font-weight: 500; text-transform: none; }
  .form-select {
    width: 100%; padding: 8px 10px; border-radius: 6px;
    border: 1px solid var(--border-lit); background: var(--bg-2);
    color: var(--txt-0); font-size: 12px; font-family: var(--sans);
    cursor: pointer; outline: none;
  }
  .form-select:focus { border-color: var(--blue); }

  .damage-picker {
    display: flex; gap: 6px;
  }
  .damage-btn {
    flex: 1; padding: 10px 0; border-radius: 6px;
    border: 2px solid var(--border); background: var(--bg-2);
    color: var(--txt-1); cursor: pointer;
    font-size: 16px; font-weight: 800; font-family: var(--mono);
    text-align: center; transition: all 0.15s;
  }
  .damage-btn:hover { border-color: var(--border-lit); }
  .damage-btn.selected { border-color: var(--blue); background: var(--blue-bg); color: var(--blue); }
  .damage-btn .lbl { display: block; font-size: 8px; font-weight: 600; margin-top: 2px; }

  .btn-submit-report {
    width: 100%; padding: 12px; border-radius: 8px;
    border: 1px solid var(--green); background: var(--green);
    color: #fff; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: var(--sans);
    transition: all 0.15s; margin-top: 4px;
  }
  .btn-submit-report:hover { background: #46c756; box-shadow: 0 0 12px rgba(63,185,80,0.3); }
  .btn-submit-report:disabled { opacity: 0.4; cursor: default; }

  .form-hint {
    font-size: 10px; color: var(--txt-2); margin-top: 8px;
    padding: 8px; background: var(--bg-2); border-radius: 6px;
    border: 1px solid var(--border);
  }

  /* ===== BM Alerts Card ===== */
  .bm-alerts-card { grid-column: 2; grid-row: 2; }

  /* ===== PM Screen Layout ===== */
  .pm-grid {
    display: grid;
    grid-template-columns: 1fr 360px;
    grid-template-rows: auto 1fr;
    gap: 14px;
    flex: 1;
    min-height: 0;
  }

  /* ===== PM Mismatch Banner ===== */
  .pm-mismatch-banner {
    display: none;
    background: linear-gradient(135deg, rgba(188,140,255,0.18), rgba(188,140,255,0.04));
    border: 1px solid #bc8cff; border-radius: 10px;
    padding: 16px 20px; margin-bottom: 14px;
    align-items: center; gap: 16px;
    animation: alertPulse 2s ease-in-out infinite;
    flex-shrink: 0;
  }
  .pm-mismatch-banner.show { display: flex; }
  .pm-mismatch-banner .icon { font-size: 28px; flex-shrink: 0; }
  .pm-mismatch-banner .text { flex: 1; }
  .pm-mismatch-banner .text .ttl {
    font-size: 15px; font-weight: 700; color: #bc8cff;
    display: flex; align-items: center; gap: 8px;
  }
  .pm-mismatch-banner .text .ttl .rule {
    font-family: var(--mono); font-size: 10px; font-weight: 700;
    background: #bc8cff; color: #fff; padding: 2px 7px; border-radius: 3px;
  }
  .pm-mismatch-banner .text .desc { font-size: 12px; color: var(--txt-1); margin-top: 4px; }
  .pm-mismatch-banner .text .status-change {
    display: flex; align-items: center; gap: 8px; margin-top: 6px;
    font-family: var(--mono); font-size: 11px;
  }
  .pm-mismatch-banner .status-change .old {
    text-decoration: line-through; color: var(--txt-2);
    padding: 2px 8px; border-radius: 3px; background: var(--bg-3);
  }
  .pm-mismatch-banner .status-change .arrow { color: var(--txt-2); }
  .pm-mismatch-banner .status-change .new {
    color: var(--red); font-weight: 700;
    padding: 2px 8px; border-radius: 3px; background: var(--red-bg);
  }
  .btn-reissue {
    padding: 10px 24px; border-radius: 8px; border: 1px solid #bc8cff;
    background: rgba(188,140,255,0.15); color: #bc8cff; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: var(--sans);
    white-space: nowrap; transition: all 0.15s; flex-shrink: 0;
  }
  .btn-reissue:hover {
    background: rgba(188,140,255,0.25); box-shadow: 0 0 12px rgba(188,140,255,0.3);
  }

  /* ===== PM Tenant Grid ===== */
  .pm-tenants-card { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; }
  .tenants-body { overflow-y: auto; flex: 1; padding: 8px; }

  .tenant-card {
    background: var(--bg-2); border: 1px solid var(--border);
    border-left: 3px solid var(--green);
    border-radius: 8px; padding: 12px 14px; margin-bottom: 6px;
    display: grid; grid-template-columns: 60px 1fr auto; gap: 14px; align-items: center;
    transition: border-color 0.2s;
  }
  .tenant-card:last-child { margin-bottom: 0; }
  .tenant-card:hover { border-color: var(--border-lit); }
  .tenant-card.mismatch {
    border-left-color: #bc8cff;
    box-shadow: inset 0 0 30px rgba(188,140,255,0.06);
    animation: alertPulse 2.5s ease-in-out infinite;
  }
  .tenant-card.danger { border-left-color: var(--red); }

  .tc-id { font-family: var(--mono); font-size: 13px; font-weight: 700; }
  .tc-info { display: flex; flex-direction: column; gap: 4px; }
  .tc-name { font-size: 12px; font-weight: 600; }

  .tc-safety-bar {
    height: 8px; background: var(--bg-3); border-radius: 4px; overflow: hidden;
    position: relative; margin-top: 2px;
  }
  .tc-safety-fill {
    height: 100%; border-radius: 4px; transition: width 0.4s;
  }
  .tc-safety-fill.high { background: var(--green); }
  .tc-safety-fill.med { background: var(--amber); }
  .tc-safety-fill.low { background: var(--red); }

  .tc-safety-labels {
    display: flex; justify-content: space-between;
    font-size: 10px; color: var(--txt-2); margin-top: 3px;
  }
  .tc-safety-labels .pct { font-family: var(--mono); font-weight: 700; }
  .tc-safety-labels .pct.high { color: var(--green); }
  .tc-safety-labels .pct.med { color: var(--amber); }
  .tc-safety-labels .pct.low { color: var(--red); }

  .tc-right {
    display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
  }
  .tc-status-pill {
    font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
    padding: 3px 10px; border-radius: 4px; white-space: nowrap;
  }
  .tc-status-pill.safe { color: var(--green); background: var(--green-bg); }
  .tc-status-pill.caution { color: var(--amber); background: var(--amber-bg); }
  .tc-status-pill.evacuate { color: var(--red); background: var(--red-bg); animation: blink 1.5s infinite; }
  .tc-status-pill.guidance-issued { color: var(--blue); background: var(--blue-bg); }
  .tc-status-pill.mismatch {
    color: #bc8cff; background: rgba(188,140,255,0.12);
    animation: blink 1.5s infinite;
  }
  .tc-guidance-btn {
    padding: 4px 12px; border-radius: 5px;
    border: 1px solid var(--border-lit); background: var(--bg-3);
    color: var(--txt-1); cursor: pointer;
    font-size: 10px; font-weight: 600; font-family: var(--sans);
    transition: all 0.15s;
  }
  .tc-guidance-btn:hover { border-color: var(--blue); color: var(--blue); }
  .tc-guidance-btn.issued { opacity: 0.4; cursor: default; }
  .tc-guidance-btn.issued:hover { border-color: var(--border-lit); color: var(--txt-1); }

  /* ===== PM Guidance Panel ===== */
  .pm-guidance-card { grid-column: 2; grid-row: 1; }
  .pm-guidance-body { padding: 14px; }
  .guidance-log-entry {
    display: flex; gap: 10px; padding: 8px 0;
    border-bottom: 1px solid rgba(48,54,61,0.5); font-size: 11px;
  }
  .guidance-log-entry:last-child { border-bottom: none; }
  .guidance-log-entry .ts { font-family: var(--mono); color: var(--txt-2); white-space: nowrap; }
  .guidance-log-entry .msg { color: var(--txt-0); }
  .guidance-log-entry .msg .bldg { font-family: var(--mono); font-weight: 700; }

  /* ===== PM Alerts Card ===== */
  .pm-alerts-card { grid-column: 2; grid-row: 2; }

  /* ===== Construction Screen Layout ===== */
  .const-grid {
    display: grid;
    grid-template-columns: 1fr 360px;
    grid-template-rows: auto 1fr;
    gap: 14px;
    flex: 1;
    min-height: 0;
  }

  /* ===== Construction Sites Checklist ===== */
  .const-sites-card { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; }
  .sites-body { overflow-y: auto; flex: 1; padding: 8px; }

  .site-card {
    background: var(--bg-2); border: 1px solid var(--border);
    border-left: 3px solid var(--red);
    border-radius: 8px; padding: 12px 14px; margin-bottom: 6px;
    transition: border-color 0.2s;
  }
  .site-card:last-child { margin-bottom: 0; }
  .site-card.secured { border-left-color: var(--green); opacity: 0.85; }
  .site-card:hover { border-color: var(--border-lit); }

  .site-head {
    display: flex; align-items: center; gap: 8px; margin-bottom: 10px;
  }
  .site-id { font-family: var(--mono); font-size: 13px; font-weight: 700; }
  .site-name { font-size: 12px; font-weight: 600; flex: 1; }
  .site-name .sub { font-size: 10px; color: var(--txt-2); font-weight: 400; }
  .site-status-pill {
    font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
    padding: 3px 10px; border-radius: 4px; white-space: nowrap;
  }
  .site-status-pill.secured { color: var(--green); background: var(--green-bg); }
  .site-status-pill.unsecured { color: var(--red); background: var(--red-bg); animation: blink 1.5s infinite; }

  .site-checks {
    display: flex; gap: 8px;
  }
  .site-check {
    flex: 1; display: flex; align-items: center; gap: 8px;
    padding: 8px 10px; border-radius: 6px;
    border: 1px solid var(--border); background: var(--bg-1);
    cursor: pointer; transition: all 0.15s;
  }
  .site-check:hover { border-color: var(--border-lit); }
  .site-check.checked { border-color: var(--green); background: var(--green-bg); }
  .site-check .sc-cb {
    width: 18px; height: 18px; border-radius: 4px;
    border: 2px solid var(--txt-2); display: grid; place-items: center;
    flex-shrink: 0; transition: all 0.15s;
  }
  .site-check.checked .sc-cb { border-color: var(--green); background: var(--green); }
  .site-check.checked .sc-cb::after { content: "\2713"; color: #fff; font-size: 12px; font-weight: 700; }
  .site-check .sc-label { font-size: 11px; font-weight: 600; }
  .site-check .sc-en { font-size: 9px; color: var(--txt-2); }

  /* ===== Const Inbox ===== */
  .const-inbox-card { grid-column: 2; grid-row: 1; }
  .inbox-item {
    background: var(--bg-2); border: 1px solid var(--border-lit);
    border-left: 3px solid var(--blue);
    border-radius: 8px; padding: 12px; margin-bottom: 10px;
    animation: alertPulse 2.5s ease-in-out infinite;
  }
  .inbox-item:last-child { margin-bottom: 0; }
  .inbox-item .ib-badge {
    display: inline-flex; align-items: center; gap: 4px;
    font-size: 9px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.5px; color: var(--blue);
    background: var(--blue-bg); padding: 2px 8px; border-radius: 3px;
    margin-bottom: 6px; animation: blink 1.5s infinite;
  }
  .inbox-item .ib-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
  .inbox-item .ib-desc { font-size: 11px; color: var(--txt-1); margin-bottom: 10px; }
  .inbox-actions { display: flex; gap: 8px; }
  .inbox-item.accepted { border-left-color: var(--green); animation: none; opacity: 0.7; }
  .inbox-item.declined { border-left-color: var(--txt-2); animation: none; opacity: 0.5; }

  /* ===== Const Material Order Form ===== */
  .const-order-card { grid-column: 2; grid-row: 2; }
  .order-form { padding: 14px; }
  .order-blocked {
    display: none;
    background: var(--red-bg); border: 1px solid var(--red);
    border-radius: 6px; padding: 10px; margin-bottom: 12px;
    font-size: 11px; color: var(--red);
    animation: alertPulse 1.5s infinite;
  }
  .order-blocked.show { display: block; }
  .order-blocked .ob-rule {
    font-family: var(--mono); font-size: 10px; font-weight: 700;
    background: var(--red); color: #fff; padding: 1px 6px; border-radius: 3px;
    margin-right: 6px;
  }
  .btn-submit-order {
    width: 100%; padding: 12px; border-radius: 8px;
    border: 1px solid var(--green); background: var(--green);
    color: #fff; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: var(--sans);
    transition: all 0.15s; margin-top: 4px;
  }
  .btn-submit-order:hover { background: #46c756; box-shadow: 0 0 12px rgba(63,185,80,0.3); }
  .btn-submit-order:disabled {
    opacity: 0.4; cursor: default; background: var(--bg-3); border-color: var(--border);
  }

  /* ===== Procurement Screen Layout ===== */
  .proc-grid {
    display: grid;
    grid-template-columns: 1fr 360px;
    grid-template-rows: auto 1fr;
    gap: 14px;
    flex: 1;
    min-height: 0;
  }

  /* ===== Procurement Freeze Editor ===== */
  .proc-freeze-card { grid-column: 1; grid-row: 1 / span 2; display: flex; flex-direction: column; }
  .freeze-body { padding: 14px; overflow-y: auto; flex: 1; }

  .freeze-status {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 14px; border-radius: 8px; margin-bottom: 14px;
    border: 1px solid var(--border);
  }
  .freeze-status.active {
    background: var(--amber-bg); border-color: var(--amber);
    animation: alertPulse 2.5s ease-in-out infinite;
  }
  .freeze-status.inactive { background: var(--bg-2); }
  .freeze-status .fs-icon { font-size: 22px; }
  .freeze-status .fs-text { flex: 1; }
  .freeze-status .fs-text .fs-title { font-size: 13px; font-weight: 700; }
  .freeze-status.active .fs-title { color: var(--amber); }
  .freeze-status .fs-text .fs-desc { font-size: 11px; color: var(--txt-2); }

  .freeze-section-label {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.5px; color: var(--txt-2); margin: 14px 0 8px;
  }

  .zone-list { display: flex; flex-wrap: wrap; gap: 6px; }
  .zone-chip {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 12px; border-radius: 6px;
    border: 1px solid var(--border); background: var(--bg-2);
    font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all 0.15s;
  }
  .zone-chip:hover { border-color: var(--border-lit); }
  .zone-chip.frozen {
    border-color: var(--amber); background: var(--amber-bg); color: var(--amber);
  }
  .zone-chip .zc-dot {
    width: 8px; height: 8px; border-radius: 50%; background: var(--txt-2);
  }
  .zone-chip.frozen .zc-dot { background: var(--amber); box-shadow: 0 0 6px var(--amber); }

  .exemption-list { display: flex; flex-direction: column; gap: 6px; }
  .exemption-item {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 12px; border-radius: 6px;
    background: var(--bg-2); border: 1px solid var(--border);
  }
  .exemption-item .ex-vendor { font-size: 12px; font-weight: 600; flex: 1; }
  .exemption-item .ex-reason { font-size: 10px; color: var(--txt-2); }
  .exemption-item .ex-status {
    font-size: 9px; font-weight: 700; text-transform: uppercase;
    padding: 2px 8px; border-radius: 3px;
  }
  .exemption-item .ex-status.pending { color: var(--amber); background: var(--amber-bg); }
  .exemption-item .ex-status.approved { color: var(--green); background: var(--green-bg); }

  .btn-freeze-toggle {
    width: 100%; padding: 10px; border-radius: 8px; cursor: pointer;
    font-size: 13px; font-weight: 700; font-family: var(--sans);
    transition: all 0.15s; margin-top: 10px;
  }
  .btn-freeze-toggle.activate {
    border: 1px solid var(--amber); background: var(--amber-bg); color: var(--amber);
  }
  .btn-freeze-toggle.activate:hover { background: rgba(210,153,34,0.2); }
  .btn-freeze-toggle.lift {
    border: 1px solid var(--green); background: var(--green-bg); color: var(--green);
  }
  .btn-freeze-toggle.lift:hover { background: rgba(63,185,80,0.2); }

  /* ===== Procurement Exemption Orders ===== */
  .proc-orders-card { grid-column: 2; grid-row: 1; }
  .order-entry {
    display: flex; gap: 10px; padding: 8px 0;
    border-bottom: 1px solid rgba(48,54,61,0.5); font-size: 11px;
  }
  .order-entry:last-child { border-bottom: none; }
  .order-entry .ts { font-family: var(--mono); color: var(--txt-2); white-space: nowrap; }
  .order-entry .msg { color: var(--txt-0); }
  .order-entry .msg .vendor { font-weight: 700; }
  .order-entry .msg .blocked { color: var(--red); font-weight: 700; }

  /* ===== Procurement Alerts ===== */
  .proc-alerts-card { grid-column: 2; grid-row: 2; }

  /* ===== Overview / Landing Page ===== */
  .overview-body {
    flex: 1; overflow-y: auto; display: flex; flex-direction: column;
    gap: 18px;
  }

  .overview-hero {
    text-align: center; padding: 20px 0 10px;
    border-bottom: 1px solid var(--border);
  }
  .overview-hero h1 {
    font-size: 28px; font-weight: 800; letter-spacing: 0.5px;
    background: linear-gradient(135deg, var(--txt-0), var(--blue));
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .overview-hero .subtitle {
    font-size: 13px; color: var(--txt-1); margin-top: 6px;
  }
  .overview-hero .stpa-tag {
    display: inline-block; margin-top: 10px;
    font-family: var(--mono); font-size: 11px; font-weight: 700;
    padding: 4px 14px; border-radius: 20px;
    background: var(--bg-2); border: 1px solid var(--border-lit);
    color: var(--blue);
  }

  .overview-section-label {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: var(--txt-2); margin-bottom: 10px;
    display: flex; align-items: center; gap: 8px;
  }
  .overview-section-label::after {
    content: ""; flex: 1; height: 1px; background: var(--border);
  }

  .agent-grid {
    display: grid; grid-template-columns: repeat(5, 1fr);
    gap: 14px; margin-bottom: 4px;
  }

  .agent-card {
    background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 12px; padding: 18px 16px; cursor: pointer;
    transition: all 0.2s; position: relative; overflow: hidden;
    display: flex; flex-direction: column; gap: 10px;
  }
  .agent-card:hover {
    border-color: var(--border-lit); transform: translateY(-3px);
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  }
  .agent-card::before {
    content: ""; position: absolute; left: 0; top: 0; bottom: 0;
    width: 3px; transition: background 0.2s;
  }
  .agent-card.hq::before       { background: var(--blue); }
  .agent-card.bm::before       { background: var(--blue); }
  .agent-card.pm::before       { background: #bc8cff; }
  .agent-card.const::before    { background: var(--amber); }
  .agent-card.proc::before     { background: var(--green); }

  .agent-card .ac-top {
    display: flex; align-items: center; gap: 10px;
  }
  .agent-card .ac-icon {
    font-size: 26px; width: 44px; height: 44px; border-radius: 10px;
    display: grid; place-items: center; flex-shrink: 0;
  }
  .agent-card.hq .ac-icon    { background: var(--blue-bg); }
  .agent-card.bm .ac-icon    { background: var(--blue-bg); }
  .agent-card.pm .ac-icon    { background: rgba(188,140,255,0.12); }
  .agent-card.const .ac-icon { background: var(--amber-bg); }
  .agent-card.proc .ac-icon  { background: var(--green-bg); }

  .agent-card .ac-title { font-size: 14px; font-weight: 700; }
  .agent-card .ac-en { font-size: 10px; color: var(--txt-2); }

  .agent-card .ac-role {
    font-size: 10px; font-weight: 600; color: var(--txt-2);
    text-transform: uppercase; letter-spacing: 0.5px;
  }

  .agent-card .ac-stats {
    display: flex; flex-direction: column; gap: 4px;
    font-size: 11px; color: var(--txt-1);
  }
  .agent-card .ac-stat-row {
    display: flex; justify-content: space-between; align-items: center;
  }
  .agent-card .ac-stat-row .label { color: var(--txt-2); }
  .agent-card .ac-stat-row .val { font-family: var(--mono); font-weight: 700; }
  .agent-card .ac-stat-row .val.ok { color: var(--green); }
  .agent-card .ac-stat-row .val.warn { color: var(--amber); }
  .agent-card .ac-stat-row .val.crit { color: var(--red); }

  .agent-card .ac-alerts {
    display: flex; gap: 4px; flex-wrap: wrap; margin-top: 2px;
  }
  .agent-card .ac-alert-chip {
    font-family: var(--mono); font-size: 9px; font-weight: 700;
    padding: 2px 7px; border-radius: 3px;
  }
  .agent-card .ac-alert-chip.miss { background: var(--red-bg); color: var(--red); }
  .agent-card .ac-alert-chip.conflict { background: var(--amber-bg); color: var(--amber); }
  .agent-card .ac-alert-chip.mismatch { background: rgba(188,140,255,0.12); color: #bc8cff; }

  .agent-card .ac-enter {
    margin-top: auto; padding-top: 8px;
    font-size: 11px; font-weight: 700; color: var(--blue);
    display: flex; align-items: center; gap: 4px;
  }
  .agent-card:hover .ac-enter { color: #79b8ff; }

  /* Overview system summary */
  .system-summary {
    display: grid; grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .summary-tile {
    background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 10px; padding: 16px 18px;
    display: flex; flex-direction: column; gap: 4px;
  }
  .summary-tile .st-icon { font-size: 24px; }
  .summary-tile .st-value { font-size: 24px; font-weight: 800; font-family: var(--mono); }
  .summary-tile .st-label { font-size: 11px; color: var(--txt-2); text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-tile .st-en { font-size: 10px; color: var(--txt-2); }
  .summary-tile.green .st-value { color: var(--green); }
  .summary-tile.red .st-value { color: var(--red); }
  .summary-tile.amber .st-value { color: var(--amber); }
  .summary-tile.blue .st-value { color: var(--blue); }

  /* Overview scenario preview */
  .scenario-card {
    background: var(--bg-1); border: 1px solid var(--border);
    border-radius: 10px; overflow: hidden;
  }
  .scenario-body { padding: 14px; }
  .scenario-step {
    display: flex; gap: 12px; padding: 8px 0;
    border-bottom: 1px solid rgba(48,54,61,0.5); font-size: 12px;
    align-items: flex-start;
  }
  .scenario-step:last-child { border-bottom: none; }
  .scenario-step .ss-time {
    font-family: var(--mono); font-size: 11px; color: var(--blue);
    white-space: nowrap; min-width: 55px; font-weight: 700;
  }
  .scenario-step .ss-text { color: var(--txt-1); }
  .scenario-step .ss-text .uca-tag {
    font-family: var(--mono); font-size: 9px; font-weight: 700;
    padding: 1px 5px; border-radius: 3px; margin-left: 4px;
  }
  .scenario-step .ss-text .uca-tag.uca { background: var(--red-bg); color: var(--red); }

  .btn-back {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 14px; border-radius: 6px;
    border: 1px solid var(--border-lit); background: var(--bg-2);
    color: var(--txt-1); cursor: pointer;
    font-size: 12px; font-weight: 600; font-family: var(--sans);
    transition: all 0.15s;
  }
  .btn-back:hover { border-color: var(--blue); color: var(--blue); }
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
      <button class="role-tab active" data-role="overview">
        <span>トップ</span><span class="en">Overview</span>
      </button>
      <button class="role-tab" data-role="hq">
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
    <!-- OVERVIEW SCREEN -->
    <div class="screen active" id="screen-overview">
      <div class="screen-head">
        <h2>GRP Resilience OS — 災害対応統合管制システム</h2>
        <span class="en">STPA/STAMP-Based Disaster Response Dashboard</span>
        <span class="badge" id="overviewBadge" style="color:var(--green);">SYSTEM NOMINAL</span>
      </div>

      <div class="overview-body">
        <div class="overview-hero">
          <h1>GRP Resilience OS</h1>
          <div class="subtitle">5 Controllers · STPA Control-Loop Monitoring · Real-Time Flaw Detection</div>
          <div class="stpa-tag">STPA / STAMP System Safety</div>
        </div>

        <!-- System Summary -->
        <div>
          <div class="overview-section-label">システムサマリー / System Summary</div>
          <div class="system-summary" id="systemSummary"></div>
        </div>

        <!-- Agents -->
        <div>
          <div class="overview-section-label">管制者一覧 / Controllers</div>
          <div class="agent-grid" id="agentGrid"></div>
        </div>

        <!-- Scenario Preview -->
        <div>
          <div class="overview-section-label">シナリオ概要 / Scripted Scenario Preview</div>
          <div class="scenario-card">
            <div class="scenario-body" id="scenarioPreview"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- HQ SCREEN -->
    <div class="screen" id="screen-hq">
      <div class="screen-head">
        <button class="btn-back" onclick="switchRole('overview')">← 戻る Back</button>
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

    <!-- BM SCREEN -->
    <div class="screen" id="screen-bm">
      <div class="screen-head">
        <button class="btn-back" onclick="switchRole('overview')">← 戻る Back</button>
        <h2>ビルマネジメント防災センター — トリアージキュー</h2>
        <span class="en">BM Dispatcher / Building Triage Queue</span>
        <span class="badge" id="bmBadge">待機中</span>
      </div>

      <!-- Controller identity banner -->
      <div class="controller-banner">
        <div class="cb-section controller">
          <div class="cb-icon">🏢</div>
          <div class="cb-label">CONTROLLER / 管制者</div>
          <div class="cb-value">防災センター</div>
          <div class="cb-sub">BM Dispatcher</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">PORTFOLIO / 管轄</div>
          <div class="cb-value">30棟</div>
          <div class="cb-sub">Buildings under management</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">AFFECTED / 影響圏</div>
          <div class="cb-value" id="bmAffected">0</div>
          <div class="cb-sub">Post-earthquake</div>
        </div>
        <div class="cb-section pending" id="bmPendingSection">
          <div class="cb-label">OVERDUE / 期限切れ</div>
          <div class="cb-value" id="bmOverdue">0</div>
          <div class="cb-sub">Reports overdue</div>
        </div>
      </div>

      <!-- BM stat tiles -->
      <div class="bm-stats">
        <div class="bm-stat reported">
          <span class="num" id="bmStatReported">0</span>
          <span class="lbl">報告済</span>
          <span class="en">Reported</span>
        </div>
        <div class="bm-stat pending">
          <span class="num" id="bmStatPending">0</span>
          <span class="lbl">未確認</span>
          <span class="en">Unconfirmed</span>
        </div>
        <div class="bm-stat overdue">
          <span class="num" id="bmStatOverdue">0</span>
          <span class="lbl">期限切れ</span>
          <span class="en">Overdue</span>
        </div>
        <div class="bm-stat">
          <span class="num" id="bmStatCoverage">0%</span>
          <span class="lbl">報告率</span>
          <span class="en">Coverage</span>
        </div>
      </div>

      <!-- BM main grid -->
      <div class="bm-grid">
        <!-- Triage queue -->
        <div class="card triage-card">
          <div class="triage-head">
            建物トリアージキュー
            <span class="jp">Building Triage Queue — ranked by priority</span>
            <span class="count" id="bldgCount" style="margin-left:auto;font-family:var(--mono);font-size:11px;color:var(--txt-2);background:var(--bg-2);padding:2px 8px;border-radius:4px;">30</span>
          </div>
          <div class="triage-body" id="triageBody"></div>
        </div>

        <!-- Field report form -->
        <div class="card report-card">
          <div class="card-head">
            現地報告フォーム
            <span class="jp">Field Report Form</span>
          </div>
          <div class="report-form">
            <div class="form-group">
              <div class="form-label">建物選択 <span class="jp">/ Select Building</span></div>
              <select class="form-select" id="formBuilding"></select>
            </div>
            <div class="form-group">
              <div class="form-label">損傷レベル <span class="jp">/ Damage Level (1-5)</span></div>
              <div class="damage-picker" id="damagePicker"></div>
            </div>
            <button class="btn-submit-report" id="submitReportBtn">報告送信 SUBMIT REPORT</button>
            <div class="form-hint">
              報告送信で制御ループのフィードバックが完了します。<br>
              Submitting closes the feedback loop for this building.
            </div>
          </div>
        </div>

        <!-- BM alerts -->
        <div class="card bm-alerts-card">
          <div class="card-head">
            BMアラート
            <span class="jp">BM Active Alerts</span>
            <span class="count" id="bmAlertCount">0</span>
          </div>
          <div class="card-body" id="bmAlertBody">
            <div class="empty-hint">No active alerts.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- PM SCREEN -->
    <div class="screen" id="screen-pm">
      <div class="screen-head">
        <button class="btn-back" onclick="switchRole('overview')">← 戻る Back</button>
        <h2>プロパティマネジメント — テナント安否確認</h2>
        <span class="en">PM Tenant Coordinator / Tenant Safety Aggregation</span>
        <span class="badge" id="pmBadge">待機中</span>
      </div>

      <!-- Controller identity banner -->
      <div class="controller-banner">
        <div class="cb-section controller">
          <div class="cb-icon">👥</div>
          <div class="cb-label">CONTROLLER / 管制者</div>
          <div class="cb-value">テナント対応責任者</div>
          <div class="cb-sub">PM Tenant Coordinator</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">TENANTS / 管轄テナント</div>
          <div class="cb-value" id="pmTotalTenants">103</div>
          <div class="cb-sub">Across 8 affected buildings</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">CONFIRMED SAFE / 安否確認</div>
          <div class="cb-value" id="pmConfirmed">0</div>
          <div class="cb-sub">Tenants reached</div>
        </div>
        <div class="cb-section pending" id="pmUnknownSection">
          <div class="cb-label">UNREACHED / 未確認</div>
          <div class="cb-value" id="pmUnknown">0</div>
          <div class="cb-sub">Awaiting contact</div>
        </div>
      </div>

      <!-- PM Mismatch banner -->
      <div class="pm-mismatch-banner" id="pmMismatchBanner">
        <span class="icon">◈</span>
        <div class="text">
          <div class="ttl">
            <span class="rule">UCA-6</span>
            プロセスモデル不整合 / Process-Model Mismatch
          </div>
          <div class="desc" id="pmMismatchDesc">
            テナント指示が最新現地報告と矛盾しています — 指示を再発行してください。
          </div>
          <div class="status-change" id="pmMismatchChange">
            <span class="old">安全 / SAFE</span>
            <span class="arrow">→</span>
            <span class="new">要避難 / EVACUATE</span>
          </div>
        </div>
        <button class="btn-reissue" id="pmReissueBtn">再発行 RE-ISSUE GUIDANCE</button>
      </div>

      <!-- PM main grid -->
      <div class="pm-grid">
        <!-- Tenant safety aggregation -->
        <div class="card pm-tenants-card">
          <div class="card-head">
            テナント安否集約
            <span class="jp">Tenant Safety Aggregation — per building</span>
          </div>
          <div class="tenants-body" id="tenantsBody"></div>
        </div>

        <!-- Guidance log -->
        <div class="card pm-guidance-card">
          <div class="card-head">
            指導履歴
            <span class="jp">Guidance Log</span>
            <span class="count" id="guidanceLogCount">0</span>
          </div>
          <div class="pm-guidance-body" id="guidanceLogBody"></div>
        </div>

        <!-- PM alerts -->
        <div class="card pm-alerts-card">
          <div class="card-head">
            PMアラート
            <span class="jp">PM Active Alerts</span>
            <span class="count" id="pmAlertCount">0</span>
          </div>
          <div class="card-body" id="pmAlertBody">
            <div class="empty-hint">No active alerts.</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Construction SCREEN -->
    <div class="screen" id="screen-const">
      <div class="screen-head">
        <button class="btn-back" onclick="switchRole('overview')">← 戻る Back</button>
        <h2>建設 構造チーム — 現場管理</h2>
        <span class="en">Construction Engineer / Site Management</span>
        <span class="badge" id="constBadge">待機中</span>
      </div>

      <!-- Controller identity banner -->
      <div class="controller-banner">
        <div class="cb-section controller">
          <div class="cb-icon">🏗️</div>
          <div class="cb-label">CONTROLLER / 管制者</div>
          <div class="cb-value">構造チーム責任者</div>
          <div class="cb-sub">Construction Engineer</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">SITES / 管轄現場</div>
          <div class="cb-value" id="constSites">5</div>
          <div class="cb-sub">Active construction sites</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">SECURED / 安全確認</div>
          <div class="cb-value" id="constSecured">0</div>
          <div class="cb-sub">Sites fully secured</div>
        </div>
        <div class="cb-section pending" id="constPendingSection">
          <div class="cb-label">INBOX / 受信依頼</div>
          <div class="cb-value" id="constInboxCount">0</div>
          <div class="cb-sub">Requests pending</div>
        </div>
      </div>

      <!-- Const main grid -->
      <div class="const-grid">
        <!-- Sites checklist -->
        <div class="card const-sites-card">
          <div class="card-head">
            建設現場チェックリスト
            <span class="jp">Construction Sites Checklist — crane / scaffolding / fencing</span>
          </div>
          <div class="sites-body" id="sitesBody"></div>
        </div>

        <!-- Incoming requests inbox -->
        <div class="card const-inbox-card">
          <div class="card-head">
            受信依頼
            <span class="jp">Incoming Requests Inbox</span>
            <span class="count" id="inboxCount">0</span>
          </div>
          <div class="card-body" id="inboxBody">
            <div class="empty-hint">No incoming requests.</div>
          </div>
        </div>

        <!-- Emergency material order form -->
        <div class="card const-order-card">
          <div class="card-head">
            緊急資材発注
            <span class="jp">Emergency Material Order</span>
          </div>
          <div class="order-form">
            <div class="order-blocked" id="orderBlocked">
              <span class="ob-rule">UCA-4</span>
              このベンダーは調達フリーズ対象です — 発注前に例外承認が必要です。
            </div>
            <div class="form-group">
              <div class="form-label">資材種別 <span class="jp">/ Material Type</span></div>
              <select class="form-select" id="orderMaterial">
                <option value="shoring">支保工 / Shoring materials</option>
                <option value="scaffold">足場 / Scaffolding</option>
                <option value="barrier">仮設柵 / Temporary barriers</option>
                <option value="timber">木材 / Timber</option>
              </select>
            </div>
            <div class="form-group">
              <div class="form-label">ベンダー <span class="jp">/ Vendor</span></div>
              <select class="form-select" id="orderVendor">
                <option value="zone-a-vendor">Zone-A 建材 (フリーズ対象)</option>
                <option value="zone-b-vendor">Zone-B 建材</option>
                <option value="zone-c-vendor">Zone-C サプライ</option>
              </select>
            </div>
            <div class="form-group">
              <div class="form-label">数量 <span class="jp">/ Quantity (units)</span></div>
              <input type="number" class="form-select" id="orderQty" value="50" min="1" max="500" style="font-family:var(--mono);">
            </div>
            <button class="btn-submit-order" id="submitOrderBtn">発注送信 SUBMIT ORDER</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Procurement SCREEN -->
    <div class="screen" id="screen-proc">
      <div class="screen-head">
        <button class="btn-back" onclick="switchRole('overview')">← 戻る Back</button>
        <h2>調達物流 — フリーズ管理</h2>
        <span class="en">Procurement Controller / Freeze Editor</span>
        <span class="badge" id="procBadge">待機中</span>
      </div>

      <!-- Controller identity banner -->
      <div class="controller-banner">
        <div class="cb-section controller">
          <div class="cb-icon">📦</div>
          <div class="cb-label">CONTROLLER / 管制者</div>
          <div class="cb-value">調達物流責任者</div>
          <div class="cb-sub">Procurement Controller</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">VENDOR ZONES / ベンダーゾーン</div>
          <div class="cb-value">5</div>
          <div class="cb-sub">Supply zones monitored</div>
        </div>
        <div class="cb-section">
          <div class="cb-label">FROZEN / 凍結中</div>
          <div class="cb-value" id="procFrozenZones">0</div>
          <div class="cb-sub">Zones under freeze</div>
        </div>
        <div class="cb-section pending" id="procExemptionSection">
          <div class="cb-label">EXEMPTIONS / 例外申請</div>
          <div class="cb-value" id="procExemptions">0</div>
          <div class="cb-sub">Pending / approved</div>
        </div>
      </div>

      <!-- Procurement main grid -->
      <div class="proc-grid">
        <!-- Freeze editor -->
        <div class="card proc-freeze-card">
          <div class="card-head">
            調達フリーズ管理
            <span class="jp">Procurement Freeze Editor</span>
          </div>
          <div class="freeze-body" id="freezeBody"></div>
        </div>

        <!-- Exemption orders log -->
        <div class="card proc-orders-card">
          <div class="card-head">
            例外発注ログ
            <span class="jp">Exemption Orders</span>
            <span class="count" id="exemptionOrderCount">0</span>
          </div>
          <div class="card-body" id="exemptionOrdersBody">
            <div class="empty-hint">No exemption orders placed.</div>
          </div>
        </div>

        <!-- Procurement alerts -->
        <div class="card proc-alerts-card">
          <div class="card-head">
            調達アラート
            <span class="jp">Procurement Alerts</span>
            <span class="count" id="procAlertCount">0</span>
          </div>
          <div class="card-body" id="procAlertBody">
            <div class="empty-hint">No active alerts.</div>
          </div>
        </div>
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
  currentRole: "overview",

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

  // PM tenant safety data — per affected building
  tenants: generateTenants(),

  // PM process model: the "last instruction" PM issued, which can become stale
  pmLastInstruction: null,   // { building, status, ts }
  pmMismatch: null,          // { building, oldStatus, newStatus }

  // Construction sites
  constSites: generateConstSites(),

  // Construction inbox — incoming requests
  constInbox: [],

  // Construction material order form
  constOrderForm: { material: "shoring", vendor: "zone-a-vendor", quantity: 50 },
  constOrderBlocked: false,

  // Procurement freeze state
  freezeActive: false,
  freezeZones: [],
  freezeExemptions: [],
  exemptionOrders: [],
};

function generateConstSites() {
  const sites = [
    { id: "CS-01", name: "品川新駅前工事",   en: "Shinagawa Station Front",   crane: false, scaffolding: false, fenced: false },
    { id: "CS-02", name: "田町ビル建替工事",  en: "Tamachi Building Rebuild",  crane: true,  scaffolding: false, fenced: true  },
    { id: "CS-03", name: "芝浦タワー増築",   en: "Shibaura Tower Extension", crane: false, scaffolding: true,  fenced: false },
    { id: "CS-04", name: "大崎複合施設",     en: "Osaki Complex",            crane: true,  scaffolding: true,  fenced: true  },
    { id: "CS-05", name: "五反田オフィス",   en: "Gotanda Office",           crane: false, scaffolding: false, fenced: true  },
  ];
  return sites;
}

function generateTenants() {
  // only affected buildings have tenant data
  const affected = ["B-03","B-07","B-12","B-15","B-18","B-22","B-25","B-29"];
  const tenantCounts = [12, 8, 20, 15, 6, 18, 10, 14];
  const arr = [];
  affected.forEach((id, i) => {
    const total = tenantCounts[i];
    const safe = Math.floor(total * (0.5 + Math.random() * 0.4));
    arr.push({
      id,
      totalTenants: total,
      confirmed: safe,
      unknown: total - safe,
      safetyPct: Math.round((safe / total) * 100),
      // PM's believed status for this building
      believedStatus: "safe",
      // actual status from field reports (updated as reports come in)
      actualStatus: "safe",
      guidanceIssued: false,
    });
  });
  return arr;
}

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
      reportDeadline: null,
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
  // mark affected buildings with report deadlines starting from now
  state.buildings.forEach(b => {
    if (b.affected) {
      b.reportIssuedAt = state.simTime;
      b.reportDeadline = state.simTime + 60;
    }
  });
}

function evB03Report() {
  log("res", "B-03 被害報告: 損傷レベル2 — ループL1 完了");
  updateLoop("L1", { status: "ok", lifeIdx: 3 });
  // mark B-03 as reported in buildings array
  const b = state.buildings.find(x => x.id === "B-03");
  if (b) { b.reported = true; b.damageLevel = 2; }
}

function evB07Overdue() {
  addAlert({
    type: "miss", rule: "UCA-2",
    title: "B-07 被害報告 期限切れ",
    desc: "60分のフィードバック期限が経過 — フィードバック未提供",
  });
  updateLoop("L2", { status: "overdue" });
  log("uca", "UCA-2: MISSING FEEDBACK — B-07 被害報告が期限超過");
  // mark B-07 as overdue in buildings
  const b = state.buildings.find(x => x.id === "B-07");
  if (b) b.overdue = true;
}

function evConstRequest() {
  log("evt", "システム自動エスカレーション: B-07 現地調査を建設チームへ依頼");
  updateLoop("L5", { status: "ok", lifeIdx: 0, action: "B-07 site survey — awaiting accept" });
  state.constInbox.push({
    id: "req-b07-survey",
    title: "B-07 現地調査依頼",
    desc: "BMより被害報告期限切れのため、建設チームによる現地調査を依頼。損傷状況の確認と速報をお願いします。",
    status: "pending",
  });
}

function evConstAccept() {
  log("res", "建設チームがB-07調査依頼を受諾 — エスカレーション解消");
  updateLoop("L5", { status: "ok", lifeIdx: 1 });
  removeAlertByRule("UCA-2");
  updateLoop("L2", { status: "ok", lifeIdx: 1 });
  // mark B-07 as reported (escalation resolved the missing feedback)
  const b = state.buildings.find(x => x.id === "B-07");
  if (b) { b.reported = true; b.overdue = false; b.damageLevel = 3; b.escalated = true; }
  // mark inbox item as accepted
  const req = state.constInbox.find(r => r.id === "req-b07-survey");
  if (req) req.status = "accepted";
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
  state.constOrderBlocked = true;
  // activate freeze on Zone-A if not already
  if (!state.freezeActive) {
    state.freezeActive = true;
    const za = VENDOR_ZONES.find(z => z.id === "zone-a");
    if (za) za.frozen = true;
  }
  // log the blocked order on procurement side
  state.exemptionOrders.push({
    ts: state.simTime, vendor: "Zone-A 建材", material: "支保工", qty: 50,
    blocked: true,
  });
  // add pending exemption
  state.freezeExemptions.push({
    id: "ex-1", vendor: "Zone-A 建材", reason: "緊急支保工資材 (建設チーム)", status: "pending",
  });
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
  // set PM mismatch state — B-07 field report contradicts PM's "safe" belief
  const t = state.tenants.find(x => x.id === "B-07");
  if (t) {
    t.actualStatus = "evacuate";
    state.pmMismatch = {
      building: "B-07",
      oldStatus: t.believedStatus,
      newStatus: "evacuate",
    };
  }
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
      state.constOrderBlocked = false;
      // update exemption status on procurement side
      const ex = state.freezeExemptions.find(e => e.id === "ex-1");
      if (ex) ex.status = approved ? "approved" : "pending";
      if (approved) {
        state.exemptionOrders.push({
          ts: state.simTime, vendor: "Zone-A 建材", material: "支保工", qty: 50,
          blocked: false,
        });
      }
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
  state.pmMismatch = null;
  state.tenants.forEach(t => { t.actualStatus = "safe"; });
  state.constOrderBlocked = false;
  state.freezeActive = false;
  VENDOR_ZONES.forEach(z => z.frozen = false);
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

/* ================================================================
   RENDER — BM screen
   ================================================================ */
function renderTriage() {
  const body = document.getElementById("triageBody");
  body.innerHTML = state.buildings.map(b => {
    const isAffected = b.affected;
    const isReported = b.reported;
    const isOverdue = b.overdue;
    const isUnaffected = !isAffected;

    let rowCls = "";
    if (isOverdue) rowCls = "overdue";
    else if (isReported) rowCls = "reported";
    else if (isAffected) rowCls = "affected";
    else rowCls = "unaffected";

    // priority class
    let prioCls = "low";
    if (b.priority >= 70) prioCls = "high";
    else if (b.priority >= 40) prioCls = "med";

    // countdown bar
    let cdHtml = "";
    if (isReported) {
      cdHtml = `<div class="bldg-cd-bar"><div class="bldg-cd-fill ok" style="width:100%"></div></div>
                <span class="bldg-cd-text">報告済 / Reported</span>`;
    } else if (isOverdue || (isAffected && b.reportDeadline !== null && state.simTime >= b.reportDeadline)) {
      cdHtml = `<div class="bldg-cd-bar"><div class="bldg-cd-fill overdue" style="width:100%"></div></div>
                <span class="bldg-cd-text overdue">期限切れ / OVERDUE</span>`;
    } else if (isAffected && b.reportDeadline !== null) {
      const remaining = b.reportDeadline - state.simTime;
      const total = 60;
      const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
      const cls = remaining <= 10 ? "crit" : remaining <= 25 ? "warn" : "ok";
      const txtCls = remaining <= 10 ? "crit" : remaining <= 25 ? "warn" : "";
      const m = Math.floor(remaining);
      const s = Math.floor((remaining % 1) * 60);
      cdHtml = `<div class="bldg-cd-bar"><div class="bldg-cd-fill ${cls}" style="width:${pct}%"></div></div>
                <span class="bldg-cd-text ${txtCls}">${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")} left</span>`;
    } else {
      cdHtml = `<div class="bldg-cd-bar"><div class="bldg-cd-fill none" style="width:100%"></div></div>
                <span class="bldg-cd-text">—</span>`;
    }

    // status badge
    let statusHtml = "";
    if (isReported) {
      const dmg = b.damageLevel || 0;
      const dmgColor = dmg >= 4 ? "var(--red)" : dmg >= 3 ? "var(--amber)" : "var(--green)";
      statusHtml = `<span class="bldg-status reported">報告済<span class="bldg-damage" style="color:${dmgColor}">Lv${dmg}</span></span>`;
    } else if (isOverdue) {
      statusHtml = `<span class="bldg-status overdue">期限切れ</span>`;
    } else if (isAffected) {
      statusHtml = `<span class="bldg-status unconfirmed">未確認</span>`;
    } else {
      statusHtml = `<span class="bldg-status unaffected">対象外</span>`;
    }

    return `<div class="bldg-row ${rowCls}">
      <span class="bldg-id">${b.id}</span>
      <div class="bldg-name">${b.name}</div>
      <span class="prio-score ${prioCls}">${b.priority}</span>
      <div class="bldg-countdown">${cdHtml}</div>
      ${statusHtml}
    </div>`;
  }).join("");
}

function renderBMStats() {
  const affected = state.buildings.filter(b => b.affected).length;
  const reported = state.buildings.filter(b => b.reported).length;
  const overdue = state.buildings.filter(b => b.overdue || (b.affected && b.reportDeadline !== null && state.simTime >= b.reportDeadline && !b.reported)).length;
  const coverage = affected > 0 ? Math.round((reported / affected) * 100) : 0;

  document.getElementById("bmAffected").textContent = affected;
  document.getElementById("bmOverdue").textContent = overdue;
  document.getElementById("bmPendingSection").classList.toggle("has-pending", overdue > 0);
  document.getElementById("bmStatReported").textContent = reported;
  document.getElementById("bmStatPending").textContent = affected - reported;
  document.getElementById("bmStatOverdue").textContent = overdue;
  document.getElementById("bmStatCoverage").textContent = coverage + "%";

  // badge
  const badge = document.getElementById("bmBadge");
  if (state.mode === "EMERGENCY") {
    if (overdue > 0) {
      badge.textContent = `${overdue} 期限切れ / OVERDUE`;
      badge.style.color = "var(--red)";
    } else if (affected - reported > 0) {
      badge.textContent = `${affected - reported} 未確認 / PENDING`;
      badge.style.color = "var(--amber)";
    } else {
      badge.textContent = "全棟報告済 / All reported";
      badge.style.color = "var(--green)";
    }
  } else {
    badge.textContent = "待機中 / Standby";
    badge.style.color = "var(--green)";
  }
}

function renderBMAlerts() {
  const body = document.getElementById("bmAlertBody");
  // show BM-relevant alerts (UCA-2 and UCA-4 are relevant to BM)
  const bmAlerts = state.alerts.filter(a => a.rule === "UCA-2" || a.rule === "UCA-4");
  document.getElementById("bmAlertCount").textContent = bmAlerts.length;
  if (bmAlerts.length === 0) {
    body.innerHTML = `<div class="empty-hint">No active alerts.</div>`;
    return;
  }
  const flawNames = { miss: "MISSING FEEDBACK", conflict: "CONFLICTING CONTROL" };
  const icons = { miss: "⏱", conflict: "⚡" };
  body.innerHTML = bmAlerts.map(a => `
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

function renderBMForm() {
  // populate building select with affected, unreported buildings
  const select = document.getElementById("formBuilding");
  const current = state.bmFormBuilding;
  select.innerHTML = state.buildings
    .filter(b => b.affected && !b.reported)
    .map(b => `<option value="${b.id}" ${b.id === current ? "selected" : ""}>${b.id} — ${b.name}</option>`)
    .join("");
  // if current selection is no longer available, pick first
  if (select.value === "" && select.options.length > 0) {
    select.value = select.options[0].value;
    state.bmFormBuilding = select.value;
  }

  // damage picker
  const picker = document.getElementById("damagePicker");
  const labels = ["軽微", "軽度", "中度", "重度", "甚大"];
  picker.innerHTML = [1,2,3,4,5].map(n => `
    <button class="damage-btn ${n === state.bmFormDamage ? "selected" : ""}" data-dmg="${n}">
      ${n}
      <span class="lbl">${labels[n-1]}</span>
    </button>
  `).join("");
}

function submitFieldReport() {
  const bldgId = document.getElementById("formBuilding").value;
  const damage = state.bmFormDamage;
  if (!bldgId) return;

  const b = state.buildings.find(x => x.id === bldgId);
  if (!b || b.reported) return;

  b.reported = true;
  b.damageLevel = damage;
  b.overdue = false;

  log("res", `${bldgId} 現地報告: 損傷レベル${damage} — フィードバックループ完了`);
  state.fieldReports.push({ id: bldgId, damage, ts: state.simTime });

  // if this is B-03, update loop L1
  if (bldgId === "B-03") {
    updateLoop("L1", { status: "ok", lifeIdx: 3 });
  }
  // if this is B-07, resolve the overdue
  if (bldgId === "B-07") {
    updateLoop("L2", { status: "ok", lifeIdx: 1 });
    removeAlertByRule("UCA-2");
    log("res", "B-07 フィードバック完了 — UCA-2 アラート解消");
  }

  // advance to next building
  const nextUnreported = state.buildings.find(x => x.affected && !x.reported);
  state.bmFormBuilding = nextUnreported ? nextUnreported.id : bldgId;

  render();
}

/* ================================================================
   RENDER — PM screen
   ================================================================ */
function renderTenants() {
  const body = document.getElementById("tenantsBody");
  body.innerHTML = state.tenants.map(t => {
    const isMismatch = state.pmMismatch && state.pmMismatch.building === t.id;
    const cardCls = isMismatch ? "mismatch" : t.actualStatus === "evacuate" ? "danger" : "";

    const safetyCls = t.safetyPct >= 80 ? "high" : t.safetyPct >= 50 ? "med" : "low";

    // status pill
    let pillCls = "safe", pillText = "安全 / SAFE";
    if (isMismatch) {
      pillCls = "mismatch";
      pillText = "不整合 / MISMATCH";
    } else if (t.actualStatus === "evacuate") {
      pillCls = "evacuate";
      pillText = "要避難 / EVACUATE";
    } else if (t.actualStatus === "caution") {
      pillCls = "caution";
      pillText = "注意 / CAUTION";
    } else if (t.guidanceIssued) {
      pillCls = "guidance-issued";
      pillText = "指導済 / ISSUED";
    }

    return `<div class="tenant-card ${cardCls}">
      <span class="tc-id">${t.id}</span>
      <div class="tc-info">
        <div class="tc-name">テナント ${t.totalTenants}名 <span style="font-size:10px;color:var(--txt-2)">確認済 ${t.confirmed} / 未確認 ${t.unknown}</span></div>
        <div class="tc-safety-bar">
          <div class="tc-safety-fill ${safetyCls}" style="width:${t.safetyPct}%"></div>
        </div>
        <div class="tc-safety-labels">
          <span>安否確認率</span>
          <span class="pct ${safetyCls}">${t.safetyPct}%</span>
        </div>
      </div>
      <div class="tc-right">
        <span class="tc-status-pill ${pillCls}">${pillText}</span>
        <button class="tc-guidance-btn ${t.guidanceIssued ? "issued" : ""}"
          onclick="${t.guidanceIssued ? '' : `pmIssueGuidance('${t.id}')`}">
          ${t.guidanceIssued ? "指導済" : "指導発行"}
        </button>
      </div>
    </div>`;
  }).join("");
}

function renderPMBanner() {
  const banner = document.getElementById("pmMismatchBanner");
  if (state.pmMismatch) {
    banner.classList.add("show");
    const m = state.pmMismatch;
    const statusJP = { safe: "安全 / SAFE", caution: "注意 / CAUTION", evacuate: "要避難 / EVACUATE" };
    document.getElementById("pmMismatchDesc").textContent =
      `${m.building}のテナント指示(状態: ${statusJP[m.oldStatus]})が最新現地報告(${statusJP[m.newStatus]})と矛盾 — 指示を再発行してください。`;
    document.getElementById("pmMismatchChange").innerHTML =
      `<span class="old">${statusJP[m.oldStatus]}</span>
       <span class="arrow">→</span>
       <span class="new">${statusJP[m.newStatus]}</span>`;
  } else {
    banner.classList.remove("show");
  }
}

function renderPMStats() {
  const total = state.tenants.reduce((s, t) => s + t.totalTenants, 0);
  const confirmed = state.tenants.reduce((s, t) => s + t.confirmed, 0);
  const unknown = total - confirmed;
  document.getElementById("pmTotalTenants").textContent = total;
  document.getElementById("pmConfirmed").textContent = confirmed;
  document.getElementById("pmUnknown").textContent = unknown;
  document.getElementById("pmUnknownSection").classList.toggle("has-pending", unknown > 0);

  const badge = document.getElementById("pmBadge");
  if (state.mode === "EMERGENCY") {
    if (state.pmMismatch) {
      badge.textContent = "不整合あり / MISMATCH";
      badge.style.color = "#bc8cff";
    } else if (unknown > 0) {
      badge.textContent = `${unknown}名未確認 / PENDING`;
      badge.style.color = "var(--amber)";
    } else {
      badge.textContent = "全員確認済 / All confirmed";
      badge.style.color = "var(--green)";
    }
  } else {
    badge.textContent = "待機中 / Standby";
    badge.style.color = "var(--green)";
  }
}

function renderGuidanceLog() {
  const body = document.getElementById("guidanceLogBody");
  const guidanceEvents = state.events.filter(e =>
    e.msg.includes("指導") || e.msg.includes("guidance") || e.msg.includes("Guidance") ||
    e.msg.includes("再発行") || e.msg.includes("RE-ISSUE"));
  document.getElementById("guidanceLogCount").textContent = guidanceEvents.length;
  if (guidanceEvents.length === 0) {
    body.innerHTML = `<div class="empty-hint">No guidance issued yet.</div>`;
    return;
  }
  body.innerHTML = guidanceEvents.map(e => {
    return `<div class="guidance-log-entry">
      <span class="ts">T+${fmtTime(e.ts)}</span>
      <span class="msg">${e.msg}</span>
    </div>`;
  }).join("");
}

function renderPMAlerts() {
  const body = document.getElementById("pmAlertBody");
  const pmAlerts = state.alerts.filter(a => a.rule === "UCA-6" || a.rule === "UCA-2");
  document.getElementById("pmAlertCount").textContent = pmAlerts.length;
  if (pmAlerts.length === 0) {
    body.innerHTML = `<div class="empty-hint">No active alerts.</div>`;
    return;
  }
  const flawNames = { miss: "MISSING FEEDBACK", mismatch: "PROCESS-MODEL MISMATCH" };
  const icons = { miss: "⏱", mismatch: "◈" };
  body.innerHTML = pmAlerts.map(a => `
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

function pmIssueGuidance(bldgId) {
  const t = state.tenants.find(x => x.id === bldgId);
  if (!t || t.guidanceIssued) return;
  t.guidanceIssued = true;
  state.pmLastInstruction = {
    building: bldgId,
    status: t.actualStatus,
    ts: state.simTime,
  };
  log("res", `${bldgId} テナント指導発行: 状態「${t.actualStatus}」 — 制御アクション送信`);
  render();
}

function pmReissueGuidance() {
  if (!state.pmMismatch) return;
  const m = state.pmMismatch;
  const t = state.tenants.find(x => x.id === m.building);
  if (t) {
    t.believedStatus = m.newStatus;
    t.guidanceIssued = true;
  }
  state.pmLastInstruction = {
    building: m.building,
    status: m.newStatus,
    ts: state.simTime,
  };
  log("res", `${m.building} テナント指導を再発行: 状態「${m.newStatus}」に更新 — UCA-6 解消`);
  state.pmMismatch = null;
  removeAlertByRule("UCA-6");
  updateLoop("L4", { status: "ok", lifeIdx: 2 });
  render();
}

/* ================================================================
   RENDER — Construction screen
   ================================================================ */
function renderSites() {
  const body = document.getElementById("sitesBody");
  body.innerHTML = state.constSites.map(s => {
    const allSecured = s.crane && s.scaffolding && s.fenced;
    const cardCls = allSecured ? "secured" : "";
    const pillCls = allSecured ? "secured" : "unsecured";
    const pillText = allSecured ? "安全確認済 / SECURED" : "未確認 / UNSECURED";

    const checks = [
      { key: "crane",       jp: "クレーン",      en: "Crane",       checked: s.crane },
      { key: "scaffolding", jp: "足場",        en: "Scaffolding", checked: s.scaffolding },
      { key: "fenced",      jp: "仮設柵",       en: "Fencing",     checked: s.fenced },
    ];

    return `<div class="site-card ${cardCls}">
      <div class="site-head">
        <span class="site-id">${s.id}</span>
        <div class="site-name">${s.name} <span class="sub">${s.en}</span></div>
        <span class="site-status-pill ${pillCls}">${pillText}</span>
      </div>
      <div class="site-checks">
        ${checks.map(c => `
          <div class="site-check ${c.checked ? "checked" : ""}"
            onclick="toggleSiteCheck('${s.id}', '${c.key}')">
            <div class="sc-cb"></div>
            <div>
              <div class="sc-label">${c.jp}</div>
              <div class="sc-en">${c.en}</div>
            </div>
          </div>
        `).join("")}
      </div>
    </div>`;
  }).join("");

  // update banner stats
  const secured = state.constSites.filter(s => s.crane && s.scaffolding && s.fenced).length;
  document.getElementById("constSecured").textContent = secured;
  const pendingInbox = state.constInbox.filter(r => r.status === "pending").length;
  document.getElementById("constInboxCount").textContent = pendingInbox;
  document.getElementById("constPendingSection").classList.toggle("has-pending", pendingInbox > 0);

  const badge = document.getElementById("constBadge");
  if (state.mode === "EMERGENCY") {
    if (state.constOrderBlocked) {
      badge.textContent = "発注ブロック中 / ORDER BLOCKED";
      badge.style.color = "var(--red)";
    } else if (pendingInbox > 0) {
      badge.textContent = `${pendingInbox} 件受信 / PENDING`;
      badge.style.color = "var(--amber)";
    } else if (secured < state.constSites.length) {
      badge.textContent = `${state.constSites.length - secured} 現場未確認`;
      badge.style.color = "var(--amber)";
    } else {
      badge.textContent = "全現場安全確認 / All secured";
      badge.style.color = "var(--green)";
    }
  } else {
    badge.textContent = "待機中 / Standby";
    badge.style.color = "var(--green)";
  }
}

function toggleSiteCheck(siteId, key) {
  const s = state.constSites.find(x => x.id === siteId);
  if (s) {
    s[key] = !s[key];
    const allSecured = s.crane && s.scaffolding && s.fenced;
    if (allSecured) {
      log("res", `${siteId} 全項目安全確認完了 — クレーン・足場・仮設柵`);
    }
    render();
  }
}

function renderInbox() {
  const body = document.getElementById("inboxBody");
  const pending = state.constInbox.filter(r => r.status === "pending");
  document.getElementById("inboxCount").textContent = pending.length;
  if (state.constInbox.length === 0) {
    body.innerHTML = `<div class="empty-hint">No incoming requests.</div>`;
    return;
  }
  body.innerHTML = state.constInbox.map(r => {
    const cls = r.status === "accepted" ? "accepted" : r.status === "declined" ? "declined" : "";
    const showButtons = r.status === "pending";
    return `<div class="inbox-item ${cls}">
      <div class="ib-badge">📥 NEW REQUEST / 新着依頼</div>
      <div class="ib-title">${r.title}</div>
      <div class="ib-desc">${r.desc}</div>
      ${showButtons ? `<div class="inbox-actions">
        <button class="btn btn-approve" onclick="acceptRequest('${r.id}')">受諾 ACCEPT</button>
        <button class="btn btn-reject" onclick="declineRequest('${r.id}')">辞退 DECLINE</button>
      </div>` : `<div style="font-size:11px;color:var(--txt-2);font-weight:600;">${r.status === "accepted" ? "✓ 受諾済み / Accepted" : "✗ 辞退済み / Declined"}</div>`}
    </div>`;
  }).join("");
}

function acceptRequest(reqId) {
  const req = state.constInbox.find(r => r.id === reqId);
  if (!req || req.status !== "pending") return;
  req.status = "accepted";
  log("res", `建設チームが依頼を受諾: ${req.title}`);

  if (reqId === "req-b07-survey") {
    updateLoop("L5", { status: "ok", lifeIdx: 1 });
    removeAlertByRule("UCA-2");
    updateLoop("L2", { status: "ok", lifeIdx: 1 });
    const b = state.buildings.find(x => x.id === "B-07");
    if (b) { b.reported = true; b.overdue = false; b.damageLevel = 3; b.escalated = true; }
    log("res", "B-07 エスカレーション解消 — フィードバックループ完了");
  }
  render();
}

function declineRequest(reqId) {
  const req = state.constInbox.find(r => r.id === reqId);
  if (!req || req.status !== "pending") return;
  req.status = "declined";
  log("uca", `建設チームが依頼を辞退: ${req.title}`);
  render();
}

function renderOrderForm() {
  const blocked = document.getElementById("orderBlocked");
  const submitBtn = document.getElementById("submitOrderBtn");

  if (state.constOrderBlocked) {
    blocked.classList.add("show");
    submitBtn.disabled = true;
    submitBtn.textContent = "発注ブロック中 / ORDER BLOCKED";
  } else {
    blocked.classList.remove("show");
    submitBtn.disabled = false;
    submitBtn.textContent = "発注送信 SUBMIT ORDER";
  }
}

function submitOrder() {
  if (state.constOrderBlocked) return;

  const material = document.getElementById("orderMaterial").value;
  const vendor = document.getElementById("orderVendor").value;
  const qty = parseInt(document.getElementById("orderQty").value, 10) || 0;
  const materialNames = { shoring: "支保工", scaffold: "足場", barrier: "仮設柵", timber: "木材" };

  // check if vendor is in freeze zone (zone-a-vendor)
  if (vendor === "zone-a-vendor") {
    state.constOrderBlocked = true;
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
      desc: `建設チームの${materialNames[material]}発注(${qty}単位)は調達フリーズ(Zone-A)と競合。例外として承認しますか？`,
    });
    log("uca", `UCA-4: CONFLICTING CONTROL ACTIONS — ${materialNames[material]}発注 vs フリーズ`);
    render();
    return;
  }

  log("res", `${materialNames[material]} ${qty}単位を発注 (${vendor}) — フィードバックループ完了`);
  updateLoop("L6", { status: "ok", lifeIdx: 3 });
  render();
}

/* ================================================================
   RENDER — Procurement screen
   ================================================================ */
const VENDOR_ZONES = [
  { id: "zone-a", name: "Zone-A 港南",     en: "Konan",      vendors: ["zone-a-vendor"], frozen: false },
  { id: "zone-b", name: "Zone-B 品川",     en: "Shinagawa",  vendors: ["zone-b-vendor"], frozen: false },
  { id: "zone-c", name: "Zone-C 田町",     en: "Tamachi",    vendors: ["zone-c-vendor"], frozen: false },
  { id: "zone-d", name: "Zone-D 芝浦",     en: "Shibaura",   vendors: ["zone-d-vendor"], frozen: false },
  { id: "zone-e", name: "Zone-E 大崎",     en: "Osaki",      vendors: ["zone-e-vendor"], frozen: false },
];

function renderFreeze() {
  const body = document.getElementById("freezeBody");
  const frozenCount = VENDOR_ZONES.filter(z => z.frozen).length;
  document.getElementById("procFrozenZones").textContent = frozenCount;

  const exemptions = state.freezeExemptions.length;
  document.getElementById("procExemptions").textContent = exemptions;
  document.getElementById("procExemptionSection").classList.toggle("has-pending", exemptions > 0);

  const badge = document.getElementById("procBadge");
  if (state.mode === "EMERGENCY") {
    if (state.constOrderBlocked) {
      badge.textContent = "競合発生中 / CONFLICT";
      badge.style.color = "var(--red)";
    } else if (frozenCount > 0) {
      badge.textContent = `${frozenCount}ゾーン凍結 / FROZEN`;
      badge.style.color = "var(--amber)";
    } else {
      badge.textContent = "稼働中 / ACTIVE";
      badge.style.color = "var(--green)";
    }
  } else {
    badge.textContent = "待機中 / Standby";
    badge.style.color = "var(--green)";
  }

  const fsCls = state.freezeActive ? "active" : "inactive";
  const fsIcon = state.freezeActive ? "🧊" : "🔓";
  const fsTitle = state.freezeActive ? "調達フリーズ実施中" : "調達フリーズ未実施";
  const fsDesc = state.freezeActive
    ? `${frozenCount}ゾーンが凍結中 — 例外承認なしの発注はブロックされます`
    : "緊急時は対象ゾーンを凍結して通常発注を停止します";

  let html = `<div class="freeze-status ${fsCls}">
    <span class="fs-icon">${fsIcon}</span>
    <div class="fs-text">
      <div class="fs-title">${fsTitle}</div>
      <div class="fs-desc">${fsDesc}</div>
    </div>
  </div>`;

  // Zone list
  html += `<div class="freeze-section-label">対象ゾーン / Affected Zones</div>`;
  html += `<div class="zone-list">`;
  VENDOR_ZONES.forEach(z => {
    html += `<span class="zone-chip ${z.frozen ? "frozen" : ""}"
      onclick="toggleFreezeZone('${z.id}')">
      <span class="zc-dot"></span>${z.name}
    </span>`;
  });
  html += `</div>`;

  // Exemption list
  html += `<div class="freeze-section-label">例外リスト / Exemption List</div>`;
  if (state.freezeExemptions.length === 0) {
    html += `<div class="empty-hint">No exemptions granted.</div>`;
  } else {
    html += `<div class="exemption-list">`;
    state.freezeExemptions.forEach(e => {
      html += `<div class="exemption-item">
        <div>
          <div class="ex-vendor">${e.vendor}</div>
          <div class="ex-reason">${e.reason}</div>
        </div>
        <span class="ex-status ${e.status}">${e.status}</span>
      </div>`;
    });
    html += `</div>`;
  }

  // Toggle button
  html += `<button class="btn-freeze-toggle ${state.freezeActive ? "lift" : "activate"}"
    onclick="toggleFreeze()">
    ${state.freezeActive ? "フリーズ解除 LIFT FREEZE" : "フリーズ実施 ACTIVATE FREEZE"}
  </button>`;

  body.innerHTML = html;
}

function toggleFreezeZone(zoneId) {
  if (!state.freezeActive) return;
  const z = VENDOR_ZONES.find(x => x.id === zoneId);
  if (z) {
    z.frozen = !z.frozen;
    log("evt", `調達フリーズ: ${z.name}を${z.frozen ? "凍結" : "解除"}しました`);
    render();
  }
}

function toggleFreeze() {
  if (state.freezeActive) {
    state.freezeActive = false;
    VENDOR_ZONES.forEach(z => z.frozen = false);
    state.freezeExemptions = [];
    log("res", "調達フリーズを全件解除 — 通常発注再開");
    updateLoop("L7", { status: "ok", lifeIdx: 3 });
  } else {
    state.freezeActive = true;
    const za = VENDOR_ZONES.find(z => z.id === "zone-a");
    if (za) {
      za.frozen = true;
      log("evt", "調達フリーズ実施 — Zone-A を凍結（通常発注停止）");
      updateLoop("L7", { status: "ok", lifeIdx: 1, action: "Zone-A freeze active" });
    }
  }
  render();
}

function renderExemptionOrders() {
  const body = document.getElementById("exemptionOrdersBody");
  document.getElementById("exemptionOrderCount").textContent = state.exemptionOrders.length;
  if (state.exemptionOrders.length === 0) {
    body.innerHTML = `<div class="empty-hint">No exemption orders placed.</div>`;
    return;
  }
  body.innerHTML = state.exemptionOrders.map(o => `
    <div class="order-entry">
      <span class="ts">T+${fmtTime(o.ts)}</span>
      <span class="msg">
        ${o.blocked
          ? `<span class="blocked">BLOCKED</span> <span class="vendor">${o.vendor}</span> — ${o.material} ${o.qty}単位 (フリーズ対象)`
          : `<span class="vendor">${o.vendor}</span> — ${o.material} ${o.qty}単位 承認済`}
      </span>
    </div>
  `).join("");
}

function renderProcAlerts() {
  const body = document.getElementById("procAlertBody");
  const procAlerts = state.alerts.filter(a => a.rule === "UCA-4");
  document.getElementById("procAlertCount").textContent = procAlerts.length;
  if (procAlerts.length === 0) {
    body.innerHTML = `<div class="empty-hint">No active alerts.</div>`;
    return;
  }
  const flawNames = { conflict: "CONFLICTING CONTROL" };
  const icons = { conflict: "⚡" };
  body.innerHTML = procAlerts.map(a => `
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

/* ================================================================
   RENDER — Overview / Landing Page
   ================================================================ */
const AGENTS = [
  { role: "hq",    icon: "🎛", cls: "hq",    jp: "危機対策本部",       en: "HQ Commander",          desc: "全社統括・制御ループ監視" },
  { role: "bm",    icon: "🏢", cls: "bm",    jp: "ビルマネジメント",   en: "BM Dispatcher",         desc: "30棟のトリアージ・現地報告" },
  { role: "pm",    icon: "👥", cls: "pm",    jp: "プロパティマネジメント", en: "PM Tenant Coordinator", desc: "テナント安否確認・指導発行" },
  { role: "const", icon: "🏗️", cls: "const", jp: "建設 構造チーム",    en: "Construction Engineer", desc: "現場安全確認・緊急資材発注" },
  { role: "proc",  icon: "📦", cls: "proc",  jp: "調達物流",           en: "Procurement Controller", desc: "調達フリーズ管理・例外承認" },
];

function renderOverview() {
  // system summary
  const totalLoops = state.loops.length;
  const okLoops = state.loops.filter(l => l.status === "ok").length;
  const overdueLoops = state.loops.filter(l => l.status === "overdue").length;
  const conflictLoops = state.loops.filter(l => l.status === "conflict").length;
  const totalAlerts = state.alerts.length;
  const totalTenants = state.tenants.reduce((s, t) => s + t.totalTenants, 0);
  const confirmedTenants = state.tenants.reduce((s, t) => s + t.confirmed, 0);
  const affectedBldgs = state.buildings.filter(b => b.affected).length;
  const reportedBldgs = state.buildings.filter(b => b.reported).length;
  const securedSites = state.constSites.filter(s => s.crane && s.scaffolding && s.fenced).length;
  const frozenZones = VENDOR_ZONES.filter(z => z.frozen).length;

  document.getElementById("systemSummary").innerHTML = `
    <div class="summary-tile ${state.mode === "EMERGENCY" ? "red" : "green"}">
      <span class="st-icon">${state.mode === "EMERGENCY" ? "🚨" : "✅"}</span>
      <span class="st-value">${state.mode}</span>
      <span class="st-label">システム状態</span>
      <span class="st-en">System Mode</span>
    </div>
    <div class="summary-tile ${totalAlerts > 0 ? "red" : "green"}">
      <span class="st-icon">⚠</span>
      <span class="st-value">${totalAlerts}</span>
      <span class="st-label">アクティブアラート</span>
      <span class="st-en">Active Alerts (UCA)</span>
    </div>
    <div class="summary-tile ${overdueLoops + conflictLoops > 0 ? "amber" : "green"}">
      <span class="st-icon">🔄</span>
      <span class="st-value">${okLoops}/${totalLoops}</span>
      <span class="st-label">健全ループ</span>
      <span class="st-en">Healthy Control Loops</span>
    </div>
    <div class="summary-tile blue">
      <span class="st-icon">⏱</span>
      <span class="st-value">T+${fmtTime(state.simTime)}</span>
      <span class="st-label">経過時間</span>
      <span class="st-en">Elapsed Time</span>
    </div>
  `;

  // agent cards
  document.getElementById("agentGrid").innerHTML = AGENTS.map(a => {
    let stats = [];
    let alertChips = "";

    if (a.role === "hq") {
      const pending = state.arbitrations.length;
      stats.push({ label: "監視ループ", val: `${okLoops}/${totalLoops}`, cls: overdueLoops + conflictLoops > 0 ? "warn" : "ok" });
      stats.push({ label: "待機判断", val: pending, cls: pending > 0 ? "warn" : "ok" });
    } else if (a.role === "bm") {
      stats.push({ label: "影響棟", val: affectedBldgs, cls: affectedBldgs > 0 ? "crit" : "ok" });
      stats.push({ label: "報告済", val: `${reportedBldgs}/${affectedBldgs}`, cls: "ok" });
    } else if (a.role === "pm") {
      stats.push({ label: "管轄テナント", val: totalTenants, cls: "ok" });
      stats.push({ label: "安否確認", val: `${confirmedTenants}/${totalTenants}`, cls: confirmedTenants < totalTenants ? "warn" : "ok" });
    } else if (a.role === "const") {
      const pendingInbox = state.constInbox.filter(r => r.status === "pending").length;
      stats.push({ label: "管轄現場", val: state.constSites.length, cls: "ok" });
      stats.push({ label: "安全確認", val: `${securedSites}/${state.constSites.length}`, cls: securedSites < state.constSites.length ? "warn" : "ok" });
      stats.push({ label: "受信依頼", val: pendingInbox, cls: pendingInbox > 0 ? "warn" : "ok" });
    } else if (a.role === "proc") {
      stats.push({ label: "凍結ゾーン", val: frozenZones, cls: frozenZones > 0 ? "warn" : "ok" });
      stats.push({ label: "例外申請", val: state.freezeExemptions.length, cls: state.freezeExemptions.length > 0 ? "warn" : "ok" });
    }

    // alert chips
    const relevantAlerts = getAgentAlerts(a.role);
    if (relevantAlerts.length > 0) {
      alertChips = `<div class="ac-alerts">` + relevantAlerts.map(al =>
        `<span class="ac-alert-chip ${al.type}">${al.rule}</span>`
      ).join("") + `</div>`;
    }

    const statsHtml = stats.map(s =>
      `<div class="ac-stat-row"><span class="label">${s.label}</span><span class="val ${s.cls}">${s.val}</span></div>`
    ).join("");

    return `<div class="agent-card ${a.cls}" onclick="switchRole('${a.role}')">
      <div class="ac-top">
        <div class="ac-icon">${a.icon}</div>
        <div>
          <div class="ac-title">${a.jp}</div>
          <div class="ac-en">${a.en}</div>
        </div>
      </div>
      <div class="ac-role">${a.desc}</div>
      ${statsHtml}
      ${alertChips}
      <div class="ac-enter">画面を開く Open →</div>
    </div>`;
  }).join("");

  // overview badge
  const badge = document.getElementById("overviewBadge");
  if (state.mode === "EMERGENCY") {
    badge.textContent = "EMERGENCY ACTIVE";
    badge.style.color = "var(--red)";
  } else if (totalAlerts > 0) {
    badge.textContent = `${totalAlerts} ALERTS`;
    badge.style.color = "var(--amber)";
  } else {
    badge.textContent = "SYSTEM NOMINAL";
    badge.style.color = "var(--green)";
  }
}

function getAgentAlerts(role) {
  if (role === "hq") return state.alerts;
  if (role === "bm") return state.alerts.filter(a => a.rule === "UCA-2" || a.rule === "UCA-4");
  if (role === "pm") return state.alerts.filter(a => a.rule === "UCA-6" || a.rule === "UCA-2");
  if (role === "const") return state.alerts.filter(a => a.rule === "UCA-4");
  if (role === "proc") return state.alerts.filter(a => a.rule === "UCA-4");
  return [];
}

function renderScenarioPreview() {
  const steps = [
    { t: 1,   text: "M6.5 地震検知 — 緊急モード確認", uca: false },
    { t: 3,   text: "BMトリアージキュー生成 (8棟影響)", uca: false },
    { t: 10,  text: "B-03 被害報告受領 (Lv2)", uca: false },
    { t: 60,  text: "B-07 フィードバック期限切れ", uca: true, rule: "UCA-2" },
    { t: 62,  text: "建設チームが調査依頼を受諾", uca: false },
    { t: 75,  text: "緊急資材発注 → 調達フリーズと競合", uca: true, rule: "UCA-4" },
    { t: 95,  text: "テナント状態と現地報告が矛盾", uca: true, rule: "UCA-6" },
    { t: 120, text: "解除宣言 — 全インシデントクローズ", uca: false },
  ];
  document.getElementById("scenarioPreview").innerHTML = steps.map(s => `
    <div class="scenario-step">
      <span class="ss-time">T+${fmtTime(s.t)}</span>
      <span class="ss-text">${s.text}${s.uca ? `<span class="uca-tag uca">${s.rule}</span>` : ""}</span>
    </div>
  `).join("");
}

function render() {
  renderOverview();
  renderLoops();
  renderAlerts();
  renderArbitration();
  renderLog();
  renderHQBadge();
  renderStats();
  renderEmergencyBanner();
  renderControllerBanner();
  renderSTPALegend();
  renderTriage();
  renderBMStats();
  renderBMAlerts();
  renderBMForm();
  renderTenants();
  renderPMBanner();
  renderPMStats();
  renderGuidanceLog();
  renderPMAlerts();
  renderSites();
  renderInbox();
  renderOrderForm();
  renderFreeze();
  renderExemptionOrders();
  renderProcAlerts();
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
    // gradually increase tenant confirmations in emergency mode
    if (state.mode === "EMERGENCY" && Math.random() < 0.02) {
      const unconfirmed = state.tenants.filter(t => t.confirmed < t.totalTenants);
      if (unconfirmed.length > 0) {
        const t = unconfirmed[Math.floor(Math.random() * unconfirmed.length)];
        t.confirmed++;
        t.unknown = t.totalTenants - t.confirmed;
        t.safetyPct = Math.round((t.confirmed / t.totalTenants) * 100);
      }
    }
    // lightweight re-render of time-dependent elements (countdowns, stats)
    renderTriage();
    renderBMStats();
    renderLoops();
    renderHQBadge();
    renderTenants();
    renderPMStats();
    renderOverview();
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
  switchRole(tab.dataset.role);
});

function switchRole(role) {
  state.currentRole = role;
  document.querySelectorAll(".role-tab").forEach(t =>
    t.classList.toggle("active", t.dataset.role === role));
  document.querySelectorAll(".screen").forEach(s =>
    s.classList.toggle("active", s.id === "screen-" + role));
}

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

/* ================================================================
   BM FORM CONTROLS
   ================================================================ */
document.getElementById("formBuilding").addEventListener("change", e => {
  state.bmFormBuilding = e.target.value;
});

document.getElementById("damagePicker").addEventListener("click", e => {
  const btn = e.target.closest(".damage-btn");
  if (!btn) return;
  state.bmFormDamage = parseInt(btn.dataset.dmg, 10);
  renderBMForm();
});

document.getElementById("submitReportBtn").addEventListener("click", submitFieldReport);

/* ================================================================
   PM CONTROLS
   ================================================================ */
document.getElementById("pmReissueBtn").addEventListener("click", pmReissueGuidance);

/* ================================================================
   CONSTRUCTION CONTROLS
   ================================================================ */
document.getElementById("submitOrderBtn").addEventListener("click", submitOrder);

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
  // reset buildings
  state.buildings = generateBuildings();
  state.fieldReports = [];
  state.bmFormBuilding = "B-01";
  state.bmFormDamage = 2;
  state.tenants = generateTenants();
  state.pmLastInstruction = null;
  state.pmMismatch = null;
  state.constSites = generateConstSites();
  state.constInbox = [];
  state.constOrderBlocked = false;
  state.freezeActive = false;
  state.freezeExemptions = [];
  state.exemptionOrders = [];
  VENDOR_ZONES.forEach(z => z.frozen = false);
  setMode("NORMAL");
  // reset UI visibility
  document.getElementById("emgBanner").classList.remove("show");
  document.getElementById("standdownBtn").classList.remove("show", "pulse");
  document.getElementById("standdownModal").classList.remove("show");
  document.getElementById("afterActionBtn").classList.remove("show");
  document.getElementById("afterActionPanel").classList.remove("show");
  document.getElementById("pmMismatchBanner").classList.remove("show");
  document.getElementById("orderBlocked").classList.remove("show");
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
renderScenarioPreview();
render();
requestAnimationFrame(simTick);
</script>
</body>
</html>
