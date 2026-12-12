# Product Requirements Document: Crab Catcher

| | |
| --- | --- |
| **Status** | Draft, reverse-engineered from the repository on 2026-12-09 |
| **Version** | 0.1.0 (matches `package.json`) |
| **Owner** | luqyy9 |
| **Source of truth** | The code. Where this document describes intent rather than behavior, it says so. |

> Items marked **(inferred)** are product intent deduced from the code and README, not stated by the owner. Please correct them.

---

## 1. Summary

Crab Catcher is a web app that tells people whether a message is a scam, and **why**. The user pastes an SMS, email, DM or a whole WhatsApp/Telegram conversation and receives a Low / Medium / High risk verdict with a 0-100 score, the exact phrases and links that triggered it (highlighted in place), plain-language explanations, a safe verification checklist, and guidance for people who have already replied or paid.

It combines a deterministic, offline rules engine with an optional LLM review, and is built around Malaysian scam patterns (OTP/TAC theft, money-mule requests, police "safe account" scams, parcel and utility notices, task-job and investment fraud) in English and Bahasa Melayu.

## 2. Problem

- Scam messages are frequent and convincing, and most modern scams happen **inside a chat with no link at all**, so link scanners miss them.
- People need a quick second opinion in the moment, in their own language, with reasons they can understand, not just a "dangerous" label.
- Existing generic filters are not tuned to local brands, local payment shorthand or Bahasa Melayu phrasing. **(inferred)**

## 3. Target users **(inferred)**

| Persona | Need |
| --- | --- |
| General Malaysian public, including less technical and older users | Paste a doubtful message and get a clear, calm answer in EN or BM |
| People already mid-scam | Immediate "what do I do now" steps |
| Family members, community helpers | Check a message on behalf of someone else, share a specific example via a demo-style link |
| Students and educators (the project is labelled educational) | See how scam signals are built and explained |

## 4. Goals and non-goals

### Goals

1. Give an explainable verdict: every flag points at verbatim evidence in the message.
2. Detect chat-style scams without needing a link.
3. Work fully **offline** (no key, no network, milliseconds) and improve with an optional AI review.
4. Never put the user at risk: no clickable detected links, no fetching of links.
5. Protect privacy: no server-side storage of messages.
6. Be bilingual (EN + BM) across UI, rules, explanations and advice.
7. Bias toward caution: a High verdict from either engine is never diluted.

### Non-goals (today)

- Verifying a sender's real identity, reading email headers, or inspecting what is behind a link.
- Analysing screenshots, images or voice notes.
- Blocking, reporting or auto-filtering messages on the user's device.
- Accounts, cloud sync, or a shared database of scams.
- Acting as legal, banking or police advice. The app states it is an educational project.

## 5. User stories

1. As a user, I paste a suspicious SMS and see a High/Medium/Low verdict with a score so I know how worried to be.
2. As a user, I see the exact words and links that triggered the alarm highlighted in my message so I can judge the reasoning.
3. As a user, I paste a full WhatsApp chat and the app recognises it as a conversation and recognises the scam script even with no link.
4. As a Bahasa Melayu speaker, I use the app and read the report entirely in BM.
5. As a user, I get safe ways to verify (without clicking the link) and steps to take if I have already replied or paid.
6. As a user, I can copy the full report and revisit recent scans.
7. As an operator, I can enable an AI model by adding one API key, or run fully local with Ollama, and the app still works if the model is down.

## 6. Functional requirements

Status reflects the current code: **Done**, or **Planned** (roadmap in the README).

### 6.1 Input and analysis

| ID | Requirement | Status |
| --- | --- | --- |
| FR-1 | Accept free text of 5 to 12,000 characters (client and server validate) | Done |
| FR-2 | Language selection EN / BM passed with each request and used for the report | Done |
| FR-3 | Normalise lookalike (Cyrillic/Greek) characters and zero-width characters without breaking highlight offsets | Done |
| FR-4 | Extract links, emails and phone numbers, including obfuscated forms (`hxxp`, `[.]`, " dot ") | Done |
| FR-5 | Phrase detection across urgency, threats, credential/OTP requests, payments, too-good-to-be-true offers, secrecy, channel switching, risky attachments, foreign contacts | Done (22 rules) |
| FR-6 | Link forensics: IP hosts, userinfo trick, punycode, suspicious/cheap TLD, shorteners, lookalike domains, brand mismatch, bait words, subdomain/hyphen/port anomalies, missing HTTPS | Done |
| FR-7 | Brand impersonation against an allowlist of official domains | Done (44 brands) |
| FR-8 | Chat transcript detection (timestamps, sender labels, forwarded, message count) | Done |
| FR-9 | Whole-script scenario detection (16 scenarios) with per-scenario minimum scores | Done |
| FR-10 | Combination bonuses (for example urgency + link, credential + link, chat + money request) | Done |

### 6.2 Scoring and verdict

| ID | Requirement | Status |
| --- | --- | --- |
| FR-11 | Score 0-100; Low `<30`, Medium `30-64`, High `>=65` | Done |
| FR-12 | Any critical signal floors the score at 68; scenarios apply their own floors | Done |
| FR-13 | Confidence estimate shown with the verdict | Done |
| FR-14 | Optional AI verdict merged 45% rules / 55% AI; High from either side stays High | Done |
| FR-15 | AI output validated against a schema; failure falls back to the offline result with a reason | Done |

### 6.3 Report and UX

