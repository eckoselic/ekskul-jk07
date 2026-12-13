"use client";

import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  Camera,
  CheckCheck,
  Edit2,
  Plus,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  CompressedPhotoPayload,
  ImageCompressorUpload,
} from "@/components/ImageCompressorUpload";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import {
  AbsensiPeserta,
  AnggotaEkskul,
  Ekskul,
  JurnalPertemuan,
  StatusKehadiranPelatih,
  StatusKehadiranPeserta,
  TahunAjaran,
} from "@/lib/types";

interface AbsensiRowDraft {
  siswa_id: string;
  nis: string;
  nama_siswa: string;
  kelas: string;
  status_kehadiran: StatusKehadiranPeserta;
  keterangan: string;
}

export default function PresensiPage() {
  const { showToast } = useToast();
  const [taList, setTaList] = useState<TahunAjaran[]>([]);
  const [ekskulList, setEkskulList] = useState<Ekskul[]>([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedEkskul, setSelectedEkskul] = useState("");

  const [jurnalList, setJurnalList] = useState<JurnalPertemuan[]>([]);
  const [absensiByJurnal, setAbsensiByJurnal] = useState<
    Record<string, AbsensiPeserta[]>
  >({});
  const [anggotaList, setAnggotaList] = useState<AnggotaEkskul[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    id: "",
    tanggal: new Date().toISOString().slice(0, 10),
    pertemuan_ke: 1,
    materi_kegiatan: "",
    catatan: "",
    status_pelatih: "Hadir" as StatusKehadiranPelatih,
    foto_file_id: "",
    foto_url: "",
  });
  const [newPhoto, setNewPhoto] = useState<CompressedPhotoPayload | null>(null);
  const [absensiDraft, setAbsensiDraft] = useState<AbsensiRowDraft[]>([]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const [taRes, eksRes] = await Promise.all([
        callGasApi<TahunAjaran[]>("getTahunAjaran", {}),
        callGasApi<{ ekskulList: Ekskul[] }>("getMasterEkskulPelatih", {}),
      ]);
      if (taRes.success && taRes.data) {
        setTaList(taRes.data);
        const aktif = taRes.data.find((t) => t.is_aktif) || taRes.data[0];
        if (aktif) setSelectedTa(aktif.id);
      }
      if (eksRes.success && eksRes.data) {
        setEkskulList(eksRes.data.ekskulList);
        if (eksRes.data.ekskulList[0]) {
          setSelectedEkskul(eksRes.data.ekskulList[0].id);
        }
      }
      setLoading(false);
    };
    init();
  }, []);

  const loadPresensiData = async () => {
    if (!selectedTa || !selectedEkskul) return;
    setLoading(true);
    const [jRes, aRes] = await Promise.all([
      callGasApi<{
        jurnalList: JurnalPertemuan[];
        absensiByJurnal: Record<string, AbsensiPeserta[]>;
      }>("getJurnalDanAbsensi", {
        tahun_ajaran_id: selectedTa,
        ekskul_id: selectedEkskul,
      }),
      callGasApi<{ anggotaList: AnggotaEkskul[] }>("getAnggotaEkskul", {
        tahun_ajaran_id: selectedTa,
        ekskul_id: selectedEkskul,
      }),
    ]);

    if (jRes.success && jRes.data) {
      setJurnalList(jRes.data.jurnalList);
      setAbsensiByJurnal(jRes.data.absensiByJurnal);
    }
    if (aRes.success && aRes.data) {
      setAnggotaList(aRes.data.anggotaList);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPresensiData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTa, selectedEkskul]);

  const currentEkskul = ekskulList.find((e) => e.id === selectedEkskul);

  const openCreatePertemuan = () => {
    const nextPertemuan =
      jurnalList.length > 0
        ? Math.max(...jurnalList.map((j) => j.pertemuan_ke)) + 1
        : 1;
    setForm({
      id: "",
      tanggal: new Date().toISOString().slice(0, 10),
      pertemuan_ke: nextPertemuan,
      materi_kegiatan: "",
      catatan: "",
      status_pelatih: "Hadir",
      foto_file_id: "",
      foto_url: "",
    });
    setNewPhoto(null);
    setAbsensiDraft(
      anggotaList.map((a) => ({
        siswa_id: a.siswa_id,
        nis: a.nis || "-",
        nama_siswa: a.nama_siswa || "-",
        kelas: a.kelas || "-",
        status_kehadiran: "H",
        keterangan: "",
      }))
    );
    setModalOpen(true);
  };

  const openEditPertemuan = (j: JurnalPertemuan) => {
    const existingAbs = absensiByJurnal[j.id] || [];
    const absMap = new Map(existingAbs.map((a) => [a.siswa_id, a]));
    setForm({
      id: j.id,
      tanggal: j.tanggal,
      pertemuan_ke: j.pertemuan_ke,
      materi_kegiatan: j.materi_kegiatan,
      catatan: j.catatan || "",
      status_pelatih: j.status_pelatih,
      foto_file_id: j.foto_file_id || "",
      foto_url: j.foto_url || "",
    });
    setNewPhoto(null);
    setAbsensiDraft(
      anggotaList.map((a) => {
        const found = absMap.get(a.siswa_id);
        return {
          siswa_id: a.siswa_id,
          nis: a.nis || "-",
          nama_siswa: a.nama_siswa || "-",
          kelas: a.kelas || "-",
          status_kehadiran: found?.status_kehadiran || "H",
          keterangan: found?.keterangan || "",
        };
      })
    );
    setModalOpen(true);
  };

  const setAllHadir = () => {
    setAbsensiDraft((prev) =>
      prev.map((row) => ({ ...row, status_kehadiran: "H", keterangan: "" }))
    );
  };

  const updateRowStatus = (
    siswaId: string,
    status: StatusKehadiranPeserta
  ) => {
    setAbsensiDraft((prev) =>
      prev.map((r) =>
        r.siswa_id === siswaId ? { ...r, status_kehadiran: status } : r
      )
    );
  };

  const updateRowKet = (siswaId: string, keterangan: string) => {
    setAbsensiDraft((prev) =>
      prev.map((r) => (r.siswa_id === siswaId ? { ...r, keterangan } : r))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    let fotoFileId = form.foto_file_id;
    let fotoUrl = form.foto_url;

    if (newPhoto) {
      const uploadRes = await callGasApi<{
        foto_file_id: string;
        foto_url: string;
      }>("uploadDokumentasiDrive", {
        ekskul_id: selectedEkskul,
        tanggal: form.tanggal,
        fileName: newPhoto.fileName,
        mimeType: newPhoto.mimeType,
        base64Data: newPhoto.base64Data,
      });
      if (!uploadRes.success) {
        setSaving(false);
        showToast(`Upload foto gagal: ${uploadRes.message}`, "error");
        return;
      }
      fotoFileId = uploadRes.data.foto_file_id;
      fotoUrl = uploadRes.data.foto_url;
    }

    const res = await callGasApi("saveJurnalDanAbsensi", {
      id: form.id || undefined,
      tahun_ajaran_id: selectedTa,
      ekskul_id: selectedEkskul,
      tanggal: form.tanggal,
      pertemuan_ke: form.pertemuan_ke,
      materi_kegiatan: form.materi_kegiatan,
      catatan: form.catatan,
      pelatih_id: currentEkskul?.pelatih_id || "",
      status_pelatih: form.status_pelatih,
      foto_file_id: fotoFileId,
      foto_url: fotoUrl,
      absensi: absensiDraft.map((r) => ({
        siswa_id: r.siswa_id,
        status_kehadiran: r.status_kehadiran,
        keterangan: r.keterangan,
      })),
    });

    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setModalOpen(false);
      loadPresensiData();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleDelete = async (j: JurnalPertemuan) => {
    if (!confirm(`Hapus Jurnal Pertemuan #${j.pertemuan_ke} (${j.tanggal})?`)) return;
    const res = await callGasApi("deleteJurnalPertemuan", { id: j.id });
    if (res.success) {
      showToast(res.message, "success");
      loadPresensiData();
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <AppShell
      title="Presensi, Jurnal & Dokumentasi"
      subtitle="Catat kehadiran pelatih & peserta ekskul serta unggah foto dokumentasi ke Google Drive"
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Tahun Ajaran & Semester
          </label>
          <select
            value={selectedTa}
            onChange={(e) => setSelectedTa(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {taList.map((ta) => (
              <option key={ta.id} value={ta.id}>
                {ta.tahun_ajaran} — {ta.semester} {ta.is_aktif ? "(Aktif)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Ekstrakurikuler
          </label>
          <select
            value={selectedEkskul}
            onChange={(e) => setSelectedEkskul(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {ekskulList.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nama_ekskul} ({e.hari})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end justify-end">
          <button
            type="button"
            disabled={!selectedEkskul}
            onClick={openCreatePertemuan}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Pertemuan Baru</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : jurnalList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CalendarCheck className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            Belum ada catatan pertemuan untuk ekskul ini.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Klik &ldquo;Catat Pertemuan Baru&rdquo; untuk mengisi jurnal, absen pelatih & peserta, serta foto dokumentasi.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {jurnalList.map((j) => (
            <div
              key={j.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col md:flex-row gap-4 justify-between dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">
                    Pertemuan #{j.pertemuan_ke}
                  </span>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {j.tanggal}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      j.status_pelatih === "Hadir"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    Pelatih ({j.pelatih_nama || "-"}): {j.status_pelatih}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {j.materi_kegiatan}
                </h3>
                {j.catatan && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Catatan: {j.catatan}
                  </p>
                )}

                {j.ringkasan_hadir && (
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-bold">
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      Hadir: {j.ringkasan_hadir.H}
                    </span>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                      Izin: {j.ringkasan_hadir.I}
                    </span>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      Sakit: {j.ringkasan_hadir.S}
                    </span>
                    <span className="rounded-md bg-red-50 px-2 py-0.5 text-red-700 dark:bg-red-950/50 dark:text-red-300">
                      Alpha: {j.ringkasan_hadir.A}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {j.foto_url ? (
                  <button
                    type="button"
                    onClick={() => setPhotoPreviewUrl(j.foto_url || "")}
                    className="group relative h-20 w-32 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
                    title="Lihat foto dokumentasi"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={j.foto_url}
                      alt={`Dokumentasi pertemuan ${j.pertemuan_ke}`}
                      className="h-full w-full object-cover group-hover:scale-105 transition"
                    />
                  </button>
                ) : (
                  <div className="flex h-20 w-24 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-[10px] text-slate-400 dark:border-slate-700">
                    <Camera className="h-4 w-4 mb-1" />
                    Tanpa Foto
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditPertemuan(j)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    title="Edit pertemuan"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(j)}
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                    title="Hapus pertemuan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Form Jurnal + Absensi */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Jurnal & Presensi" : "Catat Pertemuan & Presensi"}
        subtitle={
          currentEkskul
            ? `${currentEkskul.nama_ekskul} • Pelatih: ${currentEkskul.pelatih_nama || "-"}`
            : undefined
        }
        maxWidth="2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold mb-1">Tanggal *</label>
              <input
                type="date"
                required
                value={form.tanggal}
                onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Pertemuan Ke *</label>
              <input
                type="number"
                required
                min={1}
                value={form.pertemuan_ke}
                onChange={(e) =>
                  setForm({ ...form, pertemuan_ke: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Kehadiran Pelatih *
              </label>
              <select
                value={form.status_pelatih}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status_pelatih: e.target.value as StatusKehadiranPelatih,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Hadir">Hadir</option>
                <option value="Izin">Izin</option>
                <option value="Sakit">Sakit</option>
                <option value="Tidak Hadir">Tidak Hadir</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Materi Kegiatan *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Latihan teknik dasar & pemanasan"
              value={form.materi_kegiatan}
              onChange={(e) => setForm({ ...form, materi_kegiatan: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Catatan (Opsional)</label>
            <input
              type="text"
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              placeholder="Catatan evaluasi/perlengkapan..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              Foto Dokumentasi Kegiatan (Google Drive)
            </label>
            <ImageCompressorUpload
              currentUrl={form.foto_url}
              onCompressed={(photo) => {
                setNewPhoto(photo);
                if (!photo) {
                  setForm((prev) => ({ ...prev, foto_file_id: "", foto_url: "" }));
                }
              }}
            />
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-extrabold uppercase text-slate-700 dark:text-slate-300">
                Absensi Peserta ({absensiDraft.length} Anggota)
              </h4>
              {absensiDraft.length > 0 && (
                <button
                  type="button"
                  onClick={setAllHadir}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Hadir Semua
                </button>
              )}
            </div>

            {absensiDraft.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                Belum ada anggota terdaftar di ekskul ini. Jurnal tetap dapat disimpan, atau daftarkan murid terlebih dahulu di menu Anggota Ekskul.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 dark:border-slate-700 dark:divide-slate-800">
                {absensiDraft.map((row) => (
                  <div
                    key={row.siswa_id}
                    className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {row.nama_siswa}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.nis} • Kelas {row.kelas}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden dark:border-slate-700">
                        {(["H", "I", "S", "A"] as StatusKehadiranPeserta[]).map((st) => {
                          const active = row.status_kehadiran === st;
                          const color =
                            st === "H"
                              ? "bg-emerald-600 text-white"
                              : st === "I"
                              ? "bg-blue-600 text-white"
                              : st === "S"
                              ? "bg-amber-600 text-white"
                              : "bg-red-600 text-white";
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateRowStatus(row.siswa_id, st)}
                              className={`px-2.5 py-1 font-bold transition ${
                                active
                                  ? color
                                  : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        placeholder="Ket..."
                        value={row.keterangan}
                        onChange={(e) => updateRowKet(row.siswa_id, e.target.value)}
                        className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Presensi & Jurnal"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Preview Foto */}
      <Modal
        open={Boolean(photoPreviewUrl)}
        onClose={() => setPhotoPreviewUrl("")}
        title="Foto Dokumentasi Kegiatan"
        maxWidth="2xl"
      >
        {photoPreviewUrl && (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoPreviewUrl}
              alt="Dokumentasi kegiatan"
              className="w-full rounded-xl object-contain max-h-[70vh] bg-slate-100 dark:bg-slate-800"
            />
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
