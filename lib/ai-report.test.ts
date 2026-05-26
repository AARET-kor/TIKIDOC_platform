import { describe, expect, test } from "vitest";
import { containsUnsafeMedicalClaim, type BeautyReportInput } from "./validation";
import {
  generateAndSaveConsultationPrepReport,
  generateConsultationPrepReport,
} from "./ai-report";
import type { BeautyBookingDatabase } from "./persistence";

const reportInput: BeautyReportInput = {
  name: "Mina Chen",
  nationality: "United States",
  preferredLanguage: "English",
  contactChannel: "WhatsApp",
  contactId: "@mina",
  concerns: ["Facial balance", "Skin texture"],
  desiredStyle: "Natural and subtle",
  budgetRange: "Consultation-based",
  downtimeTolerance: "low",
  expectedVisitDate: "2026-06-10",
  preferredArea: "Gangnam",
  previousProcedures: "No previous procedures",
  allergies: "None",
  medications: "None",
  pregnancyStatus: "not_applicable",
  freeTextNotes: "Wants to prepare questions before visiting Korea.",
  consentAccepted: true,
};

class FakeBeautyBookingDatabase implements Partial<BeautyBookingDatabase> {
  updatedReports: Array<Record<string, unknown>> = [];
  aiSummaries: Array<Record<string, unknown>> = [];
  statusUpdates: Array<{ reportId: string; status: string }> = [];

  async updateBeautyReportAiReport(
    reportId: string,
    aiReport: Record<string, unknown>,
    staffSummaryKo: string,
    status: string,
  ) {
    this.updatedReports.push({ reportId, aiReport, staffSummaryKo, status });
  }

  async insertAiSummary(row: Record<string, unknown>) {
    this.aiSummaries.push(row);
  }

  async updateBeautyReportStatus(reportId: string, status: string) {
    this.statusUpdates.push({ reportId, status });
  }
}

describe("safe consultation-prep report generation", () => {
  test("creates a structured consultation-prep report without unsafe medical claims", () => {
    const result = generateConsultationPrepReport(reportInput);

    expect(result.aiReport).toMatchObject({
      report_kind: "consultation_prep",
      language: "English",
      patient_context: {
        name: "Mina Chen",
        nationality: "United States",
        preferred_language: "English",
      },
      preferences: {
        desired_style: "Natural and subtle",
        downtime_tolerance: "low",
      },
    });
    expect(result.aiReport.consultation_topics).toContain("Facial balance");
    expect(result.staffSummaryKo).toContain("의료진 상담 필요");

    const generatedText = JSON.stringify(result);
    expect(containsUnsafeMedicalClaim(generatedText)).toBe(false);
    expect(generatedText).not.toMatch(/you need|guaranteed|100\s*%|best clinic/i);
  });

  test("saves the generated report, staff summary, and audit summary row", async () => {
    const db = new FakeBeautyBookingDatabase();

    await generateAndSaveConsultationPrepReport(
      {
        reportId: "report-1",
        input: reportInput,
      },
      db as unknown as BeautyBookingDatabase,
    );

    expect(db.updatedReports).toHaveLength(1);
    expect(db.updatedReports[0]).toMatchObject({
      reportId: "report-1",
      status: "completed",
    });
    expect(db.aiSummaries).toEqual([
      expect.objectContaining({
        report_id: "report-1",
        language: "ko",
        summary_type: "consultation_prep_report",
        model: "tikidoc-safe-template-v1",
      }),
    ]);
  });
});
