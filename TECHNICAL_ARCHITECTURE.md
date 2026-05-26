# TikiDoc Beauty Booking Technical Architecture

Last updated: 2026-05-26

## Core Engineering Decision

The new TikiDoc Beauty Booking MVP should be built as a type-safe TypeScript/Postgres workflow system.

The most important engineering problem is not raw backend performance. It is:

- Type safety.
- Safe state transitions.
- Transaction design.
- Idempotent user and staff actions.
- Clear UI feedback after persisted changes.
- No raw database errors leaking to users or clinic staff.

## Recommended Stack

Current recommended stack for the standalone app:

- Frontend: Next.js + React + TypeScript.
- Backend: Next.js route handlers/server actions first; separate Node/TypeScript API later only if needed.
- Database: Supabase/Postgres.
- Validation: Zod.
- ORM/query layer: Drizzle or typed Supabase query wrappers. Do not introduce both.
- Queue: BullMQ + Redis only when asynchronous work is real, such as AI generation, photo processing, email/SMS, or deletion jobs.
- Tests: Vitest for domain logic, Playwright later for key user flows.
- Deployment: Vercel or Railway for the app, Supabase for DB/Auth/Storage.

Do not rewrite the backend in Go, Java, or C# for the MVP.

## Why Node/TypeScript

The MVP needs fast product iteration, shared domain types, Supabase integration, AI API integration, and safe workflow handling.

Node/TypeScript is the most practical choice because:

- The frontend and backend can share domain types.
- Zod validation can define external input contracts.
- Supabase/Postgres integration is straightforward.
- AI/report generation can be added server-side without a separate stack.
- The current team can iterate faster than with Go/Java/C#.

Go may be useful later for isolated workers such as large OCR/PDF processing, high-volume notification workers, or performance-critical event processing. It should not be the main MVP backend.

## Current Architecture Summary

The standalone app currently contains static/demo scaffolding only:

- `app/page.jsx`
- `app/beauty-report/*`
- `app/report/[id]`
- `app/clinics/*`
- `app/booking/*`
- `app/clinic-console`
- `lib/mock-data.js`

There is no persistence, auth, queue, typed validation, or AI generation yet.

Before adding database-backed behavior, convert the standalone app from JSX-only scaffolding toward TypeScript modules and typed domain services.

## Target Folder Structure

Recommended structure for the standalone app:

```txt
TIKIDOC_platform/
  app/
    beauty-report/
    report/
    clinics/
    booking/
    clinic-console/
    api/
  components/
    report/
    clinics/
    booking/
    console/
    shared/
  lib/
    db/
      client.ts
      server.ts
    ai/
      consultationReport.ts
    safety/
      compliance.ts
      copyGuard.ts
    services/
      beautyReportService.ts
      bookingRequestService.ts
      clinicService.ts
      clinicConsoleService.ts
      messageTemplateService.ts
    workflow/
      bookingStatus.ts
      reportStatus.ts
      transitions.ts
    schemas/
      beautyReportSchemas.ts
      bookingRequestSchemas.ts
      clinicSchemas.ts
    errors/
      publicErrors.ts
  tests/
    report-status.test.ts
    booking-transitions.test.ts
    report-generation-safety.test.ts
    booking-request.test.ts
```

## Business Logic Placement

Do not put business logic directly inside page components or route handlers.

Use route handlers/server actions only for:

- Auth/session check.
- Request parsing.
- Calling a service.
- Returning a safe response.

Put workflow logic in services:

- `beautyReportService`
- `bookingRequestService`
- `clinicConsoleService`
- `messageTemplateService`

Put state transition rules in workflow modules:

- `reportStatus`
- `bookingStatus`
- `transitions`

## Core Workflow Model

The new MVP workflow is not the legacy Tiki Desk journey model.

The new core workflow is:

```txt
draft report
-> generating
-> completed
-> shared with clinic
-> booking request created
-> clinic reviewed/contacted/booked/visited/closed
```

### Report Statuses

- `draft`
- `generating`
- `completed`
- `shared`
- `deleted`

### Booking Request Statuses

- `new`
- `reviewed`
- `contacted`
- `scheduled`
- `booked`
- `visited`
- `closed`

## State Transition Safety Rules

Every important state change must be safe under repeated clicks, concurrent staff actions, refreshes, and retries.

Required rules:

- Important state changes must be persisted before the UI advances.
- UI should show `saving -> reloaded -> next state confirmed`.
- Transitions must be atomic.
- Do not fake stage/status movement in client state only.
- If a transition is unsupported, show a disabled action with clear copy.
- If a stale state is detected, reload and tell the staff member the state changed.

Example atomic update pattern:

