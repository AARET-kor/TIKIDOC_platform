"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { createBeautyBookingSupabaseDatabase } from "../../../lib/db/server";
import { PersistenceError, requestBeautyReportDeletion } from "../../../lib/persistence";

function textField(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function publicErrorMessage(error: unknown): string {
  if (error instanceof PersistenceError) {
    return error.publicMessage;
  }

  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? "Please check the form and try again.";
  }

  return "We could not process the deletion request. Please try again.";
}

export async function requestReportDeletionAction(formData: FormData): Promise<void> {
  const reportId = textField(formData, "reportId");

  try {
    await requestBeautyReportDeletion(
      {
        reportId,
        requesterContact: textField(formData, "requesterContact"),
      },
      createBeautyBookingSupabaseDatabase(),
    );
  } catch (error) {
    redirect(`/report/${reportId}?privacyError=${encodeURIComponent(publicErrorMessage(error))}`);
  }

  redirect(`/report/${reportId}?privacyStatus=deletion-requested`);
}
