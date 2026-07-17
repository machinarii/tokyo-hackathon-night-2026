// RENKEI data layer — deterministic mock ledger.
// 30 buildings / 10 construction sites / 20 in-transit shipments.
// Coordinates are schematic map units (viewBox 0..100 x 0..64).

(function () {
  'use strict';

  // Deterministic PRNG so every load of the demo shows identical data.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20260717);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const between = (lo, hi) => lo + rand() * (hi - lo);
  const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

  // Named flagship buildings (real Tokyu Land properties; hazard figures
  // hand-lifted from public J-SHIS / MLIT hazard-map lookups at build time).
  const flagships = [
    { id: 'B-01', name: 'Shibuya Solasta', ja: '渋谷ソラスタ', ward: 'Shibuya', cls: 'S', x: 38, y: 34, flood: 0.5, quake: 82, elev: 26, liq: 'low' },
    { id: 'B-02', name: 'Shibuya Fukuras', ja: '渋谷フクラス', ward: 'Shibuya', cls: 'S', x: 40, y: 36, flood: 3.0, quake: 82, elev: 15, liq: 'med' },
    { id: 'B-03', name: 'Shibuya Sakura Stage', ja: '渋谷サクラステージ', ward: 'Shibuya', cls: 'S', x: 41, y: 37.5, flood: 3.0, quake: 82, elev: 14, liq: 'med' },
    { id: 'B-04', name: 'Futako-Tamagawa Rise', ja: '二子玉川ライズ', ward: 'Setagaya', cls: 'A', x: 18, y: 46, flood: 5.2, quake: 80, elev: 8, liq: 'high' },
    { id: 'B-05', name: 'Minami-Machida Grandberry', ja: '南町田グランベリー', ward: 'Machida', cls: 'B', x: 6, y: 56, flood: 0.3, quake: 76, elev: 62, liq: 'low' },
    { id: 'B-06', name: 'Ebisu Business Tower', ja: '恵比寿ビジネスタワー', ward: 'Shibuya', cls: 'A', x: 43, y: 40, flood: 0.5, quake: 82, elev: 21, liq: 'low' },
    { id: 'B-07', name: 'Kiba Riverside Annex', ja: '木場リバーサイド別館', ward: 'Koto', cls: 'B', x: 66, y: 39, flood: 6.8, quake: 85, elev: -1, liq: 'high' },
    { id: 'B-08', name: 'Tama-Plaza Terrace', ja: 'たまプラーザテラス', ward: 'Aoba', cls: 'A', x: 8, y: 52, flood: 0.2, quake: 78, elev: 45, liq: 'low' },
  ];

  const wardPool = [
    { ward: 'Chiyoda', x: 52, y: 28 }, { ward: 'Chuo', x: 58, y: 32 },
    { ward: 'Minato', x: 50, y: 37 }, { ward: 'Shinjuku', x: 40, y: 26 },
    { ward: 'Shinagawa', x: 49, y: 45 }, { ward: 'Meguro', x: 42, y: 43 },
    { ward: 'Ota', x: 52, y: 52 }, { ward: 'Sumida', x: 64, y: 27 },
    { ward: 'Koto', x: 66, y: 35 }, { ward: 'Edogawa', x: 76, y: 32 },
  ];
  const bNames = [
    ['Aoyama Crest Court', '青山クレストコート'], ['Nihonbashi Front', '日本橋フロント'],
    ['Osaki Gate City Annex', '大崎ゲートシティ別館'], ['Kanda Terrace', '神田テラス'],
    ['Toyosu Wharf Tower', '豊洲ワーフタワー'], ['Meguro Riverside Court', '目黒リバーサイドコート'],
    ['Hamamatsucho Square', '浜松町スクエア'], ['Kinshicho Central', '錦糸町セントラル'],
    ['Kasai Logistics Court', '葛西ロジスティクスコート'], ['Takanawa Gateway Court', '高輪ゲートウェイコート'],
    ['Yoyogi Green Gate', '代々木グリーンゲート'], ['Sangenjaya Plaza', '三軒茶屋プラザ'],
    ['Shinonome Bay Court', '東雲ベイコート'], ['Iidabashi Grand Court', '飯田橋グランドコート'],
    ['Gotanda Riverside', '五反田リバーサイド'], ['Monzen-Nakacho Annex', '門前仲町別館'],
    ['Akihabara Crossfield', '秋葉原クロスフィールド'], ['Kamata Industry Court', '蒲田インダストリーコート'],
    ['Ryogoku Edge', '両国エッジ'], ['Shibaura Canal Court', '芝浦キャナルコート'],
    ['Nakameguro Terrace', '中目黒テラス'], ['Kachidoki Bay Tower', '勝どきベイタワー'],
  ];
  const vendors = ['東急コミュニティー', '太平ビルサービス', '日本管財', 'グローブシップ', '大成有楽不動産'];

  const buildings = flagships.map((f) => ({ ...f }));
  for (let i = 0; i < 22; i++) {
    const w = pick(wardPool);
    const eastern = w.x > 55; // bay-side wards carry real flood/liquefaction risk
    buildings.push({
      id: 'B-' + String(i + 9).padStart(2, '0'),
      name: bNames[i][0], ja: bNames[i][1], ward: w.ward,
      cls: pick(['A', 'A', 'B', 'B', 'C']),
      x: round(w.x + between(-3, 3), 1), y: round(w.y + between(-2.5, 2.5), 1),
      flood: round(eastern ? between(1.5, 7) : between(0, 1.2), 1),
      quake: Math.round(eastern ? between(80, 86) : between(74, 83)),
      elev: Math.round(eastern ? between(-2, 6) : between(8, 48)),
      liq: eastern ? pick(['med', 'high', 'high']) : pick(['low', 'low', 'med']),
    });
  }

  buildings.forEach((b, i) => {
    b.tenants = Math.round(between(4, 42));
    b.occupancy = round(b.id === 'B-07' ? 71.0 : between(84, 99.5), 1);
    b.noiYield = round(b.id === 'B-07' ? 2.6 : between(3.0, 5.4), 1);
    b.trend = b.id === 'B-07' ? -1.8 : round(between(-0.9, 1.4), 1);
    b.valueOku = Math.round(({ S: between(320, 900), A: between(120, 340), B: between(45, 130), C: between(18, 60) })[b.cls]);
    const renewIn = Math.round(between(15, 700));
    b.contract = {
      vendor: vendors[i % vendors.length],
      renewalDays: b.id === 'B-12' ? 21 : renewIn,
      payment: b.id === 'B-17' ? 'overdue' : (renewIn % 7 === 0 ? 'pending' : 'paid'),
    };
    b.spark = Array.from({ length: 12 }, (_, m) =>
      round(b.occupancy + b.trend * (m - 11) / 3 + between(-0.8, 0.8), 1));
  });

  const sites = [
    ['S-01', 'Shibuya 2-chome Redevelopment', '渋谷二丁目再開発', 39, 35, 'structure', true],
    ['S-02', 'Dogenzaka Tower Site', '道玄坂タワー現場', 37, 36, 'foundation', true],
    ['S-03', 'Toyosu Annex Site', '豊洲別館現場', 68, 41, 'structure', true],
    ['S-04', 'Kiba Warehouse Conversion', '木場倉庫改修', 67, 38, 'interior', false],
    ['S-05', 'Setagaya Residence Site', '世田谷レジデンス現場', 24, 44, 'foundation', false],
    ['S-06', 'Tama-Plaza North Wing', 'たまプラーザ北棟', 9, 51, 'structure', true],
    ['S-07', 'Shinonome Bay Site 7', '東雲第7現場', 63, 43, 'excavation', true],
    ['S-08', 'Ota Logistics Hub', '大田ロジ拠点', 54, 54, 'structure', false],
    ['S-09', 'Kanda Office Rebuild', '神田建替現場', 53, 27, 'demolition', false],
    ['S-10', 'Edogawa Riverside Site', '江戸川リバーサイド現場', 77, 33, 'foundation', true],
  ].map(([id, name, ja, x, y, phase, crane]) => ({ id, name, ja, x, y, phase, crane }));

  const cargoPool = [
    ['H形鋼 120t', 'steel'], ['生コン手配', 'concrete'], ['エレベーター部材', 'equipment'],
    ['空調ユニット', 'equipment'], ['ガラスカーテンウォール', 'facade'], ['配管資材', 'materials'],
    ['内装ボード', 'materials'], ['免震ダンパー', 'equipment'], ['足場部材', 'scaffold'], ['電設資材', 'materials'],
  ];
  const shipments = Array.from({ length: 20 }, (_, i) => {
    const dest = pick(sites);
    const c = cargoPool[i % cargoPool.length];
    return {
      id: 'SH-' + String(i + 1).padStart(2, '0'),
      cargo: c[0], category: c[1],
      from: pick(['浦安デポ', '川崎港', '相模原倉庫', '市川物流C', '横浜本牧']),
      dest: dest.id, destName: dest.ja,
      etaMin: Math.round(between(20, 480)),
      x: round(between(60, 92), 1), y: round(between(18, 56), 1),
    };
  });

  // ---- Multi-agent verdict engine (deterministic; LLM rationales pre-generated) ----
  const AGENTS = [
    { key: 'pm',  label: 'Portfolio Mgr',  ja: '投資PM',  initial: 'P' },
    { key: 'risk', label: 'Risk Assessor',  ja: 'リスク評価', initial: 'R' },
    { key: 'con', label: 'Contract/Comp.', ja: '契約・法務', initial: 'C' },
    { key: 'haz', label: 'Hazard Analyst', ja: 'ハザード', initial: 'H' },
    { key: 'ops', label: 'Operations',     ja: '運営',     initial: 'O' },
  ];

  // Estimated value markdown for assets inside the hazard zone (deterministic:
  // flood depth × liquefaction). Drives value/contract impact across screens.
  function impactPct(b) {
    return Math.min(15, Math.round(3 + b.flood * 1.2 + (b.liq === 'high' ? 4 : b.liq === 'med' ? 2 : 0)));
  }

  function verdicts(b, emergency, hazardHit) {
    const v = {};
    if (emergency && hazardHit) {
      const pct = impactPct(b);
      v.pm = ['red', `推定資産価値 ▼${pct}% (震災影響・暫定)`, `Est. value ▼${pct}% (quake impact, provisional)`];
      v.con = ['yellow', '不可抗力条項 発動 — 更新交渉 一時停止', 'Force-majeure clause invoked — renewals paused'];
      v.risk = ['red', `多重ハザード顕在化 — 資産${b.valueOku}億円`, `Hazard exposure realized — ¥${b.valueOku}00M at risk`];
      v.haz = ['red', '震度6弱域内 — 即時点検対象 (M6.5)', 'Inside JMA 6- intensity zone — immediate inspection (M6.5)'];
      v.ops = b.id === 'B-07'
        ? ['red', '被害報告 未確定 · 点検要員 割当中', 'Damage unconfirmed · inspectors being assigned']
        : ['yellow', '被害点検 実施中', 'Damage inspection underway'];
      return v;
    }
    v.pm = b.noiYield < 3.0 || b.trend < -1.2
      ? ['red', `NOI ${b.noiYield}% · 稼働率トレンド ${b.trend}pt/年`, `NOI ${b.noiYield}% · occupancy trend ${b.trend}pt/yr`]
      : b.occupancy < 88 || b.trend < -0.4
      ? ['yellow', `稼働率 ${b.occupancy}% — 平均を下回る`, `Occupancy ${b.occupancy}% — below portfolio mean`]
      : ['green', `NOI ${b.noiYield}% · 稼働率 ${b.occupancy}%`, `NOI ${b.noiYield}% · occupancy ${b.occupancy}%`];
    const exposure = (b.flood > 3 ? 2 : b.flood > 1 ? 1 : 0) + (b.quake > 83 ? 1 : 0) + (b.liq === 'high' ? 1 : 0);
    v.risk = exposure >= 3 && b.valueOku > 100
      ? ['red', `多重ハザード × 資産${b.valueOku}億円の集中`, `Multi-hazard × ¥${b.valueOku}00M value concentration`]
      : exposure >= 2
      ? ['yellow', `複合ハザード曝露 (洪水${b.flood}m / 震度確率${b.quake}%)`, `Compound hazard exposure (flood ${b.flood}m / quake ${b.quake}%)`]
      : ['green', '曝露は許容範囲内', 'Exposure within tolerance'];
    v.con = b.contract.payment === 'overdue'
      ? ['red', `${b.contract.vendor} 支払遅延`, `Vendor payment overdue (${b.contract.vendor})`]
      : b.contract.renewalDays < 30
      ? ['red', `契約更新まで ${b.contract.renewalDays}日 — 未締結`, `Renewal in ${b.contract.renewalDays}d — unsigned`]
      : b.contract.renewalDays < 90 || b.contract.payment === 'pending'
      ? ['yellow', `更新 ${b.contract.renewalDays}日前 / 支払: ${b.contract.payment}`, `Renewal in ${b.contract.renewalDays}d / payment: ${b.contract.payment}`]
      : ['green', `更新まで ${b.contract.renewalDays}日 · 支払済`, `Renewal in ${b.contract.renewalDays}d · paid`];
    v.haz = emergency && hazardHit
      ? ['red', '震度6弱域内 — 即時点検対象 (M6.5)', 'Inside JMA 6- intensity zone — immediate inspection (M6.5)']
      : emergency
      ? ['yellow', '域外 — 余震監視中', 'Outside zone — aftershock watch']
      : b.flood > 5
      ? ['yellow', `想定浸水 ${b.flood}m (MLIT) — 平時監視`, `Design flood depth ${b.flood}m (MLIT) — monitoring`]
      : ['green', `浸水${b.flood}m · 30年震度確率${b.quake}%`, `Flood ${b.flood}m · 30-yr quake prob ${b.quake}%`];
    v.ops = b.id === 'B-07'
      ? ['yellow', '未解決の漏水報告 1件 · 点検期限超過', '1 open leak report · inspection overdue']
      : b.occupancy < 80
      ? ['yellow', '空区画の巡回頻度低下', 'Vacant-floor patrol frequency reduced']
      : ['green', '未解決インシデントなし', 'No open incidents'];
    return v;
  }

  // Emergency hazard polygon (bay-side band affected by the scripted M6.5).
  const HAZARD_POLY = [[57, 16], [96, 20], [98, 52], [70, 60], [56, 46], [54, 30]];
  const EPICENTER = { x: 78, y: 44 };

  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  const STATUS_RANK = { green: 0, yellow: 1, red: 2 };
  function worst(vs) {
    return Object.values(vs).reduce((w, [s]) => (STATUS_RANK[s] > STATUS_RANK[w] ? s : w), 'green');
  }

  // Intake stream: messy field/tenant messages + their structured extraction.
  const INTAKE = [
    { at: 4,  src: 'LINE·現場', raw: '木場の別館、3階窓ガラス割れてます。破片が歩道側に落ちてるかも。とりあえず写真送ります', rec: { b: 'B-07', type: '外装損傷', typeEn: 'Facade damage', sev: 'HIGH', conf: 0.91 } },
    { at: 7,  src: 'TEL·テナント', raw: 'フクラスの17階です。天井のパネルが1枚外れて落ちました。けが人はいません。', rec: { b: 'B-02', type: '内装落下', typeEn: 'Ceiling panel fall', sev: 'MED', conf: 0.88 } },
    { at: 10, src: 'FAX·BM社', raw: '【第一報】渋谷ソラスタ 外観目視異常なし エレベーター3基停止中 自動診断待ち', rec: { b: 'B-01', type: '設備停止', typeEn: 'Equipment outage', sev: 'LOW', conf: 0.95 } },
    { at: 13, src: 'LINE·現場', raw: '東雲第7、クレーンは固定済み。ただ隣の道路に段差？液状化っぽい水が出てる', rec: { b: 'S-07', type: '液状化兆候', typeEn: 'Liquefaction signs', sev: 'HIGH', conf: 0.77 } },
    { at: 16, src: 'TEL·テナント', raw: 'サクラステージのビル、水が…えっと、B1の駐車場のスロープから水が入ってきてるみたいで', rec: { b: 'B-03', type: '浸水', typeEn: 'Water ingress', sev: 'HIGH', conf: 0.84 } },
    { at: 19, src: 'MAIL·テナント', raw: '恵比寿BT 9F 特に被害ありませんが余震が心配です。退避すべきでしょうか。', rec: { b: 'B-06', type: '問い合わせ', typeEn: 'Inquiry', sev: 'INFO', conf: 0.97 } },
    { at: 23, src: 'LINE·現場', raw: '豊洲の現場です。ガスくさい気がするんですが、隣のビルからかも。判断つかず', rec: { b: 'S-03', type: '要分類', typeEn: 'Unclassified', sev: '—', conf: 0.42, ood: true },
    },
    { at: 26, src: 'TEL·テナント', raw: '勝どきタワー、非常階段の扉が開かないと入居者から。閉じ込めではないです', rec: { b: 'B-30', type: '避難経路支障', typeEn: 'Egress obstruction', sev: 'MED', conf: 0.81 } },
    { at: 29, src: 'LINE·現場', raw: 'こっちもです。錦糸町、地下の機械室あたりから変な匂い。ガス会社には連絡済み', rec: { b: 'B-16', type: '要分類', typeEn: 'Unclassified', sev: '—', conf: 0.45, ood: true } },
    { at: 32, src: 'FAX·BM社', raw: '【第2報】江戸川R現場 仮囲い一部倒壊 通行人被害なし 復旧2時間見込み', rec: { b: 'S-10', type: '仮設損傷', typeEn: 'Temp-works damage', sev: 'MED', conf: 0.93 } },
  ];

  const OOD_HYPOTHESIS = {
    at: 34,
    count: 2,
    theme: 'ガス臭の報告',
    themeEn: 'gas-odor reports',
    text: '既存14分類に一致しない報告が2件、いずれも「ガス臭」に言及。地理的に湾岸帯に集中。仮説: 地中ガス管の微小漏洩の可能性 — ガス会社への一括照会と該当2施設の換気・火気制限を提案します。',
    textEn: '2 reports match none of the 14 predefined incident types; both mention a gas odor, clustered along the bay belt. Hypothesis: minor underground gas-line leakage — recommend a batch inquiry to the gas utility plus ventilation and no-flame restrictions at the 2 sites.',
  };

  window.RENKEI_DATA = {
    buildings, sites, shipments,
    AGENTS, verdicts, worst, STATUS_RANK, impactPct,
    HAZARD_POLY, EPICENTER, pointInPoly,
    INTAKE, OOD_HYPOTHESIS,
    inHazard(e) { return pointInPoly(e.x, e.y, HAZARD_POLY); },
  };
})();
