-- Jalankan di Supabase Dashboard → SQL Editor (sekali saja).
-- Referensi aktif "Open New CIF 3P+1i" untuk export Tabungan Activity.

create table if not exists public.tabungan_cif_references (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  uploaded_at timestamptz not null default now(),
  original_filename text not null,
  sheet_name text not null,
  is_active boolean not null default false,
  row_count integer not null default 0,
  -- Normalized lookup rows used by Dashboard VLOOKUP columns E/F/G/H/J
  rows jsonb not null default '[]'::jsonb,
  -- Optional path in storage bucket for audit of the original upload
  storage_path text,
  notes text
);

create index if not exists tabungan_cif_references_active_idx
  on public.tabungan_cif_references (is_active, uploaded_at desc);

create index if not exists tabungan_cif_references_uploaded_at_idx
  on public.tabungan_cif_references (uploaded_at desc);

alter table public.tabungan_cif_references enable row level security;

-- Ensure Excel is allowed in bukti bucket (already listed in daily-reports.sql).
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
