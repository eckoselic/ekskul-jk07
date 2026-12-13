# SI-EKSKUL JK07 — Sistem Manajemen Ekstrakurikuler SDN Jatinegara Kaum 07

Aplikasi web full-stack manajemen ekstrakurikuler menggunakan **Next.js (App Router, TypeScript, Tailwind CSS)** sebagai frontend, **Google Apps Script (GAS)** & **Google Sheets / Google Drive** sebagai backend serverless & database, serta **GitHub + Vercel** untuk deployment.

## Fitur Utama
- **Multi-Role**: `Admin`, `Pembina Ekskul`, `Pelatih Ekskul`, serta Portal Publik (`/`) tanpa login.
- **Master Data**: 10 Ekskul, Akun Pengguna (`Admin/Pembina/Pelatih`), Tahun Ajaran & Semester, serta Data Induk 410+ Siswa (termasuk impor massal CSV).
- **Pendaftaran Anggota**: Validasi kuota & anti-duplikasi per Tahun Ajaran/Semester.
- **Presensi, Jurnal & Dokumentasi Drive**: Pencatatan absensi peserta (`H/I/S/A`), kehadiran pelatih, materi kegiatan, serta kompresi & unggah foto dokumentasi ke Google Drive.
- **Nilai & Laporan Rapor**: Input batch predikat (`A/B/C/D`), deskripsi rapor, cetak PDF resmi berkop sekolah, dan ekspor CSV.
- **Tema Merah-Putih**: Mendukung **Light Mode** & **Dark Mode**.

## Mode Preview (Data Dummy)
Secara default `.env.local` mengaktifkan `NEXT_PUBLIC_IS_PREVIEW=true` agar seluruh fitur dapat diuji tanpa koneksi GAS:
- **Admin**: `admin` / `admin123`
- **Pembina**: `pembina` / `pembina123`
- **Pelatih**: `pelatih` / `pelatih123`

## Setup Produksi (Google Sheets + GAS)
1. Buat Google Spreadsheet baru → **Extensions > Apps Script**.
2. Salin seluruh isi `gas/Code.gs` ke editor Apps Script.
3. Jalankan fungsi `setupDatabase()` sekali (otomatis membuat 9 sheet, folder Drive dokumentasi, dan akun default `admin` / `admin2026`).
4. **Deploy > New deployment > Web app** (`Execute as: Me`, `Who has access: Anyone`).
5. Salin URL `/exec` ke `NEXT_PUBLIC_GAS_URL` dan ubah `NEXT_PUBLIC_IS_PREVIEW=false` di `.env.local` / Environment Variables Vercel.
