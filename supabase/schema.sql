-- RaktSetu schema. Paste into Supabase → SQL Editor → Run. Safe to re-run.

create extension if not exists pgcrypto;

-- Donors -------------------------------------------------------------------
create table if not exists public.donors (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null check (char_length(full_name) between 2 and 60),
  phone             text not null unique check (phone ~ '^[6-9][0-9]{9}$'),
  blood_group       text not null check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  city              text not null,
  locality          text not null,
  age               int  not null check (age between 18 and 65),
  last_donated_on   date,
  is_available      boolean not null default true,
  pin_hash          text not null,
  manage_token_hash text,
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Urgent blood requests ----------------------------------------------------
create table if not exists public.blood_requests (
  id                uuid primary key default gen_random_uuid(),
  patient_name      text not null,
  blood_group       text not null check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  units             int  not null check (units between 1 and 20),
  hospital          text not null,
  city              text not null,
  locality          text not null,
  contact_name      text not null,
  contact_phone     text not null check (contact_phone ~ '^[6-9][0-9]{9}$'),
  urgency           text not null check (urgency in ('critical','high','moderate')),
  needed_by         timestamptz not null,
  notes             text,
  status            text not null default 'open' check (status in ('open','fulfilled')),
  manage_token_hash text,
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now(),
  fulfilled_at      timestamptz
);

-- Emergency services -------------------------------------------------------
create table if not exists public.services (
  id       uuid primary key default gen_random_uuid(),
  name     text not null,
  type     text not null check (type in ('hospital','blood_bank','ambulance')),
  city     text not null,
  locality text not null,
  phone    text not null,
  is_demo  boolean not null default false
);

-- Indexes ------------------------------------------------------------------
create index if not exists donors_blood_group_city_idx on public.donors (blood_group, city);
create index if not exists donors_is_available_idx     on public.donors (is_available);
create index if not exists requests_status_urgency_idx on public.blood_requests (status, urgency);
create index if not exists services_city_idx           on public.services (city);

-- Keep donors.updated_at fresh on every update -----------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists donors_set_updated_at on public.donors;
create trigger donors_set_updated_at before update on public.donors
  for each row execute function public.set_updated_at();

-- Security: RLS on, no public policies. Only the server (secret key) can read/write.
alter table public.donors         enable row level security;
alter table public.blood_requests enable row level security;
alter table public.services       enable row level security;

revoke all on public.donors, public.blood_requests, public.services from anon, authenticated;
-- Newer projects may not auto-grant new tables to the Data API roles; the server's secret key needs these.
grant select, insert, update, delete on public.donors, public.blood_requests, public.services to service_role;
