# PRD — RENKEI 連携 · Control Tower for Group Disaster Response
### Tokyo Hackathon Night · Tokyu Land sponsor track

**Product name:** 連携 RENKEI — グループ災害対応の管制塔 (an STPA runtime) · **Version:** 2.1 (working draft) · **Owner:** Jin An · **Date:** July 2026 · **Supersedes:** PRD-V0.md (Renewal Copilot) and v1 (Portfolio Risk Copilot) — both kept as reference

---

## 1. Summary

A multi-persona dashboard for a Japanese real-estate group's disaster response, **designed with STPA/STAMP** (Leveson): the group's cross-company coordination is modeled as a control structure — controllers (HQ, BM, PM, Construction, Procurement/Logistics), control actions, feedback channels, process models — and the dashboard's job is to show **the state of the control loops, not just data**. Every control action is an object with a lifecycle (issued → acknowledged → executed → verified); every feedback channel has a deadline rendered as a countdown; the system continuously diffs the controllers' process models against each other and surfaces mismatches as first-class alerts.

The architecture is deliberately split: a **deterministic core** (hazard-polygon joins, escalation timers, statistical anomaly detection) that never depends on a probabilistic model, with an **LLM as analyst and orchestrator around it** — never inside the critical alert path.

On top of the ledger sits a **multi-agent panel**: role-specialized LLM agents (investment portfolio manager, risk assessor, contract/compliance officer, hazard analyst, operations lead) each evaluate every property from their own lens and emit a **green / yellow / red** status with a one-line rationale. Agent disagreement is itself a signal — a property that is green to the portfolio manager but red to the risk assessor gets surfaced, mirroring STPA's process-model-mismatch idea at the analyst level.

**Pitch line:** "Conventional dashboards show data. Ours shows where the control structure is broken right now. Every alarm you'll see traces to a UCA in our STPA table — the safety analysis isn't a PDF, it's running."

---

## 2. Background

Tokyu Land operates as a group: developer HQ, building management (BM), property management (PM), construction, and procurement/logistics subsidiaries. In an earthquake or flood, coordination across these companies *is* the response — and today it runs on phone tag, Excel, and BCP documents that live as paper/PDF.

**Gaps this attacks:**
- **BCP as documents, not data.** Responsibility matrices and escalation rules sit in PDFs; nothing executes them.
- **Cross-company blind spots.** Each company sees its own state; conflicts (e.g., Procurement freezes a vendor while Construction places an emergency order against it) surface hours later by phone.
- **Fixed-taxonomy incident systems.** Market tools (e.g., Spectee, 100+ predefined incident types, public social media only) can't see internal chaos and structurally can't classify unknown-unknowns (2011 fuel cascades, COVID supply shocks).
- **STPA runs at design time only.** Published work uses STPA for analysis documents; almost nobody runs STAMP logic *live during an event*. That runtime monitor is our novel core.

---

## 3. Objective

**Objective:** In a ~4-minute demo, show a control-structure-aware dashboard detecting and re-routing three coordination failures live — each traceable to a pre-analyzed UCA.

**Key results (demo-scoped):**
- KR1: Three scripted control flaws detected and resolved on screen: **missing feedback** (BM damage report overdue → auto-escalation to Construction), **conflicting control actions** (Construction emergency order vs. Procurement freeze → HQ arbitration), **process-model mismatch** (HQ shows B-07 green while tenant reports contradict → PM re-issues guidance).
- KR2: LLM does **three qualitatively different jobs** live: unstructured intake (messy tenant/field messages → structured incident records), one semantic-OOD moment ("14 reports don't match any known category — here's my hypothesis"), one runtime-STPA diagnosis in plain language.
- KR3: Traceability claim holds: every alarm shown maps to a UCA in the embedded STPA table (rendered in a collapsible panel).
- KR4: Judges hear the honest AI split stated out loud — deterministic core vs. LLM analyst — differentiating us from "chatbot bolted onto a map."

---

## 4. Users — derived from the control structure, not guessed personas

STPA gives the persona list for free: **every dashboard user is a controller; their screen is their process model.** UX failures in a disaster are process-model flaws — the screen shows stale state, so the human issues an unsafe control action.

