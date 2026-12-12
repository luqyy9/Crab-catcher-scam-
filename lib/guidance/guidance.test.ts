import { describe, expect, it } from "vitest";
import { analyzeText } from "../detection/analyze";
import {
  buildGuidance,
  defangMessage,
  defangUrl,
  extractSender,
  fingerprintFor,
  sanitizePlainText,
} from "./build";
import {
  BRANCHES,
  CONTACTS,
  DONT_DOS,
  SCAM_TYPE_PLAYBOOKS,
  STEPS,
} from "./config";
import { detectScamType } from "./scam-type";
import type { ScamType } from "./types";

const typeOf = (text: string): ScamType => detectScamType(analyzeText(text, "en")).type;

describe("scam-type detection", () => {
  it("detects bank phishing from a fake bank link and credential request", () => {
    expect(
      typeOf(
        "URGENT: Your Maybank account will be suspended. Verify your account at http://maybank-secure-verify.xyz/login",
      ),
    ).toBe("bank_phishing");
  });

  it("detects parcel delivery scams", () => {
    expect(
      typeOf(
        "Pos Malaysia: Your parcel is held at customs. Pay the RM4.50 clearance fee at https://posmy-parcel.top/pay within 24 hours.",
      ),
    ).toBe("parcel_delivery");
  });

  it("detects investment scams", () => {
    expect(
      typeOf(
        "Join our VIP trading group. Members make a guaranteed 18% profit every week. Top up RM500 today.",
      ),
    ).toBe("investment");
  });

  it("detects job and task scams", () => {
    expect(
      typeOf(
        "Part-time job: complete simple orders and earn RM30 per task. Top up RM100 to unlock your commission.",
      ),
    ).toBe("job");
  });

  it("detects romance scams", () => {
    expect(
      typeOf("My love, I am a soldier overseas. I need money for a flight to see you."),
    ).toBe("romance");
  });

  it("detects authority impersonation", () => {
    expect(
      typeOf(
        "I am Officer Lim from PDRM. Transfer your money to a safe account for investigation.",
      ),
    ).toBe("authority_impersonation");
  });

  it("detects tech support scams", () => {
    expect(
      typeOf(
        "Microsoft support: your computer is infected with a virus. Install AnyDesk so we can help.",
      ),
    ).toBe("tech_support");
  });

  it("falls back to general for an ordinary message", () => {
    expect(typeOf("Hi, are we still meeting at the library at 5?")).toBe("general");
  });
});

describe("guidance plan branching", () => {
  it("builds a full likely-scam plan with steps, don'ts and every branch", () => {
    const text =
      "URGENT: Your Maybank account will be suspended. Verify your account at http://maybank-secure-verify.xyz/login";
    const result = analyzeText(text, "en");
    const plan = buildGuidance(text, result, "en");

    expect(plan.mode).toBe("likely-scam");
    expect(plan.scamType).toBe("bank_phishing");
    expect(plan.steps.length).toBeGreaterThanOrEqual(3);
    expect(plan.steps.length).toBeLessThanOrEqual(5);
    expect(plan.steps[0].id).toBe("stop");
    expect(plan.steps.map((step) => step.id)).toContain("bank_official");
    expect(plan.steps.every((step) => step.text.length > 0 && step.reason.length > 0)).toBe(true);

    expect(plan.donts).toHaveLength(10);
    expect(plan.donts.every((item) => item.text.length > 0 && item.reason.length > 0)).toBe(true);
    expect(plan.donts[0].id).toBe("dont.otp");

    expect(plan.branches.map((branch) => branch.id)).toEqual([
      "bank_details",
      "otp_or_money",
      "clicked",
      "password",
      "installed",
    ]);
    expect(plan.contacts.map((contact) => contact.id)).toContain("nsrc");
  });

  it("uses a lighter safe plan with a stay-careful reminder", () => {
    const text =
      "Hi, this is Aisyah from the IIUM library. Your reserved book is ready for pickup at counter 2 until Friday.";
    const result = analyzeText(text, "en");
    const plan = buildGuidance(text, result, "en");

    expect(plan.mode).toBe("safe");
    expect(plan.safeReminders.length).toBeGreaterThan(0);
    expect(plan.safeReminders.join(" ")).toMatch(/not a guarantee/i);
    expect(plan.steps).toHaveLength(0);
    expect(plan.reportSummary).toContain("Stay careful:");
    expect(plan.reportSummary).toContain("No strong scam signs");
  });

  it("uses a suspicious plan for a medium verdict", () => {
    const base = analyzeText("Please confirm your account details.", "en");
    const plan = buildGuidance("Please confirm your account details.", { ...base, level: "medium" }, "en");

    expect(plan.mode).toBe("suspicious");
    expect(plan.steps.length).toBeGreaterThan(0);
    expect(plan.branches).toHaveLength(5);
  });

  it("handles a could-not-check result without pretending it is safe", () => {
    const plan = buildGuidance("Some text we could not analyze", null, "en", "could-not-check");

    expect(plan.mode).toBe("could-not-check");
    expect(plan.verdictSummary).toMatch(/does not mean the message is safe/i);
    expect(plan.steps.length).toBeGreaterThanOrEqual(3);
    expect(plan.donts.length).toBeGreaterThanOrEqual(3);
    expect(plan.branches).toHaveLength(0);
    expect(plan.reportSummary).toContain("Could not check");
    expect(plan.reportSummary).toContain("does not mean the message is safe");
  });

  it("puts type-specific steps first", () => {
    const parcel = buildGuidance(
      "Pos Malaysia: your parcel is held at customs. Pay the RM4.50 fee at https://posmy-parcel.top/pay",
      analyzeText(
        "Pos Malaysia: your parcel is held at customs. Pay the RM4.50 fee at https://posmy-parcel.top/pay",
        "en",
      ),
      "en",
    );
    expect(parcel.steps.map((step) => step.id)).toContain("courier_official");

    const tech = buildGuidance(
      "Microsoft support: your computer is infected. Install AnyDesk.",
      analyzeText("Microsoft support: your computer is infected. Install AnyDesk.", "en"),
      "en",
    );
    expect(tech.steps.map((step) => step.id)).toContain("tech_disconnect");
    expect(tech.branches[0].id).toBe("installed");
  });
});

