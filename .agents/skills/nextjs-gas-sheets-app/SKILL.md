---
name: nextjs-gas-sheets-app
description: >-
  Gunakan skill ini saat merancang, membangun, mengonfigurasi, dan men-deploy aplikasi web modern
  full-stack menggunakan Next.js (App Router, TypeScript, Tailwind CSS) sebagai frontend,
  Google Apps Script (GAS) dan Google Sheets sebagai backend serverless & database/API,
  GitHub untuk manajemen repositori & version control, serta Vercel untuk deployment otomatis (CI/CD).
---

# Full-Stack Web App: Next.js + Google Apps Script & Sheets + GitHub + Vercel

Panduan standar dan runbook arsitektur untuk membangun aplikasi web modern, cepat, dan hemat biaya (serverless & zero-cost database) dengan:
- **Frontend**: Next.js (App Router, React, TypeScript, Tailwind CSS)
- **Backend & Database**: Google Apps Script (Web App API) & Google Sheets (Relational/Tabular Data Store)
- **BFF (Backend-For-Frontend)**: Next.js Server Actions & Route Handlers sebagai proxy aman (mengatasi CORS & menyembunyikan API key)
- **Source Control**: GitHub (Git repository, conventional commits, feature branching)
- **Deployment & CI/CD**: Vercel (Auto-deploy on push, preview branch deployments, environment variables)

---

## 🏛️ Arsitektur Sistem

```
+-------------------------------------------------------------+
| Browser Client (User Interface)                             |
| React Server / Client Components (Next.js App Router)       |
+------------------------------+------------------------------+
                               | Server Actions / API Routes
                               v
+-------------------------------------------------------------+
| Next.js Server (BFF - Backend For Frontend) on Vercel       |
| - Validasi Input (Zod)                                      |
| - Melindungi GAS URL & Secret API Key                       |
| - Mengatasi isu CORS & 302 Redirect dari GAS Web App        |
| - On-demand Cache & Revalidation (revalidatePath)           |
+------------------------------+------------------------------+
                               | HTTPS POST/GET (Node fetch)
                               v
+-------------------------------------------------------------+
| Google Apps Script (GAS Web App)                            |
| - Endpoint doPost(e) / doGet(e)                             |
| - Token Verification / API Key Auth                         |
| - LockService (mencegah race condition/concurrency clash)   |
| - CRUD Engine (Create, Read, Update, Delete)                |
+------------------------------+------------------------------+
                               | SpreadsheetApp API
                               v
+-------------------------------------------------------------+
| Google Sheets (Database)                                    |
| - Tab/Sheet per Entity (e.g. "Items", "Users", "Logs")      |
| - Baris 1: Header Kolom                                     |
| - Kolom: id (UUID), data fields, created_at, updated_at     |
+------------------------------+------------------------------+
```

---

## 🚀 Alur Kerja 5 Tahap (Step-by-Step Workflow)

