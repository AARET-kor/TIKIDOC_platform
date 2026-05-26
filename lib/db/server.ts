import { createClient } from "@supabase/supabase-js";
import type { ReportStatus } from "../types";
import {
  PersistenceError,
  type BeautyBookingDatabase,
  type ClinicLookupResult,
  type InsertResult,
} from "../persistence";

type SupabaseSchemaClient = {
  from: (table: string) => {
    insert: (row: Record<string, unknown> | Array<Record<string, unknown>>) => unknown;
    upsert: (
      row: Record<string, unknown>,
      options?: { onConflict?: string },
    ) => unknown;
    select: (columns: string) => unknown;
    update: (row: Record<string, unknown>) => unknown;
  };
};

type SupabaseStorageClient = {
  storage: {
    from: (bucket: string) => {
      upload: (
        path: string,
        body: Blob,
        options?: { contentType?: string; upsert?: boolean },
      ) => Promise<QueryResult<{ path: string }>>;
    };
  };
};

type QueryResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new PersistenceError(
      `Missing environment variable: ${name}`,
      "Database connection is not configured yet.",
    );
  }
  return value;
}

function createBaseClient(): SupabaseStorageClient {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl) {
    throw new PersistenceError(
      "Missing environment variable: SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL",
      "Database connection is not configured yet.",
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }) as unknown as SupabaseStorageClient;
}

function createSchemaClient(): SupabaseSchemaClient {
  return (createBaseClient() as unknown as { schema: (schema: string) => unknown }).schema(
    "beauty_booking",
  ) as SupabaseSchemaClient;
}

async function runSingle<T>(query: unknown, publicMessage: string): Promise<T> {
  const result = (await (query as { single: () => Promise<QueryResult<T>> }).single()) as QueryResult<T>;
  if (result.error || !result.data) {
    throw new PersistenceError(result.error?.message ?? "No database row returned.", publicMessage);
  }
  return result.data;
}

async function runMaybeSingle<T>(query: unknown, publicMessage: string): Promise<T | null> {
  const result = (await (query as { maybeSingle: () => Promise<QueryResult<T>> }).maybeSingle()) as QueryResult<T>;
  if (result.error) {
    throw new PersistenceError(result.error.message, publicMessage);
  }
  return result.data;
}

async function runMutation(query: unknown, publicMessage: string): Promise<void> {
  const result = (await query) as QueryResult<unknown>;
  if (result.error) {
    throw new PersistenceError(result.error.message, publicMessage);
  }
}

export function createBeautyBookingSupabaseDatabase(): BeautyBookingDatabase {
  const db = createSchemaClient();

  return {
    async insertBeautyReport(row: Record<string, unknown>): Promise<InsertResult> {
      const query = (db.from("beauty_reports").insert(row) as {
        select: (columns: string) => { single: () => Promise<QueryResult<InsertResult>> };
      }).select("id");

      return runSingle<InsertResult>(query, "We could not save your consultation-prep report.");
    },

    async insertReportConcerns(rows: Array<Record<string, unknown>>): Promise<void> {
      if (rows.length === 0) return;
      await runMutation(
        db.from("report_concerns").insert(rows),
        "We could not save your selected concerns.",
      );
    },

    async insertReportPhotos(rows: Array<Record<string, unknown>>): Promise<void> {
      if (rows.length === 0) return;
      await runMutation(
        db.from("report_photos").insert(rows),
        "We could not save your uploaded photo records.",
      );
    },

    async updateBeautyReportAiReport(
      reportId: string,
      aiReport: Record<string, unknown>,
      staffSummaryKo: string,
      status: ReportStatus | string,
    ): Promise<void> {
      const query = (db.from("beauty_reports") as unknown as {
        update: (row: Record<string, unknown>) => {
          eq: (column: string, value: unknown) => Promise<QueryResult<unknown>>;
        };
      })
        .update({
          ai_report: aiReport,
          staff_summary_ko: staffSummaryKo,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", reportId);

      await runMutation(query, "We could not generate the consultation-prep report.");
    },

    async insertAiSummary(row: Record<string, unknown>): Promise<void> {
      await runMutation(
        db.from("ai_summaries").insert(row),
        "We could not save the generated staff summary.",
      );
    },

    async findClinicBySlug(slug: string): Promise<ClinicLookupResult | null> {
      const query = (db.from("clinics") as unknown as {
        select: (columns: string) => {
          eq: (column: string, value: unknown) => {
            eq: (column: string, value: unknown) => {
              maybeSingle: () => Promise<QueryResult<ClinicLookupResult>>;
            };
          };
        };
      })
        .select("id, slug, name")
        .eq("slug", slug)
        .eq("is_active", true);

      return runMaybeSingle<ClinicLookupResult>(query, "We could not load the selected clinic.");
    },

    async insertBookingRequest(row: Record<string, unknown>): Promise<InsertResult> {
      const queryBuilder = row.idempotency_key
        ? db.from("booking_requests").upsert(row, { onConflict: "clinic_id,idempotency_key" })
        : db.from("booking_requests").insert(row);

      const query = (queryBuilder as {
        select: (columns: string) => { single: () => Promise<QueryResult<InsertResult>> };
      }).select("id");

      return runSingle<InsertResult>(query, "We could not send your booking request.");
    },

    async updateBeautyReportStatus(reportId: string, status: ReportStatus | string): Promise<void> {
      const query = (db.from("beauty_reports") as unknown as {
        update: (row: Record<string, unknown>) => {
          eq: (column: string, value: unknown) => Promise<QueryResult<unknown>>;
        };
      })
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", reportId);

      await runMutation(query, "We could not update the report status.");
    },

    async markBeautyReportDeleted(reportId: string, deletedAt: string): Promise<void> {
      const query = (db.from("beauty_reports") as unknown as {
        update: (row: Record<string, unknown>) => {
          eq: (column: string, value: unknown) => Promise<QueryResult<unknown>>;
        };
      })
        .update({
          status: "deleted",
          deleted_at: deletedAt,
          updated_at: deletedAt,
        })
        .eq("id", reportId);

      await runMutation(query, "We could not process the deletion request.");
    },

    async insertAuditLog(row: Record<string, unknown>): Promise<void> {
      await runMutation(db.from("audit_logs").insert(row), "We could not save the audit log.");
    },
  };
}

export async function uploadPrivateFileToBucket(
  bucket: string,
  path: string,
  file: File,
): Promise<void> {
  const result = await createBaseClient().storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });

  if (result.error) {
    throw new PersistenceError(result.error.message, "We could not upload your photos.");
  }
}
