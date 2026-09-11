-- Jalankan di Supabase Dashboard → SQL Editor (sekali saja).
-- Target Tabungan bulanan (per period YYYY-MM) untuk Activity Tabungan Dashboard.

create table if not exists public.tabungan_target_references (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  uploaded_at timestamptz not null default now(),
  -- Reporting period as YYYY-MM (WIB month of the Dashboard)
  period text not null,
  original_filename text not null,
  is_active boolean not null default false,
  row_count integer not null default 0,
  week_numbers integer[] not null default '{}',
  -- Normalized rows: { kodeCabang, namaCabang, dtd, mtd, weeks }
  rows jsonb not null default '[]'::jsonb,
  storage_path text,
  notes text
);

create unique index if not exists tabungan_target_references_active_period_uidx
  on public.tabungan_target_references (period)
  where is_active = true;

create index if not exists tabungan_target_references_period_idx
  on public.tabungan_target_references (period, uploaded_at desc);

alter table public.tabungan_target_references enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'daily-report-bukti',
  'daily-report-bukti',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set
  allowed_mime_types = excluded.allowed_mime_types;
