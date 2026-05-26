import { describe, expect, it } from "vitest";
import {
  beautyReportInputSchema,
  bookingRequestInputSchema,
  containsUnsafeMedicalClaim,
} from "./validation";

describe("beautyReportInputSchema", () => {
  it("accepts safe consultation-prep input", () => {
    const result = beautyReportInputSchema.safeParse({
      name: "Mina",
      nationality: "United States",
      preferredLanguage: "English",
      contactChannel: "WhatsApp",
      contactId: "+1 555 0100",
      concerns: ["facial balance", "skin texture"],
      desiredStyle: "Natural and subtle",
      budgetRange: "KRW 300,000 - 700,000",
      downtimeTolerance: "low",
      expectedVisitDate: "2026-06-10",
      preferredArea: "Gangnam",
      previousProcedures: "Botox in 2024",
      allergies: "None known",
      medications: "",
      pregnancyStatus: "not_applicable",
      consentAccepted: true,
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing consent and insufficient concern detail", () => {
    const result = beautyReportInputSchema.safeParse({
      name: "Mina",
      nationality: "United States",
      preferredLanguage: "English",
      contactChannel: "WhatsApp",
      contactId: "+1 555 0100",
      concerns: [],
      desiredStyle: "Natural",
      budgetRange: "",
      downtimeTolerance: "low",
      expectedVisitDate: "2026-06-10",
      preferredArea: "Gangnam",
      previousProcedures: "",
      allergies: "",
      medications: "",
      pregnancyStatus: "unknown",
      consentAccepted: false,
    });

    expect(result.success).toBe(false);
  });
});

describe("bookingRequestInputSchema", () => {
  it("accepts a report-based booking request", () => {
    const result = bookingRequestInputSchema.safeParse({
      reportId: "report_123",
      clinicSlug: "gangnam-luxe",
      patientName: "Mina",
      preferredLanguage: "English",
      contactChannel: "LINE",
      contactId: "mina_beauty",
      preferredVisitDate: "2026-06-12",
      message: "I would like to discuss the report with clinic staff.",
      consentAccepted: true,
    });

    expect(result.success).toBe(true);
  });

  it("rejects unsafe guarantee language in patient messages", () => {
    const result = bookingRequestInputSchema.safeParse({
      reportId: "report_123",
      clinicSlug: "gangnam-luxe",
      patientName: "Mina",
      preferredLanguage: "English",
      contactChannel: "LINE",
      contactId: "mina_beauty",
      preferredVisitDate: "2026-06-12",
      message: "Please guarantee no side effects and 100% effective results.",
      consentAccepted: true,
    });

    expect(result.success).toBe(false);
  });
});

describe("containsUnsafeMedicalClaim", () => {
  it("flags diagnosis, guarantees, and no-side-effect claims", () => {
    expect(containsUnsafeMedicalClaim("This is a diagnosis.")).toBe(true);
    expect(containsUnsafeMedicalClaim("Guaranteed result with no side effects.")).toBe(true);
    expect(containsUnsafeMedicalClaim("100% effective treatment.")).toBe(true);
  });

  it("allows cautious consultation-prep language", () => {
    expect(
      containsUnsafeMedicalClaim(
        "This may be worth discussing with a clinician during consultation.",
      ),
    ).toBe(false);
  });
});
