"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { gasMutate } from "./gasClient";

// 1. Skema Validasi menggunakan Zod
const ItemInputSchema = z.object({
  name: z.string().min(2, "Nama minimal harus 2 karakter").max(100),
  category: z.string().min(1, "Kategori wajib dipilih"),
  quantity: z.number().int().positive("Jumlah harus berupa bilangan positif"),
  note: z.string().optional(),
});

export type ItemInput = z.infer<typeof ItemInputSchema>;

/**
 * Server Action: Tambah Item Baru
 */
export async function createItemAction(prevState: any, formData: FormData) {
  try {
    // Parsing data form
    const rawData = {
      name: formData.get("name"),
      category: formData.get("category"),
      quantity: Number(formData.get("quantity")),
      note: formData.get("note") || undefined,
    };

    // Validasi
    const validation = ItemInputSchema.safeParse(rawData);
    if (!validation.success) {
      return {
        success: false,
        fieldErrors: validation.error.flatten().fieldErrors,
        error: "Validasi formulir gagal. Periksa kembali input Anda.",
      };
    }

    // Kirim mutasi ke Google Apps Script via BFF
    const response = await gasMutate({
      sheet: "Items",
      action: "create",
      data: validation.data,
    });

    if (!response.success) {
      return {
        success: false,
        error: response.error || "Gagal menyimpan ke database Google Sheets.",
      };
    }

    // Segarkan cache rute agar UI segera menampilkan item baru
    revalidatePath("/items");

    return {
      success: true,
      data: response.data,
      message: "Data berhasil disimpan!",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Terjadi kesalahan internal server.",
    };
  }
}

/**
 * Server Action: Hapus Item
 */
export async function deleteItemAction(id: string) {
  if (!id) {
    return { success: false, error: "ID tidak boleh kosong" };
  }

  const response = await gasMutate({
    sheet: "Items",
    action: "delete",
    id: id,
  });

  if (response.success) {
    revalidatePath("/items");
  }

  return response;
}
