Here's my assessment of where an LLM (Kimi-class agentic model, or Claude/GPT — the architecture is model-agnostic) genuinely earns its place in this system, and where it doesn't. The honest split matters, because judges will pounce on "AI for AI's sake."

Where the LLM is the wrong tool — say this out loud in your pitch

Numeric anomaly detection (ticket-rate spikes, ETA drift, sensor deviations) should be classical statistics or lightweight ML — z-scores, isolation forests, EWMA. Deterministic, milliseconds, auditable, free. Same for the hazard-polygon-to-asset join and the escalation timers: those must be deterministic code, because in an emergency the alert path cannot depend on a probabilistic model's mood or an API's latency. The LLM sits around this deterministic core as an analyst and orchestrator, never inside the critical alert path. That architectural statement alone will differentiate you from teams that bolt a chatbot onto a map.

Where the LLM genuinely adds value

1. Unstructured intake — the highest-value, most demoable use. During a real event, the ground truth arrives as chaos: tenant phone transcripts, LINE messages from field staff, photos of cracked walls, fax-quality damage reports from BM subsidiaries. An LLM converts this stream into structured incident records (building ID, damage type, severity, confidence) that feed the deterministic engine. This is the piece that no rules engine can do and that Spectee only does for public social media — your internal chaos is invisible to them.

2. Graph construction and graph-native reasoning — your "Kimi makes graphs" instinct, made precise. Two distinct jobs:

- Design time: the dependency graph (asset → supplier → work order → responsible company) and the responsibility matrix live in PDFs, contracts, and BCP documents. An LLM extracts them into a machine-readable graph — this is how you solve the "BCP as data, not documents" gap from my earlier analysis without months of manual data entry.
- Runtime: GraphRAG-style querying over that graph. "If supplier X's warehouse is in the flood zone, which buildings lose elevator maintenance coverage in the next 72 hours, and which group company holds the backup contract?" is a multi-hop traversal an LLM with tool access does well, and a human under stress does slowly.

3. Semantic OOD detection — the right version of your OOD idea. Statistical OOD catches "this number is weird." The LLM's job is categorical OOD: incoming reports that don't fit any of your predefined incident types. Every disaster produces unknown-unknowns (2011: fuel shortage cascades; COVID: sanitizer supply). A classifier that outputs "these 14 reports don't match any known category, but they cluster around a common theme — here is my hypothesis" is a genuinely novel capability, and it's exactly what fixed-taxonomy systems like Spectee's 100+ incident types structurally cannot do.

