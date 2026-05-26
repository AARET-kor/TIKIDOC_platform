-- ============================================================
-- 202605260001_initial_beauty_booking_schema.sql
-- ============================================================
-- PURPOSE
--   Standalone database model for the TikiDoc Final Pivot MVP:
--   photo upload -> consultation-prep report -> clinic discovery
--   -> report-based booking request -> clinic console review.
--
-- BOUNDARY
--   This migration intentionally lives in the beauty_booking schema
--   so it does not collide with the legacy clinic-operations app.
--
--   This model does NOT create:
--     - diagnosis entities
--     - treatment recommendation engines
--     - hidden ranking/commission/cashback tables
--     - EMR/CRM replacement workflows
-- ============================================================

create extension if not exists pgcrypto;

create schema if not exists beauty_booking;

-- ─────────────────────────────────────────────────────────────
-- 1. Status enums
-- ─────────────────────────────────────────────────────────────
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'report_status'
      and n.nspname = 'beauty_booking'
  ) then
    create type beauty_booking.report_status as enum (
      'draft',
      'generating',
      'completed',
      'shared',
      'deleted'
    );
  end if;

  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'booking_request_status'
      and n.nspname = 'beauty_booking'
  ) then
    create type beauty_booking.booking_request_status as enum (
      'new',
      'reviewed',
      'contacted',
      'scheduled',
      'booked',
      'visited',
      'closed'
    );
  end if;
end $$;

-- ─────────────────────────────────────────────────────────────
-- 2. Shared timestamp helper
-- ─────────────────────────────────────────────────────────────
create or replace function beauty_booking.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ─────────────────────────────────────────────────────────────
-- 3. Clinics and clinic staff
-- ─────────────────────────────────────────────────────────────
create table if not exists beauty_booking.clinics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  area text,
  short_intro text,
  address text,
  business_hours jsonb not null default '{}'::jsonb,
  contact_channel text,
  contact_id text,
  consultation_note text,
  foreigner_friendly_notes text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists beauty_booking_clinics_active_idx
  on beauty_booking.clinics(is_active, slug);

