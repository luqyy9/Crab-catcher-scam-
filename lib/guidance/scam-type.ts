import type { AnalysisResult } from "../detection/types";
import type { ScamType } from "./types";

export interface ScamTypeResult {
  type: ScamType;
  /** Scenario or signal ids that caused the classification. Useful in tests. */
  matched: string[];
}

/**
 * Map the engine's evidence to one plain scam type. This drives which steps,
 * don'ts and contacts appear first. Order matters: more specific scripts win
 * over general money requests.
 */
export function detectScamType(result: AnalysisResult): ScamTypeResult {
  const scenarios = new Set(result.scenarios.map((scenario) => scenario.id));
  const signals = new Set(result.signals.map((signal) => signal.id));
  const categories = new Set(result.signals.map((signal) => signal.category));

  const matched: string[] = [];

  const hasScenario = (id: string): boolean => {
    if (!scenarios.has(id)) return false;
    matched.push(id);
    return true;
  };

  if (hasScenario("scenario.safe_account")) {
    return { type: "authority_impersonation", matched };
  }

  if (hasScenario("scenario.tech_support")) {
    return { type: "tech_support", matched };
  }

  if (hasScenario("scenario.parcel_fee")) {
    return { type: "parcel_delivery", matched };
  }

  if (
    hasScenario("scenario.investment") ||
    hasScenario("scenario.crypto_wallet") ||
    signals.has("too_good.investment")
  ) {
    if (signals.has("too_good.investment")) matched.push("too_good.investment");
    return { type: "investment", matched };
  }

  if (hasScenario("scenario.job_task") || signals.has("too_good.task_job")) {
    if (signals.has("too_good.task_job")) matched.push("too_good.task_job");
    return { type: "job", matched };
  }

  if (hasScenario("scenario.romance")) {
    return { type: "romance", matched };
  }

  if (
    hasScenario("scenario.otp_theft") ||
    hasScenario("scenario.account_takeover")
  ) {
    return { type: "bank_phishing", matched };
  }

  if (
    categories.has("credential") &&
    (categories.has("impersonation") || categories.has("link"))
  ) {
    matched.push("credential+impersonation");
    return { type: "bank_phishing", matched };
  }

  if (categories.has("credential")) {
    matched.push("credential");
    return { type: "bank_phishing", matched };
  }

  return { type: "general", matched };
}
