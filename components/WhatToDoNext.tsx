"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLang } from "./Providers";
import { buildGuidance } from "@/lib/guidance/build";
import type { AnalysisResult } from "@/lib/detection/types";

const PROGRESS_KEY = "crabcatcher.guidance.v1";

interface WhatToDoNextProps {
  text: string;
  result: AnalysisResult | null;
  /** Show the lighter "could not check" version even when no result exists. */
  forceMode?: "could-not-check";
}

function readProgress(fingerprint: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${PROGRESS_KEY}:${fingerprint}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeProgress(fingerprint: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${PROGRESS_KEY}:${fingerprint}`, JSON.stringify(ids));
  } catch {
    // Private mode or a full quota: progress is a convenience, not a requirement.
  }
}

/** Turn an official phone string into a tap-to-call link on mobile. */
function telHref(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned.replace(/\D/g, "").length >= 3 ? `tel:${cleaned}` : null;
}

export function WhatToDoNext({ text, result, forceMode }: WhatToDoNextProps) {
  const { t, lang } = useLang();
  const plan = useMemo(
    () => buildGuidance(text, result, lang, forceMode),
    [text, result, lang, forceMode],
  );

  const [completed, setCompleted] = useState<string[]>([]);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const [copied, setCopied] = useState<"summary" | "safe" | null>(null);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setCompleted(readProgress(plan.fingerprint));
    setHydratedFor(plan.fingerprint);
  }, [plan.fingerprint]);

  useEffect(() => {
    if (hydratedFor !== plan.fingerprint) return;
    writeProgress(plan.fingerprint, completed);
  }, [completed, plan.fingerprint, hydratedFor]);

  useEffect(() => {
    setAnswers({});
  }, [plan.fingerprint]);

  const done = plan.checklist.filter((item) => completed.includes(item.id)).length;
  const total = plan.checklist.length;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  const toggle = useCallback((id: string) => {
    setCompleted((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }, []);

  const clear = useCallback(() => {
    setCompleted([]);
    writeProgress(plan.fingerprint, []);
  }, [plan.fingerprint]);

  const copy = useCallback(async (value: string, kind: "summary" | "safe") => {
    const legacyCopy = () => {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(area);
      return ok;
    };

    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      ok = legacyCopy();
    }

    if (!ok) return;
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1800);
  }, []);

  if (plan.mode === "safe") {
    return (
      <section className="panel border-safe/20 p-5" aria-labelledby="guidance-safe-title">
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-safe/30 bg-safe/10 text-safe">
            <ShieldIcon />
          </span>
          <h2 id="guidance-safe-title" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-safe/80">
            {t.guidanceSafeTitle}
          </h2>
        </div>

        <ul className="mt-3 space-y-2">
          {plan.safeReminders.map((reminder) => (
            <li key={reminder} className="flex gap-2 text-[12.5px] leading-5 text-mist">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-safe/70" />
              {reminder}
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[11px] leading-5 text-mist-2">{t.guidanceSafeNote}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copy(plan.reportSummary, "summary")}
            className="btn btn-ghost px-3 py-1.5 text-[11.5px]"
          >
            <CopyIcon />
            {copied === "summary" ? t.guidanceCopied : t.guidanceCopySummary}
          </button>
        </div>
      </section>
    );
  }

  const isCouldNotCheck = plan.mode === "could-not-check";
  const modeLabel = plan.mode === "likely-scam" ? t.riskHigh : t.riskMedium;
  const modeClass =
    plan.mode === "likely-scam"
      ? "border-danger/30 bg-danger/10 text-danger"
      : "border-warn/30 bg-warn/10 text-warn";

  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="guidance-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="guidance-title" className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-2">
            {isCouldNotCheck ? t.guidanceCouldNotCheckTitle : t.whatToDoNext}
          </h2>
          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${modeClass}`}>
            {isCouldNotCheck ? t.riskMediumHint : modeLabel}
          </span>
          <span className="inline-flex items-center rounded-full border border-line bg-panel-2 px-2 py-0.5 text-[10.5px] text-mist">
            {plan.scamTypeLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void copy(plan.reportSummary, "summary")}
          className="btn btn-ghost px-3 py-1.5 text-[11.5px]"
        >
          <CopyIcon />
          {copied === "summary" ? t.guidanceCopied : t.guidanceCopySummary}
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-abyss/60 p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mist-2">
          {t.guidanceSummaryLabel}
        </p>
        <p className="mt-1.5 text-[13.5px] leading-6 text-chalk/90">{plan.verdictSummary}</p>
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-safe">
            {t.guidanceDoNow}
          </h3>
          {total > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-mist-2" aria-live="polite">
                {done}/{total}
              </span>
              {done > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="btn btn-ghost px-2 py-1 text-[10.5px] text-mist"
                >
                  {t.guidanceClear}
                </button>
              )}
            </div>
          )}
        </div>

        {total > 0 && (
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
            aria-label={t.guidanceProgress}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-safe/70 to-safe transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}

        <ol className="mt-3 space-y-2">
          {plan.steps.map((step, index) => {
            const checked = completed.includes(step.id);
            return (
              <li key={step.id}>
                <label className="flex cursor-pointer gap-3 rounded-xl border border-line bg-abyss/50 p-3 transition-colors hover:border-line-2 hover:bg-panel-2/60">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-safe/30 bg-safe/10 font-mono text-[11px] font-semibold text-safe">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13px] font-semibold leading-5 ${checked ? "text-mist-2 line-through" : "text-chalk"}`}>
                      {step.text}
                    </span>
                    <span className="mt-1 block text-[11.5px] leading-5 text-mist">
                      <span className="font-medium text-mist-2">{t.guidanceWhy}: </span>
                      {step.reason}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(step.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-safe"
                  />
                </label>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-5">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-danger/80">
          {t.guidanceDont}
        </h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {plan.donts.map((item) => (
            <li key={item.id} className="rounded-xl border border-danger/20 bg-danger/5 p-3">
              <div className="flex gap-2">
                <span className="mt-[3px] text-danger" aria-hidden>
                  <MinusIcon />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold leading-5 text-chalk/90">{item.text}</p>
                  <p className="mt-1 text-[11.5px] leading-5 text-mist">
                    <span className="font-medium text-danger/80">{t.guidanceWhy}: </span>
                    {item.reason}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {plan.branches.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-warn">
            {t.guidanceIfAlready}
          </h3>
          <div className="mt-2 space-y-2">
            {plan.branches.map((branch) => {
              const answer = answers[branch.id];
              return (
                <div key={branch.id} className="rounded-xl border border-line bg-abyss/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-medium leading-5 text-chalk/90">{branch.question}</p>
                    <div className="flex gap-1.5" role="group" aria-label={branch.question}>
                      <button
                        type="button"
                        aria-pressed={answer === true}
                        onClick={() => setAnswers((current) => ({ ...current, [branch.id]: true }))}
                        className={`btn px-2.5 py-1 text-[11px] ${
                          answer === true
                            ? "border border-warn/50 bg-warn/15 text-warn"
                            : "border border-line bg-panel-2 text-mist hover:border-line-2 hover:text-chalk"
                        }`}
                      >
                        {t.guidanceYes}
                      </button>
                      <button
                        type="button"
                        aria-pressed={answer === false}
                        onClick={() => setAnswers((current) => ({ ...current, [branch.id]: false }))}
                        className={`btn px-2.5 py-1 text-[11px] ${
                          answer === false
                            ? "border border-safe/50 bg-safe/15 text-safe"
                            : "border border-line bg-panel-2 text-mist hover:border-line-2 hover:text-chalk"
                        }`}
                      >
                        {t.guidanceNo}
                      </button>
                    </div>
                  </div>

                  {answer === true && (
                    <ul className="mt-2.5 space-y-2 border-t border-line/70 pt-2.5">
                      {branch.steps.map((step) => (
                        <li key={step.id} className="flex gap-2">
                          <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-warn/80" />
                          <div>
                            <p className="text-[12px] leading-5 text-chalk/85">{step.text}</p>
                            <p className="text-[11px] leading-5 text-mist">{step.reason}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {answer === false && (
                    <p className="mt-2 text-[11.5px] text-safe/80">{t.guidanceNoAction}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-mist-2">
            {t.guidanceWarnTitle}
          </h3>
          <p className="mt-1 text-[11px] leading-5 text-mist-2">{t.guidanceWarnNote}</p>
          <pre tabIndex={0} className="mt-2 max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-abyss/70 p-3 font-mono text-[10.5px] leading-5 text-mist">
            {plan.defangedMessage}
          </pre>
          <button
            type="button"
            onClick={() => void copy(plan.defangedMessage, "safe")}
            className="btn btn-ghost mt-2 px-3 py-1.5 text-[11.5px]"
          >
            <LinkOffIcon />
            {copied === "safe" ? t.guidanceCopied : t.guidanceCopySafe}
          </button>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-mist-2">
            {t.guidanceContactsTitle}
          </h3>
          <ul className="mt-2 space-y-2">
            {plan.contacts.map((contact) => {
              const href =
                contact.website && /^https:\/\//i.test(contact.website) ? contact.website : undefined;
              const tel = contact.phone ? telHref(contact.phone) : null;
              return (
                <li key={contact.id} className="rounded-xl border border-line bg-abyss/50 p-3">
                  <p className="text-[12.5px] font-semibold text-chalk/90">{contact.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mist">
                    {contact.phone &&
                      (tel ? (
                        <a href={tel} className="font-mono text-signal underline-offset-2 hover:underline">
                          {contact.phone}
                        </a>
                      ) : (
                        <span className="font-mono text-signal">{contact.phone}</span>
                      ))}
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-signal underline decoration-signal/40 underline-offset-2 hover:decoration-signal"
                      >
                        {href.replace(/^https?:\/\//, "")}
                      </a>
                    )}
                  </div>
                  <p className="mt-1 text-[10.5px] text-mist-2">
                    {t.guidanceLastVerified}: <time dateTime={contact.lastVerified}>{contact.lastVerified}</time>
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[10.5px] leading-5 text-mist-2">{t.guidanceContactsNote}</p>
        </div>
      </div>

      <p className="mt-4 border-t border-line/70 pt-3 text-[10.5px] leading-5 text-mist-2">
        {t.guidancePrivacy}
      </p>
    </section>
  );
}

function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3 4.5 6v5.5c0 4.2 3 7.4 7.5 9.5 4.5-2.1 7.5-5.3 7.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function MinusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
      <path d="M5 12h14" />
    </svg>
  );
}

function LinkOffIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m3 3 18 18" />
      <path d="M10 6.5 12 4.5a4.2 4.2 0 0 1 6 6l-2 2" />
      <path d="M14 17.5 12 19.5a4.2 4.2 0 0 1-6-6l2-2" />
    </svg>
  );
}