drop trigger if exists clinics_set_updated_at on beauty_booking.clinics;
create trigger clinics_set_updated_at
before update on beauty_booking.clinics
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.users (
  id uuid primary key references auth.users(id) on delete cascade,
  clinic_id uuid references beauty_booking.clinics(id) on delete set null,
  email text,
  display_name text,
  role text not null default 'staff'
    check (role in ('internal_admin', 'clinic_admin', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists beauty_booking_users_clinic_id_idx
  on beauty_booking.users(clinic_id);

drop trigger if exists users_set_updated_at on beauty_booking.users;
create trigger users_set_updated_at
before update on beauty_booking.users
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.clinic_languages (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references beauty_booking.clinics(id) on delete cascade,
  language text not null,
  label text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, language)
);

create index if not exists beauty_booking_clinic_languages_clinic_idx
  on beauty_booking.clinic_languages(clinic_id, is_active);

drop trigger if exists clinic_languages_set_updated_at on beauty_booking.clinic_languages;
create trigger clinic_languages_set_updated_at
before update on beauty_booking.clinic_languages
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.clinic_services (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references beauty_booking.clinics(id) on delete cascade,
  category text not null,
  display_name text not null,
  price_range text,
  description text,
  caution text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, category, display_name)
);

create index if not exists beauty_booking_clinic_services_clinic_idx
  on beauty_booking.clinic_services(clinic_id, is_active);

drop trigger if exists clinic_services_set_updated_at on beauty_booking.clinic_services;
create trigger clinic_services_set_updated_at
before update on beauty_booking.clinic_services
for each row execute function beauty_booking.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 4. Consultation-prep reports
-- ─────────────────────────────────────────────────────────────
create table if not exists beauty_booking.beauty_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  clinic_id uuid references beauty_booking.clinics(id) on delete set null,
  status beauty_booking.report_status not null default 'draft',

  patient_name text,
  nationality text,
  preferred_language text not null default 'English',
  contact_channel text,
  contact_id text,

  desired_style text,
  budget_range text,
  downtime_tolerance text
    check (downtime_tolerance is null or downtime_tolerance in ('low', 'moderate', 'flexible')),
  expected_visit_date date,
  preferred_area text,

  previous_procedures text,
  allergies text,
  medications text,
  pregnancy_status text
    check (
      pregnancy_status is null
      or pregnancy_status in ('not_applicable', 'not_pregnant', 'pregnant', 'unknown')
    ),
  free_text_notes text,

  ai_report jsonb not null default '{}'::jsonb,
  staff_summary_ko text,
  safety_disclaimer text not null default
    'Generated content is a draft for clinic review and does not replace medical, legal, or advertising compliance review.',
  consent_given boolean not null default false,
  consented_at timestamptz,
  deleted_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists beauty_booking_beauty_reports_status_idx
  on beauty_booking.beauty_reports(status, created_at desc);

create index if not exists beauty_booking_beauty_reports_user_idx
  on beauty_booking.beauty_reports(user_id)
  where user_id is not null;

create index if not exists beauty_booking_beauty_reports_clinic_idx
  on beauty_booking.beauty_reports(clinic_id)
  where clinic_id is not null;

drop trigger if exists beauty_reports_set_updated_at on beauty_booking.beauty_reports;
create trigger beauty_reports_set_updated_at
before update on beauty_booking.beauty_reports
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.report_photos (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references beauty_booking.beauty_reports(id) on delete cascade,
  storage_bucket text not null default 'beauty-report-photos',
  storage_path text not null,
  photo_role text not null default 'face'
    check (photo_role in ('face', 'side', 'concern_area', 'other')),
  consent_given boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists beauty_booking_report_photos_report_idx
  on beauty_booking.report_photos(report_id);

create table if not exists beauty_booking.report_concerns (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references beauty_booking.beauty_reports(id) on delete cascade,
  concern_key text not null,
  concern_label text not null,
  notes text,
  created_at timestamptz not null default now(),
  unique (report_id, concern_key)
);

create index if not exists beauty_booking_report_concerns_report_idx
  on beauty_booking.report_concerns(report_id);

-- ─────────────────────────────────────────────────────────────
-- 5. Report-based booking requests
-- ─────────────────────────────────────────────────────────────
create table if not exists beauty_booking.booking_requests (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references beauty_booking.clinics(id) on delete cascade,
  report_id uuid references beauty_booking.beauty_reports(id) on delete set null,
  status beauty_booking.booking_request_status not null default 'new',

  patient_name text not null,
  preferred_language text not null default 'English',
  contact_channel text not null,
  contact_id text not null,
  procedure_interest text,
  preferred_visit_date date,
  message text,
  consent_given boolean not null default false,

  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (clinic_id, idempotency_key)
);

create index if not exists beauty_booking_booking_requests_clinic_status_idx
  on beauty_booking.booking_requests(clinic_id, status, created_at desc);

create index if not exists beauty_booking_booking_requests_report_idx
  on beauty_booking.booking_requests(report_id)
  where report_id is not null;

drop trigger if exists booking_requests_set_updated_at on beauty_booking.booking_requests;
create trigger booking_requests_set_updated_at
before update on beauty_booking.booking_requests
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.clinic_request_notes (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references beauty_booking.clinics(id) on delete cascade,
  booking_request_id uuid not null references beauty_booking.booking_requests(id) on delete cascade,
  author_user_id uuid references auth.users(id) on delete set null,
  note text not null,
  created_at timestamptz not null default now()
);

create index if not exists beauty_booking_clinic_request_notes_request_idx
  on beauty_booking.clinic_request_notes(booking_request_id, created_at desc);

create table if not exists beauty_booking.ai_summaries (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references beauty_booking.clinics(id) on delete cascade,
  report_id uuid references beauty_booking.beauty_reports(id) on delete cascade,
  booking_request_id uuid references beauty_booking.booking_requests(id) on delete cascade,
  language text not null default 'ko',
  summary_type text not null default 'staff_summary'
    check (summary_type in ('staff_summary', 'consultation_prep_report')),
  content text not null,
  model text,
  safety_disclaimer text not null default
    'Generated content is a draft for clinic review and does not replace medical, legal, or advertising compliance review.',
  created_at timestamptz not null default now(),
  check (report_id is not null or booking_request_id is not null)
);

create index if not exists beauty_booking_ai_summaries_report_idx
  on beauty_booking.ai_summaries(report_id, created_at desc)
  where report_id is not null;

create index if not exists beauty_booking_ai_summaries_request_idx
  on beauty_booking.ai_summaries(booking_request_id, created_at desc)
  where booking_request_id is not null;

-- ─────────────────────────────────────────────────────────────
-- 6. Message templates and audit logs
-- ─────────────────────────────────────────────────────────────
create table if not exists beauty_booking.message_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references beauty_booking.clinics(id) on delete cascade,
  category text not null
    check (category in (
      'initial_reply',
      'ask_for_photos',
      'ask_for_visit_date',
      'booking_confirmation',
      'pre_visit_reminder',
      'aftercare_general',
      'review_request',
      'price_range_caution'
    )),
  language text not null,
  title text not null,
  body text not null,
  variables text[] not null default array[
    'patient_name',
    'clinic_name',
    'procedure_name',
    'visit_date',
    'contact_channel'
  ],
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, category, language)
);