| # | Controller | Control actions | Key UCA | UX requirement |
|---|---|---|---|---|
| 1 | **HQ Crisis Commander** (本社・危機対策本部長) | Declare emergency mode, arbitrate between companies, approve escalations, stand-down | Acts on stale aggregate; arbitrates too late when subsidiaries conflict | Not raw data — **control-loop health**: overdue reports, disagreements, decisions waiting on them, each with countdown. Screen answers: "where is my control structure broken right now?" |
| 2 | **BM Dispatcher** (ビルマネジメント・防災センター) | Dispatch inspectors, shut down equipment, sequence 30 buildings | 60-min first damage report not provided (overload) or wrong (bad triage) | Triage queue pre-ranked by impact engine (hazard × vulnerability × tenant count), visible report deadline per building, **one-tap structured reporting** for field phones — free-text calls are how this channel fails |
| 3 | **PM Tenant Coordinator** (プロパティマネジメント) | Trigger 安否確認, push tenant guidance (evacuate vs. shelter) | Cross-company: tells tenants "stay put" on a building status BM has since downgraded | BM's per-building status live in PM's own view + mismatch alert: "your last tenant instruction was based on status X, status is now Y" |
| 4 | **Construction Duty Engineer** (建設会社・構造チーム) | Secure own sites (cranes/scaffolding — a neighborhood hazard), accept escalated site-checks, order emergency materials on own authority | The planted conflict: orders materials Procurement has frozen; duplicate dispatch when BM already sent someone | Incoming-request inbox with explicit accept/decline (closes the feedback loop for HQ); orders checked against active freezes **at the moment of action** |
| 5 | **Procurement/Logistics Controller** (調達物流) | Freeze POs, reroute in-transit shipments for affected zone | Freezes too broadly (blocks BCP-exempted emergency materials) or unfreezes too early | Freeze as a **scoped, reviewable object** (polygon + category filter + exemption list "emergency repair materials: NOT frozen, per BCP §4"); live view of exemption orders against their freeze |

If forced to cut to four screens, merge 4 into 2 — but keep all five if possible: the **Construction ↔ Procurement conflict is the best demo moment and needs both screens.**

---

## 5. The honest AI split (say this out loud in the pitch)

### 5.1 Where the LLM is the **wrong** tool
- **Numeric anomaly detection** (ticket-rate spikes, ETA drift, sensor deviation): classical stats / lightweight ML — z-scores, isolation forests, EWMA. Deterministic, milliseconds, auditable, free.
- **Hazard-polygon-to-asset join** and **escalation timers**: deterministic code. In an emergency the alert path cannot depend on a probabilistic model's mood or an API's latency.

The LLM sits *around* this deterministic core as analyst and orchestrator, never inside the critical alert path. This architectural statement alone differentiates us from teams that bolt a chatbot onto a map.

### 5.2 Where the LLM genuinely adds value
1. **Unstructured intake** (highest-value, most demoable): tenant phone transcripts, LINE messages from field staff, photos of cracked walls, fax-quality BM damage reports → structured incident records `{building_id, damage_type, severity, confidence}` feeding the deterministic engine. No rules engine can do this; Spectee only does it for public social media — internal chaos is invisible to them.
2. **Graph construction (design time):** the dependency graph (asset → supplier → work order → responsible company) and responsibility matrix live in PDFs, contracts, BCP documents. LLM extracts them into a machine-readable graph — "BCP as data, not documents" without months of manual entry.
3. **Graph-native reasoning (runtime):** GraphRAG-style multi-hop queries: "If supplier X's warehouse is in the flood zone, which buildings lose elevator maintenance coverage in 72 hours, and which group company holds the backup contract?"
4. **Semantic OOD detection:** statistical OOD catches "this number is weird"; the LLM catches **categorical OOD** — reports that fit no predefined incident type. Output: "these 14 reports don't match any known category, but cluster around a common theme — here is my hypothesis." Exactly what fixed-taxonomy systems structurally cannot do.
5. **STPA, design time (human-in-the-loop):** LLM-assisted generation of UCAs and loss scenarios for the group's response process, deriving the dashboard's escalation rules and monitoring requirements. The literature is sobering — standalone LLMs fail at systems thinking and produce unreliable UCAs; they work as a *starting point under expert oversight*. Frame it that way and we're aligned with the research, not contradicted by it.
6. **STPA, runtime (the novel part):** with the control structure as data, the LLM watches for control-flaw patterns live — control action issued but not executed, feedback overdue, two companies issuing conflicting control actions, process-model mismatch — and produces plain-language diagnoses: "Coordination flaw: PM and Construction are both dispatching to Site 7 under different assumptions about gas-line status." Nothing on the market does this; it turns STPA from a compliance document into a live instrument.
7. **Prescriptive drafts (keep it humble):** ranked action plans and actual notifications in the correct Japanese business register per recipient company — presented as **drafts a human approves**, never autonomous actions. Agentic what-if simulation ("re-run the impact engine assuming the aftershock forecast") as tool-calling.
8. **After-action learning:** post-event, LLM writes the timeline reconstruction and after-action report from the audit trail, and proposes control-structure updates ("feedback channel X was missing in every escalation — add it"). Closes the STAMP loop and ends the demo narrative cleanly.