```sql
update booking_requests
set status = 'reviewed',
    updated_at = now()
where id = :request_id
  and clinic_id = :clinic_id
  and status = 'new';
```

The service must confirm affected row count is exactly 1.

If affected rows are 0:

- The request was already changed.
- The request does not belong to this clinic.
- The client is stale.

Return a safe operational message, not a raw database error.

## Transaction Rules

Use database transactions for multi-table updates.

Examples:

- Creating a report and report photos.
- Generating and saving an AI report with audit log.
- Creating a booking request and marking the report as shared.
- Updating request status and writing a booking status event.
- Deleting report data, photos, and audit trail markers.

## Idempotency Rules

Use idempotency keys for actions that may be retried.

Recommended keys:

- `create_report:{client_session_id}:{content_hash}`
- `generate_report:{report_id}:{input_version}`
- `upload_report_photo:{report_id}:{photo_hash}`
- `create_booking_request:{report_id}:{clinic_id}`
- `delete_report:{report_id}:{requested_by}`

Idempotency should prevent:

- Duplicate booking requests.
- Duplicate AI summaries.
- Duplicate photo rows.
- Double deletion jobs.
- Repeated staff actions from double-clicks.

## Versioning / Optimistic Locking

Add version columns where users or staff can update the same row:

- `beauty_reports.workflow_version`
- `booking_requests.workflow_version`

Update with:

```sql
where id = :id
  and workflow_version = :current_version
```

Then increment:

```sql
workflow_version = workflow_version + 1
```

This catches concurrent edits safely.

## Append-Only Event Log

Use append-only event logs for workflow history.

At minimum:

- `booking_status_events`
- `audit_logs`

Useful events:

- `report_created`
- `photo_uploaded`
- `report_generation_started`
- `report_generated`
- `report_shared_with_clinic`
- `booking_request_created`
- `request_reviewed`
- `request_contacted`
- `request_scheduled`
- `request_booked`
- `request_visited`
- `request_closed`
- `delete_requested`
- `report_deleted`

Current state belongs on the main row. History belongs in append-only rows.

## Error Handling Rules

Never expose raw database or schema errors to users or clinic staff.

Forbidden UI error examples:

- `schema cache`
- `column missing`
- `invalid uuid`
- `duplicate key value`
- stack traces

Use operational messages:

- `리포트를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.`
- `예약 요청 상태가 이미 변경되었습니다. 새로고침 후 다시 확인해 주세요.`
- `사진 업로드에 실패했습니다. 파일 형식과 용량을 확인해 주세요.`
- `병원 요청을 불러오지 못했습니다.`

Raw errors can be logged server-side with request ID and actor context.

## Compliance Guardrails

Generated content must remain a draft.

Required disclaimer:

> Generated content is a draft for clinic review and does not replace medical, legal, or advertising compliance review.

Patient-facing report disclaimer:

> This report is for consultation preparation only. It is not a diagnosis, treatment recommendation, or guarantee of suitability. Final decisions require consultation with qualified medical staff.

Do not generate:

- Diagnosis.
- Final treatment recommendation.
- Guaranteed outcome.
- Best clinic ranking.
- No-side-effect claims.
- Cashback or referral-commission language.

## Test Plan

Initial tests should focus on domain correctness before visual polish.

Required unit tests:

- Report status transitions.
- Booking request status transitions.
- Invalid transition rejection.
- Idempotent booking request creation.
- Duplicate report generation prevention.
- Safe AI prompt output constraints.
- Public error mapping.

Required integration/manual tests:

- User creates report draft.
- User generates report.
- User sends report-based booking request.
- Clinic console sees request.
- Clinic changes status.
- Refresh preserves status.
- Duplicate click does not create duplicate rows.
- Raw DB errors do not appear in UI.

## What Not To Rewrite

- Do not rewrite in Go/Java/C#.
- Do not resurrect legacy Tiki Desk Journey OS.
- Do not connect legacy My Tiki/Tiki Room/Aftercare to this MVP.
- Do not build a full CRM/EMR.
- Do not build a patient marketplace ranking engine.
- Do not add channel integrations before the report-based booking flow works.

## Smallest Safe Implementation Order

1. Convert standalone scaffold to TypeScript-friendly structure.
2. Add Zod schemas for report and booking request inputs.
3. Add standalone Supabase schema migrations.
4. Add typed database access wrappers.
5. Persist report drafts.
6. Add photo storage with consent and deletion request.
7. Add AI report generation as server-side service.
8. Add report view from database.
9. Add booking request creation with idempotency.
10. Add clinic console request inbox and status transitions.
11. Add event logs and public error mapping.
12. Add tests for transitions, idempotency, and safety copy.
