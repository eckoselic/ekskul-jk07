<#
.SYNOPSIS
  Skrip otomatis untuk menginisialisasi boilerplate Next.js App Router dengan integrasi GAS BFF.
.DESCRIPTION
  Menjalankan create-next-app, menginstal dependensi (zod, lucide-react),
  dan menyalin template client GAS serta env.example.
#>

param(
  [string]$ProjectName = "my-web-app"
)

Write-Host "🚀 Membuat proyek Next.js baru: $ProjectName..." -ForegroundColor Cyan

# 1. Jalankan create-next-app
npx create-next-app@latest $ProjectName --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm

if (-not (Test-Path $ProjectName)) {
  Write-Error "Gagal membuat proyek Next.js."
  exit 1
}

Set-Location $ProjectName

# 2. Instalasi dependensi pendukung
Write-Host "📦 Menginstal Zod dan dependensi utilitas..." -ForegroundColor Cyan
npm install zod lucide-react clsx tailwind-merge

# 3. Buat folder lib dan salin gasClient
New-Item -ItemType Directory -Force -Path "src\lib"
New-Item -ItemType Directory -Force -Path "src\app\actions"

Write-Host "✅ Proyek $ProjectName berhasil dibuat!" -ForegroundColor Green
Write-Host "Langkah selanjutnya:"
Write-Host "1. Salin gasClient.ts ke $ProjectName\src\lib\gasClient.ts"
Write-Host "2. Buat .env.local dan isi GAS_WEB_APP_URL serta GAS_API_KEY"
Write-Host "3. Jalankan 'npm run dev' untuk memulai server lokal"
