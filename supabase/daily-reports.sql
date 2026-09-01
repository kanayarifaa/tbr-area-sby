-- Jalankan di Supabase Dashboard → SQL Editor (sekali saja).

-- 1) Tabel report
create table if not exists public.daily_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kode_cabang text not null,
  tanggal_kunjungan date not null,
  jenis_produk text not null,
  payload jsonb not null default '{}'::jsonb,
  bukti_paths text[] not null default '{}',
  bukti_names text[] not null default '{}'
);

create index if not exists daily_reports_created_at_idx
  on public.daily_reports (created_at desc);

create index if not exists daily_reports_tanggal_idx
  on public.daily_reports (tanggal_kunjungan desc);

create index if not exists daily_reports_produk_idx
  on public.daily_reports (jenis_produk);

-- 2) Akses hanya lewat service role (API server). Anon tidak perlu baca/tulis langsung.
alter table public.daily_reports enable row level security;

-- 3) Storage bucket (private) — buat juga lewat UI Storage jika prefer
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
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
