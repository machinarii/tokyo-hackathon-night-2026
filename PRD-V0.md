# PRD — Renewal Copilot
### Tokyo Hackathon Night · Tokyu Land Enterprise Challenge (Sakura Deeptech Shibuya)

**Version:** 0.1 (hackathon MVP) · **Owner:** Jin An · **Date:** July 2026

---

## 1. Summary

A mobile-first dashboard that lets Sakura Deeptech Shibuya staff answer "what's happening with this member company?" in seconds. Staff search or ask in natural language; the app returns contract status, renewal date, payment status, and invoice request status from a single ledger that AI builds out of the messy files staff use today. Built on the ai& API; scoped to one workflow per the challenge brief.

---

## 2. Background

Tokyu Land runs Sakura Deeptech Shibuya, a corporate membership facility. Membership, contract, payment, and billing information lives across multiple Excel files, PDFs, and communication channels. Staff cannot quickly answer basic questions (who renews soon, which payments are pending, which invoice requests are missing), which creates manual work, missed renewals, and missed billing requests.

**Why now:** LLMs make it cheap to (a) extract structured contract/payment data from unstructured files and (b) let staff query that data conversationally — the two capabilities this exact pain needs. The hackathon provides sponsor API access (ai&) and a real enterprise partner with pilot potential.

---

## 3. Objective

**Objective:** Demonstrate, in a 3-minute live demo, that one AI-assisted dashboard eliminates the "search across files" problem for member-company status checks.

**Key results (demo-scoped):**
- KR1: Staff can answer the Scenario question ("Company ABC's status?") in **< 10 seconds** from phone unlock.
- KR2: Dashboard populates from **≥ 2 messy source files** (Excel + PDF) via ai& extraction with visible confidence flags.
- KR3: Natural-language queries answer all four "hard questions" from the brief (renewals soon / payments pending / invoices missing / latest status of X).
- KR4: Judges score "Use of ai&" as load-bearing, not decorative — every displayed field traces to an ai& extraction or answer.

**Hackathon criteria mapping:** Innovation → mobile-first NL answer bar + self-building ledger. Technical execution → real extraction from ugly data. Impact → prevented revenue leakage from missed renewals. Presentation → the brief's own Scenario, reenacted live. Use of ai& → extraction + Q&A both run through ai&.

---

## 4. Market segment

**Primary user:** Facility operations staff at Sakura Deeptech Shibuya — non-technical, often answering member questions live (front desk, phone), currently juggling spreadsheets. Job to be done: *"When a member company contacts me, help me state their exact status immediately so I look competent and nothing falls through the cracks."*

**Secondary:** Ops managers who need the aggregate view (upcoming renewals, unpaid accounts).

**Constraints:**
- Dataset is small (est. 50–200 member companies) — no scale engineering needed.
- Challenge brief explicitly forbids building a complete management system; one workflow only.
- Enterprise-Japan expectations: explainability, human confirmation of AI output, bilingual JA/EN.

---

## 5. Value proposition

| Pain today | With Renewal Copilot |
|---|---|
| Status scattered across files/channels | One ledger, one screen |
| Slow, error-prone lookups during member calls | Answer in seconds, phone-friendly |
| Missed renewals and invoice requests | Urgency-sorted list + at-risk flags |
| Data entry to keep any system current | AI ingests the files staff already make |

**Vs. competitors:** Japanese CLM tools (OPTiM Contract, LegalOn) alert on contract dates but don't join payment/invoice state; membership platforms (hacomono) bill but don't reason over contracts; US agentic CLM (Ironclad, LinkSquares) is legal-team, desktop-first. The white space: **AI for ops staff, on a phone, joining contract + billing state.**

---

## 6. Solution

### 6.1 User flows