### Tahap 1: Setup Database Google Sheets & Backend Google Apps Script (GAS)
1. **Buat Spreadsheet Baru**:
   - Buka [Google Sheets](https://sheets.new).
   - Beri nama spreadsheet (misal: `App_Database`).
   - Buat sheet/tab (misal: `Products` atau `Submissions`).
   - Baris pertama wajib berisi nama kolom: `id`, `name`, `status`, `created_at`, `updated_at`.
2. **Pasang Script Backend**:
   - Klik menu **Extensions > Apps Script**.
   - Salin kode template dari [`examples/Code.gs`](./examples/Code.gs).
   - Sesuaikan konfigurasi token rahasia (`API_SECRET_KEY`) di Script Properties (`Project Settings > Script Properties`).
3. **Deploy sebagai Web App**:
   - Klik **Deploy > New deployment**.
   - Pilih type **Web app**.
   - Konfigurasi:
     * **Description**: `v1.0.0`
     * **Execute as**: `Me (email anda)`
     * **Who has access**: `Anyone` *(Penting: Memungkinkan Next.js server memanggil endpoint tanpa popup Google OAuth)*.
   - Klik **Deploy**, beri izin otorisasi Google jika diminta.
   - Salin **Web App URL** (format: `https://script.google.com/macros/s/<ID>/exec`).
4. **Pelajari detail selengkapnya**:
   - Lihat panduan lengkap di [`references/gas-backend.md`](./references/gas-backend.md).

---

### Tahap 2: Setup Proyek Next.js Frontend
1. **Inisialisasi Project**:
   ```bash
   npx create-next-app@latest my-app --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
   cd my-app
   ```
2. **Install Library Esensial**:
   ```bash
   npm install zod lucide-react clsx tailwind-merge
   ```
3. **Konfigurasi Environment Variables**:
   - Buat file `.env.local`:
     ```env
     GAS_WEB_APP_URL="https://script.google.com/macros/s/<ID>/exec"
     GAS_API_KEY="kunci_rahasia_yang_sama_dengan_gas"
     NEXT_PUBLIC_APP_URL="http://localhost:3000"
     ```
   - Lihat contoh lengkap di [`examples/env.example`](./examples/env.example).

---

### Tahap 3: Implementasi BFF (Backend-For-Frontend) di Next.js
> [!IMPORTANT]
> **Mengapa wajib menggunakan Server Actions / Route Handlers?**
> Google Apps Script Web App mengembalikan redirect `302 Found` ke domain internal Google. Jika dipanggil langsung dari browser via `fetch()`, browser akan memblokir karena kebijakan CORS. Dengan memanggil GAS dari **Server Actions** atau **Route Handlers** di Next.js, Node.js runtime akan menangani redirect secara otomatis dan menyembunyikan API key dari publik.

1. **Tambahkan GAS API Client Helper**:
   - Salin [`examples/gasClient.ts`](./examples/gasClient.ts) ke `src/lib/gasClient.ts`.
2. **Buat Server Actions**:
   - Gunakan skema Zod untuk validasi input sebelum dikirim ke GAS.
   - Panggil `revalidatePath()` setelah operasi create/update/delete agar UI ter-update instan.
   - Lihat contoh di [`examples/actionExample.ts`](./examples/actionExample.ts).
3. **Pelajari pola BFF selengkapnya**:
   - Baca panduan lengkap di [`references/nextjs-bff.md`](./references/nextjs-bff.md).

---

### Tahap 4: Manajemen Source Code dengan GitHub
1. **Inisialisasi Git & Commit Perdana**:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit with Next.js and GAS BFF client"
   ```
2. **Hubungkan ke Repositori GitHub**:
   - Menggunakan GitHub CLI:
     ```bash
     gh repo create my-app --public --source=. --remote=origin --push
     ```
   - Atau buat manual di GitHub dan jalankan:
     ```bash
     git remote add origin https://github.com/<username>/<repo-name>.git
     git branch -M main
     git push -u origin main
     ```
3. **Pastikan Keamanan**:
   - Pastikan `.env.local` dan file secret ada di `.gitignore` dan tidak pernah ter-commit.
4. **Pelajari workflow Git**:
   - Baca panduan lengkap di [`references/github-vercel-deployment.md`](./references/github-vercel-deployment.md).

---

### Tahap 5: Deployment Otomatis ke Vercel
1. **Hubungkan Proyek ke Vercel**:
   - Masuk ke [Vercel Dashboard](https://vercel.com).
   - Klik **Add New > Project** lalu pilih repositori GitHub yang baru dibuat.
2. **Konfigurasi Environment Variables di Vercel**:
   - Pada bagian **Environment Variables**, tambahkan:
     * `GAS_WEB_APP_URL`: URL deploy GAS Anda
     * `GAS_API_KEY`: Secret key Anda
     * `NEXT_PUBLIC_APP_URL`: URL deployment Vercel Anda (misal: `https://my-app.vercel.app`)
3. **Deploy**:
   - Klik **Deploy**. Vercel akan otomatis melakukan build Next.js.
4. **CI/CD Otomatis**:
   - Setiap kali Anda melakukan `git push origin main`, Vercel akan otomatis melakukan build dan deploy versi produksi.
   - Setiap Pull Request akan mendapatkan URL Preview Deployment otomatis.

---

## ⚠️ Checklist & Tips Penting

1. **Pembaruan Kode Google Apps Script**:
   - Jika Anda mengubah kode di `Code.gs`, Anda **wajib** membuat deployment baru atau mengedit deployment aktif melalui **Deploy > Manage deployments > Edit > New version**. Mengedit kode saja tidak otomatis memperbarui Web App yang sudah ter-deploy!
2. **LockService untuk Menghindari Race Condition**:
   - Google Sheets tidak memiliki row locking bawaan. Selalu gunakan `LockService.getScriptLock()` dengan timeout 30 detik pada setiap operasi tulis (`create`, `update`, `delete`).
3. **Limitasi Google Apps Script**:
   - Batas eksekusi: 6 menit per request.
   - Hindari operasi batch terlalu masif (> 500 baris sekaligus) dalam satu synchronous call. Gunakan pagination jika data bertambah banyak.
4. **Formatting Tanggal**:
   - Selalu format tanggal ke format ISO 8601 (`toISOString()`) sebelum menyimpannya ke Google Sheets agar sorting dan parsing di Next.js konsisten.

---

## 📂 Struktur File Referensi & Contoh

- [`references/gas-backend.md`](./references/gas-backend.md): Panduan lengkap GAS, script properties, CRUD handler, dan LockService.
- [`references/nextjs-bff.md`](./references/nextjs-bff.md): Pola arsitektur BFF, Server Actions, Route Handlers, dan integrasi React cache.
- [`references/github-vercel-deployment.md`](./references/github-vercel-deployment.md): Panduan Git workflow, branch preview, dan Vercel CI/CD setup.
- [`examples/Code.gs`](./examples/Code.gs): Script backend siap pakai untuk Google Apps Script.
- [`examples/gasClient.ts`](./examples/gasClient.ts): Typed client helper untuk memanggil GAS dari Next.js Server.
- [`examples/actionExample.ts`](./examples/actionExample.ts): Contoh Server Action lengkap dengan validasi Zod.
- [`examples/env.example`](./examples/env.example): Contoh variabel lingkungan yang dibutuhkan.
