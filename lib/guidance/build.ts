import { describeChat } from "../detection/chat";
import type { AnalysisResult, Lang } from "../detection/types";
import { extractLinks } from "../detection/urls";
import { signalCopy } from "../signal-copy";
import {
  BRANCHES,
  CONTACTS,
  COULD_NOT_CHECK,
  DONT_DOS,
  REPORT_LABELS,
  SAFE_REMINDERS,
  SAFE_SCAM_TYPE,
  SCAM_TYPE_PLAYBOOKS,
  STEPS,
  UNKNOWN_SCAM_TYPE,
  VERDICT_LABELS,
} from "./config";
import { detectScamType } from "./scam-type";
import type {
  BranchDef,
  GuidanceBranch,
  GuidanceContact,
  GuidanceItem,
  GuidanceItemDef,
  GuidanceMode,
  GuidancePlan,
  ScamType,
} from "./types";

// Matches the analyzer's maximum input. The message is only kept in memory for
// this report; the guidance feature never persists it.
const MAX_TEXT = 12000;

/**
 * Strip characters that are invisible or can break copied reports. Rendering
 * still goes through React, which escapes HTML, so this is defence in depth,
 * not the only XSS protection.
 */
export function sanitizePlainText(value: string, max = MAX_TEXT): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u200B-\u200D\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

