import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = join(
  process.cwd(),
  "supabase",
  "migrations",
  "202605260001_initial_beauty_booking_schema.sql",
);

const migration = readFileSync(migrationPath, "utf8");

describe("beauty booking database migration", () => {
  it("creates the standalone beauty_booking schema and core tables", () => {
    expect(migration).toContain("create schema if not exists beauty_booking");

    [
      "users",
      "clinics",
      "clinic_services",
      "clinic_languages",
      "beauty_reports",
      "report_photos",
      "report_concerns",
      "booking_requests",
      "clinic_request_notes",
      "ai_summaries",
      "message_templates",
      "audit_logs",
    ].forEach((tableName) => {
      expect(migration).toContain(`create table if not exists beauty_booking.${tableName}`);
    });
  });

  it("defines safe report and booking status values", () => {
    ["draft", "generating", "completed", "shared", "deleted"].forEach((status) => {
      expect(migration).toContain(`'${status}'`);
    });

    ["new", "reviewed", "contacted", "scheduled", "booked", "visited", "closed"].forEach(
      (status) => {
        expect(migration).toContain(`'${status}'`);
      },
    );
  });

  it("enables RLS and blocks direct anon access to sensitive tables", () => {
    [
      "users",
      "beauty_reports",
      "report_photos",
      "report_concerns",
      "booking_requests",
      "clinic_request_notes",
      "ai_summaries",
      "audit_logs",
    ].forEach((tableName) => {
      expect(migration).toContain(
        `alter table beauty_booking.${tableName} enable row level security`,
      );
      expect(migration).toContain(`deny_anon_${tableName}`);
    });
  });

  it("seeds demo clinics, services, languages, and safe message templates", () => {
    expect(migration).toContain("Gangnam Lumi Clinic");
    expect(migration).toContain("Botox");
    expect(migration).toContain("Filler");
    expect(migration).toContain("Skin Booster");
    expect(migration).toContain("initial_reply");
    expect(migration).toContain("price_range_caution");
  });
});
