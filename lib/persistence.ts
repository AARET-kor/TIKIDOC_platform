import type { BookingRequestStatus, ReportStatus } from "./types";
import {
  beautyReportInputSchema,
  bookingRequestInputSchema,
  reportDeletionRequestSchema,
  reportPhotoBatchInputSchema,
  type BookingRequestInput,
} from "./validation";
import { ZodError } from "zod";

export const REPORT_PHOTO_STORAGE_BUCKET = "beauty-report-photos";

export type InsertResult = {
  id: string;
};

export type ClinicLookupResult = {
  id: string;
  slug: string;
  name: string;
};

export interface BeautyBookingDatabase {
  insertBeautyReport(row: Record<string, unknown>): Promise<InsertResult>;
  insertReportConcerns(rows: Array<Record<string, unknown>>): Promise<void>;
  insertReportPhotos(rows: Array<Record<string, unknown>>): Promise<void>;
  updateBeautyReportAiReport(
    reportId: string,
    aiReport: Record<string, unknown>,
    staffSummaryKo: string,
    status: ReportStatus | string,
  ): Promise<void>;
  insertAiSummary(row: Record<string, unknown>): Promise<void>;
  findClinicBySlug(slug: string): Promise<ClinicLookupResult | null>;
  insertBookingRequest(row: Record<string, unknown>): Promise<InsertResult>;
  updateBeautyReportStatus(reportId: string, status: ReportStatus | string): Promise<void>;
  markBeautyReportDeleted(reportId: string, deletedAt: string): Promise<void>;
  insertAuditLog(row: Record<string, unknown>): Promise<void>;
}

export class PersistenceError extends Error {
  public readonly publicMessage: string;

  constructor(message: string, publicMessage = message) {
    super(message);
    this.name = "PersistenceError";
    this.publicMessage = publicMessage;
  }
}

export class ClinicNotFoundError extends PersistenceError {
  constructor(slug: string) {
    super(
      `Clinic not found: ${slug}`,
      "We could not find that clinic. Please choose a clinic again.",
    );
    this.name = "ClinicNotFoundError";
  }
}

function toConcernKey(label: string): string {
  const key = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return key || "concern";
}

function buildIdempotencyKey(input: BookingRequestInput, clinicId: string): string {
  return [
    "booking-request",
    clinicId,
    input.reportId,
    input.contactChannel.toLowerCase(),
    input.contactId.toLowerCase(),
  ].join(":");
}

export async function createBeautyReportRecord(
  input: unknown,
  db: BeautyBookingDatabase,
): Promise<InsertResult> {
  const parsed = beautyReportInputSchema.parse(input);
  const now = new Date().toISOString();

  const report = await db.insertBeautyReport({
    status: "draft" satisfies ReportStatus,
    patient_name: parsed.name,
    nationality: parsed.nationality,
    preferred_language: parsed.preferredLanguage,
    contact_channel: parsed.contactChannel,
    contact_id: parsed.contactId,
    desired_style: parsed.desiredStyle,
    budget_range: parsed.budgetRange,
    downtime_tolerance: parsed.downtimeTolerance,
    expected_visit_date: parsed.expectedVisitDate,
    preferred_area: parsed.preferredArea,
    previous_procedures: parsed.previousProcedures,
    allergies: parsed.allergies,
    medications: parsed.medications,
    pregnancy_status: parsed.pregnancyStatus,
    free_text_notes: parsed.freeTextNotes,
    consent_given: parsed.consentAccepted,
    consented_at: now,
  });

  const uniqueConcerns = new Map<string, string>();
  for (const concern of parsed.concerns) {
    uniqueConcerns.set(toConcernKey(concern), concern);
  }

  const concernRows = Array.from(uniqueConcerns, ([concern_key, concern_label]) => ({
    report_id: report.id,
    concern_key,
    concern_label,
  }));

  if (concernRows.length > 0) {
    await db.insertReportConcerns(concernRows);
  }

  return report;
}

export async function createBookingRequestRecord(
  input: unknown,
  db: BeautyBookingDatabase,
): Promise<InsertResult> {
  const parsed = bookingRequestInputSchema.parse(input);
  const clinic = await db.findClinicBySlug(parsed.clinicSlug);

  if (!clinic) {
    throw new ClinicNotFoundError(parsed.clinicSlug);
  }

  const bookingRequest = await db.insertBookingRequest({
    clinic_id: clinic.id,
    report_id: parsed.reportId,
    status: "new" satisfies BookingRequestStatus,
    patient_name: parsed.patientName,
    preferred_language: parsed.preferredLanguage,
    contact_channel: parsed.contactChannel,
    contact_id: parsed.contactId,
    preferred_visit_date: parsed.preferredVisitDate,
    message: parsed.message,
    consent_given: parsed.consentAccepted,
    consented_at: new Date().toISOString(),
    idempotency_key: buildIdempotencyKey(parsed, clinic.id),
  });

  await db.updateBeautyReportStatus(parsed.reportId, "shared");

  return bookingRequest;
}

function isPhotoBatchValidationError(error: unknown): boolean {
  return (
    error instanceof ZodError &&
    error.issues.some(
      (issue) =>
        issue.path[0] === "photos" ||
        issue.message === "Please upload between 1 and 3 photos.",
    )
  );
}

export async function attachReportPhotoRecords(
  input: unknown,
  db: BeautyBookingDatabase,
): Promise<void> {
  let parsed;

  try {
    parsed = reportPhotoBatchInputSchema.parse(input);
  } catch (error) {
    if (isPhotoBatchValidationError(error)) {
      throw new PersistenceError(
        "Invalid report photo batch.",
        "Please upload between 1 and 3 photos.",
      );
    }
    throw error;
  }

  await db.insertReportPhotos(
    parsed.photos.map((photo) => ({
      report_id: parsed.reportId,
      storage_bucket: REPORT_PHOTO_STORAGE_BUCKET,
      storage_path: photo.storagePath,
      photo_role: photo.photoRole,
      consent_given: true,
    })),
  );

  await db.insertAuditLog({
    actor_type: "patient",
    event_type: "report_photos_attached",
    target_table: "beauty_reports",
    target_id: parsed.reportId,
    metadata: {
      photo_count: parsed.photos.length,
      storage_bucket: REPORT_PHOTO_STORAGE_BUCKET,
    },
  });
}

export async function requestBeautyReportDeletion(
  input: unknown,
  db: BeautyBookingDatabase,
): Promise<void> {
  const parsed = reportDeletionRequestSchema.parse(input);
  const deletedAt = new Date().toISOString();

  await db.markBeautyReportDeleted(parsed.reportId, deletedAt);
  await db.insertAuditLog({
    actor_type: "patient",
    event_type: "report_deletion_requested",
    target_table: "beauty_reports",
    target_id: parsed.reportId,
    metadata: {
      requester_contact: parsed.requesterContact,
    },
  });
}