/** Break a URL so it cannot be clicked when copied into a chat or email. */
export function defangUrl(raw: string): string {
  const withScheme = raw
    .replace(/^https:\/\//i, "hxxps[:]//")
    .replace(/^http:\/\//i, "hxxp[:]//")
    .replace(/:\/\//g, "[:]//");
  return withScheme.replace(/\./g, "[.]");
}

/** Return a copy of the message where every detected link is defanged. */
export function defangMessage(text: string): string {
  const links = extractLinks(text).sort((a, b) => b.start - a.start);
  let out = text;
  for (const link of links) {
    out = `${out.slice(0, link.start)}${defangUrl(link.raw)}${out.slice(link.end)}`;
  }
  return out;
}

function exportedSpeakers(text: string): string[] {
  const re = /\]\s*([^\n:()]{2,40}?)(?:\s*\([^)]*\))?\s*:/g;
  const names: string[] = [];
  for (const match of text.matchAll(re)) {
    const name = match[1]?.trim();
    if (!name) continue;
    if (!names.some((item) => item.toLowerCase() === name.toLowerCase())) names.push(name);
    if (names.length >= 3) break;
  }
  return names;
}

export function extractSender(text: string, lang: Lang): string {
  const chat = describeChat(text);
  if (chat.speakers.length > 0) {
    return sanitizePlainText(chat.speakers.slice(0, 3).join(", "), 120);
  }

  // Exported chats put the name after the timestamp, e.g.
  // "[27/11/2026, 10:31 PM] Sarah Lim (+60 11-2233 4455): ...".
  const exported = exportedSpeakers(text);
  if (exported.length > 0) return sanitizePlainText(exported.join(", "), 120);

  const header = /^\s*(?:from|dari)\s*:\s*(.+)$/im.exec(text);
  if (header?.[1]) return sanitizePlainText(header[1], 120);

  const phone = /(?:\+?6?0?1\d[\d\s()-]{6,}\d|\b\d{3}[- ]\d{3}[- ]\d{4}\b)/.exec(text);
  if (phone?.[0]) return sanitizePlainText(phone[0], 40);

  return lang === "ms" ? "Pengirim tidak diketahui" : "Unknown sender";
}

export function fingerprintFor(text: string, result: AnalysisResult | null): string {
  const source = [
    text,
    result?.level ?? "none",
    result?.score ?? 0,
    ...(result?.scenarios.map((scenario) => scenario.id) ?? []),
  ].join("|");

  let hash = 5381;
  for (let index = 0; index < source.length; index += 1) {
    hash = ((hash << 5) + hash + source.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
}

function resolveItem(def: GuidanceItemDef, lang: Lang): GuidanceItem {
  return { id: def.id, text: def.text[lang], reason: def.reason[lang] };
}

function resolveStep(id: string, lang: Lang): GuidanceItem | null {
  const def = STEPS[id];
  return def ? resolveItem(def, lang) : null;
}

function orderDonts(focus: string[], lang: Lang, only?: string[]): GuidanceItem[] {
  const allowed = only ? new Set(only) : null;
  const byId = new Map(DONT_DOS.filter((item) => !allowed || allowed.has(item.id)).map((item) => [item.id, item]));
  const ordered: GuidanceItemDef[] = [];

  for (const id of focus) {
    const item = byId.get(id);
    if (!item) continue;
    ordered.push(item);
    byId.delete(id);
  }
  for (const item of byId.values()) ordered.push(item);

  return ordered.map((item) => resolveItem(item, lang));
}

function resolveContacts(type: ScamType, lang: Lang): GuidanceContact[] {
  const playbook = SCAM_TYPE_PLAYBOOKS[type];
  const seen = new Set<string>();
  const contacts: GuidanceContact[] = [];

  for (const id of playbook.contactIds) {
    if (seen.has(id)) continue;
    const contact = CONTACTS.find((item) => item.id === id);
    if (!contact) continue;
    seen.add(id);
    contacts.push({
      id: contact.id,
      name: contact.name,
      phone: contact.phone,
      website: contact.website,
      email: contact.email,
      lastVerified: contact.lastVerified,
    });
  }

  return contacts;
}

function topReason(result: AnalysisResult, lang: Lang): string {
  const scenario = result.scenarios[0];
  if (scenario) return signalCopy(scenario.id, lang).title;

  const signal =
    result.signals.find((item) => item.category !== "link" || result.urls.length > 0) ??
    result.signals[0];
  return signal ? signalCopy(signal.id, lang).title : "";
}

function verdictSummary(result: AnalysisResult, lang: Lang, type: ScamType): string {
  const label = SCAM_TYPE_PLAYBOOKS[type].label[lang];
  const reason = topReason(result, lang);

  if (result.level === "high") {
    return reason
      ? lang === "ms"
        ? `Mesej ini menunjukkan corak ${label.toLowerCase()} yang biasa: ${reason}. Anggap ia penipuan dan jangan bertindak ke atasnya.`
        : `This message shows a common ${label.toLowerCase()} pattern: ${reason}. Treat it as a scam and do not act on it.`
      : lang === "ms"
        ? `Mesej ini menunjukkan corak ${label.toLowerCase()} yang biasa. Anggap ia penipuan dan jangan bertindak ke atasnya.`
        : `This message shows a common ${label.toLowerCase()} pattern. Treat it as a scam and do not act on it.`;
  }

  if (result.level === "medium") {
    return reason
      ? lang === "ms"
        ? `Sebahagian mesej ini kelihatan mencurigakan kerana tanda ini: ${reason}. Sahkan melalui saluran rasmi sebelum bertindak.`
        : `Parts of this message look suspicious because of this sign: ${reason}. Check it through an official channel before you do anything.`
      : lang === "ms"
        ? "Sebahagian mesej ini kelihatan mencurigakan. Sahkan melalui saluran rasmi sebelum bertindak."
        : "Parts of this message look suspicious. Check it through an official channel before you do anything.";
  }

  return lang === "ms"
    ? "Tiada tanda penipuan kuat ditemui, tetapi skor rendah bukan jaminan keselamatan. Sentiasa berhati-hati."
    : "No strong scam signs were found, but a low score is not a guarantee of safety. Stay careful.";
}

function buildBranches(lang: Lang, order?: string[]): GuidanceBranch[] {
  const remaining = new Map(BRANCHES.map((branch) => [branch.id, branch]));
  const ordered: BranchDef[] = [];

  for (const id of order ?? []) {
    const branch = remaining.get(id);
    if (!branch) continue;
    ordered.push(branch);
    remaining.delete(id);
  }
  for (const branch of remaining.values()) ordered.push(branch);

  return ordered.map((branch) => ({
    id: branch.id,
    question: branch.question[lang],
    steps: branch.steps.map((step) => resolveItem(step, lang)),
  }));
}

function buildReportSummary(
  text: string,
  result: AnalysisResult | null,
  plan: Pick<GuidancePlan, "scamTypeLabel" | "steps">,
  lang: Lang,
  extraActions: string[] = [],
  actionsLabel?: string,
  extraReasons: string[] = [],
): string {
  const labels = REPORT_LABELS[lang];
  const actions = plan.steps.length > 0 ? plan.steps.map((step) => step.text) : extraActions;
  const verdict = result
    ? VERDICT_LABELS[result.level][lang]
    : lang === "ms"
      ? "Tidak dapat disemak"
      : "Could not check";
  const score = result ? ` (${result.score}/100)` : "";
  const reasons = result
    ? result.signals.map((signal) => `- ${signalCopy(signal.id, lang).title}`)
    : extraReasons.map((reason) => `- ${reason}`);
  const links = result
    ? result.urls.map((url) => `- ${defangUrl(url.display)} (${url.risk})`)
    : [];

  return [
    `${labels.title}`,
    `${labels.verdict}: ${verdict}${score}`,
    `${labels.scamType}: ${plan.scamTypeLabel}`,
    `${labels.sender}: ${extractSender(text, lang)}`,
    "",
    `${labels.message}:`,
    defangMessage(sanitizePlainText(text)),
    "",
    `${labels.links}:`,
    ...(links.length > 0 ? links : [lang === "ms" ? "- Tiada" : "- None"]),
    "",
    `${labels.reasons}:`,
    ...(reasons.length > 0 ? reasons : [lang === "ms" ? "- Tiada" : "- None"]),
    "",
    `${actionsLabel ?? labels.doNow}:`,
    ...actions.map((action, index) => `${index + 1}. ${action}`),
  ].join("\n");
}

/**
 * Build the complete "What to do next" plan. This is a pure function so it can
 * be unit-tested without a browser.
 */
export function buildGuidance(
  text: string,
  result: AnalysisResult | null,
  lang: Lang,
  forceMode?: "could-not-check",
): GuidancePlan {
  const fingerprint = fingerprintFor(text, result);
  const mode: GuidanceMode = forceMode ?? (!result ? "could-not-check" : result.level === "high" ? "likely-scam" : result.level === "medium" ? "suspicious" : "safe");

  if (mode === "safe" && result) {
    return {
      mode,
      scamType: "general",
      scamTypeLabel: SAFE_SCAM_TYPE[lang],
      verdictSummary: verdictSummary(result, lang, "general"),
      steps: [],
      donts: [],
      branches: [],
      contacts: [],
      checklist: [],
      safeReminders: SAFE_REMINDERS.map((item) => item[lang]),
      defangedMessage: defangMessage(sanitizePlainText(text)),
      reportSummary: buildReportSummary(
        text,
        result,
        { scamTypeLabel: SAFE_SCAM_TYPE[lang], steps: [] },
        lang,
        SAFE_REMINDERS.map((item) => item[lang]),
        REPORT_LABELS[lang].stayCareful,
      ),
      fingerprint,
      lang,
    };
  }

  if (mode === "could-not-check" || !result) {
    const steps = COULD_NOT_CHECK.steps
      .map((id) => resolveStep(id, lang))
      .filter((step): step is GuidanceItem => Boolean(step));

    return {
      mode: "could-not-check",
      scamType: "general",
      scamTypeLabel: UNKNOWN_SCAM_TYPE[lang],
      verdictSummary: COULD_NOT_CHECK.summary[lang],
      steps,
      donts: orderDonts(COULD_NOT_CHECK.dontIds, lang, COULD_NOT_CHECK.dontIds),
      branches: [],
      contacts: resolveContacts("general", lang),
      checklist: steps,
      safeReminders: [],
      defangedMessage: defangMessage(sanitizePlainText(text)),
      reportSummary: buildReportSummary(
        text,
        null,
        { scamTypeLabel: UNKNOWN_SCAM_TYPE[lang], steps },
        lang,
        [],
        undefined,
        [COULD_NOT_CHECK.summary[lang]],
      ),
      fingerprint,
      lang,
    };
  }

  const scamType = detectScamType(result).type;
  const playbook = SCAM_TYPE_PLAYBOOKS[scamType];
  const steps = playbook.stepOrder
    .slice(0, 5)
    .map((id) => resolveStep(id, lang))
    .filter((step): step is GuidanceItem => Boolean(step));

  return {
    mode,
    scamType,
    scamTypeLabel: playbook.label[lang],
    verdictSummary: verdictSummary(result, lang, scamType),
    steps,
    donts: orderDonts(playbook.focusDontIds, lang),
    branches: buildBranches(lang, playbook.branchOrder),
    contacts: resolveContacts(scamType, lang),
    checklist: steps,
    safeReminders: [],
    defangedMessage: defangMessage(sanitizePlainText(text)),
    reportSummary: buildReportSummary(
      text,
      result,
      { scamTypeLabel: playbook.label[lang], steps },
      lang,
    ),
    fingerprint,
    lang,
  };
}
