"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useToast } from "./ToastProvider";

export interface CompressedPhotoPayload {
  fileName: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  sizeKb: number;
}

interface ImageCompressorUploadProps {
  currentUrl?: string;
  onCompressed: (photo: CompressedPhotoPayload | null) => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
  preservePng?: boolean;
  objectContain?: boolean;
}

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_DIMENSION = 1280;

export function ImageCompressorUpload({
  currentUrl,
  onCompressed,
  disabled = false,
  label = "Pilih Foto Dokumentasi",
  hint = "JPG/PNG/WebP • Otomatis dikompresi maksimal 2 MB ke Google Drive",
  preservePng = false,
  objectContain = false,
}: ImageCompressorUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [preview, setPreview] = useState<string>(currentUrl || "");
  const [infoText, setInfoText] = useState<string>("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Format file harus JPG, PNG, atau WebP.", "error");
      return;
    }

    setProcessing(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Gagal membaca file"));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Gagal memuat gambar"));
        image.src = dataUrl;
      });

      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas tidak tersedia");
      ctx.drawImage(img, 0, 0, width, height);

      const outputMime =
        preservePng && file.type === "image/png" ? "image/png" : "image/jpeg";
      const compressedDataUrl = canvas.toDataURL(outputMime, 0.8);
      const base64Only = compressedDataUrl.split(",")[1] || "";
      const estimatedBytes = Math.round((base64Only.length * 3) / 4);

      if (estimatedBytes > MAX_BYTES) {
        showToast("Ukuran gambar setelah kompresi masih melebihi 2 MB.", "error");
        return;
      }

      const sizeKb = Math.max(1, Math.round(estimatedBytes / 1024));
      const ext = outputMime === "image/png" ? ".png" : ".jpg";
      setPreview(compressedDataUrl);
      setInfoText(`${file.name} (${width}x${height}px • ${sizeKb} KB)`);
      onCompressed({
        fileName: file.name.replace(/\.[^.]+$/, "") + ext,
        mimeType: outputMime,
        base64Data: base64Only,
        previewUrl: compressedDataUrl,
        sizeKb,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memproses foto.",
        "error"
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleClear = () => {
    setPreview("");
    setInfoText("");
    if (inputRef.current) inputRef.current.value = "";
    onCompressed(null);
  };

  const activePreview = preview || currentUrl || "";

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={disabled || processing}
        className="hidden"
      />

      {activePreview ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activePreview}
            alt="Preview gambar"
            className={`h-44 w-full ${
              objectContain ? "object-contain p-2 bg-white dark:bg-slate-900" : "object-cover"
            }`}
          />
          <div className="flex items-center justify-between gap-2 bg-white/95 px-3 py-2 text-xs dark:bg-slate-900/95">
            <span className="truncate text-slate-600 dark:text-slate-300">
              {infoText || "Foto dokumentasi terlampir"}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled || processing}
                className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                Ganti
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled || processing}
                className="text-red-600 hover:text-red-700 dark:text-red-400"
                title="Hapus foto"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || processing}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand-500 hover:bg-brand-50/40 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-brand-500"
        >
          {processing ? (
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
          ) : (
            <ImagePlus className="h-7 w-7 text-slate-400" />
          )}
          <div className="text-xs">
            <span className="font-semibold text-brand-600 dark:text-brand-400">
              {processing ? "Mengompresi gambar..." : label}
            </span>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              {hint}
            </p>
          </div>
        </button>
      )}
    </div>
  );
}
