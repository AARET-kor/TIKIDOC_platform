import type { ReportStatus } from "./types";
import {
  beautyReportInputSchema,
  type BeautyReportInput,
} from "./validation";
import type { BeautyBookingDatabase } from "./persistence";

export const SAFE_REPORT_MODEL = "tikidoc-safe-template-v1";

export type ConsultationPrepReport = {
  report_kind: "consultation_prep";
  language: BeautyReportInput["preferredLanguage"];
  patient_context: {
    name: string;
    nationality: string;
    preferred_language: string;
    contact_channel: string;
  };
  concerns: string[];
  preferences: {
    desired_style: string;
    budget_range: string;
    downtime_tolerance: string;
    expected_visit_date: string;
    preferred_area: string;
  };
  consultation_topics: string[];
  questions_for_clinic: string[];
  preparation_checklist: string[];
  risk_flags: string[];
  safety_notice: string;
};

export type GeneratedConsultationPrepReport = {
  aiReport: ConsultationPrepReport;
  staffSummaryKo: string;
};

export type GenerateAndSaveConsultationPrepReportInput = {
  reportId: string;
  input: unknown;
};

function hasMeaningfulValue(value: string | undefined): boolean {
  if (!value) return false;
  return !["none", "n/a", "no", "-", "없음"].includes(value.trim().toLowerCase());
}

function buildRiskFlags(input: BeautyReportInput): string[] {
  const flags: string[] = [];

  if (hasMeaningfulValue(input.allergies)) flags.push("allergy_review");
  if (hasMeaningfulValue(input.medications)) flags.push("medication_review");
  if (hasMeaningfulValue(input.previousProcedures)) flags.push("previous_procedure_review");
  if (input.pregnancyStatus === "pregnant" || input.pregnancyStatus === "unknown") {
    flags.push("pregnancy_status_review");
  }

  return flags;
}

function riskFlagsToKorean(flags: string[]): string {
  if (flags.length === 0) return "특이 위험 플래그 없음";

  const labels: Record<string, string> = {
    allergy_review: "알레르기 확인",
    medication_review: "복용약 확인",
    previous_procedure_review: "이전 시술 이력 확인",
    pregnancy_status_review: "임신 여부 확인",
  };

  return flags.map((flag) => labels[flag] ?? flag).join(", ");
}

export function generateConsultationPrepReport(
  input: BeautyReportInput,
): GeneratedConsultationPrepReport {
  const riskFlags = buildRiskFlags(input);
  const concernText = input.concerns.join(", ");
  const previousProcedures = input.previousProcedures || "기재 없음";
  const allergies = input.allergies || "기재 없음";
  const medications = input.medications || "기재 없음";

  return {
    aiReport: {
      report_kind: "consultation_prep",
      language: input.preferredLanguage,
      patient_context: {
        name: input.name,
        nationality: input.nationality,
        preferred_language: input.preferredLanguage,
        contact_channel: input.contactChannel,
      },
      concerns: input.concerns,
      preferences: {
        desired_style: input.desiredStyle,
        budget_range: input.budgetRange,
        downtime_tolerance: input.downtimeTolerance,
        expected_visit_date: input.expectedVisitDate,
        preferred_area: input.preferredArea,
      },
      consultation_topics: input.concerns,
      questions_for_clinic: [
        "Which consultation topics may be worth discussing with the clinician?",
        "What preparation steps should I follow before the visit?",
        "What recovery time range should I plan for?",
        "Are there any safety items the clinic needs to review first?",
      ],
      preparation_checklist: [
        "Bring this consultation-prep report to the clinic.",
        "Share prior procedure history, allergies, medications, and pregnancy status if relevant.",
        "Ask the clinic to explain expected process, recovery, and follow-up care.",
      ],
      risk_flags: riskFlags,
      safety_notice:
        "This report is for consultation preparation only. Final suitability and care decisions require clinician consultation.",
    },
    staffSummaryKo: [
      `환자: ${input.name} (${input.nationality})`,
      `선호 언어/연락: ${input.preferredLanguage} / ${input.contactChannel}`,
      `관심 주제: ${concernText}`,
      `희망 스타일/예산/다운타임: ${input.desiredStyle} / ${input.budgetRange || "기재 없음"} / ${input.downtimeTolerance}`,
      `방문 희망일/지역: ${input.expectedVisitDate} / ${input.preferredArea}`,
      `이전 시술: ${previousProcedures}`,
      `알레르기/복용약/임신 여부: ${allergies} / ${medications} / ${input.pregnancyStatus}`,
      `위험 플래그: ${riskFlagsToKorean(riskFlags)}`,
      "다음 액션: 직원이 상담 가능 여부와 추가 확인 항목을 정리한 뒤, 의료진 상담 필요 항목을 안내하세요.",
    ].join("\n"),
  };
}

export async function generateAndSaveConsultationPrepReport(
  input: GenerateAndSaveConsultationPrepReportInput,
  db: BeautyBookingDatabase,
): Promise<GeneratedConsultationPrepReport> {
  const parsed = beautyReportInputSchema.parse(input.input);
  const generated = generateConsultationPrepReport(parsed);

  await db.updateBeautyReportAiReport(
    input.reportId,
    generated.aiReport,
    generated.staffSummaryKo,
    "completed" satisfies ReportStatus,
  );

  await db.insertAiSummary({
    report_id: input.reportId,
    language: "ko",
    summary_type: "consultation_prep_report",
    content: generated.staffSummaryKo,
    model: SAFE_REPORT_MODEL,
  });

  return generated;
}
