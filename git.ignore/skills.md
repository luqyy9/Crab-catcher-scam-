# skills.md

Two things in one file:

1. **Capabilities**: what Crab Catcher can detect today, and where each capability lives.
2. **Playbooks**: repeatable procedures an agent (or contributor) follows to extend the project safely.

See `agents.md` for rules and invariants, and `prd.md` for product intent.

---

## 1. Capability catalog

### Detection skills (rules engine, offline)

| Skill | What it does | Implemented in |
| --- | --- | --- |
| Text normalisation | Maps Cyrillic/Greek lookalike letters to Latin and neutralises zero-width characters, 1:1 so offsets stay valid | `lib/detection/normalize.ts` |
| Phrase lexicons | 22 bilingual (EN + BM) rules across urgency, threat, credential/OTP, payment, too-good-to-be-true, secrecy, channel switching, attachments, contact, grammar | `lib/detection/lexicons.ts`, run by `rules.ts` |
| Link extraction | Finds URLs, emails and phone numbers; de-obfuscates `hxxp`, `[.]` and ` dot ` | `lib/detection/urls.ts` |
| URL forensics | Raw IP hosts, `user@host` tricks, punycode, suspicious or cheap TLDs, shorteners, lookalike domains (Levenshtein + leetspeak), brand mismatch, bait words, excess subdomains, hyphens, odd ports, missing HTTPS | `lib/detection/urls.ts` |
| Brand impersonation | 44 commonly spoofed organisations (banks, e-wallets, couriers, agencies) each with an official-domain allowlist | `lib/detection/brands.ts` |
| Chat awareness | Detects exported WhatsApp/Telegram transcripts, timestamps, sender labels, forwarded messages and message count | `lib/detection/chat.ts` |
| Scenario detection | 16 whole-script patterns that need several independent pieces of evidence | `lib/detection/scenarios.ts` |
| Composite signals | Combinations such as urgency + link, credential request + link, brand claim + credential request | `lib/detection/rules.ts`, bonuses in `score.ts` |
| Text tricks | Homoglyphs, ALL CAPS, repeated punctuation | `lib/detection/rules.ts` |
| Scoring | Weighted sum + bonuses, scenario floors, critical floor, level bands | `lib/detection/score.ts` |
| Advice | Plain-language summary, verification steps, "if you already replied or paid" steps | `lib/detection/advice.ts` |

Scenario ids: `account_takeover`, `advance_fee`, `crypto_wallet`, `investment`, `job_task`, `loan_fee`, `money_mule`, `money_transfer`, `otp_theft`, `overpayment`, `parcel_fee`, `romance`, `safe_account`, `sextortion`, `tech_support`, `utility_bill` (all prefixed `scenario.`).

### AI skill (optional)

| Skill | What it does | Implemented in |
| --- | --- | --- |
| Multi-provider review | Sends message + rule signals + scenarios + links + chat shape to any OpenAI-compatible endpoint; receives a Zod-validated verdict | `lib/ai/analyze.ts` |
| Score merge | 45% rules / 55% AI; a High from either side is never diluted | `lib/detection/score.ts` (`mergeScores`), `lib/ai/analyze.ts` (`applyAI`) |
| Graceful fallback | Missing key, HTTP error, timeout, empty or invalid JSON all fall back to the offline result with a stated reason | `lib/ai/analyze.ts`, `app/api/analyze/route.ts` |

### Product skills (UI)

Risk gauge with confidence, in-place highlighting of evidence, link breakdown (never clickable), per-flag explanations, verification checklist, local scan history (15 entries), copy-report-to-clipboard, EN/BM switch, shareable demo links (`/?sample=<id>&run=1`), about page.

---

## 2. Playbooks

Each playbook ends with the same verification: `npm run typecheck` and `npm test`.

### A. Add or extend a phrase lexicon rule

Use when a scam wording is missed (for example a new BM phrase).

1. In `lib/detection/lexicons.ts`, either append patterns to an existing rule or add a new `LexiconRule`:
   ```ts
   {
     id: "category.name",          // stable id, also the copy key
     category: "urgency",          // must be a SignalCategory
     severity: "medium",           // info | low | medium | high | critical
     weight: 10,                   // keep conservative
     maxHits: 3,
     patterns: [String.raw`\bsegera\b`],
   }
   ```
2. Patterns are regex **sources** compiled with `giu`. Use `String.raw`, word boundaries, and prefer English + BM variants together.
3. If it is a **new id**, add `en` and `ms` entries in `lib/signal-copy.ts` (`SIGNAL_COPY`). If it is a new **category**, also add it to `CATEGORY_ORDER` in `lexicons.ts`, to `CATEGORY_COPY` in `signal-copy.ts`, and to `SignalCategory` in `types.ts`.
4. Check the weight: a single phrase should not reach High (65). If the rule is only dangerous in combination, add a bonus in `scoreSignals` instead of raising the weight.
5. Add a positive test and a negative (benign lookalike) test in `analyze.test.ts`.

