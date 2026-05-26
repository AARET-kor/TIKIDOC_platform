# TikiDoc Beauty Booking Deployment Plan

Last updated: 2026-05-26

## Deployment Principle

The Final Pivot app is a standalone product surface. Do not attach it blindly to the legacy Tiki Desk / My Tiki / Tiki Room production infrastructure.

Recommended split:

- Legacy app: keep the existing Supabase project and Railway service running until it is intentionally retired.
- Beauty Booking app: deploy this repository as a separate Railway service.
- Database: prefer a separate Supabase project for clean isolation. If using the same Supabase project temporarily, use only the dedicated `beauty_booking` schema and the private `beauty-report-photos` bucket.

## Supabase Plan

### Preferred Path

Create a new Supabase project for the Beauty Booking MVP.

Apply:

- `supabase/migrations/202605260001_initial_beauty_booking_schema.sql`

Create Storage:

- Bucket: `beauty-report-photos`
- Public access: disabled
- Upload path pattern: `reports/{report_id}/{index}-{uuid}.{ext}`

Required variables:

- `SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Security rules:

- Browser forms submit to Next.js server actions.
- Server actions use the service-role-backed persistence adapter.
- Patient photo metadata is stored in `beauty_booking.report_photos`.
- Uploaded photos are not exposed publicly.
- Report deletion currently marks `beauty_reports.status = deleted`, sets `deleted_at`, and writes `audit_logs`.

Deferred Supabase work:

- Automated physical deletion of Storage files.
- Signed URL generation for authenticated clinic console views.
- Fine-grained authenticated RLS for a real clinic console.
- Separate admin privacy queue for deletion fulfillment.

## Railway Plan

Create a new Railway service for the standalone app.

Recommended settings:

- Root directory: repository root / leave blank
- Install command: `npm install`
- Build command: `npm run build`
- Start command: `npm run start`

Required variables:

- `SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Later variables:

- `OPENAI_API_KEY` for optional future model-backed report generation after compliance QA.

Do not:

- Repoint the legacy Railway service to this app yet.
- Share legacy-only variables that are not needed by Beauty Booking.
- Reuse the legacy public app domain until the MVP is intentionally cut over.

## Domain Plan

Recommended staging first:

- `beauty-staging.tikidoc.xyz` or Railway preview domain for MVP QA.

Production cutover later:

- `tikidoc.xyz` can become the Beauty Booking landing/product site when the new MVP is ready.
- Keep `app.tikidoc.xyz` for legacy operations until migration/retirement is explicitly decided.

## Verification Before Pilot

Before exposing to real users:

1. Run the migration in the selected Supabase project.
2. Confirm the `beauty_booking` schema tables exist.
3. Confirm the private `beauty-report-photos` bucket exists.
4. Submit a report with 1 photo.
5. Submit a report with 3 photos.
6. Confirm 4 photos is rejected.
7. Confirm photo metadata is written to `beauty_booking.report_photos`.
8. Confirm report deletion request sets `status = deleted` and writes an audit event.
9. Confirm no uploaded photo URL is public.
