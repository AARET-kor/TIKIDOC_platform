# TikiDoc Beauty Booking

Standalone workspace for the Final Pivot MVP.

This app is intentionally separated from the legacy TikiDoc clinic operations app. It should not import from `client/`, `server.js`, `src/lib/`, or the old Chrome extension work.

## Product Scope

TikiDoc is now:

- An AI beauty consultation-prep platform.
- A report-based clinic booking experience.
- A foreigner-native K-beauty clinic discovery tool.
- A clinic-ready patient intent system.

TikiDoc is not:

- A diagnosis tool.
- A treatment recommendation engine.
- A CRM/EMR replacement.
- A patient marketplace with hidden rankings or referral commissions.

## MVP Flow

```txt
Landing
-> Beauty report form
-> Safe consultation-prep report
-> Clinic discovery
-> Report-based booking request
-> Clinic console
```

## Local Commands

```bash
npm install
npm run dev
npm run test
npm run build
```

## Database

Phase 3 adds a standalone Supabase/Postgres migration:

```txt
supabase/migrations/202605260001_initial_beauty_booking_schema.sql
```

The migration creates the `beauty_booking` schema so this pivot app does not collide with the legacy TikiDoc clinic-operations tables. It includes:

- Clinic discovery tables.
- Beauty consultation-prep reports.
- Report photos and concerns.
- Report-based booking requests.
- Clinic notes, AI summaries, message templates, and audit logs.
- RLS policies and demo seed data.

Apply this migration only to the Supabase project intended for the new Beauty Booking MVP.

Phase 4 wires the public report and booking forms to server-side persistence. Configure:

```txt
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

`NEXT_PUBLIC_SUPABASE_URL` may be used as a fallback for the URL, but browser forms should not write directly to Supabase. The server action uses the service role key and writes into the dedicated `beauty_booking` schema.

Current behavior:

- `/beauty-report/new` saves a consultation-prep draft and selected concerns.
- Report creation can save up to 3 private photo metadata records.
- The server generates and saves a cautious consultation-prep report and Korean staff summary.
- `/booking/request` creates a report-based booking request and marks the linked report as shared.
- Report deletion requests mark the report as deleted and write an audit event.
- Full report rendering, real file upload storage UX, and clinic console workflows remain later phases.

## Safety Copy

Generated content is a draft for clinic review and does not replace medical, legal, or advertising compliance review.