describe("report summary and defanging", () => {
  const chat = [
    "[27/11/2026, 10:31 PM] Sarah Lim (+60 11-2233 4455): Your parcel is stuck at customs.",
    "[27/11/2026, 10:32 PM] Sarah Lim: Transfer RM85 to Maybank 512345678901.",
  ].join("\n");

  it("includes sender, verdict, defanged message, links and reasons", () => {
    const result = analyzeText(chat, "en");
    const plan = buildGuidance(chat, result, "en");

    expect(plan.reportSummary).toContain("Sender: Sarah Lim");
    expect(plan.reportSummary).toContain("Verdict:");
    expect(plan.reportSummary).toContain("Message (links defanged):");
    expect(plan.reportSummary).toContain("Reasons:");
    expect(plan.reportSummary).not.toContain("https://");
    expect(plan.reportSummary).not.toContain("http://");
  });

  it("defangs URLs and whole messages", () => {
    expect(defangUrl("https://evil.example/login")).toBe("hxxps[:]//evil[.]example/login");
    expect(defangUrl("http://evil.example")).toBe("hxxp[:]//evil[.]example");
    expect(defangMessage("Click https://evil.example/login and www.bad.example now")).toBe(
      "Click hxxps[:]//evil[.]example/login and www[.]bad[.]example now",
    );
  });

  it("extracts a sender from a chat transcript and strips controls from text", () => {
    expect(extractSender(chat, "en")).toBe("Sarah Lim");
    expect(sanitizePlainText("  a\u0000b\r\n\r\n\r\nc  ")).toBe("ab\n\nc");
    expect(sanitizePlainText("x".repeat(20), 5)).toBe("xxxxx");
    expect(sanitizePlainText("safe\u202Etxet\u2066")).toBe("safetxet");
  });

  it("creates a stable fingerprint without storing the message", () => {
    const result = analyzeText(chat, "en");
    expect(fingerprintFor(chat, result)).toBe(fingerprintFor(chat, result));
    expect(fingerprintFor(chat, result)).not.toBe(fingerprintFor(`${chat} extra`, result));
  });
});

describe("guidance config loading", () => {
  it("has every don't with English and Malay text plus a reason", () => {
    expect(DONT_DOS).toHaveLength(10);
    expect(new Set(DONT_DOS.map((item) => item.id)).size).toBe(DONT_DOS.length);
    for (const item of DONT_DOS) {
      expect(item.text.en.length).toBeGreaterThan(0);
      expect(item.text.ms.length).toBeGreaterThan(0);
      expect(item.reason.en.length).toBeGreaterThan(0);
      expect(item.reason.ms.length).toBeGreaterThan(0);
    }
  });

  it("has complete step and branch content in both languages", () => {
    for (const step of Object.values(STEPS)) {
      expect(step.text.en.length).toBeGreaterThan(0);
      expect(step.text.ms.length).toBeGreaterThan(0);
      expect(step.reason.en.length).toBeGreaterThan(0);
      expect(step.reason.ms.length).toBeGreaterThan(0);
    }

    expect(BRANCHES).toHaveLength(5);
    for (const branch of BRANCHES) {
      expect(branch.question.en.length).toBeGreaterThan(0);
      expect(branch.question.ms.length).toBeGreaterThan(0);
      expect(branch.steps.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("has a 3-5 step playbook for every scam type", () => {
    const types: ScamType[] = [
      "bank_phishing",
      "parcel_delivery",
      "investment",
      "job",
      "romance",
      "authority_impersonation",
      "tech_support",
      "general",
    ];

    for (const type of types) {
      const playbook = SCAM_TYPE_PLAYBOOKS[type];
      expect(playbook).toBeDefined();
      expect(playbook.stepOrder.length).toBeGreaterThanOrEqual(3);
      expect(playbook.stepOrder.length).toBeLessThanOrEqual(5);
      for (const id of playbook.stepOrder) expect(STEPS[id]).toBeDefined();
      for (const id of playbook.branchOrder ?? []) {
        expect(BRANCHES.some((branch) => branch.id === id)).toBe(true);
      }
      for (const id of playbook.contactIds) {
        expect(CONTACTS.some((contact) => contact.id === id)).toBe(true);
      }
    }
  });

  it("keeps contacts dated and sourced from official pages", () => {
    for (const contact of CONTACTS) {
      expect(contact.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(contact.sources.length).toBeGreaterThan(0);
      for (const source of contact.sources) expect(source.startsWith("https://")).toBe(true);
    }
  });
});
