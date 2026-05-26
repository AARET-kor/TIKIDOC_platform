# TikiDoc Beauty Booking Implementation Roadmap

Last updated: 2026-05-26

## Current Direction

This app is a standalone rebuild for the Final Pivot:

```txt
Photo upload -> consultation-prep report -> clinic discovery -> report-based booking request -> clinic console
```

It does not reuse the legacy Tiki Desk/My Tiki/Tiki Room clinic-operations app.

## Phase Order

1. **Phase 1 - TypeScript Foundation**
   - Status: completed.
   - Convert the standalone scaffold from JavaScript/JSX to TypeScript/TSX.
   - Add shared product types for clinics, reports, booking statuses, and templates.
   - Add `typecheck` verification.

2. **Phase 2 - Input Schemas**
   - Status: completed.
   - Add Zod schemas for beauty report creation and booking request inputs.
   - Keep validation language compliance-safe and user-friendly.
   - Align the static report and booking forms with the validated MVP input shape.
   - Add automated validation tests for safe input and unsafe medical/advertising claim rejection.

3. **Phase 3 - Database Schema**
   - Status: completed.
   - Add standalone Supabase/Postgres migrations for reports, photos, clinics, booking requests, summaries, templates, and audit logs.
   - Include RLS and clinic scoping from the start.
   - Migration added under `supabase/migrations`.
   - Uses a dedicated `beauty_booking` schema to avoid colliding with the legacy clinic-operations database.
   - Adds contract tests to verify required tables, status values, RLS, and demo seed data.

4. **Phase 4 - Persistence Wiring**
   - Status: completed.
   - Added Supabase server-side persistence wiring for the standalone app.
   - Beauty report form now validates input, saves `beauty_reports` and `report_concerns`, and redirects to `/report/[id]`.
   - Booking request form now validates input, resolves the clinic slug, saves `booking_requests`, marks the report as `shared`, and redirects to `/booking/success`.
   - Browser forms do not write directly to Supabase; writes go through server actions using the service-role-backed persistence adapter.
   - Required environment variables: `SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_URL`, plus `SUPABASE_SERVICE_ROLE_KEY`.

5. **Phase 5 - Photo Upload + Privacy**
   - Status: completed.
   - Report creation now accepts optional 1-3 face/reference photos with explicit photo consent.
   - Photos are uploaded server-side into a private Supabase Storage bucket named `beauty-report-photos`.
   - Photo metadata is saved in `beauty_booking.report_photos`; browser clients do not write directly to Storage or DB.
   - Report pages now include a privacy/deletion request path that marks the report deleted and writes an audit event.
   - Physical file purge, signed staff photo preview, and automated privacy ops are intentionally deferred.
   - Required manual infrastructure step: create a private Supabase Storage bucket named `beauty-report-photos`.

6. **Phase 6 - Safe AI Report Generation**
   - Status: completed.
   - Added a server-side safe consultation-prep report generator.
   - Report creation now validates input, creates the report, attaches optional photo metadata, then generates and saves a structured `ai_report`.
   - Generated output is saved to `beauty_reports.ai_report`, `beauty_reports.staff_summary_ko`, and `ai_summaries`.
   - The generated Korean staff summary uses cautious operational language and includes `의료진 상담 필요` where appropriate.
   - The generator avoids diagnosis, guaranteed outcomes, final treatment recommendations, ranking claims, and unsafe medical advertising phrasing.
   - Current implementation is a deterministic safe template generator, not an OpenAI/model-backed generator yet.
   - Real report page rendering, PDF/download, and deletion UX remain in Phase 7.

7. **Phase 7 - Report View + Download**
   - Render real `/report/[id]` data.
   - Add print/PDF-friendly report output.

8. **Phase 8 - Clinic Discovery + Booking Request**
   - Move clinic cards from seed data to DB.
   - Link booking requests to selected clinic and report with idempotency.

9. **Phase 9 - Clinic Console**
   - Auth-gate clinic console.
   - Add request inbox, staff summary, templates, notes, and safe status transitions.

10. **Phase 10 - Compliance QA**
    - Add risky phrase review.
    - Confirm no diagnosis/recommendation/guarantee language leaks into UX.

## Explicitly Deferred

- Full CRM/EMR workflows.
- Legacy Tiki Desk journey rail.
- My Tiki/Tiki Room/Aftercare operational flow.
- Channel API integrations.
- Model-backed report generation with review prompts and safety classifier beyond baseline validation.
- Real report rendering from DB and PDF/download until Phase 7.
- Clinic console inbox, request status operations, and staff-facing template workflow until Phase 9.
- Sponsored ranking, cashback, referral commission, or marketplace logic.
- Backend rewrite in Go/Java/C#.
