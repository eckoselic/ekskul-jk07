# Panduan BFF (Backend-For-Frontend) di Next.js

Dokumen ini menjelaskan integrasi Next.js (App Router) dengan Google Apps Script menggunakan arsitektur BFF.

---

## 1. Mengapa Perlu BFF untuk Google Apps Script?

Jika aplikasi frontend React memanggil Google Apps Script Web App langsung dari browser:
1. **Masalah CORS & 302 Redirect**:
   Endpoint GAS (`https://script.google.com/macros/s/.../exec`) merespons dengan HTTP status `302 Found` yang mengarahkan (redirect) ke `https://script.googleusercontent.com/...`. Browser memblokir redirect cross-origin ini jika header CORS tidak lengkap.
2. **Eksposur Token Rahasia**:
   Menyimpan `API_SECRET_KEY` di browser client memungkinkan siapa pun melihat token melalui inspect network tab dan menyalahgunakan database Sheets Anda.
3. **Validasi & Transformasi Data**:
   Di Next.js Server, kita dapat memvalidasi payload dengan Zod sebelum dikirim ke GAS, menghemat quota eksekusi GAS dan mencegah data kotor.
4. **Cache & Revalidasi**:
   Next.js dapat meng-cache response pembacaan data dan hanya merevalidasi saat terjadi mutasi (`revalidatePath` / `revalidateTag`).

---

## 2. Struktur Direktori yang Direkomendasikan

```text
src/
├── app/
│   ├── actions/
│   │   └── productActions.ts      # Server Actions (Mutasi: create, update, delete)
│   ├── api/
│   │   └── products/
│   │       └── route.ts           # Route Handlers (Opsional: REST endpoints)
│   ├── products/
│   │   ├── page.tsx               # Server Component (Fetch data langsung)
│   │   └── ProductForm.tsx        # Client Component (Formulir dengan Action)
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── gasClient.ts               # Core HTTP Client pemanggil GAS
│   └── validations/
│       └── productSchema.ts       # Skema Zod
└── types/
    └── index.ts                   # TypeScript interfaces
```

---

## 3. Implementasi Pemanggilan Data (Data Fetching)

### Server Component (Fetch langsung di server):
```typescript
// src/app/products/page.tsx
import { gasFetch } from "@/lib/gasClient";
import { Product } from "@/types";

export const revalidate = 60; // Cache 60 detik (ISR)

export default async function ProductsPage() {
  const result = await gasFetch<Product[]>({
    sheet: "Products",
    action: "list",
  });

  const products = result.success ? result.data : [];

  return (
    <main className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Daftar Produk</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {products.map((item) => (
          <div key={item.id} className="p-4 border rounded-lg shadow-sm">
            <h2 className="font-semibold text-lg">{item.name}</h2>
            <p className="text-muted-foreground">Rp {item.price.toLocaleString("id-ID")}</p>
            <p className="text-sm">Stok: {item.stock}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
```

---

## 4. Implementasi Server Actions (Mutasi Data)

```typescript
// src/app/actions/productActions.ts
"use server";

import { revalidatePath } from "next/cache";
import { gasMutate } from "@/lib/gasClient";
import { productSchema } from "@/lib/validations/productSchema";

export async function createProductAction(formData: FormData) {
  // 1. Validasi input menggunakan Zod
  const rawData = {
    name: formData.get("name"),
    price: Number(formData.get("price")),
    stock: Number(formData.get("stock")),
  };

  const parsed = productSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  // 2. Kirim mutasi ke Google Apps Script via BFF
  const response = await gasMutate({
    sheet: "Products",
    action: "create",
    data: parsed.data,
  });

  if (!response.success) {
    return {
      success: false,
      error: response.error || "Gagal menyimpan data ke database.",
    };
  }

  // 3. Revalidasi halaman agar data langsung muncul
  revalidatePath("/products");

  return { success: true, data: response.data };
}
```

---

## 5. Menangani Cold-Start dan Timeout GAS

- Google Apps Script memiliki "cold-start" ketika fungsi tidak dipanggil dalam waktu lama (bisa memakan waktu 2-4 detik).
- Gunakan timeout wajar di fetch client Next.js (misal: 15-20 detik).
- Pada client UI, sediakan indikator loading yang jelas (misalnya React `useTransition` atau Skeleton loader) agar user mengetahui proses sedang berlangsung.
