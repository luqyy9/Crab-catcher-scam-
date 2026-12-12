import type { Lang } from "../detection/types";

/**
 * Guidance is deliberately data-driven. The UI never hard-codes a step, a
 * reason or a "don't". Everything lives in `config.ts` so it can be reviewed,
 * translated and updated without touching components.
 */

export type ScamType =
  | "bank_phishing"
  | "parcel_delivery"
  | "investment"
  | "job"
  | "romance"
  | "authority_impersonation"
  | "tech_support"
  | "general";

export type GuidanceMode = "safe" | "suspicious" | "likely-scam" | "could-not-check";

export interface LocalizedText {
  en: string;
  ms: string;
}

export interface GuidanceItemDef {
  id: string;
  text: LocalizedText;
  reason: LocalizedText;
}

export interface BranchDef {
  id: string;
  question: LocalizedText;
  steps: GuidanceItemDef[];
}

export interface ContactDef {
  id: string;
  name: string;
  phone?: string;
  website?: string;
  email?: string;
  /** ISO date. Update this whenever the details are checked. */
  lastVerified: string;
  /** Official pages used to verify the contact. */
  sources: string[];
  /** Scam types where this contact should appear first. */
  types: ScamType[];
}

export interface ScamTypePlaybook {
  label: LocalizedText;
  /** Ordered step ids. The first five are shown. */
  stepOrder: string[];
  /** Don't ids to show first for this scam type. */
  focusDontIds: string[];
  /** Branch ids in the order most useful for this scam type. */
  branchOrder?: string[];
  /** Contact ids to show for this scam type. */
  contactIds: string[];
}

export interface GuidanceItem {
  id: string;
  text: string;
  reason: string;
}

export interface GuidanceBranch {
  id: string;
  question: string;
  steps: GuidanceItem[];
}

export interface GuidanceContact {
  id: string;
  name: string;
  phone?: string;
  website?: string;
  email?: string;
  lastVerified: string;
}

export interface GuidancePlan {
  mode: GuidanceMode;
  scamType: ScamType;
  scamTypeLabel: string;
  verdictSummary: string;
  steps: GuidanceItem[];
  donts: GuidanceItem[];
  branches: GuidanceBranch[];
  contacts: GuidanceContact[];
  checklist: GuidanceItem[];
  safeReminders: string[];
  defangedMessage: string;
  reportSummary: string;
  /**
   * Non-reversible local key for checklist progress. The message text itself
   * is never persisted by the guidance feature.
   */
  fingerprint: string;
  lang: Lang;
}
