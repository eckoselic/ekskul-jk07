"use client";

import React, { useEffect, useState } from "react";
import { Award, Save, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import {
  Ekskul,
  NilaiEkskulItem,
  PredikatNilai,
  SessionUser,
  TahunAjaran,
} from "@/lib/types";

const DESKRIPSI_TEMPLATE: Record<PredikatNilai, string> = {
  A: "Sangat baik, aktif berpartisipasi, disiplin, dan menguasai materi kegiatan ekstrakurikuler dengan optimal.",
  B: "Baik dalam mengikuti kegiatan ekstrakurikuler serta mampu bekerja sama dan berlatih secara konsisten.",
  C: "Cukup baik mengikuti kegiatan ekstrakurikuler, perlu meningkatkan konsistensi kehadiran dan latihan.",
  D: "Kurang aktif mengikuti kegiatan ekstrakurikuler sehingga perlu bimbingan dan motivasi lebih lanjut.",
};

export default function NilaiPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [taList, setTaList] = useState<TahunAjaran[]>([]);
  const [ekskulList, setEkskulList] = useState<Ekskul[]>([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedEkskul, setSelectedEkskul] = useState("");

  const [items, setItems] = useState<NilaiEkskulItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUser(getSessionUser());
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

  const loadNilai = async () => {
    if (!selectedTa || !selectedEkskul) return;
    setLoading(true);
    const res = await callGasApi<{ anggotaNilaiList: NilaiEkskulItem[] }>(
      "getNilaiEkskul",
      {
        tahun_ajaran_id: selectedTa,
        ekskul_id: selectedEkskul,
      }
    );
    if (res.success && res.data) {
      setItems(res.data.anggotaNilaiList);
    } else {
      showToast(res.message || "Gagal memuat data nilai.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadNilai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTa, selectedEkskul]);

  const canEdit = user?.role === "admin" || user?.role === "pembina";

  const updatePredikat = (siswaId: string, predikat: PredikatNilai | "") => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.siswa_id !== siswaId) return item;
        const autoDesc =
          predikat && !item.deskripsi_rapor.trim()
            ? DESKRIPSI_TEMPLATE[predikat]
            : item.deskripsi_rapor;
        return { ...item, predikat, deskripsi_rapor: autoDesc };
      })
    );
  };

  const updateDeskripsi = (siswaId: string, deskripsi: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.siswa_id === siswaId ? { ...item, deskripsi_rapor: deskripsi } : item
      )
    );
  };

  const applyAutoFillByAttendance = () => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.predikat) return item;
        const pct = item.persentase_hadir;
        const p: PredikatNilai =
          pct >= 85 ? "A" : pct >= 70 ? "B" : pct >= 50 ? "C" : "D";
        return {
          ...item,
          predikat: p,
          deskripsi_rapor: item.deskripsi_rapor || DESKRIPSI_TEMPLATE[p],
        };
      })
    );
    showToast("Predikat kosong diisi otomatis berdasarkan persentase kehadiran.", "info");
  };

  const handleSaveAll = async () => {
    const validItems = items.filter((i) => i.predikat !== "");
    if (validItems.length === 0) {
      showToast("Isi minimal 1 predikat nilai sebelum menyimpan.", "error");
      return;
    }

    setSaving(true);
    const res = await callGasApi("saveNilaiEkskulBatch", {
      tahun_ajaran_id: selectedTa,
      ekskul_id: selectedEkskul,
      items: validItems.map((i) => ({
        siswa_id: i.siswa_id,
        predikat: i.predikat,
        deskripsi_rapor: i.deskripsi_rapor,
      })),
    });
    setSaving(false);

    if (res.success) {
      showToast(res.message, "success");
      loadNilai();
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <AppShell
      title="Input & Rekap Nilai Rapor Ekskul"
      subtitle={
        canEdit
          ? "Input predikat (A/B/C/D) dan deskripsi capaian untuk bahan rapor semester"
          : "Daftar nilai rapor peserta pada ekskul yang Anda latih (Mode Baca)"
      }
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
                {e.nama_ekskul}
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={applyAutoFillByAttendance}
              disabled={items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Rekomendasi Absensi</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "Menyimpan..." : "Simpan Semua Nilai"}</span>
            </button>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar nilai...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
              Belum ada anggota terdaftar pada ekskul & semester ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/60 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-bold">Siswa</th>
                  <th className="px-4 py-3 font-bold">Kelas</th>
                  <th className="px-4 py-3 font-bold">Kehadiran</th>
                  <th className="px-4 py-3 font-bold w-36">Predikat</th>
                  <th className="px-4 py-3 font-bold min-w-[260px]">Deskripsi Rapor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.siswa_id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {item.nama_siswa}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">{item.nis}</p>
                    </td>
                    <td className="px-4 py-3">{item.kelas}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {item.persentase_hadir}%
                      </span>{" "}
                      <span className="text-slate-500">
                        ({item.hadir_count}/{item.total_pertemuan})
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canEdit}
                        value={item.predikat}
                        onChange={(e) =>
                          updatePredikat(
                            item.siswa_id,
                            e.target.value as PredikatNilai | ""
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:disabled:bg-slate-800/50"
                      >
                        <option value="">-- Pilih --</option>
                        <option value="A">A (Sangat Baik)</option>
                        <option value="B">B (Baik)</option>
                        <option value="C">C (Cukup)</option>
                        <option value="D">D (Kurang)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <textarea
                        rows={2}
                        disabled={!canEdit}
                        value={item.deskripsi_rapor}
                        onChange={(e) =>
                          updateDeskripsi(item.siswa_id, e.target.value)
                        }
                        placeholder="Deskripsi capaian siswa untuk rapor..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:disabled:bg-slate-800/50"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