create index if not exists beauty_booking_message_templates_clinic_idx
  on beauty_booking.message_templates(clinic_id, category, language, is_active);

drop trigger if exists message_templates_set_updated_at on beauty_booking.message_templates;
create trigger message_templates_set_updated_at
before update on beauty_booking.message_templates
for each row execute function beauty_booking.set_updated_at();

create table if not exists beauty_booking.audit_logs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid references beauty_booking.clinics(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_type text not null default 'system'
    check (actor_type in ('system', 'patient', 'clinic_staff', 'internal_admin')),
  event_type text not null,
  target_table text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists beauty_booking_audit_logs_clinic_idx
  on beauty_booking.audit_logs(clinic_id, created_at desc);

create index if not exists beauty_booking_audit_logs_target_idx
  on beauty_booking.audit_logs(target_table, target_id);

-- ─────────────────────────────────────────────────────────────
-- 7. RLS
-- ─────────────────────────────────────────────────────────────
alter table beauty_booking.clinics enable row level security;
alter table beauty_booking.users enable row level security;
alter table beauty_booking.clinic_languages enable row level security;
alter table beauty_booking.clinic_services enable row level security;
alter table beauty_booking.beauty_reports enable row level security;
alter table beauty_booking.report_photos enable row level security;
alter table beauty_booking.report_concerns enable row level security;
alter table beauty_booking.booking_requests enable row level security;
alter table beauty_booking.clinic_request_notes enable row level security;
alter table beauty_booking.ai_summaries enable row level security;
alter table beauty_booking.message_templates enable row level security;
alter table beauty_booking.audit_logs enable row level security;

-- Public clinic discovery is intentionally readable.
drop policy if exists public_read_active_clinics on beauty_booking.clinics;
create policy public_read_active_clinics
on beauty_booking.clinics
for select
to anon, authenticated
using (is_active = true);

drop policy if exists public_read_active_clinic_languages on beauty_booking.clinic_languages;
create policy public_read_active_clinic_languages
on beauty_booking.clinic_languages
for select
to anon, authenticated
using (
  is_active = true
  and exists (
    select 1
    from beauty_booking.clinics c
    where c.id = clinic_languages.clinic_id
      and c.is_active = true
  )
);

drop policy if exists public_read_active_clinic_services on beauty_booking.clinic_services;
create policy public_read_active_clinic_services
on beauty_booking.clinic_services
for select
to anon, authenticated
using (
  is_active = true
  and exists (
    select 1
    from beauty_booking.clinics c
    where c.id = clinic_services.clinic_id
      and c.is_active = true
  )
);

-- Sensitive data must go through server-side APIs or authenticated clinic access.
drop policy if exists deny_anon_users on beauty_booking.users;
create policy deny_anon_users
on beauty_booking.users
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_beauty_reports on beauty_booking.beauty_reports;
create policy deny_anon_beauty_reports
on beauty_booking.beauty_reports
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_report_photos on beauty_booking.report_photos;
create policy deny_anon_report_photos
on beauty_booking.report_photos
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_report_concerns on beauty_booking.report_concerns;
create policy deny_anon_report_concerns
on beauty_booking.report_concerns
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_booking_requests on beauty_booking.booking_requests;
create policy deny_anon_booking_requests
on beauty_booking.booking_requests
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_clinic_request_notes on beauty_booking.clinic_request_notes;
create policy deny_anon_clinic_request_notes
on beauty_booking.clinic_request_notes
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_ai_summaries on beauty_booking.ai_summaries;
create policy deny_anon_ai_summaries
on beauty_booking.ai_summaries
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_message_templates on beauty_booking.message_templates;
create policy deny_anon_message_templates
on beauty_booking.message_templates
for all
to anon
using (false)
with check (false);

drop policy if exists deny_anon_audit_logs on beauty_booking.audit_logs;
create policy deny_anon_audit_logs
on beauty_booking.audit_logs
for all
to anon
using (false)
with check (false);

-- Authenticated users can read their own profile.
drop policy if exists authenticated_read_own_user_profile on beauty_booking.users;
create policy authenticated_read_own_user_profile
on beauty_booking.users
for select
to authenticated
using (id = auth.uid());

-- Clinic staff access is scoped by beauty_booking.users.clinic_id.
drop policy if exists clinic_staff_read_own_clinic_templates on beauty_booking.message_templates;
create policy clinic_staff_read_own_clinic_templates
on beauty_booking.message_templates
for select
to authenticated
using (
  clinic_id is null
  or exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = message_templates.clinic_id
  )
);

