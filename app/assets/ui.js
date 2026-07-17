// RENKEI shared UI: shell (topbar / role nav / scrubber / chat / confirm),
// language toggle (JA/EN), component renderers, and the agent chat engine.
// Each page sets <body data-role="..."> and defines window.renderPage(st, UI).

(function () {
  'use strict';
  const D = window.RENKEI_DATA;
  const SIM = window.RENKEI_SIM;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- language ----------
  const LKEY = 'renkei-lang';
  let lang = localStorage.getItem(LKEY) || (new URLSearchParams(location.search).get('lang') || 'ja');
  if (!['ja', 'en'].includes(lang)) lang = 'ja';
  localStorage.setItem(LKEY, lang);
  document.documentElement.lang = lang;
  const L = (ja, en) => (lang === 'en' && en ? en : ja);
  window.addEventListener('storage', (e) => {
    if (e.key === LKEY && e.newValue && e.newValue !== lang) { lang = e.newValue; document.documentElement.lang = lang; rerender(); }
  });
  function setLang(v) {
    lang = v; localStorage.setItem(LKEY, v); document.documentElement.lang = v;
    $('#langToggle').textContent = lang === 'ja' ? 'EN' : '日本語';
    renderSuggestions();
    $('#cinput').placeholder = L('例: 浸水リスクが高くて稼働率が低い物件は？', 'e.g. Which assets are flood-exposed and underperforming?');
    rerender();
  }

  const ROLES = [
    { id: 'index', href: 'index.html', ja: '全体', en: 'Overview', enFull: 'Overview' },
    { id: 'hq', href: 'hq.html', ja: '本社', en: 'HQ', enFull: 'HQ Command' },
    { id: 'bm', href: 'bm.html', ja: 'BM', en: 'BM', enFull: 'BM Dispatch' },
    { id: 'pm', href: 'pm.html', ja: 'PM', en: 'PM', enFull: 'PM Tenants' },
    { id: 'construction', href: 'construction.html', ja: '建設', en: 'CONST', enFull: 'Construction' },
    { id: 'procurement', href: 'procurement.html', ja: '調達', en: 'PROC', enFull: 'Procurement' },
  ];
  const role = document.body.dataset.role || 'index';

  // ---------- building status helpers ----------
  function verdictsFor(b, st) {
    const em = st.mode === 'emergency' || st.mode === 'standdown';
    const hazActive = em && st.t >= SIM.T.HAZ_RERUN;
    return D.verdicts(b, hazActive, hazActive && D.inHazard(b));
  }
  function statusOf(b, st) { return D.worst(verdictsFor(b, st)); }
  function disagreement(vs) {
    const ss = Object.values(vs).map(([s]) => D.STATUS_RANK[s]);
    return Math.max(...ss) - Math.min(...ss) >= 2;
  }

  // ---------- tiny renderers ----------
  const CLS = { green: 'g', yellow: 'y', red: 'r' };
  function astrip(vs, split) {
    return `<span class="astrip" role="img" aria-label="agent verdicts">` +
      D.AGENTS.map((a) => {
        const [s, ja, en] = vs[a.key];
        return `<span class="a ${CLS[s]}${split && s === 'red' ? ' split' : ''}" title="${L(a.ja, a.label)}: ${esc(L(ja, en))}">${a.initial}</span>`;
      }).join('') + `</span>`;
  }
  function spark(vals) {
    const min = Math.min(...vals), max = Math.max(...vals);
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 44},${12 - ((v - min) / (max - min || 1)) * 10}`).join(' ');
    const dir = vals[vals.length - 1] > vals[0] ? 'up' : vals[vals.length - 1] < vals[0] - 0.5 ? 'down' : '';
    return `<svg class="spark ${dir}" width="46" height="14" viewBox="0 0 46 14"><polyline points="${pts}"/></svg>`;
  }
  function ring(remaining, total) {
    const C = 2 * Math.PI * 16;
    const frac = Math.max(0, remaining) / total;
    const cls = remaining <= 0 || frac < 0.25 ? 'crit' : frac < 0.5 ? 'warn' : '';
    const label = remaining <= 0 ? L('超過', 'OVER') : Math.ceil(remaining) + "'";
    return `<span class="ring ${cls}"><svg viewBox="0 0 40 40">
      <circle class="track" cx="20" cy="20" r="16"/>
      <circle class="arc" cx="20" cy="20" r="16" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}"/>
    </svg><span class="t">${label}</span></span>`;
  }
  const fmtT = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

  // ---------- shell ----------
  function shell() {
    const nav = ROLES.map((r) => `
      <a href="${r.href}" ${r.id === role ? 'aria-current="page"' : ''} data-nav="${r.id}">
        <span class="k" data-nav-k></span><span class="e" data-nav-e></span>
      </a>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `
      <header class="topbar">
        <a class="brand" href="index.html">
          <span class="kanji">連携</span><span class="latin">Renkei</span>
          <span class="tag" id="brandTag"></span>
        </a>
        <span class="simclock" id="clock"></span>
        <button class="lang-btn" id="langToggle" aria-label="switch language">${lang === 'ja' ? 'EN' : '日本語'}</button>
        <span class="mode-flag" id="modeflag"><span class="pip"></span><span id="modetext"></span></span>
      </header>
      <nav class="rolenav" aria-label="role screens">${nav}</nav>`);

    document.body.insertAdjacentHTML('beforeend', `
      <div class="scrub" id="scrub" hidden>
        <button class="tbtn" id="sPlay" aria-label="play/pause">⏸</button>
        <button class="tbtn" id="sNext" aria-label="next event">⏭</button>
        <div class="track" id="sTrack"><div class="fill" id="sFill"></div>
          ${SIM.MARKERS.map((m) => `<div class="mark" data-t="${m.t}" style="left:${(m.t / SIM.DURATION) * 100}%" title="${m.ja}"></div>`).join('')}
          <div class="thumb" id="sThumb"></div>
        </div>
        <span class="tt" id="sTime"></span>
        <button class="tbtn" id="sReset" aria-label="reset">↺</button>
      </div>
      <button class="chat-fab" id="chatFab" aria-label="agent chat"></button>
      <div class="chat-scrim" id="chatScrim"></div>
      <aside class="chat" id="chat" aria-label="agent chat">
        <div class="chd"><span class="t">Ask Agents</span><span class="ja" id="chatSub"></span>
          <button class="x" id="chatX" aria-label="close">✕</button></div>
        <div class="clog" id="clog"></div>
        <div class="sugg" id="csugg"></div>
        <form class="cin" id="cform">
          <input id="cinput" type="text" autocomplete="off">
          <button class="btn primary" type="submit" id="csend"></button>
        </form>
      </aside>`);

    $('#langToggle').addEventListener('click', () => setLang(lang === 'ja' ? 'en' : 'ja'));
    $('#sPlay').addEventListener('click', () => SIM.toggle());
    $('#sNext').addEventListener('click', () => SIM.next());
    $('#sReset').addEventListener('click', () => {
      if (confirm(L('シミュレーションをリセットして平時に戻しますか？', 'Reset the simulation and return to normal mode?'))) SIM.reset();
    });
    $('#sTrack').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      SIM.seek(((e.clientX - r.left) / r.width) * SIM.DURATION);
    });

    const chat = $('#chat'), scrim = $('#chatScrim');
    const openChat = (v) => { chat.classList.toggle('open', v); scrim.classList.toggle('open', v); if (v) $('#cinput').focus(); };
    $('#chatFab').addEventListener('click', () => openChat(true));
    $('#chatX').addEventListener('click', () => openChat(false));
    scrim.addEventListener('click', () => openChat(false));
    $('#cform').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('#cinput').value.trim();
      if (q) { ask(q); $('#cinput').value = ''; }
    });
    chatGreeting();
    renderSuggestions();
  }

  function chatGreeting() {
    $('#clog').innerHTML = `<div class="cmsg agent"><div class="who">RENKEI 連携</div>
      <div class="b">${L(
        '5つの役割エージェント（投資PM・リスク・契約・ハザード・運営）が台帳を監視中。自然言語で質問できます。<br>※ 回答は分析コメンタリ — 警報経路は決定論的コアが担います。',
        'Five role agents (Portfolio, Risk, Contract, Hazard, Operations) watch the ledger. Ask in natural language.<br>Note: answers are analyst commentary — the alert path stays deterministic.')}</div></div>`;
  }

  // ---------- chat engine (deterministic local analyst; askAI seam) ----------
  const SUGGESTIONS = [
    ['浸水リスクが高くて稼働率が低い物件は？', 'Flood-exposed AND underperforming assets?'],
    ['なぜ B-07 は赤ですか？', 'Why is B-07 red?'],
    ['90日以内に契約更新が必要な物件は？', 'Renewals due within 90 days?'],
    ['エージェントの評価が割れている物件は？', 'Where do the agents disagree?'],
    ['今なにが一番危ない？', "What's most at risk right now?"],
  ];
  function renderSuggestions() {
    $('#csugg').innerHTML = SUGGESTIONS.map(([ja, en]) => `<button type="button">${L(ja, en)}</button>`).join('');
    $('#csugg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
    $('#chatSub').textContent = L('エージェント分析 · analyst commentary', 'analyst commentary · エージェント分析');
    $('#csend').textContent = L('送信', 'Send');
    $('#cinput').placeholder = L('例: 浸水リスクが高くて稼働率が低い物件は？', 'e.g. Which assets are flood-exposed and underperforming?');
    $('#chatFab').textContent = L('相談', 'ASK');
  }

  function chatPush(html, user) {
    const el = document.createElement('div');
    el.className = 'cmsg ' + (user ? 'user' : 'agent');
    el.innerHTML = html;
    $('#clog').appendChild(el);
    $('#clog').scrollTop = $('#clog').scrollHeight;
  }
  function hits(list, st) {
    if (!list.length) return '';
    return `<div class="hits">` + list.map((b) =>
      `<button class="hit ${CLS[statusOf(b, st)]}" data-b="${b.id}">${b.id} ${esc(lang === 'en' ? b.name : b.ja)}</button>`).join('') + `</div>`;
  }

  // askAI(q): deterministic intent → answer. Swap this seam for a live LLM later.
  function askAI(q, st) {
    const em = st.mode === 'emergency' || st.mode === 'standdown';
    const ql = q.toLowerCase();
    const has = (...ws) => ws.some((w) => ql.includes(w.toLowerCase()));
    const B = D.buildings;

    if (has('b-07', 'b07', '木場', 'kiba')) {
      const b = B.find((x) => x.id === 'B-07');
      const vs = verdictsFor(b, st);
      return { who: L('リスク評価 × 運営 (合議)', 'Risk × Operations (joint)'), hits: [b],
        text: L(`<b>B-07 木場リバーサイド別館</b>が赤の理由:`, `Why <b>B-07 Kiba Riverside Annex</b> is red:`) + '<br>' +
          D.AGENTS.map((a) => `・${L(a.ja, a.label)}: ${esc(L(vs[a.key][1], vs[a.key][2]))} <b>[${vs[a.key][0]}]</b>`).join('<br>') +
          L(`<br>低地(標高${b.elev}m)×液状化高×稼働率${b.occupancy}%の複合。売却または防水改修の検討対象です。`,
            `<br>Compound: low ground (${b.elev}m) × high liquefaction × ${b.occupancy}% occupancy. Candidate for divestment or flood retrofit.`) };
    }
    if (has('浸水', 'flood') && has('稼働', '低', 'underperform', 'perform')) {
      const list = B.filter((b) => b.flood >= 3 && (b.occupancy < 90 || b.noiYield < 3.4));
      return { who: L('リスク評価 × 投資PM (クロススライス)', 'Risk × Portfolio (cross-slice)'), hits: list,
        text: L(`想定浸水 3m 以上 かつ 収益低迷の物件は <b>${list.length}件</b>。ハザード曝露と収益悪化が重なる資産は優先対策(防水改修・賃料見直し・売却検討)の候補です。`,
          `<b>${list.length} assets</b> combine design flood depth ≥ 3m with weak returns. Where hazard exposure and revenue decline overlap, prioritize retrofit, rent review, or divestment.`) };
    }
    if (has('更新', 'renew', '契約', 'contract')) {
      const list = B.filter((b) => b.contract.renewalDays <= 90).sort((a, b2) => a.contract.renewalDays - b2.contract.renewalDays);
      return { who: L('契約・法務エージェント', 'Contract/Compliance agent'), hits: list,
        text: L(`90日以内に管理委託契約の更新期限を迎えるのは <b>${list.length}件</b>。最短は ${list[0] ? list[0].id + ' (' + list[0].contract.renewalDays + '日)' : '—'}。未締結のまま30日を切ると赤判定になります。`,
          `<b>${list.length} contracts</b> reach renewal within 90 days. Soonest: ${list[0] ? list[0].id + ' (' + list[0].contract.renewalDays + 'd)' : '—'}. Unsigned under 30 days flips to red.`) };
    }
    if (has('割れ', '不一致', 'disagree', '意見')) {
      const list = B.filter((b) => disagreement(verdictsFor(b, st)));
      return { who: L('オーケストレーター', 'Orchestrator'), hits: list,
        text: L(`エージェント間で判定が大きく割れている物件は <b>${list.length}件</b>。緑と赤が同居する資産は、どの前提が食い違っているかの確認対象です（STPAのプロセスモデル不整合のアナリスト版）。`,
          `<b>${list.length} assets</b> show a sharp split between agents. Green and red on the same asset means the agents hold different assumptions — the analyst-level version of an STPA process-model mismatch.`) };
    }
    if (has('危ない', '危険', 'リスク', 'worst', '一番', 'risk')) {
      const list = B.map((b) => ({ b, s: statusOf(b, st) })).filter((x) => x.s === 'red').map((x) => x.b);
      return { who: L('リスク評価エージェント', 'Risk Assessor'), hits: list.slice(0, 8),
        text: em
          ? L(`現在 <b>赤 ${list.length}件</b>。震度6弱域内の湾岸資産が中心です。第一報が未着の B-07 が最優先 — 制御回路も UCA-2 で破損中です。`,
              `<b>${list.length} red assets</b>, concentrated on the bay side inside the intensity zone. B-07 leads: its first report is missing and its control loop is broken (UCA-2).`)
          : L(`平時ベースで赤は <b>${list.length}件</b>。契約・支払・収益トレンド起因が主です。ハザード起因の赤は現在ありません。`,
              `<b>${list.length} red assets</b> in steady state, driven by contract, payment, and yield trends. No hazard-driven reds right now.`) };
    }
    if (has('ガス', 'ood', '分類外', 'gas')) {
      return { who: L('意味的OOD検知', 'Semantic OOD detector'), hits: [],
        text: st.oodReady
          ? L(`既存分類に一致しない報告 <b>2件</b> がクラスタ化 — 共通テーマ「${D.OOD_HYPOTHESIS.theme}」。${esc(D.OOD_HYPOTHESIS.text)}`,
              `<b>2 reports</b> fit no known category — common theme: ${D.OOD_HYPOTHESIS.themeEn}. ${esc(D.OOD_HYPOTHESIS.textEn)}`)
          : L('現在、分類外クラスタは検出されていません。すべての報告は既存インシデント分類に収まっています。',
              'No out-of-taxonomy clusters detected. All reports fit existing incident types.') };
    }
    const reds = B.filter((b) => statusOf(b, st) === 'red');
    const yellows = B.filter((b) => statusOf(b, st) === 'yellow');
    return { who: L('オーケストレーター', 'Orchestrator'), hits: reds.slice(0, 6),
      text: L(`ポートフォリオ30棟: <b>赤${reds.length} / 黄${yellows.length} / 緑${30 - reds.length - yellows.length}</b>。`,
        `Portfolio of 30: <b>${reds.length} red / ${yellows.length} yellow / ${30 - reds.length - yellows.length} green</b>. `) +
        (em ? L(` 緊急モード進行中 (T+${fmtT(st.t)})。未解決の制御欠陥は ${st.flaws.filter((f) => !f.resolved).length}件です。`,
                `Emergency in progress (T+${fmtT(st.t)}). ${st.flaws.filter((f) => !f.resolved).length} control flaws unresolved.`)
            : L(' 詳しくは「なぜ◯◯は赤？」「更新期限は？」のように聞いてください。',
                ' Try "why is X red?" or "which renewals are due?"')) };
  }

  function ask(q) {
    const st = SIM.state();
    chatPush(`<div class="b">${esc(q)}</div>`, true);
    const a = askAI(q, st);
    setTimeout(() => {
      chatPush(`<div class="who">${a.who}</div><div class="b">${a.text}</div>${hits(a.hits || [], st)}`);
      document.querySelectorAll('.cmsg .hit').forEach((h) => {
        h.onclick = () => { location.href = 'index.html#' + h.dataset.b; };
      });
    }, 280);
  }

  // ---------- shared big components ----------
  function ticker(items) {
    return `<div class="ticker">` + items.map((i) =>
      `<a class="tick ${i.cls || ''}" href="${i.href || '#'}"><span class="v num">${i.v}</span><span class="k">${i.k}</span></a>`).join('') + `</div>`;
  }

  const STAT_LABEL = () => ({
    ok: 'OK', waiting: L('待機', 'WAITING'), overdue: L('期限超過', 'OVERDUE'),
    conflict: L('競合', 'CONFLICT'), rerouted: L('再ルート', 'REROUTED'),
  });

  function loopRows(st, filterCo) {
    const rows = st.channels.filter((c) => !filterCo || c.co === filterCo || c.uca === 'UCA-4');
    if (!rows.length) return `<p class="hint">${L('監視対象の制御回路はありません。', 'No control loops under watch.')}</p>`;
    const CO = { hq: L('本社', 'HQ'), bm: 'BM', pm: 'PM', const: L('建設', 'CONST'), proc: L('調達', 'PROC') };
    const SL = STAT_LABEL();
    return `<div class="loops">` + rows.map((c) => {
      const life = ['ISSUED', 'ACK', 'EXEC', 'VERIFIED'];
      const remaining = c.deadline !== null && !c.done ? c.deadline - st.tf : null;
      return `<div class="loop is-${c.status}">
        <span class="co">${CO[c.co] || c.co}</span>
        <span class="what"><span class="ja">${lang === 'en' ? c.en : c.ja}</span> <span class="en">${lang === 'en' ? c.ja : c.en} · ${c.uca}</span></span>
        <span class="right">
          ${remaining !== null ? ring(remaining, c.deadline) : ''}
          <span class="loopstat ${c.status}">${SL[c.status] || c.status}</span>
        </span>
        <span class="lifecycle">${life.map((l, i) =>
          `<span class="lc ${i < c.life ? 'done' : i === c.life ? 'now' : ''}">${l}</span>`).join('')}</span>
      </div>`;
    }).join('') + `</div>`;
  }

  function flawCards(st, actionRole) {
    if (!st.flaws.length) return `<p class="hint">${L('検出された制御欠陥はありません — 全回路健全。', 'No control flaws detected — all loops nominal.')}</p>`;
    return `<div class="flaws">` + st.flaws.map((f) => {
      const mine = f.action && f.action.role === actionRole;
      const waitWho = { hq: L('本社', 'HQ'), construction: L('建設', 'Construction'), pm: 'PM' };
      const btn = f.action ? (f.action.done
        ? `<button class="btn done">✓ ${L('完了', 'Done')}</button>`
        : mine
          ? `<button class="btn primary" data-flawact="${f.action.key}">${f.action.label}</button>`
          : `<button class="btn ghost" disabled>${L('待機', 'Waiting')}: ${waitWho[f.action.role]}</button>`) : '';
      return `<article class="flaw ${f.resolved ? 'resolved' : ''}">
        <div class="top"><span class="uca">${f.id}</span><span class="ttl">${L(f.ja, f.en)}</span></div>
        <p class="diag">${L(f.diag, f.diagEn)}</p>
        <div class="act">${btn}</div>
      </article>`;
    }).join('') + `</div>`;
  }
  function wireFlawActions(root) {
    (root || document).querySelectorAll('[data-flawact]').forEach((b) => {
      b.addEventListener('click', () => {
        ({ accept: SIM.acceptSiteCheck, exempt: SIM.approveExemption, reissue: SIM.reissueGuidance })[b.dataset.flawact]();
      });
    });
  }

  function intakeFeed(st, limit) {
    const items = st.intake.slice(-1 * (limit || 6)).reverse();
    if (!items.length) return `<p class="hint">${L('緊急モードで、現地・テナントからの生報告がここに流れます。', 'In emergency mode, raw field and tenant reports stream here.')}</p>`;
    let html = `<div class="intake">` + items.map((m) => `
      <div class="msg">
        <span class="src">${m.src} · T+${fmtT(m.at)}</span>
        <div class="raw">${esc(m.raw)}</div>
        <div class="rec ${m.rec.ood ? 'ood' : ''}">
          <span class="f">${L('対象', 'ASSET')}</span><span class="v">${m.rec.b}</span>
          <span class="f">${L('種別', 'TYPE')}</span><span class="v">${L(m.rec.type, m.rec.typeEn)}</span>
          <span class="f">${L('深刻度', 'SEV')}</span><span class="v sev-${m.rec.sev}">${m.rec.sev}</span>
          <span class="conf">conf ${m.rec.conf.toFixed(2)}</span>
        </div>
      </div>`).join('') + `</div>`;
    if (st.oodReady) {
      html += `<div class="ood-card" style="margin-top:var(--s-md)">
        <span class="k">Semantic OOD — ${L('分類外クラスタ検出', 'out-of-taxonomy cluster')}</span>
        <p>${esc(L(D.OOD_HYPOTHESIS.text, D.OOD_HYPOTHESIS.textEn))}</p></div>`;
    }
    return html;
  }

  function evlog(st, limit) {
    const items = st.log.slice(0, limit || 30);
    if (!items.length) return `<p class="hint">${L('イベントはまだありません。', 'No events yet.')}</p>`;
    const K = { alarm: L('警報', 'ALARM'), uca: 'UCA', ok: L('解決', 'OK'), agent: 'AI', ood: 'OOD', action: L('操作', 'ACT') };
    return `<div class="evlog">` + items.map((e) => `
      <div class="ev"><span class="t">T+${fmtT(e.min)}</span><span class="k ${e.kind}">${K[e.kind] || 'EVT'}</span><span class="m">${esc(L(e.ja, e.en))}</span></div>`).join('') + `</div>`;
  }

  // ---------- confirm overlay (CA-1) ----------
  function confirmOverlay(st) {
    const ex = $('#confirmVeil');
    if (st.mode !== 'confirm') { if (ex) ex.remove(); return; }
    if (ex) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div class="confirm-veil" id="confirmVeil" role="alertdialog" aria-modal="true">
        <div class="confirm-box">
          <span class="k">${L('CA-1 · 制御動作 — 所有者: 本社危機対策本部長', 'CA-1 · control action — owner: HQ Crisis Commander')}</span>
          <h2>${L('M6.5 地震を検知。<br>緊急体制を宣言しますか？', 'M6.5 earthquake detected.<br>Declare emergency operations?')}</h2>
          <p>${L('モード切替は自動ではなく、本部長が所有する制御動作です。宣言と同時に全5社の画面が緊急構成に再編成され、BCP期限の監視が開始されます。',
            'The mode switch is not automatic — it is a control action owned by the commander. On declaration, all five company screens re-compose and BCP deadline monitoring begins.')}</p>
          <div class="row">
            <button class="btn" id="cfNo">${L('見送る', 'Hold')}</button>
            <button class="btn primary" id="cfYes">${L('宣言する 発令', 'DECLARE')}</button>
          </div>
        </div>
      </div>`);
    $('#cfYes').addEventListener('click', () => SIM.confirmEmergency());
    $('#cfNo').addEventListener('click', () => SIM.cancelConfirm());
  }

  // ---------- frame render ----------
  function renderFrame(st) {
    document.body.dataset.mode = st.mode;
    $('#modetext').innerHTML = {
      normal: L('平時 <span class="m-en">NORMAL</span>', 'NORMAL'),
      confirm: L('確認待ち', 'CONFIRM'),
      emergency: L('緊急 <span class="m-en">EMERGENCY</span>', 'EMERGENCY'),
      standdown: L('解除中', 'STAND-DOWN'),
    }[st.mode];
    $('#brandTag').textContent = L('グループ災害対応の管制塔 · STPA Runtime', 'Control Tower for Group Disaster Response · STPA Runtime');
    $('#clock').innerHTML = st.mode === 'normal' || st.mode === 'confirm' ? '' : `T+<b>${fmtT(st.tf)}</b>`;
    document.querySelectorAll('.rolenav a').forEach((a) => {
      const r = ROLES.find((x) => x.id === a.dataset.nav);
      a.querySelector('[data-nav-k]').textContent = lang === 'en' ? r.enFull : r.ja;
      a.querySelector('[data-nav-e]').textContent = lang === 'en' ? r.ja : r.en;
    });
    const scrub = $('#scrub');
    const em = st.mode === 'emergency' || st.mode === 'standdown';
    scrub.hidden = !em;
    document.body.classList.toggle('has-scrub', em);
    if (em) {
      const pct = (st.tf / SIM.DURATION) * 100;
      $('#sFill').style.width = pct + '%';
      $('#sThumb').style.left = pct + '%';
      $('#sTime').textContent = `T+${fmtT(st.tf)} / ${fmtT(SIM.DURATION)}`;
      $('#sPlay').textContent = st.playing ? '⏸' : '▶';
      scrub.querySelectorAll('.mark').forEach((m) => m.classList.toggle('past', +m.dataset.t <= st.tf));
    }
    confirmOverlay(st);
    const waits = {};
    st.flaws.forEach((f) => { if (f.action && !f.action.done) waits[f.action.role] = true; });
    document.querySelectorAll('.rolenav a').forEach((a) => {
      const id = a.dataset.nav;
      const dot = a.querySelector('.alert-dot');
      if (waits[id] && !dot) a.insertAdjacentHTML('beforeend', '<span class="alert-dot"></span>');
      if (!waits[id] && dot) dot.remove();
    });
  }

  // ---------- boot ----------
  shell();
  function rerender() {
    const st = SIM.state();
    renderFrame(st);
    if (window.renderPage) window.renderPage(st, API);
  }
  SIM.onChange(rerender);

  const API = {
    $, esc, fmtT, L, get lang() { return lang; },
    ticker, astrip, spark, ring, loopRows, flawCards, wireFlawActions,
    intakeFeed, evlog, verdictsFor, statusOf, disagreement, CLS, ROLES, rerender,
  };
  window.RENKEI_UI = API;
  document.addEventListener('DOMContentLoaded', rerender);
  if (document.readyState !== 'loading') rerender();
})();
