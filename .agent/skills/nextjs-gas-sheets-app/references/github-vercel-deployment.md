# Panduan Manajemen Repositori GitHub & Otomasi Deployment Vercel

Dokumen ini menjelaskan alur kerja Git, GitHub repository management, serta CI/CD pipeline otomatis menuju Vercel.

---

## 1. Konfigurasi Git & .gitignore

Pastikan file `.gitignore` di root proyek mencakup semua file sensitif dan build artifacts Next.js:

```gitignore
# dependencies
/node_modules
/.pnp
.pnp.js

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files (PENTING: Jangan commit env local!)
.env*.local
.env
!.env.example

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
```

---

## 2. Inisialisasi & Commit ke GitHub

### Menggunakan GitHub CLI (`gh`):
```bash
# Inisialisasi repositori lokal jika belum
git init

# Tambahkan semua file dan buat commit awal
git add .
git commit -m "feat: initial commit with Next.js App Router and GAS BFF integration"

# Buat repo di GitHub dan langsung push
gh repo create my-app-name --public --source=. --remote=origin --push
```

### Menggunakan Git Standar:
```bash
git init
git add .
git commit -m "feat: initial commit"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

---

## 3. Konfigurasi Deployment di Vercel

### Metode A: Melalui Vercel Web Dashboard (Rekomendasi)
1. Masuk ke [https://vercel.com](https://vercel.com) dan login dengan akun GitHub Anda.
2. Klik **Add New... > Project**.
3. Cari repositori GitHub Anda dan klik **Import**.
4. Di bagian **Framework Preset**, Vercel akan otomatis mendeteksi **Next.js**.
5. Buka bagian **Environment Variables** dan masukkan variabel penting:
   - `GAS_WEB_APP_URL` = `https://script.google.com/macros/s/<ID>/exec`
   - `GAS_API_KEY` = `<token-rahasia-anda>`
   - `NEXT_PUBLIC_APP_URL` = `https://<nama-project>.vercel.app`
6. Klik **Deploy**. Vercel akan meng-compile aplikasi dan memberikan URL produksi aktif (misal `https://my-app.vercel.app`).

---

### Metode B: Menggunakan Vercel CLI

```bash
# Install Vercel CLI global
npm i -g vercel

# Login ke akun Vercel
vercel login

# Hubungkan proyek lokal dengan Vercel
vercel link

# Tambahkan Environment Variables
vercel env add GAS_WEB_APP_URL production
vercel env add GAS_API_KEY production
vercel env add NEXT_PUBLIC_APP_URL production

# Deploy manual (Preview)
vercel

# Deploy ke Production
vercel --prod
```

---

## 4. Alur Kerja Otomasi CI/CD (Continuous Integration / Continuous Deployment)

Setelah repositori GitHub terhubung ke Vercel:

| Aksi di GitHub | Perilaku Vercel | Kegunaan |
| :--- | :--- | :--- |
| Push ke branch `main` | **Production Deployment** | Kode langsung live ke domain utama |
| Push ke branch fitur (misal `feat/products`) | **Preview Deployment** | Menghasilkan URL testing sementara yang unik |
| Buat Pull Request (PR) | **PR Comment Preview** | Vercel bot memberikan preview link & hasil lighthouse check di komentar PR |

### Praktik Terbaik:
1. Jangan langsung commit ke branch `main`.
2. Buat branch fitur:
   ```bash
   git checkout -b feat/tambah-fitur-baru
   # Lakukan coding...
   git commit -m "feat: add product management page"
   git push origin feat/tambah-fitur-baru
   ```
3. Buka Pull Request di GitHub, verifikasi di Preview URL Vercel.
4. Merge Pull Request ke `main` setelah teruji. Vercel akan otomatis men-deploy ke Production.
