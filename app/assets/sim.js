// RENKEI simulation engine.
// Deterministic core: everything on screen is a pure function of simulated
// time `t` (minutes) + recorded role actions. That makes the timeline fully
// scrubbable (play / pause / seek / skip) and synced across tabs via
// localStorage, so five role screens can run the same event on five phones.

(function () {
  'use strict';
  const KEY = 'renkei-sim-v2';
  const CFG = window.RENKEI_CONFIG || {};
  const RATE = CFG.simMinutesPerSecond || 1; // sim-minutes per real second
  const DURATION = 120;

  // ---- Scripted beats (minutes after the quake) ----
  const T = {
    QUAKE: 0,
    HAZ_RERUN: 2,
    INTAKE_START: 4,
    OOD: 34,
    B07_DEADLINE: 60,
    ORDER: 68,          // Construction places the emergency shoring order
    MISMATCH: 90,
    END: DURATION,
  };

  const MARKERS = [
    { t: T.QUAKE, ja: 'M6.5 発生' },
    { t: T.HAZ_RERUN, ja: 'ハザード再評価' },
    { t: T.INTAKE_START, ja: 'インテイク開始' },
    { t: T.OOD, ja: '分類外クラスタ' },
    { t: T.B07_DEADLINE, ja: 'UCA-2 発報' },
    { t: T.ORDER, ja: 'UCA-4 競合' },
    { t: T.MISMATCH, ja: 'UCA-5 不整合' },
  ];

  const DEFAULTS = () => ({
    mode: 'normal',      // 'normal' | 'confirm' | 'emergency' | 'standdown'
    tBase: 0,            // sim-minutes at last play/pause/seek boundary
    tAnchor: 0,          // epoch ms of that boundary
    playing: false,
    actions: {},         // { report_B07:{atMin,sev}, accept:{atMin}, exempt:{atMin}, reissue:{atMin} }
  });

  function read() {
    try { return Object.assign(DEFAULTS(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch { return DEFAULTS(); }
  }
  function write(s) { localStorage.setItem(KEY, JSON.stringify(s)); notify(); }

  let listeners = [];
  function notify() { listeners.forEach((fn) => fn(SIM.state())); }
  window.addEventListener('storage', (e) => { if (e.key === KEY) notify(); });

  function nowMin(s) {
    if (s.mode !== 'emergency' && s.mode !== 'standdown') return 0;
    let t = s.tBase + (s.playing ? ((Date.now() - s.tAnchor) / 1000) * RATE : 0);
    return Math.min(DURATION, Math.max(0, t));
  }
  // A recorded action only "exists" at or after its own time (seek-back safe).
  const act = (s, t, key) => (s.actions[key] && s.actions[key].atMin <= t ? s.actions[key] : null);

  // ---- Feedback channels & control actions (the runtime STPA monitor) ----
  function channels(s, t) {
    const rows = [];
    const lc = (i) => i; // lifecycle index 0..3 = issued/ack/exec/verified
    // CA-1 mode switch, owned by HQ
    rows.push({
      id: 'CA-1', kind: 'action', co: 'hq', ja: '緊急体制宣言', en: 'declare emergency ops',
      deadline: 30, done: true, doneAt: 0, life: 3, status: 'ok', uca: 'UCA-1', at: 0,
    });
    // BM first damage reports (the load-bearing feedback channel)
    [['B-01', 10], ['B-02', 22], ['B-03', 16], ['B-07', null]].forEach(([id, autoAt]) => {
      const manual = act(s, t, 'report_' + id);
      const done = manual || (autoAt !== null && t >= autoAt);
      const doneAt = manual ? manual.atMin : autoAt;
      const accepted = act(s, t, 'accept');
      const overdue = id === 'B-07' && !done && t >= T.B07_DEADLINE;
      rows.push({
        id: 'FB-' + id, kind: 'feedback', co: 'bm', ja: `${id} 第一報`, en: 'first damage report',
        deadline: T.B07_DEADLINE, done: !!done, doneAt: done ? doneAt : null,
        life: done ? 3 : overdue ? 1 : 1,
        status: done ? 'ok' : overdue ? (accepted ? 'rerouted' : 'overdue') : 'waiting',
        uca: 'UCA-2',
      });
    });
    rows.push({
      id: 'FB-PM', kind: 'feedback', co: 'pm', ja: 'テナント安否集計', en: 'tenant safety tally',
      deadline: 120, done: false, life: 1, status: t >= 120 ? 'overdue' : 'waiting', uca: 'UCA-3',
    });
    const exempt = act(s, t, 'exempt');
    rows.push({
      id: 'CA-4', kind: 'action', co: 'proc', ja: '湾岸エリア発注凍結', en: 'freeze bay-area POs',
      deadline: null, life: t >= 1 ? 2 : 0,
      status: t >= T.ORDER && !exempt ? 'conflict' : 'ok', uca: 'UCA-4', at: 1,
    });
    if (t >= T.ORDER) {
      rows.push({
        id: 'CA-6', kind: 'action', co: 'const', ja: '緊急支保工 発注', en: 'emergency shoring order',
        deadline: null, life: exempt ? 2 : 0,
        status: exempt ? 'ok' : 'conflict', uca: 'UCA-4', at: T.ORDER,
      });
    }
    const accepted2 = act(s, t, 'accept');
    if (t >= T.B07_DEADLINE && !act(s, t, 'report_B-07')) {
      rows.push({
        id: 'CA-5', kind: 'action', co: 'const', ja: 'B-07 現地確認要請', en: 'site-check request',
        deadline: null, life: accepted2 ? 1 : 0,
        status: accepted2 ? 'ok' : 'waiting', uca: 'UCA-2', at: T.B07_DEADLINE,
      });
    }
    return rows;
  }

  // ---- Active control flaws ----
  function flaws(s, t) {
    const f = [];
    const accepted = act(s, t, 'accept');
    const exempt = act(s, t, 'exempt');
    const reissued = act(s, t, 'reissue');
    if (t >= T.B07_DEADLINE && !act(s, t, 'report_B-07')) {
      f.push({
        id: 'UCA-2', kind: 'missing-feedback', resolved: !!accepted,
        ja: 'フィードバック欠落 — B-07 第一報 期限超過',
        en: 'Missing feedback — B-07 first report overdue',
        diag: accepted
          ? '建設会社が現地確認を受諾。壊れた回路を再ルートし、エスカレーションはクローズ。'
          : 'BM社の B-07（木場リバーサイド別館）第一報が BCP 期限 60分 を超過。点検員過負荷の可能性。BCP §3.2 に基づき建設会社 構造チームへ現地確認を自動要請しました。',
        diagEn: accepted
          ? 'Construction accepted the site check. The broken loop was rerouted and the escalation is closed.'
          : "BM Co.'s first damage report for B-07 (Kiba Riverside Annex) exceeded the 60-min BCP deadline. Likely inspector overload. Per BCP §3.2, a site-check request was auto-issued to Construction's structural team.",
        action: { role: 'construction', key: 'accept', label: '現地確認を受諾 ACCEPT', done: !!accepted },
      });
    }
    if (t >= T.ORDER) {
      f.push({
        id: 'UCA-4', kind: 'conflict', resolved: !!exempt,
        ja: '制御動作の競合 — 緊急発注 × 発注凍結',
        en: 'Conflicting control actions — emergency order × PO freeze',
        diag: exempt
          ? '本社裁定: BCP §4 の凍結除外を承認。発注は監査ログ付きで実行済み。'
          : '建設会社が緊急用仮設支保工を発注 — 調達物流社の湾岸凍結対象ベンダーに該当。BCP §4 は人命関連資材を凍結除外と規定。本社の裁定が必要です。',
        diagEn: exempt
          ? 'HQ arbitration: freeze exemption approved per BCP §4. Order executed with a full audit trail.'
          : "Construction ordered emergency shoring — the vendor falls under Procurement's bay-area freeze. BCP §4 exempts life-safety materials from freezes. HQ arbitration required.",
        action: { role: 'hq', key: 'exempt', label: '除外を承認 APPROVE', done: !!exempt },
      });
    }
    if (t >= T.MISMATCH) {
      f.push({
        id: 'UCA-5', kind: 'mismatch', resolved: !!reissued,
        ja: 'プロセスモデル不整合 — B-07 状態の食い違い',
        en: 'Process-model mismatch — B-07 state divergence',
        diag: reissued
          ? 'PM社が最新状態でテナント指示を再発出（B-07: 低層階から退避）。プロセスモデル整合を確認。'
          : 'PM社の直近テナント指示「館内待機」は B-07 =「異常なし」前提で発出。その後のテナント報告 2件（外装損傷 HIGH・浸水）と矛盾しています。指示の再発出を推奨。',
        diagEn: reissued
          ? 'PM re-issued tenant guidance on current state (B-07: evacuate lower floors). Process models reconciled.'
          : "PM's last tenant instruction (\"shelter in place\") assumed B-07 = no damage. Two tenant reports since (facade damage HIGH, water ingress) contradict that assumption. Recommend re-issuing guidance.",
        action: { role: 'pm', key: 'reissue', label: '指示を再発出 REISSUE', done: !!reissued },
      });
    }
    return f;
  }

  // ---- Event log (fully derived — seek-safe) ----
  function buildLog(s, t) {
    const L = [];
    const add = (min, kind, ja, en) => { if (t >= min) L.push({ min, kind, ja, en }); };
    add(0, 'action', '本社本部長が緊急体制を宣言 (CA-1 · 所有者: 本社)', 'HQ commander declared emergency ops (CA-1 · owner: HQ)');
    add(T.QUAKE, 'alarm', 'M6.5 地震発生 — 震源: 東京湾北部 深さ31km 最大震度6弱', 'M6.5 earthquake — epicenter N. Tokyo Bay, depth 31km, max intensity 6-');
    add(T.HAZ_RERUN, 'agent', 'ハザード分析エージェント再評価 — 震度6弱域内の資産を赤へ更新', 'Hazard Analyst re-ran — assets inside the intensity zone flipped to red');
    add(T.INTAKE_START, 'agent', '非構造化インテイク開始 — 現地/テナント報告を構造化中', 'Unstructured intake started — structuring field/tenant reports');
    add(10, 'ok', 'BM社: B-01 第一報 受領 (設備停止・軽微)', 'BM: B-01 first report received (equipment outage, minor)');
    add(16, 'ok', 'BM社: B-03 第一報 受領 (B1浸水・重大)', 'BM: B-03 first report received (B1 water ingress, severe)');
    add(22, 'ok', 'BM社: B-02 第一報 受領 (内装落下・中程度)', 'BM: B-02 first report received (ceiling fall, moderate)');
    add(T.OOD, 'ood', '分類外クラスタ検出 — 「ガス臭」報告2件・仮説生成 (semantic OOD)', 'Out-of-taxonomy cluster — 2 gas-odor reports, hypothesis generated (semantic OOD)');
    add(T.B07_DEADLINE, 'uca', 'UCA-2 発報: B-07 第一報 期限超過 → 建設会社へ現地確認を自動要請', 'UCA-2 fired: B-07 report overdue → site check auto-requested from Construction');
    add(T.ORDER, 'uca', 'UCA-4 発報: 建設会社 緊急発注 × 調達凍結の競合を検出', 'UCA-4 fired: Construction emergency order conflicts with Procurement freeze');
    add(T.MISMATCH, 'uca', 'UCA-5 発報: B-07 プロセスモデル不整合 (PM指示 vs テナント報告)', 'UCA-5 fired: B-07 process-model mismatch (PM guidance vs tenant reports)');
    Object.entries(s.actions).forEach(([key, a]) => {
      if (a.atMin > t) return;
      if (key.startsWith('report_')) L.push({ min: a.atMin, kind: 'ok', ja: `BM社: ${key.slice(7)} 第一報 受領 (${a.sev}) — 回路クローズ`, en: `BM: ${key.slice(7)} first report received (${a.sev}) — loop closed` });
      if (key === 'accept') L.push({ min: a.atMin, kind: 'ok', ja: '建設会社: B-07 現地確認を受諾 — UCA-2 再ルート完了', en: 'Construction accepted B-07 site check — UCA-2 rerouted' });
      if (key === 'exempt') L.push({ min: a.atMin, kind: 'ok', ja: '本社: 凍結除外を承認 (BCP §4) — UCA-4 裁定・監査ログ記録', en: 'HQ approved freeze exemption (BCP §4) — UCA-4 arbitrated, audit logged' });
      if (key === 'reissue') L.push({ min: a.atMin, kind: 'ok', ja: 'PM社: B-07 テナント指示を再発出 — UCA-5 整合', en: 'PM re-issued B-07 tenant guidance — UCA-5 reconciled' });
    });
    return L.sort((a, b) => b.min - a.min);
  }

  // ---- Public API ----
  const SIM = {
    T, DURATION, MARKERS,
    state() {
      const s = read();
      const t = nowMin(s);
      const em = s.mode === 'emergency' || s.mode === 'standdown';
      return {
        mode: s.mode, t: Math.floor(t), tf: t, playing: s.playing && s.mode === 'emergency',
        channels: em ? channels(s, t) : [],
        flaws: em ? flaws(s, t) : [],
        log: em ? buildLog(s, t) : [],
        intake: em ? (window.RENKEI_DATA?.INTAKE || []).filter((i) => t >= i.at) : [],
        oodReady: em && t >= T.OOD,
        actions: s.actions,
        allResolved: ['accept', 'exempt', 'reissue'].every((k) => act(s, t, k)),
        actionAt: (key) => { const a = act(s, t, key); return a ? a.atMin : null; },
      };
    },
    onChange(fn) { listeners.push(fn); },

    // Mode flow: trigger → HQ confirms (the mode switch is an owned control action).
    requestEmergency() { const s = read(); s.mode = 'confirm'; write(s); },
    cancelConfirm() { const s = read(); s.mode = 'normal'; write(s); },
    confirmEmergency() {
      const s = DEFAULTS();
      s.mode = 'emergency'; s.playing = true; s.tBase = 0; s.tAnchor = Date.now();
      write(s);
    },
    reset() { localStorage.removeItem(KEY); notify(); },
    standDown() { const s = read(); s.tBase = nowMin(s); s.playing = false; s.mode = 'standdown'; write(s); },

    // Timeline control (presenter's remote).
    toggle() {
      const s = read(); if (s.mode !== 'emergency') return;
      s.tBase = nowMin(s); s.tAnchor = Date.now(); s.playing = !s.playing; write(s);
    },
    seek(min) {
      const s = read(); if (s.mode !== 'emergency' && s.mode !== 'standdown') return;
      s.tBase = Math.min(DURATION, Math.max(0, min)); s.tAnchor = Date.now(); write(s);
    },
    next() {
      const s = read(); const t = nowMin(s);
      const nxt = MARKERS.map((m) => m.t).find((mt) => mt > t + 0.01);
      if (nxt !== undefined) { s.tBase = nxt; s.tAnchor = Date.now(); write(s); }
    },

    // Role actions — each closes a control loop.
    submitReport(id, sev) {
      const s = read(); const key = 'report_' + id;
      if (s.actions[key]) return;
      s.actions[key] = { atMin: nowMin(s), sev }; write(s);
    },
    acceptSiteCheck() { const s = read(); if (!s.actions.accept) { s.actions.accept = { atMin: nowMin(s) }; write(s); } },
    setFlag(key) { const s = read(); const k = 'flag_' + key; if (!s.actions[k]) { s.actions[k] = { atMin: nowMin(s) }; write(s); } },
    approveExemption() { const s = read(); if (!s.actions.exempt) { s.actions.exempt = { atMin: nowMin(s) }; write(s); } },
    reissueGuidance() { const s = read(); if (!s.actions.reissue) { s.actions.reissue = { atMin: nowMin(s) }; write(s); } },
  };

  window.RENKEI_SIM = SIM;

  // Deep-link bootstrap: ?sim=emergency&t=75 jumps any fresh browser into a
  // paused moment of the scenario (presenter recovery + headless testing).
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('sim') === 'emergency') {
      const s = DEFAULTS();
      s.mode = 'emergency'; s.playing = q.get('play') === '1';
      s.tBase = Math.min(DURATION, Math.max(0, parseFloat(q.get('t') || '0')));
      s.tAnchor = Date.now();
      localStorage.setItem(KEY, JSON.stringify(s));
    }
    if (q.get('sim') === 'reset') localStorage.removeItem(KEY);
  } catch (e) { /* no-op */ }

  setInterval(() => { const s = read(); if (s.mode === 'emergency' && s.playing) notify(); }, 1000);
})();
