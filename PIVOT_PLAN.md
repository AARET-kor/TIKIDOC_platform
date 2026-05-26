# TikiDoc Beauty Booking Pivot Plan

Last updated: 2026-05-26

## Decision

The Final Pivot MVP is now separated into the standalone `TIKIDOC_platform` repository.

The existing TikiDoc app remains untouched as a legacy clinic-operations codebase. The new MVP should not import from or depend on:

- `client/`
- `server.js`
- `src/lib/`
- old Tiki Desk / My Tiki / Tiki Room implementation
- Chrome extension or overlay code
- existing Supabase migrations unless explicitly copied into a new standalone schema later

## Product Definition

TikiDoc is an AI beauty booking platform for:

- Foreigners in Korea or visiting Korea.
- Korean beauty trendsetters and influencers.

Core workflow:

```txt
Photo upload
-> AI consultation-prep report
-> clinic discovery
-> report-based booking request
-> clinic console review
```

## Product Boundaries

TikiDoc is not:

- A diagnosis tool.
- A treatment recommendation engine.
- A full CRM/EMR replacement.
- A patient marketplace with hidden ranking.
- A commission-based referral system.
- A cashback or reward product.

Use:

- Consultation-prep report.
- Discussion topics.
- Conditions-based clinic discovery.
- Clinic review required.
- Final suitability requires clinician consultation.

Avoid:

- Diagnosis.
- You need this procedure.
- Guaranteed result.
- Best clinic.
- No side effects.
- 100% effective.
- Hidden sponsored ranking.

## MVP Routes

Public:

- `/`
- `/beauty-report`
- `/beauty-report/new`
- `/report/[id]`
- `/clinics`
- `/clinics/[clinicSlug]`
- `/booking/request`
- `/booking/success`

Clinic:

- `/clinic-console`
- `/clinic-console/requests`
- `/clinic-console/requests/[id]`
- `/clinic-console/profile`

Internal later:

- `/admin`
- `/admin/clinics`
- `/admin/reports`
- `/admin/compliance`

## Current Scaffold

Implemented as static/demo scaffolding only:

- Landing.
- Beauty report start page.
- Beauty report input scaffold.
- Demo report view.
- Clinic list and detail using manual seed data.
- Booking request scaffold.
- Clinic console scaffold with Korean staff summary and templates.

Not implemented yet:

- Persistence.
- Auth.
- Photo storage.
- AI report generation.
- PDF download.
- Booking request APIs.
- Privacy deletion.
- Clinic console request status updates.

## Technical Architecture Direction

The MVP should be built as a type-safe TypeScript/Postgres workflow system.

Recommended stack:

- Frontend: Next.js + React + TypeScript.
- Backend: Next.js route handlers/server actions first; separate Node/TypeScript API only if needed later.
- Database: Supabase/Postgres.
- Validation: Zod.
- Query layer: Drizzle or typed Supabase wrappers. Do not introduce both at the same time.
- Queue: BullMQ + Redis only when asynchronous jobs are real.
- Tests: Vitest for workflow logic, Playwright later for critical flows.

Core engineering priority:

- Safe state transitions.
- Transaction boundaries.
- Idempotency.
- Optimistic locking where staff/user actions may collide.
- Append-only event history.
- Public-safe error messages.

Do not rewrite this MVP in Go, Java, or C#.

Detailed technical architecture is recorded in:

```txt
TECHNICAL_ARCHITECTURE.md
```

## Standalone Schema Proposal

Status: implemented as a migration contract in:

```txt
supabase/migrations/202605260001_initial_beauty_booking_schema.sql
```

The migration creates a dedicated `beauty_booking` schema instead of using legacy `public` tables. This keeps the Final Pivot MVP separate from the older clinic-operations app.

Core tables:

- `users`
- `beauty_reports`
- `report_photos`
- `report_concerns`
- `clinics`
- `clinic_services`
- `clinic_languages`
- `booking_requests`
- `clinic_request_notes`
- `ai_summaries`
- `message_templates`
- `audit_logs`

Report statuses:

- `draft`
- `generating`
- `completed`
- `shared`
- `deleted`

Booking request statuses:

- `new`
- `reviewed`
- `contacted`
- `scheduled`
- `booked`
- `visited`
- `closed`

## Implementation Order

1. Convert standalone scaffold to TypeScript-friendly structure. **Completed 2026-05-26 in the standalone pivot app.**
2. Add Zod schemas for report and booking request inputs. **Completed 2026-05-26 with validation tests and static form alignment.**
3. Finalize standalone schema migrations. **Completed 2026-05-26 with the `beauty_booking` schema, RLS policies, demo clinic/service seeds, and schema contract tests.**
4. Implement Supabase client/server wiring for this standalone app.
5. Persist `/beauty-report/new` as draft report.
6. Add photo upload with explicit consent and deletion path.
7. Generate safe consultation-prep report server-side.
8. Add `/report/[id]` real data view and PDF/download.
9. Add `/clinics` filtering and clinic detail from DB.
10. Add `/booking/request` linked to report and clinic with idempotency.
11. Add `/clinic-console` auth-gated request inbox.
12. Add safe request status transitions and event logs.
13. Add Korean staff summary and safe message templates.
14. Add compliance QA checklist before deployment.

## Guardrails For Next Agents

- Do not revive the legacy Tiki Desk Journey OS inside this MVP.
- Do not connect old My Tiki/Tiki Room/Aftercare flows.
- Do not reuse the Chrome extension direction.
- Do not implement clinic ranking, cashback, referral commission, or hidden ads.
- Do not generate medical diagnosis or final treatment recommendations.
- Do not expose raw DB/schema errors to users or clinic staff.