**Demo picks (3 of the above, so the demo never depends on the LLM end-to-end):** intake (#1) as a live stream of messy messages becoming structured records, one semantic-OOD moment (#4), one runtime-STPA diagnosis (#6): "missing feedback: BM subsidiary has not acknowledged in 45 min — escalating per UCA-3."

---

## 6. Solution

### 6.1 Form factor
Single-page web app (one HTML file + CDN for Mapbox GL JS; all app CSS/JS inline; mock data embedded). Dark theme, JA + EN labels. Five role views (tabs, or five phones/browser windows — one per persona). Brief STPA analysis embedded as an HTML comment + collapsible in-app panel (control structure, 5 UCAs, monitoring rules derived from them). **Offline fallback:** if the venue network or Mapbox token fails, the map pane degrades to an inline SVG schematic of Tokyo wards with the same markers/polygons — every demo beat still works.

### 6.1a UI design — map-first, best-in-class dashboard grammar

Visual language borrowed from best-in-class ops dashboards (Datadog/Grafana for observability density, Linear/Vercel for dark-theme restraint, Flexport/Samsara for map-centric ops):

- **Layout:** left rail (role switcher + urgency counts) · center **Mapbox GL map** (dark style) · right panel (context: property detail, agent verdicts, escalation log) · top bar (NL answer bar + mode indicator + simulated clock).
- **Map layer stack (Mapbox):** dark basemap → hazard polygons as translucent fills (flood = blue gradient by depth, quake intensity = amber contours) → property/site/shipment markers colored by **worst agent chip** (green/yellow/red), sized by asset value → in-transit shipments as animated dashed routes → event epicenter pulse in emergency mode. Clicking a marker opens the right-panel detail with the multi-agent status strip and per-role rationale.
- **Data visualization:** KPI stat tiles with sparklines (occupancy, NOI trend, open incidents); agent status strip as segmented chips; feedback-channel countdowns as radial timers that turn amber at 75% and red on expiry; escalation log as a live-scrolling timeline; disagreement flags as split-colored chips.
- **Emergency re-composition:** on M6.5 trigger the map flies to the epicenter, hazard polygons fade in, affected markers re-color as the Hazard Analyst re-runs, and the right panel swaps to the control-structure health board — a genuine layout re-composition, not a red banner.
- **Role views:** each persona gets the same shell with a different center/right emphasis — HQ: loop-health board + full map; BM: triage queue + building markers with countdown rings; PM: tenant-status choropleth per building; Construction: site markers + request inbox; Procurement: shipment routes + freeze polygon editor (draw the freeze as a scoped object on the map).

### 6.2 Two modes
- **NORMAL MODE:** steady state — KPI tiles for 30 buildings / 10 construction sites / 20 in-transit shipments, plus the portfolio table where each property row carries the **multi-agent status strip**: one green/yellow/red chip per role agent (see §6.5). Mostly green; one or two yellows keep it honest. (This is where v1's portfolio slices — contract/ROI/hazard — live on, now owned by agents.)
- **EMERGENCY MODE** ("Simulate M6.5 Earthquake" button — and the mode switch is itself a control action owned by the HQ Commander, not an automatic flip): layout re-composes into (a) affected-assets panel from the mock hazard-polygon join, (b) **control-structure health panel** — every control action and feedback channel as a live status row (OK / OVERDUE / CONFLICT), (c) plain-language diagnosis + corresponding UCA per detected flaw, (d) timestamped escalation log.

### 6.3 Scripted incidents (~60s of simulated time; traceability to UCAs is the point)
1. **Missing feedback** — B-07's 60-min damage-report countdown expires → "UCA-2: feedback not provided within deadline" → auto-generated site-check request lands in Construction's inbox → engineer taps accept → HQ sees the loop close.
2. **Conflicting control actions** — Construction orders emergency shoring material; Procurement's freeze covers that vendor → conflict card "UCA-4" on *both* screens simultaneously → HQ arbitration prompt → "approve exemption," full audit trail, ~15 seconds. ("Today this is discovered by phone tag, hours later.")
3. **Process-model mismatch** — tenant report contradicts B-07's green status → PM's screen flags "your last tenant instruction is based on outdated state" → PM re-issues guidance.

### 6.4 Architecture
- **Deterministic core (JS, in-file):** hazard-polygon join, deadline/escalation timers, z-score anomaly flags, control-action lifecycle state machine, monitoring rules (`IF <feedback> not received WITHIN <deadline> THEN <alarm + escalation target>`).
- **LLM layer (API calls, cached fallback for demo):** intake parsing, semantic-OOD clustering + hypothesis, STPA-diagnosis narration, notification drafts in per-recipient business register.
- **Control structure as data:** JSON — `controllers[]`, `control_actions[] {from, to, action, deadline_minutes, condition}`, `feedback_channels[] {from, to, signal, deadline_minutes}` — extracted from a fictional BCP excerpt (see §7 Option 3).

### 6.5 Multi-agent orchestration by role

Role-specialized agents evaluate every property independently and in parallel; an orchestrator synthesizes. Each agent = one system prompt (its professional lens + what it may look at) + the ledger slice it owns, returning `{property_id, status: green|yellow|red, rationale (one line), confidence}`.

| Agent | Lens | Ledger slice it reads | Reds on |
|---|---|---|---|
| **Investment Portfolio Manager** | ROI, NOI yield, occupancy, trend vs. portfolio | roi.* | Yield collapse, occupancy slide, negative 12-mo trend |
| **Risk Assessor** | Aggregate exposure — hazard × value × tenant criticality | hazard.*, roi.occupancy | High quake probability + high concentration of value |
| **Contract / Compliance Officer** | Renewals, vendor payment state, BCP obligations | contract.* | Renewal < 30d unsigned, payment overdue, missing BCP coverage |
| **Hazard Analyst** | Flood depth, liquefaction, elevation, active weather | hazard.*, live event feed | Property inside active hazard polygon |
| **Operations Lead** | Open incidents, work-order backlog, inspection status | incidents, work_orders | Overdue inspections, unresolved damage reports |

**Orchestration mechanics:**

- **Fan-out/fan-in:** deterministic scheduler fans the ledger out to all agents concurrently, collects the G/Y/R verdicts, and renders the per-property status strip. Overall property status = worst chip, but the strip shows *which role* is worried — a red is never anonymous.
- **Disagreement as signal:** when agents diverge sharply (PM green, Risk red on the same property), the orchestrator flags it and asks each agent to state the assumption driving its verdict — the analyst-level analogue of STPA's process-model mismatch. This debate transcript is one tap away from the chip.
- **Mode-aware:** in normal mode agents re-evaluate on a slow cadence (or on data change); when emergency mode triggers, the Hazard Analyst and Operations Lead re-run immediately against the event polygon and their chips update first — judges watch the strip turn.
- **Deterministic guardrail (consistent with §5):** agents *color* status and explain; they never gate alerts. The escalation timers and hazard joins fire regardless of what any agent thinks.
- **Demo cost control:** verdicts for the seeded ledger are pre-generated; one live re-evaluation (post-earthquake Hazard Analyst pass) runs on stage, cached fallback behind the toggle.

---

## 7. Model validation plan (run before trusting the model downstream)

Per the LLM-STPA literature, test the model's systems thinking first. Three prompt options, in order:

1. **Option 1 — STPA reasoning test (no code).** M6.5 Tokyo scenario, 5 group companies, 30 buildings / 10 sites / 20 shipments. Demand: losses & hazards → Mermaid control structure (incl. cross-company channels) → UCA table (4 guide words, 5 critical control actions, each linked to a hazard) → 3 loss scenarios that are **coordination failures between two companies** (not component failures) → concrete runtime monitoring requirements. *Weak step 5 or component-failure thinking = keep the model in a drafting role with human review.*
2. **Option 2 — full pipeline: STPA → dashboard.** One-shot prompt producing the single-file HTML dashboard of §6 (STPA comment, two modes, three scripted incidents, escalation log). *Check: do the UCAs in the comment actually match the scripted incidents (traceability = understanding), does it run first try, is emergency mode a genuine re-composition or a red banner?* **Output doubles as the demo seed** — extend to five role views.
3. **Option 3 — BCP-document → control structure extraction.** Fictional Japanese BCP excerpt (震度5強: HQ本部30分설치, BM 60分第一報, PM 2時間安否集計, 調達物流は発注停止 — ただし緊急修繕資材は建設会社判断で発注可) → JSON controllers/actions/feedback with deadlines → ambiguity & gap list → 5 executable monitoring rules → Mermaid. *Check: does it catch the planted Construction-vs-Procurement conflict and the missing Construction→HQ feedback deadline; do the extracted deadlines match 30/60/120 min.*

---

## 8. Demo storyboard (~4:00, five role screens)

| Time | Beat |
|---|---|
| 0:00 | Five calm normal-mode screens — visibly role-specific, all green. |
| 0:20 | Scripted M6.5 triggers. HQ screen asks Commander to **confirm** emergency mode (mode switch = owned control action). All five screens re-compose. |
| 0:50 | BM triage queue fills, 60-min countdowns tick. Field inspector's phone submits a one-tap damage report; HQ's loop-health panel flips that channel green in real time. Messy intake stream (LINE/transcript snippets) becomes structured records on screen. |
| 1:40 | **Failure #1 (missing feedback):** B-07 countdown expires → "UCA-2" fires → site-check request auto-routed to Construction's inbox → accept → HQ sees the loop close. |
| 2:30 | **Failure #2 (conflict):** Construction's shoring order hits Procurement's freeze → "UCA-4" card on both screens → HQ arbitrates "approve exemption" in ~15s with audit trail. |
| 3:20 | **Failure #3 (process-model mismatch):** tenant report contradicts B-07 green → PM's stale-instruction alert → guidance re-issued. Plus one semantic-OOD moment: "unrecognized incident cluster detected — hypothesis: …" |
| 3:45 | Commander stands down → return-to-normal checklist (unfreeze POs, close incidents) + auto-generated after-action timeline. Close: **"Every alarm you saw was derived from a UCA in our STPA table — the safety analysis isn't a PDF, it's running."** |

The traceability claim is cheap to make true — we script both the incidents and the UCA table.

---

## 9. Competitive positioning

- **Spectee / social-media disaster intel:** public data only, fixed taxonomy (100+ incident types). Cannot see internal group chaos; cannot classify unknown-unknowns. We do both.
- **Generic BI / GIS dashboards:** show data, not control loops. No lifecycle on actions, no deadlines on feedback, no process-model diffing.
- **CLM / procurement tools:** track their own silo; the cross-company conflict is invisible by construction.
- **STPA practice:** design-time documents. Our runtime STPA monitor appears to have no market equivalent.

**Sources:** *LLM-powered system safety assessment: STPA and FRAM* (Safety Science, 2025) · *Safety analysis in the era of LLMs: STPA case study with ChatGPT* · *On Safety Analysis by Leashing LLMs* (IEEE/ACM CAIN) · *Constitutional Meta-STPA* (arXiv).

---

## 10. Release plan

1. **Validate the model** — run §7 Option 1; grade the UCA table. Weak → LLM stays in drafting role, human-authored UCAs.
2. **Seed the build** — run §7 Option 2; keep its output as the dashboard skeleton regardless of quality.
3. **Extend to five role views**; wire the three scripted incidents to the UCA table; add intake stream + OOD moment (cached LLM responses behind a fallback toggle).
4. **Rehearse** the 4-minute storyboard; verify traceability of every alarm.

**If time collapses:** ship HQ + BM + one of (Construction, Procurement) views with Failure #1 only; narrate the rest over the STPA panel.

**Roadmap (one line for judges):** design-time graph extraction from real BCP/contract documents, GraphRAG supplier-impact queries, and after-action reports that propose control-structure updates — closing the STAMP loop.

---

*Open questions: sponsor API (ai&) vs Claude API for the LLM layer? Venue network reliability (cached LLM fallback + SVG map fallback assumed)? Mapbox token available (free tier suffices)? Five screens — tabs on one laptop vs. multiple phones?*