**Flow A — The phone call (core, from the brief's Scenario):**
1. Staff opens app → search bar front and center.
2. Types or speaks "ABC" → company card appears: Contract **Active** · Renewal **Aug 31, 2026** · Payment **Paid** · Invoice **Sent**.
3. Staff reads it back to the caller. Done in seconds.

**Flow B — Natural-language question:**
1. Staff asks (JA or EN): "Who renews in the next 60 days and hasn't paid?"
2. ai& translates the question into a filter over the ledger; app shows a short answer sentence + the matching company cards.

**Flow C — Ingest (demo opener):**
1. Upload sample Excel + contract PDF.
2. ai& extracts fields into the ledger; low-confidence values show an amber dot; tapping a value reveals the source snippet ("extracted from contract p.2").

### 6.2 Key features (MVP)

1. **Dashboard list** — one row per company: name, contract status, renewal date, payment status, invoice request status. Color coding: green (healthy), amber (renewal < 60 days or invoice not sent), red (overdue/unpaid). Default sort: renewal date ascending.
2. **Instant search** — fuzzy match on company name (handles kana/kanji/romaji variants).
3. **NL answer bar** — single input that accepts search terms or questions; questions route to ai& with the ledger as context; answers render as a sentence + cards. Bilingual.
4. **Company detail card** — the five fields, large type, plus "last updated" and per-field source link.
5. **File ingest** — Excel/CSV/PDF → ai& structured extraction → ledger rows with per-field confidence; human tap-to-confirm for low-confidence fields.
6. **Urgency summary strip** — "3 renewals within 30 days · 1 payment pending · 2 invoices not sent" at top of dashboard; tapping filters the list.

**Explicitly out of scope (roadmap mentions only):** sending invoices/emails, e-signature, member-facing portal, payments integration, multi-facility support, push-notification approvals.

### 6.3 Technology

- **Frontend:** single-page React app, mobile viewport first (~390px), demo via phone screen-mirror. No login for demo.
- **Data:** flat JSON ledger (companies[]), seeded from ingest; localStorage or in-memory — no backend DB needed at this scale.
- **ai& API calls:**
  - `extract` — file text → structured JSON per schema below, with per-field confidence.
  - `answer` — user question + ledger JSON → { answer_sentence, matching_company_ids, filter_applied }.
- **Schema:** `{ id, name, name_ja, contract_status: active|expired|negotiating, renewal_date, payment_status: paid|pending|overdue, invoice_status: sent|not_sent|na, source_refs[], confidence{} }`
- **Demo resilience:** pre-cached ai& responses for the exact demo inputs, toggleable if network/API fails on stage.

### 6.4 Assumptions

- ai& API supports JSON-mode structured output and Japanese input well (validate first hour of hackathon).
- Sample data will be provided or can be realistically fabricated (bilingual company names, mixed formats, deliberate messiness).
- Judges reward spec discipline; ingest is acceptable scope because it explains data provenance in 30 seconds.
- One phone + mirroring works in the venue (test early; have laptop-browser fallback).

---

## 7. Release plan

**Hackathon build order (protect Flow A above all):**
1. **Hour 0–1:** validate ai& API (structured output, JA); lock schema; fabricate seed data.
2. **Hours 1–3:** dashboard list + search + detail card with seeded data. *← demo-safe checkpoint: Scenario works.*
3. **Hours 3–5:** NL answer bar via ai&.
4. **Hours 5–7:** ingest flow + confidence flags.
5. **Final hour:** urgency strip, polish, pre-cache demo responses, rehearse 3-minute script twice.

**If time collapses:** ship steps 1–3 only; narrate ingest verbally.

**Post-hackathon (pitch as roadmap, one sentence):** the agent moves from answering to acting — drafting invoice requests and renewal reminders for one-tap staff approval, with full audit log.

---

## 8. Demo script (3:00)

| Time | Beat |
|---|---|
| 0:00 | Show the messy Excel + PDF: "This is how member status is tracked today." |
| 0:30 | Drop files → ledger self-builds; point out a confidence flag and its source snippet. |
| 1:15 | Reenact the Scenario: "phone rings" → search ABC → read status in seconds. Then ask in Japanese: "60日以内に更新で未払いの会社は？" → answer + cards. |
| 2:15 | Urgency strip: "3 renewals in 30 days, 1 unpaid — nothing slips." Roadmap line + why this pilots cleanly at Tokyu Land. |

---

*Open questions for the organizers: Will sample data be provided? Any ai& rate limits or model list? Is on-stage network reliable?*