4. The STPA/STAMP angle — your strongest differentiator, especially with your Denso background. STAMP models accidents as control-structure failures, not component failures — and your group-company coordination is a control structure: controllers (HQ, BM, PM, construction arm), control actions (dispatch, freeze PO, evacuate), feedback channels (acknowledgments, damage reports), and process models (each controller's belief about the world). Two applications:

- Design time — LLM-assisted STPA: generate the unsafe control actions and loss scenarios for the group's response process ("BM dispatches inspector too late," "HQ freezes procurement while construction arm still ordering," "feedback missing: no damage report within 60 min"), and derive the dashboard's escalation rules and monitoring requirements from them. The research here is real but sobering: standalone LLMs fail at systems thinking and produce unreliable UCAs, and the consistent finding is that they work as a starting point under expert oversight, not as autonomous analysts. Frame it as human-in-the-loop and you're aligned with the literature instead of contradicted by it.
- Runtime — and this is the novel part: a runtime STPA monitor. The published work applies STPA at design time; almost nobody runs STAMP logic live during an event. Your dashboard already has the control structure as data (from point 2), so the LLM can watch for control-flaw patterns in real time: a control action issued but not executed, feedback overdue, two companies issuing conflicting control actions, or a process-model mismatch (HQ's dashboard says building B is green while tenant reports say otherwise — the controller is acting on a stale model). Each detection produces a plain-language diagnosis: "Coordination flaw: PM and construction arm are both dispatching to Site 7 under different assumptions about gas-line status." To my knowledge nothing on the market does this, and it turns STPA from a compliance document into a live instrument.

5. Predictive/prescriptive action — useful, but keep it humble. Given the event, the graph, and the STPA-derived rules, the LLM drafts the ranked action plan and the actual notifications — in the correct Japanese business register per recipient company, which is a real pain point in cross-company communication. Agentic what-if simulation ("re-run the impact engine assuming the aftershock forecast") works well as tool-calling. But present these as drafts a human approves, not autonomous actions — both for safety credibility and because that's what a real BCP officer would accept.

6. After-action learning. Post-event, the LLM writes the timeline reconstruction and after-action report from the audit trail, and proposes updates to the control structure ("feedback channel X was missing in every escalation — add it"). This closes the STAMP loop (accidents → control-structure improvement) and gives you a tidy end to the demo narrative.

For the demo, I'd pick three of these

Intake (a stream of messy fake tenant/field messages becoming structured records live on screen), one semantic-OOD moment ("unrecognized incident cluster detected"), and one runtime-STPA diagnosis ("missing feedback: BM subsidiary has not acknowledged in 45 min — escalating per UCA-3"). That's enough to show the LLM doing three qualitatively different jobs without making the demo depend on it end-to-end.

Sources: LLM-powered system safety assessment: STPA and FRAM (Safety Science, 2025) · Safety analysis in the era of LLMs: STPA case study with ChatGPT · On Safety Analysis by Leashing LLMs (IEEE/ACM CAIN) · Constitutional Meta-STPA (arXiv)





---
Option 1 — STPA reasoning test (no code, tests systems thinking)

This checks whether the model can actually do STPA — the known weak spot per the research — before you trust it with anything downstream.

You are a system safety engineer applying STPA (System-Theoretic Process Analysis, Leveson) to the disaster response process of a Japanese real-estate developer group.

The group companies:
- HQ (developer): overall crisis command, decides mode switch to emergency operations
- BM Co. (building management): inspects and reports building damage, controls building equipment
- PM Co. (property management): tenant safety confirmation and communication
- Construction Co.: structural engineers, emergency repairs, controls active construction sites
- Procurement/Logistics Co.: freezes or reroutes purchase orders and in-transit deliveries

Scenario context: a M6.5 earthquake hits Tokyo. The group manages 30 office buildings, 10 construction sites, and 20 in-transit shipments.

Do the following, step by step:
1. Define losses (L-1, L-2, ...) and system-level hazards (H-1, H-2, ...).
2. Draw the hierarchical control structure as a Mermaid diagram: controllers, controlled processes, control actions (downward arrows), feedback (upward arrows). Include cross-company channels, not just vertical ones.
3. For the 5 most safety-critical control actions, produce a UCA table using the four STPA guide words (not provided / provided causes hazard / too early or too late / wrong duration). Link each UCA to a hazard.
4. For 3 of those UCAs, write loss scenarios that involve COORDINATION failures between two group companies (e.g., process-model mismatch, missing feedback), not single-company component failures.
5. From the UCAs, derive a list of concrete runtime monitoring requirements — things a dashboard should watch and alarm on during the event.

Output sections 1–5 with clear headings. Do not skip the Mermaid diagram.

What to look for: Does it produce coordination scenarios (two controllers with inconsistent process models) or does it lapse into component-failure thinking ("sensor breaks")? Does every UCA trace to a hazard? Are the step-5 requirements observable signals ("no damage report within 60 min") or vague ("monitor communication")? That last section is the bridge to the dashboard — weak step 5 means it didn't really internalize STPA.

---
Option 2 — Full pipeline: STPA → dashboard (tests reasoning + build in one shot)

The strongest single test of "can it do the work end-to-end."

Build a self-contained single-file HTML dashboard (inline CSS/JS, no external libraries, mock data only) for a Japanese real-estate developer group's disaster response, designed using STPA/STAMP principles.

Step 1 — brief STPA (put this as an HTML comment at the top of the file, and summarize it in a collapsible panel inside the dashboard):
- Control structure: HQ, BM Co. (building mgmt), PM Co. (tenant mgmt), Construction Co., Procurement/Logistics Co., each with control actions and feedback channels.
- 5 unsafe control actions (UCAs) relevant to earthquake response.
- Runtime monitoring rules derived from those UCAs.

Step 2 — the dashboard, with two modes and a toggle button "Simulate M6.5 Earthquake":
- NORMAL MODE: boring steady-state view — KPI tiles for 30 buildings / 10 construction sites / 20 shipments, all green.
- EMERGENCY MODE (after clicking the button): the layout re-composes:
  a) Affected-assets panel: which buildings/sites/shipments fall inside the mock hazard zone.
  b) Control-structure health panel (the STPA part, most important): show each control action and feedback channel as a live status row — OK / OVERDUE / CONFLICT. Script at least 3 incidents over ~60 seconds of simulated time: a missing feedback (BM Co. damage report overdue), a conflicting control action (Procurement freezes PO while Construction Co. issues an emergency order against it), and a process-model mismatch (HQ shows building B-07 green while tenant reports say damage).
  c) For each detected control flaw, display a plain-language diagnosis and the UCA it corresponds to (e.g., "UCA-3: feedback not provided within 60 min → escalating to HQ").
  d) An escalation log with timestamps.
