import { describe, expect, test } from "vitest";
import type { BeautyReportInput, BookingRequestInput } from "./validation";
import {
  attachReportPhotoRecords,
  ClinicNotFoundError,
  createBeautyReportRecord,
  createBookingRequestRecord,
  requestBeautyReportDeletion,
  type BeautyBookingDatabase,
} from "./persistence";

class FakeBeautyBookingDatabase implements BeautyBookingDatabase {
  reports: Array<Record<string, unknown>> = [];
  concerns: Array<Record<string, unknown>> = [];
  photos: Array<Record<string, unknown>> = [];
  auditLogs: Array<Record<string, unknown>> = [];
  bookingRequests: Array<Record<string, unknown>> = [];
  reportStatusUpdates: Array<{ reportId: string; status: string }> = [];
  generatedReports: Array<Record<string, unknown>> = [];
  aiSummaries: Array<Record<string, unknown>> = [];
  deletedReports: Array<{ reportId: string; deletedAt: string }> = [];
  clinicsBySlug = new Map<string, { id: string; slug: string; name: string }>();

  async insertBeautyReport(row: Record<string, unknown>) {
    this.reports.push(row);
    return { id: "report-1" };
  }

  async insertReportConcerns(rows: Array<Record<string, unknown>>) {
    this.concerns.push(...rows);
  }

  async insertReportPhotos(rows: Array<Record<string, unknown>>) {
    this.photos.push(...rows);
  }

  async updateBeautyReportAiReport(
    reportId: string,
    aiReport: Record<string, unknown>,
    staffSummaryKo: string,
    status: string,
  ) {
    this.generatedReports.push({ reportId, aiReport, staffSummaryKo, status });
  }

  async insertAiSummary(row: Record<string, unknown>) {
    this.aiSummaries.push(row);
  }

  async findClinicBySlug(slug: string) {
    return this.clinicsBySlug.get(slug) ?? null;
  }

  async insertBookingRequest(row: Record<string, unknown>) {
    this.bookingRequests.push(row);
    return { id: "booking-1" };
  }

  async updateBeautyReportStatus(reportId: string, status: string) {
    this.reportStatusUpdates.push({ reportId, status });
  }

  async markBeautyReportDeleted(reportId: string, deletedAt: string) {
    this.deletedReports.push({ reportId, deletedAt });
  }

  async insertAuditLog(row: Record<string, unknown>) {
    this.auditLogs.push(row);
  }
}