| ID | Requirement | Status |
| --- | --- | --- |
| FR-16 | Animated risk gauge and confidence bar | Done |
| FR-17 | In-place, severity-coloured highlighting of evidence | Done |
| FR-18 | Plain-language explanation per flag, in EN and BM | Done (61 copy entries) |
| FR-19 | Link breakdown (host, risk, reasons); links rendered as plain text, never clickable | Done |
| FR-20 | Verification checklist and "if you already replied or paid" guidance | Done |
| FR-21 | Copy full report to clipboard | Done |
| FR-22 | Local scan history, 15 entries max, stored in the browser only | Done |
| FR-23 | Sample messages and shareable demo links `/?sample=<id>&run=1` | Done (7 samples) |
| FR-24 | About page: how it works, limitations, privacy | Done |
| FR-25 | Badge showing "Offline engine" vs "AI review on", plus failure reason when AI fails | Done |

### 6.4 Platform and operations

| ID | Requirement | Status |
| --- | --- | --- |
| FR-26 | Single endpoint `POST /api/analyze`, `Cache-Control: no-store` | Done |
| FR-27 | Per-IP rate limit, 30 requests per 10 minutes | Done (in-memory) |
| FR-28 | Any OpenAI-compatible provider: OpenAI, Groq, Gemini, OpenRouter, DeepSeek, Mistral, Together, Ollama, custom | Done |
| FR-29 | Windows one-click launcher | Done (`start-app.cmd`) |

### 6.5 Planned (from the README roadmap)

| ID | Requirement | Status |
| --- | --- | --- |
| FR-30 | Screenshot / OCR input | Planned |
| FR-31 | Threat-intelligence lookup (Google Safe Browsing, PhishTank) | Planned |
| FR-32 | PDF report export | Planned |
| FR-33 | Labelled evaluation set with precision/recall reporting | Planned |
| FR-34 | Supabase-backed aggregate statistics dashboard | Planned |

## 7. Non-functional requirements

| Area | Requirement |
| --- | --- |
| **Privacy** | Messages are not stored on the server. History stays in `localStorage` (key `crabcatcher.history.v1`, text truncated to 2,000 chars per entry). With an AI key set, the message text is forwarded to that provider for the single request; this must stay disclosed (it is, on the About page and in the README). |
| **Safety** | The app never fetches or renders links from messages and never makes them clickable. |
| **Performance** | Offline analysis runs in milliseconds. The UI shows a scan overlay for at least 650 ms for legibility. AI call times out at 30 s. |
| **Reliability** | AI failure, timeout or invalid JSON never blocks a result. |
| **Accessibility** | Honour `prefers-reduced-motion`; visible focus outline; hover, press and disabled states on controls. A formal accessibility audit has not been done. |
| **i18n** | EN and BM parity for UI, signal explanations, advice and lexicons. Other languages are only partially covered, and the app says so. |
| **Security** | Server-side input validation (Zod), rate limiting, no secrets in the client, `poweredByHeader` disabled. |

## 8. Success metrics **(proposed, none are instrumented today)**

The app deliberately collects no analytics, so these need either a labelled offline test set (FR-33) or privacy-preserving, opt-in measurement.

- Detection quality on a labelled set: recall on scam messages and false-positive rate on benign messages, reported per scenario and per language.
- Share of known scam scenarios caught **without** a link.
- Share of results that carry at least one highlighted piece of evidence.
- Median analysis time (offline) and AI fallback rate.
- Qualitative: user comprehension of the verdict in usability tests with EN and BM speakers.

## 9. Constraints and assumptions

- Detection is text-only and heuristic; a low score is **not** proof a message is genuine.
- Rules need ongoing maintenance as scam wording and brand domains change.
- Official-domain allowlists must be verified by humans; a wrong domain either misses impersonation or flags a legitimate site.
- LLM output can be wrong or inconsistent, which is why it is schema-validated, merged with the deterministic score, and never allowed to lower a High verdict.
- The current rate limiter is per-process, which is acceptable for a demo or single-instance deployment but not for scaled hosting.

## 10. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| False negative on a novel scam | User trusts a "Low" result | Prominent disclaimer, caution-biased merge, scenario floors, roadmap for threat-intel lookups and an evaluation set |
| False positive on legitimate bank or utility notices | Erodes trust | Conservative weights, negative tests (existing for utility bill, library notice, small transfer), allowlisted official domains |
| Message text sent to a third-party AI provider | Privacy expectation | Opt-in by configuration, disclosed, local Ollama option for fully private use |
| Abuse of the endpoint | Cost and availability | Rate limiting and input size cap; move to a shared store if deployed at scale |
| Brand list drift | Missed impersonation | Treat `brands.ts` as maintained data with tests per brand added |
| Stale or incomplete BM coverage | Weaker results for BM users | Bilingual lexicons, tests in BM, community contributions of real phrasing |

## 11. Open questions

1. Who is the primary audience: the general public via a hosted site, or a demo/educational tool? **(drives hosting, rate limiting and the need for analytics)**
2. Where will it be deployed, and who pays for AI keys if a hosted key is used?
3. Is there appetite for opt-in, anonymised reporting (the Supabase dashboard) given the current no-storage stance?
4. Should detected scam numbers or accounts feed a reporting flow (for example to the authorities), or stay purely educational?
5. Which additional languages (Chinese, Tamil) matter most after EN and BM?
6. What accuracy bar must be met before wider promotion, and who curates the labelled set?

## 12. Suggested milestones **(proposal, not committed)**

1. **Trust:** labelled evaluation set with precision/recall reporting (FR-33); fix scoring gaps found (for example a floor for `scenario.crypto_wallet`); add CI running typecheck and tests.
2. **Reach:** PDF export (FR-32) and shareable report; accessibility audit.
3. **Coverage:** screenshot/OCR input (FR-30), threat-intelligence lookups (FR-31).
4. **Scale:** shared rate limiting, optional anonymised statistics (FR-34), additional languages.
