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
  .screen { display: none; flex: 1; overflow: auto; padding: 18px; }
  .screen.active { display: block; }

  /* ===== Screen Header ===== */
  .screen-head {
    display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px;
    border-bottom: 1px solid var(--border); padding-bottom: 12px;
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
    grid-template-columns: 1fr 340px;
    grid-template-rows: auto auto 1fr;
    gap: 16px;
    height: 100%;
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

  /* ===== Loop Matrix ===== */
  .matrix-card { grid-column: 1; grid-row: 1 / span 2; }
  table.matrix { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.matrix th {
    text-align: left; padding: 8px 12px; font-size: 10px;
    color: var(--txt-2); font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.5px; border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }
  table.matrix td {
    padding: 9px 12px; border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }
  table.matrix tr:last-child td { border-bottom: none; }
  table.matrix tr:hover td { background: var(--bg-2); }
  .company-tag {
    display: inline-block; padding: 2px 7px; border-radius: 4px;
    font-size: 10px; font-weight: 600;
  }
  .co-bm { color: var(--blue); background: var(--blue-bg); }
  .co-pm { color: #bc8cff; background: rgba(188,140,255,0.12); }
  .co-const { color: var(--amber); background: var(--amber-bg); }
  .co-proc { color: #3fb950; background: var(--green-bg); }

  .status-dot { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
  .status-dot::before { content: ""; width: 9px; height: 9px; border-radius: 50%; }
  .st-ok::before { background: var(--green); box-shadow: 0 0 6px var(--green); }
  .st-overdue { color: var(--red); }
  .st-overdue::before { background: var(--red); box-shadow: 0 0 6px var(--red); animation: blink 1.2s infinite; }
  .st-conflict { color: var(--amber); }
  .st-conflict::before { background: var(--amber); box-shadow: 0 0 6px var(--amber); animation: blink 1.2s infinite; }
  .st-pending { color: var(--txt-1); }
  .st-pending::before { background: var(--txt-2); }

  .lifecycle { display: inline-flex; gap: 2px; }
  .lc-step {
    padding: 2px 6px; font-size: 9px; border-radius: 3px;
    background: var(--bg-3); color: var(--txt-2); font-family: var(--mono);
  }
  .lc-step.done { background: var(--green-bg); color: var(--green); }
  .lc-step.active { background: var(--blue-bg); color: var(--blue); }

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
  .alert-item .rule { font-family: var(--mono); font-size: 10px; font-weight: 700; opacity: 0.8; }
  .alert-item .title { font-weight: 700; font-size: 12px; margin: 2px 0; }
  .alert-item .desc { font-size: 11px; color: var(--txt-1); }

  .empty-hint { color: var(--txt-2); font-size: 12px; padding: 8px 0; font-style: italic; }

  /* ===== Arbitration ===== */
  .arb-card { grid-column: 2; grid-row: 2; }
  .arb-item {
    background: var(--bg-2); border: 1px solid var(--border-lit);
    border-radius: 8px; padding: 12px; margin-bottom: 10px;
  }
  .arb-item:last-child { margin-bottom: 0; }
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

  /* ===== Placeholder screens ===== */
  .placeholder {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    height: 100%; color: var(--txt-2); gap: 8px;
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
      <div class="hq-grid">
        <div class="card matrix-card">
          <div class="card-head">
            フィードバック & 制御アクション
            <span class="jp">Feedback Channels & Control Actions</span>
          </div>
          <table class="matrix">
            <thead>
              <tr>
                <th>Company</th>
                <th>Loop / Channel</th>
                <th>Control Action</th>
                <th>Lifecycle</th>
                <th>Feedback</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="matrixBody"></tbody>
          </table>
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
};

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
  setMode("EMERGENCY");
  log("evt", "M6.5 地震を検知 — 震度5強");
  log("evt", "危機対策本部を起動 — 緊急モードへ移行");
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
  setMode("NORMAL");
  resolveAllArbitrations();
  updateLoop("L4", { status: "ok", lifeIdx: 3 });
  updateLoop("L6", { status: "ok", lifeIdx: 3 });
  updateLoop("L7", { status: "ok", lifeIdx: 3 });
  removeAlertByRule("UCA-4");
  removeAlertByRule("UCA-6");
  log("res", "解除宣言 — 全インシデントクローズ、テナントへ安全通報");
  log("evt", "事後アクションタイムラインを生成");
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
   RENDER — HQ screen
   ================================================================ */
function fmtCountdown(deadline, loopId) {
  if (deadline === null) return "—";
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
  return `<span class="lifecycle">` +
    steps.map((s, i) => {
      let cls = "";
      if (i < loop.lifeIdx) cls = "done";
      else if (i === loop.lifeIdx) cls = "active";
      return `<span class="lc-step ${cls}">${s}</span>`;
    }).join("") +
    `</span>`;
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

function renderMatrix() {
  const tbody = document.getElementById("matrixBody");
  tbody.innerHTML = state.loops.map(loop => {
    const co = state.companies[loop.co];
    return `<tr>
      <td><span class="company-tag ${co.tag}">${co.en}</span></td>
      <td><div>${loop.channel}</div><div style="font-size:10px;color:var(--txt-2)">${loop.en}</div></td>
      <td>${loop.action}</td>
      <td>${fmtLife(loop)}</td>
      <td>${fmtCountdown(loop.deadline, loop.id)}</td>
      <td>${statusLabel(loop)}</td>
    </tr>`;
  }).join("");
}

function renderAlerts() {
  const body = document.getElementById("alertBody");
  document.getElementById("alertCount").textContent = state.alerts.length;
  if (state.alerts.length === 0) {
    body.innerHTML = `<div class="empty-hint">No active alerts — all loops nominal.</div>`;
    return;
  }
  body.innerHTML = state.alerts.map(a => `
    <div class="alert-item ${a.type}">
      <div class="rule">${a.rule}</div>
      <div class="title">${a.title}</div>
      <div class="desc">${a.desc}</div>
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

function render() {
  renderMatrix();
  renderAlerts();
  renderArbitration();
  renderLog();
  renderHQBadge();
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
    render();
    updateTimelineMarkers();
    document.getElementById("simClock").textContent = "T+" + fmtTime(state.simTime);
  }
});

document.getElementById("tlReset").addEventListener("click", resetSim);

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
  setMode("NORMAL");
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