### B. Add a scam scenario

Use for a script that unfolds across a message or chat and has no single giveaway phrase.

1. Add a `ScenarioDef` to `SCENARIOS` in `lib/detection/scenarios.ts`. Combine evidence with `all` (every regex must match), `any` (at least one), `categories` (signals that must already exist) and `oneOf` (chat / link / pattern / category conditions). Helpers `AMOUNT` and `ACCOUNT_NUMBER` already exist.
2. Id must be `scenario.<name>`. Pick `severity`, `weight` and optionally `confidence` (`possible` or `likely`) and `priority`.
3. Add its minimum score to `SCENARIO_FLOORS` in `score.ts` (68 to 88 is the existing range). Note `scenario.crypto_wallet` currently has none.
4. Add `en` and `ms` copy under `scenario.<name>` in `signal-copy.ts`.
5. Add scenario-specific bonuses in `scoreSignals` only if a combination is clearly stronger (for example `romance+payment`).
6. Tests: one scam chat that must be High **without a link**, and one legitimate near-miss that must stay Low.

### C. Add a brand to the impersonation list

1. Append to `BRANDS` in `lib/detection/brands.ts`:
   ```ts
   {
     key: "examplebank",
     names: ["Example Bank", "ExampleBank"],         // aliases as they appear in messages
     domains: ["examplebank.com.my"],                // OFFICIAL domains only; subdomains accepted
     tokens: ["examplebank"],                        // lowercase letters-only, for lookalike matching
   }
   ```
2. Only list domains you have verified as official. The allowlist is what makes other domains look like impersonation.
3. Add a test with a fake domain using the brand name (expects a brand mismatch / impersonation signal) and one with the real domain (must not flag as impersonation).

### D. Add a URL heuristic

1. Implement it inside `lib/detection/urls.ts` where host signals are built; reuse `levenshtein` where relevant. Emit a `link.<name>` id.
2. Add `en` and `ms` copy for that id.
3. Add the reason to the per-link `reasons` so the link breakdown shows it.
4. Tests: a crafted malicious host and a normal official host.

### E. Add or change UI text, or add a language

1. Add the key to `en` in `lib/i18n.ts`; `ms` is typed `Dict`, so TypeScript will force you to add it there too.
2. For a **new language**: extend the `Lang` type in `lib/detection/types.ts`, add a dictionary to `DICTS`, add a branch for every `Record<Lang, ...>` (all of `signal-copy.ts`, the AI prompt language in `lib/ai/analyze.ts`, and `advice.ts`), add lexicon patterns for the language, and update the language zod enum in `app/api/analyze/route.ts` (`z.enum(["en", "ms"])`) plus the language toggle in the header.
3. Read the result in both languages in the browser; BM strings are longer and can break layouts.

### F. Add an AI provider

1. Add a candidate object to `candidates` in `resolveProvider()` (`lib/ai/analyze.ts`): `id`, `label`, `baseUrl`, `model`, `apiKey` from env. It must expose an OpenAI-compatible `/chat/completions`.
2. Document the env var in `.env.example` and the provider id list in the README and the `AI_PROVIDER` comment.
3. If the provider needs extra headers, follow the OpenRouter special case in `callProvider`.
4. Do not change the output schema (`aiSchema`) without updating `applyAI`, the prompt JSON shape and the types together.
5. Test manually with the key set and with it unset (the badge must switch between "AI review on" and "Offline engine").

### G. Tune scoring

1. Change weights, bonuses or floors only in `lib/detection/score.ts`.
2. Keep the invariants from `agents.md`: bands 30/65, critical floor 68, a High from either engine stays High.
3. Re-run the full suite. If a test fails, decide whether the test or the tuning is wrong; do not loosen a negative test just to make a new rule pass.
4. Prefer adding a labelled example to the tests (the roadmap's evaluation set will build on this).

### H. Add a demo sample

1. Add an entry to `lib/samples.ts` (existing ids: `bank`, `parcel`, `job`, `tax`, `chat`, `invest`, `safe`). Shape: `{ id, label: { en, ms }, text: { en, ms } }`.
2. It becomes available at `/?sample=<id>&run=1`. Keep one clearly safe sample for contrast.

### I. Add a UI component

1. Client components start with `"use client"`; read language with `useLang()` from `components/Providers.tsx` and strings from `t`.
2. Use the Tailwind v4 theme tokens from `app/globals.css` (`void`, `abyss`, `panel`, `panel-2`, `line`, `mist`, `chalk`, `signal`, `danger`, `warn`, `safe`) and the `.btn` utilities. The app is dark-only.
3. Never render detected URLs as links. Respect `prefers-reduced-motion`.

---

## 3. Pre-merge checklist

- [ ] `npm run typecheck`
- [ ] `npm test` (positive and negative test added for any detection change)
- [ ] `en` and `ms` copy for every new signal id and UI string
- [ ] No message text logged or stored server-side
- [ ] No clickable detected links
- [ ] README updated for visible behavior, env var, script or structure changes
