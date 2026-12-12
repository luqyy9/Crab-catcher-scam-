# agents.md

Guidance for AI coding agents (and humans) working in this repository.
Read this first, then `skills.md` for step-by-step playbooks and `prd.md` for product intent.

## What this project is

**Crab Catcher** is an explainable phishing and scam message detector, aimed at the Malaysian public. A user pastes an SMS, email, DM or full WhatsApp/Telegram chat and gets a **Low / Medium / High** verdict with the exact phrases and links that triggered it, plus safe next steps. UI and detection are bilingual: English and Bahasa Melayu.

Two engines run on every message and their scores are blended:

1. **Rules engine** (`lib/detection/`): deterministic, offline, unit-tested. Always runs.
2. **Optional AI review** (`lib/ai/analyze.ts`): any OpenAI-compatible provider. If it is missing or fails, the app falls back to the rules engine and says why.

Stack: Next.js 15 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4 + Zod 3 + Vitest 3. No database, no auth, no server-side storage.

## Commands

| Task | Command |
| --- | --- |
| Install | `npm install` |
| Dev server (http://localhost:3000) | `npm run dev` |
| Production build | `npm run build` then `npm start` |
| Tests (Vitest, node env, `lib/**/*.test.ts` only) | `npm test` (`npm run test:watch` for watch mode) |
| Type check | `npm run typecheck` |
| Windows one-click launcher | `start-app.cmd` |

There is no lint script and no CI configured. Before calling a change done, run `npm run typecheck` and `npm test`; run `npm run build` if you touched routes, layout or config.

## Repository map

```
app/
  page.tsx                  renders <Analyzer />
  about/page.tsx            how it works, limits, privacy (client component, uses i18n dict)
  api/analyze/route.ts      POST /api/analyze: validate, rate-limit, run rules, optional AI merge
  layout.tsx, globals.css   shell, Tailwind v4 @theme tokens, .btn / panel utilities, motion
components/
  Analyzer.tsx              input, samples, request lifecycle, history, ?sample=&run= demo links
  ResultPanel.tsx           verdict, flags, links, advice, AI badge
  HighlightedMessage.tsx    merges spans and renders in-place highlights
  RiskGauge.tsx             animated SVG meter
  HistoryPanel.tsx          local scan history drawer
  Providers.tsx             language context (en / ms)
  Header.tsx
lib/
  detection/
    analyze.ts              orchestrator: analyzeText(text, lang)
    normalize.ts            homoglyph and invisible-char cleanup (1:1 on characters)
    lexicons.ts             22 bilingual phrase rules (regex sources) + CATEGORY_ORDER
    rules.ts                runs lexicons; composite, caps, punctuation, homoglyph signals
    urls.ts                 link extraction, de-obfuscation, host heuristics, Levenshtein
    brands.ts               44 impersonation targets with official-domain allowlists
    scenarios.ts            16 whole-script scam patterns (multi-evidence rules)
    chat.ts                 transcript shape detection (timestamps, speakers, message count)
    score.ts                weights, bonuses, scenario floors, thresholds, rules+AI merge
    advice.ts               summary, verification steps, "if you already acted" steps
    types.ts                shared types (Signal, ScenarioHit, UrlReport, AnalysisResult, ...)
    analyze.test.ts         26 tests
  ai/analyze.ts             provider resolution, prompt, Zod-validated JSON, applyAI()
  signal-copy.ts            en/ms title + explanation for every signal id
  i18n.ts                   UI strings; `ms` is typed as `Dict = typeof en`
  history.ts                localStorage history (key crabcatcher.history.v1, 15 entries)
  samples.ts                demo messages: bank, parcel, job, tax, chat, invest, safe
```

Path alias: `@/*` maps to the repo root (both `tsconfig.json` and `vitest.config.ts`).

## Request flow

```
POST /api/analyze { text: 5..12000 chars, lang: "en" | "ms" }
  -> in-memory rate limit: 30 requests / 10 min per IP (x-forwarded-for, x-real-ip)
  -> analyzeText(): prepare -> describeChat -> findBrands -> analyzeLinks -> runLexicons
       -> contextSignals -> detectScenarios -> chatSignals -> homoglyph/caps/punctuation
       -> sort -> scoreSignals -> summary + advice
  -> if a provider is configured: analyzeWithAI() -> applyAI() -> mergeScores()
  -> { result, meta: { ai, reason?, provider? } }   (Cache-Control: no-store)
```

Error bodies: `rate-limited` (429), `invalid-body` / `invalid-input` (400), `method-not-allowed` on GET (405).

## Scoring facts you must not break

- Level bands: `0-29` low, `30-64` medium, `65+` high (`levelFromScore`).
- Any `critical` signal floors the score at 68.
- Each scenario has a floor in `SCENARIO_FLOORS` (for example OTP theft 85, money mule 88, investment/job/romance 70).
- Merge: `45% rules + 55% AI`. AI levels map to 88 / 55 / 22. If either side is `>= 65`, the merged score is at least 68. For a security tool a missed scam costs more than a cautious warning, so never dilute a High verdict.
- Lexicon weights are deliberately conservative: no single phrase should reach High by itself. Combination bonuses live in `score.ts`.

## Invariants and guardrails

1. **Offsets stay valid.** Every transform in `normalize.ts` must be 1:1 on characters, so match indices in the canonical string are valid in the original message. The UI highlights using those spans. Do not strip, collapse or expand characters there.
2. **Every signal is explainable.** Each signal id emitted by the engine needs an entry in `SIGNAL_COPY` (`lib/signal-copy.ts`) with both `en` and `ms`; a missing entry renders the raw id with no explanation (`signalCopy` fallback). The existing "keeps every result explainable" test only checks that evidence spans are non-empty, so copy coverage is **not** enforced by a test. As of this scan every lexicon and scenario id has copy; a test that cross-checks emitted ids against `SIGNAL_COPY` would be a worthwhile addition.
3. **Detected links are never anchors.** Do not render found URLs as `<a>` or auto-link them. Users must not be able to open a phishing page from the app.
4. **No server-side persistence.** Messages are not stored or logged on the server. History is browser `localStorage` only. Do not add logging of message text.
5. **The app never fetches the links it finds.** No outbound requests to URLs from user messages.
6. **Offline must keep working.** The rules engine must run with no API key and no network. AI failure must degrade gracefully (the route already returns `meta.reason`).
7. **Bilingual parity.** New user-visible text needs both English and Bahasa Melayu. `ms` is typed as `Dict`, so a missing key in `ms` is a type error. Keep that.
8. **Respect `prefers-reduced-motion`** for any new animation, and keep the `.btn` hover/press/disabled states.
9. **Regex lexicons** are stored as `String.raw` sources and compiled with flags `giu` at runtime. Test new patterns against benign text, not only scam text.

## Environment variables

Copy `.env.example` to `.env.local` (`.env*.local` is gitignored). Pick one provider; the first configured key wins unless `AI_PROVIDER` forces one.

Provider ids: `openai`, `groq`, `gemini`, `openrouter`, `deepseek`, `mistral`, `together`, `custom`, `ollama`. Keys: `OPENAI_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY` (also `GOOGLE_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`), `OPENROUTER_API_KEY`, `DEEPSEEK_API_KEY`, `MISTRAL_API_KEY`, `TOGETHER_API_KEY`. Overrides: `OPENAI_MODEL`, `OPENAI_BASE_URL`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `APP_URL` (OpenRouter referer). Env is read at startup, so restart the dev server after changes.

AI call details: `POST {baseUrl}/chat/completions`, temperature 0.2, `max_tokens` 1200, 30 s timeout, JSON mode first and one retry without it on HTTP 400. Output is validated with Zod; invalid output becomes `reason: "invalid-json"`.

## Gotchas observed in the code

- `AI_BASE_URL` and `AI_MODEL` are applied to **whichever provider is selected** (`withOverrides`), not only the `custom` one. Setting them alongside an OpenAI key redirects OpenAI traffic.
- Setting `AI_PROVIDER` to a known id selects it **even if that provider has no API key**; the request is then sent without an `Authorization` header and will probably fail with an `http-401`-style reason. An unknown id resolves to no provider (offline).
- Ollama is only used when `OLLAMA_BASE_URL` is set (or explicitly forced), so requests do not stall on a local server that is not running.
- The rate limiter is an in-process `Map`. It resets on restart and is not shared across serverless instances or multiple processes, so it is a soft guard only.
- `scenario.crypto_wallet` is detected but has no entry in `SCENARIO_FLOORS`, so it relies on its weight and bonuses to reach a band.
- `next-env.d.ts` is gitignored; it is generated by Next on first `dev` or `build`.
- If a build fails with `ENOENT` / `EINVAL` / `PageNotFoundError` inside `.next`, a dev server is still writing the same folder. Stop all `next dev` processes, delete `.next`, rebuild (see README troubleshooting; commands there are PowerShell).

## Testing conventions

- Tests live next to the engine in `lib/detection/analyze.test.ts` and call `analyzeText(text, lang)` directly.
- Vitest only includes `lib/**/*.test.ts`. There are no component or API route tests configured yet.
- For every new rule, add at least one **positive** test (it fires, with the expected level) and one **negative** test (a similar but legitimate message stays low). Existing tests already model this, for example a legitimate utility reminder staying low and a small personal transfer not being flagged.
- Assert on signal/scenario ids and levels, not on exact scores, unless the score is the point of the test.

## Definition of done

- `npm run typecheck` and `npm test` pass.
- New signal ids have `en` and `ms` copy (nothing enforces this automatically, so check by hand); new UI strings exist in both dictionaries.
- Positive and negative tests added for detection changes.
- README updated if user-visible behavior, env vars, scripts or structure changed.
- No new network calls from the browser to third parties, no logging of message text, no clickable detected links.

## Out of scope unless asked

Accounts or login, server-side storage of messages, fetching or sandboxing URLs, image/OCR/voice input, and non-text channels. Several of these are on the roadmap (see `prd.md`) and should be designed deliberately, not slipped into an unrelated change.