drop policy if exists clinic_staff_read_own_booking_requests on beauty_booking.booking_requests;
create policy clinic_staff_read_own_booking_requests
on beauty_booking.booking_requests
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = booking_requests.clinic_id
  )
);

drop policy if exists clinic_staff_update_own_booking_requests on beauty_booking.booking_requests;
create policy clinic_staff_update_own_booking_requests
on beauty_booking.booking_requests
for update
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = booking_requests.clinic_id
  )
)
with check (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = booking_requests.clinic_id
  )
);

drop policy if exists clinic_staff_read_shared_reports on beauty_booking.beauty_reports;
create policy clinic_staff_read_shared_reports
on beauty_booking.beauty_reports
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and (
        u.clinic_id = beauty_reports.clinic_id
        or exists (
          select 1
          from beauty_booking.booking_requests br
          where br.report_id = beauty_reports.id
            and br.clinic_id = u.clinic_id
        )
      )
  )
);

drop policy if exists clinic_staff_read_shared_report_photos on beauty_booking.report_photos;
create policy clinic_staff_read_shared_report_photos
on beauty_booking.report_photos
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.beauty_reports r
    where r.id = report_photos.report_id
      and exists (
        select 1
        from beauty_booking.users u
        where u.id = auth.uid()
          and (
            u.clinic_id = r.clinic_id
            or exists (
              select 1
              from beauty_booking.booking_requests br
              where br.report_id = r.id
                and br.clinic_id = u.clinic_id
            )
          )
      )
  )
);

