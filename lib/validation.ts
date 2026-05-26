import { z } from "zod";

export const supportedLanguageSchema = z.enum(["English", "Korean", "Japanese", "Chinese"]);

export const downtimeToleranceSchema = z.enum(["low", "moderate", "flexible"]);

export const pregnancyStatusSchema = z.enum([
  "not_applicable",
  "not_pregnant",
  "pregnant",
  "unknown",
]);

export const photoRoleSchema = z.enum(["face", "side", "concern_area", "other"]);

const unsafeMedicalClaimPatterns = [
  /\bdiagnos(?:e|is|tic)\b/i,
  /\byou need\b/i,
  /\bguarantee(?:d|s)?\b/i,
  /\bno side effects?\b/i,
  /\b100\s*%/i,
  /\bcomplete cure\b/i,
  /\bbest clinic\b/i,
  /\b#\s*1\b/i,
  /부작용\s*없/i,
  /100\s*%/,
  /완치/,
  /보장/,
  /진단/,
  /반드시\s*필요/,
];

export function containsUnsafeMedicalClaim(value: string): boolean {
  return unsafeMedicalClaimPatterns.some((pattern) => pattern.test(value));
}

const safeText = (fieldLabel: string, max = 1200) =>
  z
    .string()
    .trim()
    .max(max, `${fieldLabel} is too long.`)
    .refine((value) => !containsUnsafeMedicalClaim(value), {
      message: `${fieldLabel} contains unsafe medical or advertising language.`,
    });

const requiredSafeText = (fieldLabel: string, max = 300) =>
  safeText(fieldLabel, max).min(1, `${fieldLabel} is required.`);

export const beautyReportInputSchema = z.object({
  name: requiredSafeText("Name", 120),
  nationality: requiredSafeText("Nationality", 120),
  preferredLanguage: supportedLanguageSchema,
  contactChannel: requiredSafeText("Contact channel", 80),
  contactId: requiredSafeText("Contact ID", 160),
  concerns: z.array(requiredSafeText("Concern", 120)).min(1, "Select at least one concern."),
  desiredStyle: requiredSafeText("Desired style", 300),
  budgetRange: safeText("Budget range", 120).optional().default(""),
  downtimeTolerance: downtimeToleranceSchema,
  expectedVisitDate: requiredSafeText("Expected visit date", 40),
  preferredArea: requiredSafeText("Preferred area", 120),
  previousProcedures: safeText("Previous procedures", 600).optional().default(""),
  allergies: safeText("Allergies", 600).optional().default(""),
  medications: safeText("Medications", 600).optional().default(""),
  pregnancyStatus: pregnancyStatusSchema,
  freeTextNotes: safeText("Notes", 1200).optional().default(""),
  consentAccepted: z.literal(true, {
    error: "Consent is required before generating a consultation-prep report.",
  }),
});

export const bookingRequestInputSchema = z.object({
  reportId: requiredSafeText("Report ID", 120),
  clinicSlug: requiredSafeText("Clinic", 120),
  patientName: requiredSafeText("Patient name", 120),
  preferredLanguage: supportedLanguageSchema,
  contactChannel: requiredSafeText("Contact channel", 80),
  contactId: requiredSafeText("Contact ID", 160),
  preferredVisitDate: requiredSafeText("Preferred visit date", 40),
  message: safeText("Message", 1000).optional().default(""),
  consentAccepted: z.literal(true, {
    error: "Consent is required before sending a booking request.",
  }),
});

export const reportPhotoInputSchema = z.object({
  storagePath: requiredSafeText("Photo storage path", 500),
  photoRole: photoRoleSchema.default("face"),
  consentAccepted: z.literal(true, {
    error: "Photo consent is required before uploading photos.",
  }),
});

export const reportPhotoBatchInputSchema = z.object({
  reportId: requiredSafeText("Report ID", 120),
  photos: z
    .array(reportPhotoInputSchema)
    .min(1, "Please upload between 1 and 3 photos.")
    .max(3, "Please upload between 1 and 3 photos."),
});

export const reportDeletionRequestSchema = z.object({
  reportId: requiredSafeText("Report ID", 120),
  requesterContact: safeText("Requester contact", 160).optional().default(""),
});

export type BeautyReportInput = z.infer<typeof beautyReportInputSchema>;
export type BookingRequestInput = z.infer<typeof bookingRequestInputSchema>;
export type ReportPhotoBatchInput = z.infer<typeof reportPhotoBatchInputSchema>;
export type ReportDeletionRequestInput = z.infer<typeof reportDeletionRequestSchema>;