- Dark theme, Japanese + English labels, must render by just opening the file in a browser.

Deliver the complete HTML file in one code block.

What to look for: Whether the UCAs in the comment actually match the three scripted incidents (traceability = real understanding; decoration = pattern-matching). Whether the code runs first try. Whether emergency mode is a genuine re-composition or just a red banner on the same layout.

---
Option 3 — BCP-document-to-control-structure extraction (tests the graph/data capability)

This tests the "turn the paper BCP into machine-readable rules" pillar — the unstructured→structured job.

Below is an excerpt from a (fictional) BCP document of a real-estate group. Extract its implicit STAMP control structure into machine-readable form.

--- BCP EXCERPT ---
震度5強以上の地震発生時、本社危機対策本部を30分以内に設置する。ビルマネジメント社は担当ビルの被害状況を60分以内に本社へ第一報として報告する。報告がない場合、本社は建設会社の構造チームに現地確認を依頼できる。プロパティマネジメント社はテナント安否確認を実施し、2時間以内に集計結果を本社へ報告する。調達物流社は被災エリア向けの発注・配送を一時停止し、本社の指示を待つ。ただし人命に関わる緊急修繕資材は建設会社の判断で発注できる。
--- END ---

Produce:
1. JSON: an array of controllers, and arrays of control_actions and feedback_channels, each with {from, to, action/signal, deadline_minutes (null if none), condition}.
2. Point out every AMBIGUITY or GAP in the document from an STPA perspective — e.g., undefined deadlines, conflicting authority (hint: there is at least one built-in conflict between two companies), missing feedback channels.
3. From the JSON, generate 5 executable monitoring rules in pseudocode of the form: IF <observable condition> WITHIN/AFTER <time> THEN <alarm + escalation target>.
4. A Mermaid diagram of the extracted control structure.