drop policy if exists clinic_staff_read_shared_report_concerns on beauty_booking.report_concerns;
create policy clinic_staff_read_shared_report_concerns
on beauty_booking.report_concerns
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.beauty_reports r
    where r.id = report_concerns.report_id
      and exists (
        select 1
        from beauty_booking.users u
        where u.id = auth.uid()
          and (
            u.clinic_id = r.clinic_id
            or exists (
              select 1
              from beauty_booking.booking_requests br
              where br.report_id = r.id
                and br.clinic_id = u.clinic_id
            )
          )
      )
  )
);

drop policy if exists clinic_staff_read_own_request_notes on beauty_booking.clinic_request_notes;
create policy clinic_staff_read_own_request_notes
on beauty_booking.clinic_request_notes
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = clinic_request_notes.clinic_id
  )
);

drop policy if exists clinic_staff_insert_own_request_notes on beauty_booking.clinic_request_notes;
create policy clinic_staff_insert_own_request_notes
on beauty_booking.clinic_request_notes
for insert
to authenticated
with check (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = clinic_request_notes.clinic_id
  )
);

drop policy if exists clinic_staff_read_own_ai_summaries on beauty_booking.ai_summaries;
create policy clinic_staff_read_own_ai_summaries
on beauty_booking.ai_summaries
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and (
        u.clinic_id = ai_summaries.clinic_id
        or exists (
          select 1
          from beauty_booking.booking_requests br
          where br.id = ai_summaries.booking_request_id
            and br.clinic_id = u.clinic_id
        )
      )
  )
);

drop policy if exists clinic_staff_read_own_audit_logs on beauty_booking.audit_logs;
create policy clinic_staff_read_own_audit_logs
on beauty_booking.audit_logs
for select
to authenticated
using (
  exists (
    select 1
    from beauty_booking.users u
    where u.id = auth.uid()
      and u.clinic_id = audit_logs.clinic_id
  )
);

-- ─────────────────────────────────────────────────────────────
-- 8. Demo seed data
-- ─────────────────────────────────────────────────────────────
insert into beauty_booking.clinics (
  slug,
  name,
  area,
  short_intro,
  address,
  business_hours,
  contact_channel,
  contact_id,
  consultation_note,
  foreigner_friendly_notes,
  image_url,
  is_active
)
values (
  'gangnam-lumi',
  'Gangnam Lumi Clinic',
  'Gangnam',
  'Foreigner-friendly K-beauty clinic for consultation-first aesthetic care.',
  'Gangnam-daero, Seoul',
  '{"weekdays":"10:00-19:00","saturday":"10:00-16:00","sunday":"closed"}'::jsonb,
  'KakaoTalk',
  '@gangnam-lumi',
  'Final treatment suitability requires clinician consultation.',
  'English and Korean consultation support available. Japanese and Chinese placeholder support for MVP testing.',
  '/clinic-placeholder.jpg',
  true
)
on conflict (slug) do update set
  name = excluded.name,
  area = excluded.area,
  short_intro = excluded.short_intro,
  address = excluded.address,
  business_hours = excluded.business_hours,
  contact_channel = excluded.contact_channel,
  contact_id = excluded.contact_id,
  consultation_note = excluded.consultation_note,
  foreigner_friendly_notes = excluded.foreigner_friendly_notes,
  image_url = excluded.image_url,
  is_active = excluded.is_active;

insert into beauty_booking.clinic_languages (clinic_id, language, label)
select c.id, language, label
from beauty_booking.clinics c
cross join (
  values
    ('English', 'English'),
    ('Korean', '한국어'),
    ('Japanese', '日本語 placeholder'),
    ('Chinese', '中文 placeholder')
) as v(language, label)
where c.slug = 'gangnam-lumi'
on conflict (clinic_id, language) do update set
  label = excluded.label,
  is_active = true;

