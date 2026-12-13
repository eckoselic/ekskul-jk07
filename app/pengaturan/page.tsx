"use client";

import React, { useEffect, useState } from "react";
import { Building2, CalendarRange, Image as ImageIcon, Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  CompressedPhotoPayload,
  ImageCompressorUpload,
} from "@/components/ImageCompressorUpload";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { SchoolSettings, SemesterType, TahunAjaran } from "@/lib/types";

interface GetPengaturanPayload {
  pengaturan: SchoolSettings;
  tahunAjaranAktif: TahunAjaran | null;
  tahunAjaranList: TahunAjaran[];
}

export default function PengaturanPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<SchoolSettings>({
    id: "SET001",
    nama_sekolah: "SDN Jatinegara Kaum 07",
    npsn: "20108917",
    alamat_sekolah: "Jl. Jatinegara Kaum No. 07, Pulogadung, Jakarta Timur",
    dinas: "PEMERINTAH PROVINSI DKI JAKARTA • DINAS PENDIDIKAN",
    kepala_sekolah: "Kepala SDN Jatinegara Kaum 07",
    nip_kepala_sekolah: "",
    logo_file_id: "",
    logo_url: "",
    kop_surat_file_id: "",
    kop_surat_url: "",
    updated_at: "",
  });

  const [tahunAjaranList, setTahunAjaranList] = useState<TahunAjaran[]>([]);
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [semester, setSemester] = useState<SemesterType>("Ganjil");

  const [newLogo, setNewLogo] = useState<CompressedPhotoPayload | null>(null);
  const [newKop, setNewKop] = useState<CompressedPhotoPayload | null>(null);

  const loadPengaturan = async () => {
    setLoading(true);
    const res = await callGasApi<GetPengaturanPayload>("getPengaturan", {});
    if (res.success && res.data) {
      if (res.data.pengaturan) {
        setForm(res.data.pengaturan);
      }
      if (res.data.tahunAjaranList) {
        setTahunAjaranList(res.data.tahunAjaranList);
      }
      if (res.data.tahunAjaranAktif) {
        setTahunAjaran(res.data.tahunAjaranAktif.tahun_ajaran);
        setSemester(res.data.tahunAjaranAktif.semester);
      }
    } else {
      showToast(res.message || "Gagal memuat pengaturan.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPengaturan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectExistingPeriode = (id: string) => {
    const found = tahunAjaranList.find((t) => t.id === id);
    if (found) {
      setTahunAjaran(found.tahun_ajaran);
      setSemester(found.semester);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    let logoFileId = form.logo_file_id;
    let logoUrl = form.logo_url;
    let kopFileId = form.kop_surat_file_id;
    let kopUrl = form.kop_surat_url;

    if (newLogo) {
      const upLogo = await callGasApi<{ file_id: string; url: string }>(
        "uploadAssetDrive",
        {
          asset_type: "logo_sekolah",
          fileName: newLogo.fileName,
          mimeType: newLogo.mimeType,
          base64Data: newLogo.base64Data,
        }
      );
      if (!upLogo.success) {
        setSaving(false);
        showToast(`Gagal mengunggah logo: ${upLogo.message}`, "error");
        return;
      }
      logoFileId = upLogo.data.file_id;
      logoUrl = upLogo.data.url;
    }

    if (newKop) {
      const upKop = await callGasApi<{ file_id: string; url: string }>(
        "uploadAssetDrive",
        {
          asset_type: "kop_surat",
          fileName: newKop.fileName,
          mimeType: newKop.mimeType,
          base64Data: newKop.base64Data,
        }
      );
      if (!upKop.success) {
        setSaving(false);
        showToast(`Gagal mengunggah kop surat: ${upKop.message}`, "error");
        return;
      }
      kopFileId = upKop.data.file_id;
      kopUrl = upKop.data.url;
    }

    const res = await callGasApi<GetPengaturanPayload>("savePengaturan", {
      ...form,
      logo_file_id: logoFileId,
      logo_url: logoUrl,
      kop_surat_file_id: kopFileId,
      kop_surat_url: kopUrl,
      tahun_ajaran: tahunAjaran,
      semester,
    });

    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setNewLogo(null);
      setNewKop(null);
      if (res.data?.pengaturan) setForm(res.data.pengaturan);
      if (res.data?.tahunAjaranList) setTahunAjaranList(res.data.tahunAjaranList);
    } else {
      showToast(res.message || "Gagal menyimpan pengaturan.", "error");
    }
  };

  return (
    <AppShell
      title="Pengaturan Sekolah & Periode"
      subtitle="Atur identitas sekolah, tahun ajaran & semester aktif, logo sekolah, dan kop surat laporan"
      allowedRoles={["admin"]}
    >
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Identitas Sekolah */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Building2 className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Identitas Sekolah & Penandatangan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Digunakan di portal publik, sidebar aplikasi, dan kop cetak laporan.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold mb-1">Nama Sekolah *</label>
                <input
                  type="text"
                  required
                  value={form.nama_sekolah}
                  onChange={(e) => setForm({ ...form, nama_sekolah: e.target.value })}
                  placeholder="SDN Jatinegara Kaum 07"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">NPSN</label>
                <input
                  type="text"
                  value={form.npsn}
                  onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                  placeholder="20108917"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Instansi / Dinas</label>
              <input
                type="text"
                value={form.dinas}
                onChange={(e) => setForm({ ...form, dinas: e.target.value })}
                placeholder="PEMERINTAH PROVINSI DKI JAKARTA • DINAS PENDIDIKAN"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Alamat Sekolah</label>
              <input
                type="text"
                value={form.alamat_sekolah}
                onChange={(e) => setForm({ ...form, alamat_sekolah: e.target.value })}
                placeholder="Jl. Jatinegara Kaum No. 07, Pulogadung, Jakarta Timur"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold mb-1">Nama Kepala Sekolah</label>
                <input
                  type="text"
                  value={form.kepala_sekolah}
                  onChange={(e) => setForm({ ...form, kepala_sekolah: e.target.value })}
                  placeholder="Nama lengkap & gelar"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">NIP Kepala Sekolah</label>
                <input
                  type="text"
                  value={form.nip_kepala_sekolah}
                  onChange={(e) =>
                    setForm({ ...form, nip_kepala_sekolah: e.target.value })
                  }
                  placeholder="NIP. 19..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </section>

          {/* 2. Tahun Ajaran & Semester Aktif */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <CalendarRange className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Tahun Ajaran & Semester Aktif
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih dari periode tersimpan atau ketik tahun ajaran baru untuk langsung diaktifkan.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Pilih Cepat Periode Tersimpan
                </label>
                <select
                  value={
                    tahunAjaranList.find(
                      (t) => t.tahun_ajaran === tahunAjaran && t.semester === semester
                    )?.id || ""
                  }
                  onChange={(e) => handleSelectExistingPeriode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="">-- Ketik Manual / Baru --</option>
                  {tahunAjaranList.map((ta) => (
                    <option key={ta.id} value={ta.id}>
                      {ta.tahun_ajaran} — {ta.semester} {ta.is_aktif ? "(Aktif)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Tahun Ajaran *</label>
                <input
                  type="text"
                  required
                  value={tahunAjaran}
                  onChange={(e) => setTahunAjaran(e.target.value)}
                  placeholder="2026/2027"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Semester *</label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value as SemesterType)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>
          </section>

          {/* 3. Upload Logo Sekolah & Kop Surat */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <ImageIcon className="h-5 w-5 text-brand-600" />
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Logo Sekolah & Kop Surat Resmi
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  File diunggah ke Google Drive sekolah. Jika Kop Surat diunggah, cetakan laporan akan otomatis memakai gambar Kop Surat tersebut.
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="block text-xs font-bold mb-2">
                  Upload Logo Sekolah (Disarankan PNG/JPG rasio 1:1)
                </label>
                <ImageCompressorUpload
                  currentUrl={form.logo_url}
                  label="Pilih Logo Sekolah"
                  hint="PNG/JPG/WebP • Transparansi PNG tetap terjaga (maks 2 MB)"
                  preservePng
                  objectContain
                  onCompressed={(photo) => {
                    setNewLogo(photo);
                    if (!photo) {
                      setForm((prev) => ({ ...prev, logo_file_id: "", logo_url: "" }));
                    }
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-2">
                  Upload Kop Surat Laporan (Disarankan gambar lebar A4, mis. 1200×250 px)
                </label>
                <ImageCompressorUpload
                  currentUrl={form.kop_surat_url}
                  label="Pilih Gambar Kop Surat"
                  hint="PNG/JPG/WebP • Tampil di bagian atas cetak laporan PDF (maks 2 MB)"
                  preservePng
                  objectContain
                  onCompressed={(photo) => {
                    setNewKop(photo);
                    if (!photo) {
                      setForm((prev) => ({
                        ...prev,
                        kop_surat_file_id: "",
                        kop_surat_url: "",
                      }));
                    }
                  }}
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Menyimpan Pengaturan..." : "Simpan Semua Pengaturan"}</span>
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
