# Panduan Backend: Google Apps Script (GAS) & Google Sheets

Dokumen ini menjelaskan implementasi teknis Google Apps Script (GAS) sebagai REST-like API serverless dengan Google Sheets sebagai database tabular.

---

## 1. Skema & Struktur Google Sheets

Agar Google Sheets dapat berfungsi optimal seperti database:
1. **Setiap Entitas Memiliki Tab / Sheet Terpisah**:
   - Contoh: Tab `Users`, Tab `Products`, Tab `Transactions`.
2. **Baris Pertama Adalah Kolom Header (Wajib Unik & Konsisten)**:
   - Baris 1: `id`, `name`, `email`, `role`, `created_at`, `updated_at`.
   - Huruf kecil dengan format `snake_case` atau `camelCase`.
3. **Format Kolom Khusus**:
   - Kolom `id`: Menggunakan UUID v4 atau nanoid unik (`string`).
   - Kolom timestamp: Format ISO 8601 string, misalnya `2026-10-29T10:00:00.000Z`.
   - Hindari cell merger (penggabungan cell) di dalam tab data.

---

## 2. Fitur Utama Backend GAS

### A. Routing Berbasis Action
Karena GAS Web App hanya mengekspos dua fungsi utama (`doGet` dan `doPost`), kita menggunakan pola dispatcher action:
- **`doGet(e)`**: Digunakan untuk pembacaan data (`action=list`, `action=get_by_id`, `action=search`).
- **`doPost(e)`**: Digunakan untuk mutasi data (`action=create`, `action=update`, `action=delete`).

Payload dikirimkan dalam format JSON di body POST:
```json
{
  "action": "create",
  "sheet": "Products",
  "data": {
    "name": "Keyboard Mechanical",
    "price": 750000,
    "stock": 15
  }
}
```

### B. Proteksi Konkurensi dengan `LockService`
Google Sheets tidak memiliki mekanisme native database transactions (ACID lock). Jika dua user melakukan mutasi di detik yang sama, baris data bisa tertimpa atau terduplikasi.
Solusi standar industri:
```javascript
const lock = LockService.getScriptLock();
try {
  // Tunggu maksimal 30 detik untuk mendapatkan kunci akses eksklusif
  lock.waitLock(30000);

  // Lakukan operasi baca/tulis ke Google Sheets
  // ...
} catch (err) {
  return createJsonResponse({ success: false, error: "Server sibuk: " + err.message }, 503);
} finally {
  // Selalu lepaskan lock di blok finally
  lock.releaseLock();
}
```

### C. Autentikasi Menggunakan Secret Token
Untuk mencegah siapa pun di internet memanggil API Anda tanpa otorisasi:
1. Simpan secret key di **Project Settings > Script Properties**:
   - Property Name: `API_SECRET_KEY`
   - Property Value: Buat token acak yang kuat (misalnya 32-64 karakter hex/base64).
2. Verifikasi token pada setiap request di GAS:
   - Cek query parameter `apiKey` atau header payload JSON `apiKey`.
   - Jika tidak cocok, kembalikan response 401 Unauthorized.

---

## 3. Langkah Demi Langkah Deploy Web App di GAS

1. Di Google Sheets, buka **Extensions > Apps Script**.
2. Hapus kode bawaan di `Code.gs` dan tempelkan kode dari file [`examples/Code.gs`](../examples/Code.gs).
3. Atur Script Properties:
   - Klik ikon gerigi **Project Settings** di panel kiri.
   - Gulir ke bawah ke **Script Properties**, klik **Add script property**.
   - Masukkan:
     * Property: `API_SECRET_KEY`
     * Value: `<kunci-rahasia-anda>`
   - Klik **Save script properties**.
4. Lakukan Deployment:
   - Klik tombol biru **Deploy > New deployment** di kanan atas.
   - Klik ikon roda gigi di sebelah kiri "Select type" -> pilih **Web app**.
   - Isi formulir:
     * **Description**: `Production Deployment v1`
     * **Execute as**: `Me (<email-anda>)`
     * **Who has access**: `Anyone` *(Penting! Jangan pilih "Only myself" karena Next.js server tidak bisa melakukan otentikasi tanpa browser cookie Google)*.
   - Klik **Deploy**.
   - Jika muncul peringatan izin otorisasi Google ("Authorization Required"):
     * Klik **Review Permissions**.
     * Pilih akun Google Anda.
     * Klik **Advanced** (Lanjutan) lalu klik **Go to Untitled project (unsafe)**.
     * Klik **Allow**.
   - Salin **Web app URL** yang berakhiran `/exec`.

---

## 4. Cara Update Kode GAS yang Sudah Ter-deploy

> [!WARNING]
> Kesalahan umum pengembang pemula: Mengubah kode di editor GAS lalu menguji endpoint dan merasa perubahan tidak berpengaruh.
> Di Google Apps Script, **mengedit kode saja TIDAK otomatis memperbarui Web App yang sudah hidup**.

Untuk menerapkan perubahan kode:
1. Klik **Deploy > Manage deployments**.
2. Pilih deployment aktif Anda di sebelah kiri.
3. Klik ikon pensil (**Edit**) di kanan atas.
4. Pada dropdown **Version**, pilih **New version**.
5. Klik **Deploy**. Web App URL akan tetap sama, namun kode yang berjalan adalah versi terbaru.