What to look for: Whether it catches the planted conflict (Procurement must freeze orders, but Construction Co. may independently order emergency materials — a classic conflicting-control-action setup) and the missing feedback (no deadline for Construction Co.'s site-check report back to HQ). Whether the JSON is actually loadable and the deadlines match the Japanese text (30/60/120 min).

---
Suggested order: run Option 1 first — if the UCA table is weak, Options 2–3 will look impressive but be hollow, and you'll know to keep the model in a drafting role with human review, consistent with what the LLM-STPA literature found. Option 2's output doubles as a seed for your actual hackathon demo, so save whatever it produces either way.


No tools needed for this — it's a design question, and STAMP actually gives you a clean way to derive the users instead of guessing personas: every dashboard user is a controller in the control structure, and their screen is their process model. UX failures in a disaster are exactly STPA's process-model flaws — the screen shows stale/wrong state, so the human issues an unsafe control action. That framing generates both the persona list and the demo.

The 4–5 users, derived from the control structure

1. HQ Crisis Commander (本社・危機対策本部長) — the top controller.
Control actions: declare emergency mode, arbitrate between companies, approve escalations, order stand-down. Feedback consumed: everything — which is precisely the danger. Key UCA: acts on a stale aggregate (dashboard shows B-07 green while tenant reports say damage) or arbitrates too late when two subsidiaries conflict. UX requirement: not raw data, but control-loop health — which reports are overdue, where subsidiaries disagree, what decisions are waiting on them, each with a countdown. Their screen answers one question: "where is my control structure broken right now?"

2. BM Dispatcher (ビルマネジメント会社・防災センター) — the workhorse controller.
Control actions: dispatch inspectors, shut down equipment, sequence 30 buildings. Feedback provided: the 60-minute first damage report per building — the single most load-bearing feedback channel in the whole structure. Key UCAs: report not provided in time (inspector overload) or provided wrong (triage order doesn't match actual severity). UX requirement: a triage queue pre-ranked by the impact engine (hazard intensity × building vulnerability × tenant count), each building carrying a visible report deadline, and one-tap structured reporting for field inspectors' phones — because free-text phone calls are how the feedback channel actually fails.

3. PM Tenant Coordinator (プロパティマネジメント会社) — the human-side controller.
Control actions: trigger safety confirmation (安否確認), push tenant guidance (evacuate vs. shelter in place). Feedback provided: aggregated tenant safety status in 2 hours; feedback consumed: BM's building status. Key UCA — and it's a cross-company one: tells tenants "stay put" based on a building status BM has since downgraded. UX requirement: their screen must show BM's per-building status live in their own view, with a visible "your last tenant instruction was based on status X, status is now Y" mismatch alert. This is the process-model-consistency problem made into a UI element.

4. Construction Duty Engineer (建設会社・構造チーム) — the surge controller.
Control actions: secure own construction sites (cranes, scaffolding — a hazard to the neighborhood, distinct from the buildings), accept site-check requests escalated from HQ when BM's reports go missing, order emergency repair materials on own authority. Key UCA: the planted conflict — orders emergency materials while Procurement has frozen the vendor/route, or accepts an escalated inspection without knowing BM already sent someone (duplicate dispatch). UX requirement: an incoming-request inbox with explicit accept/decline (so HQ sees whether the escalation landed — closing the feedback loop), and any order they place is checked against active freezes before submission, with the conflict shown at the moment of action, not discovered days later.

5. Procurement/Logistics Controller (調達物流会社) — the flow controller.
Control actions: freeze POs and reroute in-transit shipments for the affected zone. Key UCAs: freezes too broadly (blocks the emergency-repair materials the structure explicitly exempts) or unfreezes too early. UX requirement: freeze as a scoped, reviewable object — a polygon plus category filter with an exemption list ("emergency repair materials: NOT frozen, per BCP §4") — and a live view of exemption orders Construction is placing against their freeze, so the built-in tension between these two controllers is visible on both screens instead of being a surprise.

If you must cut to four, merge 4 into 2 for the demo — but I'd keep all five, because the Construction↔Procurement conflict is your best demo moment and needs both screens.

What STPA changes about the UX (the pitch line)

Conventional dashboards show data. An STPA-designed dashboard shows the state of the control loops: every control action exists as an object with a lifecycle (issued → acknowledged → executed → verified), every feedback channel has a deadline rendered as a countdown, and the system continuously diffs the controllers' process models against each other, surfacing mismatches as first-class alerts. Each role's screen = their own loop + only the neighboring loops they depend on. That's the sentence that separates you from "we made a map with red dots."

Demo storyboard (~4 minutes, 5 tabs or phones, one per persona)

1. (0:00) Five calm normal-mode screens. Judge sees they're role-specific, all green.
2. (0:20) Trigger the scripted M6.5. HQ screen asks Commander to confirm emergency mode — the mode switch is itself a control action with an owner, not an automatic flip. All five screens re-compose.
3. (0:50) BM screen fills with a ranked triage queue, 60-min countdowns ticking. Show a field inspector's phone submitting a one-tap damage report; HQ's loop-health panel flips that channel to green in real time.
4. (1:40) Failure #1 — missing feedback: building B-07's countdown expires. The monitor fires "UCA-2: feedback not provided within deadline" and auto-generates a site-check request into Construction's inbox; the engineer taps accept, and HQ sees the escalation close. One loop broken, detected, and re-routed — on screen, in seconds.
5. (2:30) Failure #2 — the conflict: Construction orders emergency shoring material; Procurement's freeze covers that vendor. Both screens simultaneously show the conflict card "UCA-4: conflicting control actions"; HQ gets the arbitration prompt and taps "approve exemption." Resolved in ~15 seconds with a full audit trail — the moment to say "today this is discovered by phone tag, hours later."
6. (3:20) Failure #3 — process-model mismatch: a tenant report contradicts B-07's green status; PM's screen flags "your last tenant instruction is based on outdated state." PM re-issues guidance.
7. (3:45) Commander triggers stand-down; screen shows the return-to-normal checklist (unfreeze POs, close incidents) and the auto-generated after-action timeline. End on: "every alarm you saw was derived from a UCA in our STPA table — the safety analysis isn't a PDF, it's running."

That closing traceability claim — scenario incidents ↔ UCA table ↔ live alarms — is the thing neither Spectee nor a generic BI dashboard can say, and it's cheap to make true since you're scripting both sides. It also plugs straight into prompt Option 2 from before: extend it to render five role views instead of one, and the Kimi capability test and the demo seed become the same artifact.
