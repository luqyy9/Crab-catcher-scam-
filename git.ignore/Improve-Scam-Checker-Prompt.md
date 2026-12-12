# Prompt: Improve the Scam Checker's Link Check and Post-Scam Guidance

> Paste everything below the line into your coding agent (Claude Code, etc.).
> Attach or reference your project's .md file (README / spec / CLAUDE.md) so the agent reads it first.

---

## Role

You are a senior full-stack and security engineer. You are improving an existing web app that helps people check whether a message (SMS, WhatsApp, email) is a scam. Work defensively only: the goal is to protect users, not to build attack tooling.

## Context to read first (in this order)

1. **The provided .md file** (`<ATTACHED_MD_FILE>`): treat it as the source of truth for the app's purpose, stack, structure, conventions and current behaviour. Do not contradict it. If something in it is unclear or outdated, list it under "Assumptions" instead of guessing silently.
2. **The existing codebase**: find where messages are submitted, where links are extracted and checked, and where results and advice are shown. Summarise the current flow in 5-10 lines before changing anything.
3. **Zeek reference repo** (https://github.com/zeek/zeek): Zeek is a network analysis framework with application-layer protocol analyzers, a scripting language for site-specific policies, and stateful logging of network activity. Use it as a **reference and optional analysis engine**, not as a drop-in URL scanner. Look at its docs, `scripts/` and logging/notice/intel concepts to borrow ideas and, where appropriate, run it in an isolated sandbox. Do not vendor or copy large parts of the repo; respect its BSD license if you reuse anything.

## Goal 1: Improve the link check

Make link analysis more accurate, explainable and safe.

**1. Extraction and normalisation**
- Extract every URL, including obfuscated ones (`hxxp`, `[.]`, spaces, Unicode lookalikes, shortened links, QR-code text, and links hidden in HTML anchors).
- Normalise: lowercase host, punycode/IDN decode, strip tracking parameters for comparison, resolve redirects with a hop limit and timeout.

**2. Static checks (no network contact with the target)**
- Lookalike and typosquat detection against a list of brands and banks relevant to the app's region (read the .md file for which region/language).
- Suspicious TLDs, very new domains (WHOIS/RDAP age), IP-address hosts, excessive subdomains, `@` tricks, mismatched display text vs real href.
- URL shortener and redirect-chain expansion.
- Check against reputation feeds already used by the app, and add at least one more free source if the .md file allows (e.g. Google Safe Browsing, PhishTank/OpenPhish, URLhaus).

**3. Dynamic checks via Zeek (optional module, off by default)**
- Design an isolated analysis worker (container, no access to internal networks, egress-restricted, hard CPU/time limits, ephemeral storage) that fetches the URL, captures traffic (pcap), and runs Zeek over it.
- Parse Zeek's logs (`conn.log`, `dns.log`, `http.log`, `ssl.log`, `files.log`, `notice.log`, `intel.log`) into signals such as: redirect count, final host differs from the shown host, newly registered or odd DNS patterns, self-signed or mismatched TLS certificates, executable or archive downloads, and credential-form POSTs to a different domain.
- Write a small Zeek script (or config) that raises a `Notice` for those signals and feeds the Intel framework with known-bad domains from the app's own blocklist.
- Never execute downloaded files. Never run the worker on the app's own host network. Document the threat model.

**4. Scoring and explanation**
- Combine signals into a transparent score and a verdict: `Likely safe`, `Suspicious`, `Likely scam`, `Could not check`.
- Every verdict must list the concrete reasons in plain language ("This domain was registered 3 days ago"), not just a number.
- Be honest about uncertainty. Never say "safe" just because nothing was found; say "no warning signs found, but stay careful".
- Cache results, rate-limit the endpoint, and handle timeouts and unreachable links gracefully.

## Goal 2: What to do after receiving a scam message

Add a clear, calm, step-by-step guidance screen shown after a message is judged suspicious or likely scam. Tailor the steps to the scam type detected (bank/phishing, parcel/delivery, investment, romance, job, impersonation of authorities, tech support, etc.).

**Immediate steps (always shown)**
1. Don't click, reply, call the number in the message, or send any code (OTP/TAC).
2. Don't forward the message with the link live.
3. Screenshot it (including sender, time and URL) as evidence.
4. Block and report the sender in the messaging app.

**If the user already clicked or acted** (ask with simple yes/no questions, then branch)
- Clicked only: close the page, clear browser data, run a device scan, change passwords for any site visited.
- Entered a password: change it right away, enable 2FA, check for forwarding rules or new devices.
- Shared bank or card details: call the bank's official number (from the card or the bank's website, not from the message) to freeze the card or account.
- Shared an OTP or lost money: contact the bank immediately and report quickly, because speed matters.
- Installed an app or file: disconnect from the internet, remove it, and scan the device.

**Reporting and recovery**
- Show region-specific official channels (read the region from the .md file or ask the user to pick a country). If the app targets Malaysia, include the relevant national authorities and hotlines, but **verify the current official contact details from official sources before hard-coding them**, and put them in a config or data file that is easy to update, with a "last verified" date.
- Offer a one-click "copy a report summary" that bundles the sender, the message text, the URLs, the verdict and the reasons.
- Add a short checklist the user can tick off, with progress saved locally.
- Add a "warn others" option that produces a safe, defanged version of the message (links broken like `hxxp://example[.]com`).

**Tone and accessibility**
- Plain, non-technical language, short sentences, no blame.
- Support the app's existing languages; if only one exists, structure the text so translation is easy.
- Keyboard and screen-reader friendly. Works on mobile first.

## Engineering requirements

- Make the smallest sensible changes that fit the existing architecture and style from the .md file. No rewrites unless justified.
- Treat all user input and fetched content as untrusted: sanitise output, prevent XSS and SSRF (block private IP ranges and metadata endpoints in the fetcher), validate URLs server-side.
- Privacy: don't log full message bodies unnecessarily, let users delete their submission, and state what is stored.
- Add unit tests for URL extraction, normalisation, lookalike detection and scoring, plus a test set of known-safe and known-bad **example** URLs (use reserved or defanged examples, never live malicious links).
- Add configuration flags for the Zeek module, and document how to enable it, its resource needs, and its limits.
- Update the README / the provided .md file with the new behaviour.

## Process

1. Read the .md file, then the code. Output a short **current-state summary** and a list of **assumptions and open questions**.
2. Propose a **plan** (files to change, new modules, data flow diagram in text, risks). Wait for confirmation only if a decision is truly blocking; otherwise proceed.
3. Implement in small, reviewable steps. Run the tests after each step.
4. Finish with: what changed, how to run and test it, what remains uncertain, and suggested next improvements.

## Definition of done

- Links are extracted, normalised and checked with explainable reasons, and edge cases (shorteners, IDN, redirects, timeouts) are handled.
- The optional Zeek sandbox module runs end-to-end on a sample URL and produces parsed signals, and is safely isolated.
- The post-scam guidance screen branches by scam type and by what the user already did, with verified, up-to-date reporting contacts.
- Tests pass, docs are updated, and no secrets or live malicious URLs are committed.
