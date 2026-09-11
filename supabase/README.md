# Setup Supabase untuk Daily Report (foto + data)

Supabase = database + penyimpanan file di cloud. PIC submit form → data & foto tersimpan permanen di sini (bukan cuma di browser).

---

## Langkah 1 — Buat akun & project

1. Buka **https://supabase.com** → Sign up / Log in (bisa pakai GitHub atau email).
2. Klik **New project**.
3. Isi:
   - **Name**: misalnya `tbr-area-sby`
   - **Database password**: buat password kuat, **simpan di notes** (jarang dipakai langsung, tapi jangan hilang).
   - **Region**: pilih **Southeast Asia (Singapore)** biar dekat.
4. Klik **Create new project** → tunggu 1–2 menit sampai status **Active**.

---

## Langkah 2 — Buat tabel & bucket foto

1. Di sidebar kiri project Supabase, klik **SQL Editor**.
2. Klik **New query**.
3. Buka file `supabase/daily-reports.sql` di folder project ini → **copy semua isinya** → paste ke SQL Editor.
4. Klik **Run** (atau Ctrl+Enter).

Kalau sukses, akan ada:
- Tabel **`daily_reports`** (data laporan)
- Bucket storage **`daily-report-bukti`** (foto bukti, private, max 10 MB/file)

Cek: **Table Editor** → harus ada tabel `daily_reports`. **Storage** → harus ada bucket `daily-report-bukti`.

### Langkah 2b — Tabel referensi Target Tabungan (bulanan)

Untuk export **Activity Tabungan**, jalankan:

`supabase/tabungan-target-references.sql`

Ini membuat tabel **`tabungan_target_references`** (Target DTD / Week / MTD per periode `YYYY-MM`).

Cek: **Table Editor** → harus ada `tabungan_target_references`.

> Catatan: skrip lama `tabungan-cif-references.sql` (Open New CIF) tidak lagi dipakai untuk export Activity Tabungan yang baru.

---

## Langkah 3 — Ambil API keys

1. Klik ikon **gear** (bawah kiri) → **Project Settings**.
2. Menu **API**.
3. Copy dua nilai ini:

| Di Supabase | Taruh di `.env.local` |
|-------------|------------------------|
| **Project URL** | `NEXT_PUBLIC_SUPABASE_URL` |
| **service_role** (under Project API keys — **secret**, jangan share) | `SUPABASE_SERVICE_ROLE_KEY` |

> Pakai **service_role**, bukan `anon`. Website kita simpan/ambil data lewat API server, bukan langsung dari browser PIC.

---

## Langkah 4 — File `.env.local` di laptop

Di folder project, jalankan:

```bash
cp .env.example .env.local
```

Edit `.env.local`, isi URL + service_role dari langkah 3. Username/password admin sudah ada contohnya (`ATF8` / `TBRArea8`) — bisa diganti kalau mau.

Restart dev server setelah simpan:

```bash
npm run dev
```

---

## Langkah 5 — Kalau sudah deploy ke Vercel

Vercel → project → **Settings** → **Environment Variables** → tambah **semua** key dari `.env.local` → **Redeploy**.

---

## Siapa akses apa?

| Role | Halaman | Bisa apa |
|------|---------|----------|
| **PIC cabang** | `/daily-report` | Isi form + upload bukti (data masuk Supabase) |
| **Admin** | Menu ⋯ → Admin (username + password) | Data Daily Report, upload Target Tabungan bulanan, + QRIS tool |
| **PIC** | — | Tidak bisa lihat Excel / semua bukti orang lain / upload Target |

---

## Alur setelah Supabase aktif

1. PIC submit form → `POST /api/daily-report` → foto ke Storage + baris data ke tabel.
2. Admin buka Data Daily Report → filter → preview / download Excel + lihat bukti foto.

Kalau Supabase belum di-set, website pakai **mode sementara** (data cuma di browser itu sendiri).
