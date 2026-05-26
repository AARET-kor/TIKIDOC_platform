"use server";

import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { createBeautyBookingSupabaseDatabase } from "../../lib/db/server";
import { PersistenceError, createBookingRequestRecord } from "../../lib/persistence";

function textField(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function booleanField(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true";
}

function publicErrorMessage(error: unknown): string {
  if (error instanceof PersistenceError) {
    return error.publicMessage;
  }

  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? "Please check the form and try again.";
  }

  return "We could not send your booking request. Please try again.";
}

function redirectWithError(message: string): never {
  redirect(`/booking/request?error=${encodeURIComponent(message)}`);
}

export async function createBookingRequestAction(formData: FormData): Promise<void> {
  let requestId: string;

  try {
    const request = await createBookingRequestRecord(
      {
        reportId: textField(formData, "reportId"),
        clinicSlug: textField(formData, "clinicSlug"),
        patientName: textField(formData, "patientName"),
        preferredLanguage: textField(formData, "preferredLanguage"),
        contactChannel: textField(formData, "contactChannel"),
        contactId: textField(formData, "contactId"),
        preferredVisitDate: textField(formData, "preferredVisitDate"),
        message: textField(formData, "message"),
        consentAccepted: booleanField(formData, "consent"),
      },
      createBeautyBookingSupabaseDatabase(),
    );

    requestId = request.id;
  } catch (error) {
    redirectWithError(publicErrorMessage(error));
  }

  redirect(`/booking/success?requestId=${encodeURIComponent(requestId)}`);
}
