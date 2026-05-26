"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { createBeautyBookingSupabaseDatabase } from "../../lib/db/server";
import { generateAndSaveConsultationPrepReport } from "../../lib/ai-report";
import {
  PersistenceError,
  attachReportPhotoRecords,
  createBeautyReportRecord,
} from "../../lib/persistence";
import { extractReportPhotoFiles, uploadReportPhotos } from "../../lib/photo-upload";

function textField(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function booleanField(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true";
}

function concernsFromText(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function publicErrorMessage(error: unknown): string {
  if (error instanceof PersistenceError) {
    return error.publicMessage;
  }

  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? "Please check the form and try again.";
  }

  return "We could not save your consultation-prep report. Please try again.";
}

function redirectWithError(message: string): never {
  redirect(`/beauty-report/new?error=${encodeURIComponent(message)}`);
}

export async function createBeautyReportAction(formData: FormData): Promise<void> {
  let reportId: string;

  try {
    const db = createBeautyBookingSupabaseDatabase();
    const photoFiles = extractReportPhotoFiles(formData.getAll("photos"));
    const reportInput = {
      name: textField(formData, "name"),
      nationality: textField(formData, "nationality"),
      preferredLanguage: textField(formData, "preferredLanguage"),
      contactChannel: textField(formData, "contactChannel"),
      contactId: textField(formData, "contactId"),
      concerns: concernsFromText(textField(formData, "concerns")),
      desiredStyle: textField(formData, "desiredStyle"),
      budgetRange: textField(formData, "budgetRange"),
      downtimeTolerance: textField(formData, "downtimeTolerance"),
      expectedVisitDate: textField(formData, "expectedVisitDate"),
      preferredArea: textField(formData, "preferredArea"),
      previousProcedures: textField(formData, "previousProcedures"),
      allergies: textField(formData, "allergies"),
      medications: textField(formData, "medications"),
      pregnancyStatus: textField(formData, "pregnancyStatus"),
      freeTextNotes: textField(formData, "freeTextNotes"),
      consentAccepted: booleanField(formData, "consent"),
    };

    if (photoFiles.length > 0 && !booleanField(formData, "photoConsent")) {
      throw new PersistenceError(
        "Photo consent missing.",
        "Photo consent is required before uploading photos.",
      );
    }

    const report = await createBeautyReportRecord(
      reportInput,
      db,
    );

    reportId = report.id;

    if (photoFiles.length > 0) {
      const uploadedPhotos = await uploadReportPhotos(reportId, photoFiles);
      await attachReportPhotoRecords(
        {
          reportId,
          photos: uploadedPhotos.map((photo) => ({
            storagePath: photo.storagePath,
            photoRole: photo.photoRole,
            consentAccepted: true,
          })),
        },
        db,
      );
    }

    await generateAndSaveConsultationPrepReport(
      {
        reportId,
        input: reportInput,
      },
      db,
    );
  } catch (error) {
    redirectWithError(publicErrorMessage(error));
  }

  redirect(`/report/${reportId}`);
}