const reportInput: BeautyReportInput = {
  name: "Mina Chen",
  nationality: "United States",
  preferredLanguage: "English",
  contactChannel: "WhatsApp",
  contactId: "@mina",
  concerns: ["Facial balance", "Skin texture"],
  desiredStyle: "Natural",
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

const bookingInput: BookingRequestInput = {
  reportId: "report-1",
  clinicSlug: "gangnam-lumi",
  patientName: "Mina Chen",
  preferredLanguage: "English",
  contactChannel: "WhatsApp",
  contactId: "@mina",
  preferredVisitDate: "2026-06-10",
  message: "I would like to request a consultation.",
  consentAccepted: true,
};

describe("beauty booking persistence", () => {
  test("creates a draft beauty report and stores concerns separately", async () => {
    const db = new FakeBeautyBookingDatabase();

    const result = await createBeautyReportRecord(reportInput, db);

    expect(result).toEqual({ id: "report-1" });
    expect(db.reports).toHaveLength(1);
    expect(db.reports[0]).toMatchObject({
      status: "draft",
      patient_name: "Mina Chen",
      nationality: "United States",
      preferred_language: "English",
      contact_channel: "WhatsApp",
      contact_id: "@mina",
      desired_style: "Natural",
      budget_range: "Consultation-based",
      downtime_tolerance: "low",
      expected_visit_date: "2026-06-10",
      preferred_area: "Gangnam",
      previous_procedures: "No previous procedures",
      allergies: "None",
      medications: "None",
      pregnancy_status: "not_applicable",
      free_text_notes: "Wants to prepare questions before visiting Korea.",
      consent_given: true,
    });
    expect(db.concerns).toEqual([
      {
        report_id: "report-1",
        concern_key: "facial-balance",
        concern_label: "Facial balance",
      },
      {
        report_id: "report-1",
        concern_key: "skin-texture",
        concern_label: "Skin texture",
      },
    ]);
  });

  test("creates a new booking request for an active clinic and marks the report shared", async () => {
    const db = new FakeBeautyBookingDatabase();
    db.clinicsBySlug.set("gangnam-lumi", {
      id: "clinic-1",
      slug: "gangnam-lumi",
      name: "Gangnam Lumi Clinic",
    });

    const result = await createBookingRequestRecord(bookingInput, db);

    expect(result).toEqual({ id: "booking-1" });
    expect(db.bookingRequests).toHaveLength(1);
    expect(db.bookingRequests[0]).toMatchObject({
      clinic_id: "clinic-1",
      report_id: "report-1",
      status: "new",
      patient_name: "Mina Chen",
      preferred_language: "English",
      contact_channel: "WhatsApp",
      contact_id: "@mina",
      preferred_visit_date: "2026-06-10",
      message: "I would like to request a consultation.",
      consent_given: true,
    });
    expect(db.reportStatusUpdates).toEqual([{ reportId: "report-1", status: "shared" }]);
  });

  test("rejects booking requests for unknown clinics with a safe domain error", async () => {
    const db = new FakeBeautyBookingDatabase();

    await expect(createBookingRequestRecord(bookingInput, db)).rejects.toBeInstanceOf(
      ClinicNotFoundError,
    );
  });

  test("attaches one to three consented report photos and writes an audit event", async () => {
    const db = new FakeBeautyBookingDatabase();

    await attachReportPhotoRecords(
      {
        reportId: "report-1",
        photos: [
          {
            storagePath: "reports/report-1/photo-1.jpg",
            photoRole: "face",
            consentAccepted: true,
          },
          {
            storagePath: "reports/report-1/photo-2.jpg",
            photoRole: "concern_area",
            consentAccepted: true,
          },
        ],
      },
      db,
    );

    expect(db.photos).toEqual([
      {
        report_id: "report-1",
        storage_bucket: "beauty-report-photos",
        storage_path: "reports/report-1/photo-1.jpg",
        photo_role: "face",
        consent_given: true,
      },
      {
        report_id: "report-1",
        storage_bucket: "beauty-report-photos",
        storage_path: "reports/report-1/photo-2.jpg",
        photo_role: "concern_area",
        consent_given: true,
      },
    ]);
    expect(db.auditLogs).toContainEqual({
      actor_type: "patient",
      event_type: "report_photos_attached",
      target_table: "beauty_reports",
      target_id: "report-1",
      metadata: {
        photo_count: 2,
        storage_bucket: "beauty-report-photos",
      },
    });
  });

  test("rejects attaching more than three report photos", async () => {
    const db = new FakeBeautyBookingDatabase();

    await expect(
      attachReportPhotoRecords(
        {
          reportId: "report-1",
          photos: [
            { storagePath: "reports/report-1/1.jpg", photoRole: "face", consentAccepted: true },
            { storagePath: "reports/report-1/2.jpg", photoRole: "face", consentAccepted: true },
            { storagePath: "reports/report-1/3.jpg", photoRole: "face", consentAccepted: true },
            { storagePath: "reports/report-1/4.jpg", photoRole: "face", consentAccepted: true },
          ],
        },
        db,
      ),
    ).rejects.toMatchObject({
      publicMessage: "Please upload between 1 and 3 photos.",
    });
  });

  test("marks a beauty report deleted and writes a privacy audit event", async () => {
    const db = new FakeBeautyBookingDatabase();

    await requestBeautyReportDeletion(
      {
        reportId: "report-1",
        requesterContact: "mina@example.com",
      },
      db,
    );

    expect(db.deletedReports).toHaveLength(1);
    expect(db.deletedReports[0]?.reportId).toBe("report-1");
    expect(db.auditLogs).toEqual([
      {
        actor_type: "patient",
        event_type: "report_deletion_requested",
        target_table: "beauty_reports",
        target_id: "report-1",
        metadata: {
          requester_contact: "mina@example.com",
        },
      },
    ]);
  });
});