insert into beauty_booking.clinic_services (
  clinic_id,
  category,
  display_name,
  price_range,
  description,
  caution
)
select c.id, category, display_name, price_range, description, caution
from beauty_booking.clinics c
cross join (
  values
    (
      'botox',
      'Botox',
      'Consultation-based',
      'May be discussed for expression-line concerns. Final suitability requires clinician consultation.',
      'No outcome is guaranteed. Side effects and suitability must be reviewed by clinic staff.'
    ),
    (
      'filler',
      'Filler',
      'Consultation-based',
      'May be discussed for volume or contour concerns. Final suitability requires clinician consultation.',
      'Avoid promising exact shape or longevity. Clinician review is required.'
    ),
    (
      'skin_booster',
      'Skin Booster',
      'Consultation-based',
      'May be discussed for hydration or texture concerns. Final suitability requires clinician consultation.',
      'Expected effects vary by person. Clinician review is required.'
    )
) as v(category, display_name, price_range, description, caution)
where c.slug = 'gangnam-lumi'
on conflict (clinic_id, category, display_name) do update set
  price_range = excluded.price_range,
  description = excluded.description,
  caution = excluded.caution,
  is_active = true;

insert into beauty_booking.message_templates (
  clinic_id,
  category,
  language,
  title,
  body
)
select c.id, category, language, title, body
from beauty_booking.clinics c
cross join (
  values
    (
      'initial_reply',
      'English',
      'Initial reply',
      'Hello {{patient_name}}, thank you for contacting {{clinic_name}}. We reviewed your consultation request about {{procedure_name}}. A clinician consultation is required before any final treatment decision.'
    ),
    (
      'initial_reply',
      'Korean',
      '첫 응답',
      '{{patient_name}}님, {{clinic_name}}에 문의해 주셔서 감사합니다. {{procedure_name}} 관련 상담 요청을 확인했습니다. 최종 적합성은 의료진 상담 후 결정됩니다.'
    ),
    (
      'ask_for_photos',
      'English',
      'Ask for photos',
      'If you are comfortable, please send clear photos so the clinic can better prepare for consultation. This is not used for diagnosis, and final suitability requires clinician consultation.'
    ),
    (
      'ask_for_visit_date',
      'English',
      'Ask for visit date',
      'Could you share your preferred visit date? We will check availability and help prepare your consultation.'
    ),
    (
      'booking_confirmation',
      'English',
      'Booking confirmation',
      'Your requested visit date is {{visit_date}}. The clinic will confirm availability through {{contact_channel}}.'
    ),
    (
      'pre_visit_reminder',
      'English',
      'Pre-visit reminder',
      'Before your visit on {{visit_date}}, please bring any relevant medical history and let the clinic know about allergies, medications, or pregnancy status if applicable.'
    ),
    (
      'aftercare_general',
      'English',
      'Aftercare general',
      'Please follow the clinic-provided aftercare instructions. If you notice unusual symptoms or feel concerned, contact the clinic promptly.'
    ),
    (
      'review_request',
      'English',
      'Review request',
      'Thank you for visiting {{clinic_name}}. If you would like to share your experience, the clinic would appreciate your feedback.'
    ),
    (
      'price_range_caution',
      'English',
      'Price range explanation',
      'Price ranges can vary depending on consultation findings, product amount, and clinician assessment. Final pricing should be confirmed directly with the clinic.'
    ),
    (
      'price_range_caution',
      'Korean',
      '가격 범위 안내',
      '가격은 상담 내용, 사용량, 의료진 판단에 따라 달라질 수 있습니다. 최종 비용은 병원에서 직접 확인해야 합니다.'
    ),
    (
      'initial_reply',
      'Japanese',
      '初回返信 placeholder',
      'お問い合わせありがとうございます。最終的な適合性は医療スタッフとの相談後に確認されます。'
    ),
    (
      'initial_reply',
      'Chinese',
      '首次回复 placeholder',
      '感谢您的咨询。最终是否适合需要由医疗人员面诊后确认。'
    )
) as v(category, language, title, body)
where c.slug = 'gangnam-lumi'
on conflict (clinic_id, category, language) do update set
  title = excluded.title,
  body = excluded.body,
  is_active = true;
