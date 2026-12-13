"use client";

import React, { useEffect, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PrintableReport } from "@/components/PrintableReport";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getRoleLabel, getSessionUser } from "@/lib/auth";
import { Ekskul, LaporanResult, SchoolSettings, SessionUser, TahunAjaran } from "@/lib/types";

type TipeLaporan =
  | "absensi_peserta"
  | "absensi_pelatih"
  | "nilai_ekskul"
  | "nilai_kelas";

export default function LaporanPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [taList, setTaList] = useState<TahunAjaran[]>([]);
  const [ekskulList, setEkskulList] = useState<Ekskul[]>([]);

  const [selectedTa, setSelectedTa] = useState("");
  const [tipe, setTipe] = useState<TipeLaporan>("absensi_peserta");
  const [selectedEkskul, setSelectedEkskul] = useState("");
  const [selectedKelas, setSelectedKelas] = useState("");
  const [report, setReport] = useState<LaporanResult | null>(null);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getSessionUser());
    const init = async () => {
      setLoading(true);
      const [taRes, eksRes, setRes] = await Promise.all([
        callGasApi<TahunAjaran[]>("getTahunAjaran", {}),
        callGasApi<{ ekskulList: Ekskul[] }>("getMasterEkskulPelatih", {}),
        callGasApi<{ pengaturan: SchoolSettings }>("getPengaturan", {}),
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
      if (setRes.success && setRes.data?.pengaturan) {
        setSettings(setRes.data.pengaturan);
      }
      setLoading(false);
    };
    init();
  }, []);

  const loadLaporan = async () => {
    if (!selectedTa) return;
    if (tipe !== "nilai_kelas" && tipe !== "absensi_pelatih" && !selectedEkskul) return;
    setLoading(true);
    const res = await callGasApi<LaporanResult>("getLaporanRekap", {
      tahun_ajaran_id: selectedTa,
      tipe,
      ekskul_id: selectedEkskul,
      kelas: selectedKelas,
    });
    if (res.success && res.data) {
      setReport(res.data);
    } else {
      setReport(null);
      showToast(res.message || "Gagal memuat laporan.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLaporan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTa, tipe, selectedEkskul, selectedKelas]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (!report || report.rows.length === 0) return;
    const escapeCsv = (val: string | number) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const headerLine = report.headers.map(escapeCsv).join(",");
    const bodyLines = report.rows.map((r) =>
      report.headers.map((h) => escapeCsv(r[h] ?? "")).join(",")
    );
    const csvContent = "\uFEFF" + [headerLine, ...bodyLines].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${tipe}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("File CSV laporan berhasil diunduh.", "success");
  };

  const kelasList = [
    "1A", "1B", "2A", "2B", "3A", "3B", "4A", "4B", "5A", "5B", "6A", "6B", "6C",
  ];

  return (
    <AppShell
      title="Rekapitulasi & Cetak Laporan"
      subtitle="Cetak laporan resmi berkop sekolah (PDF) atau ekspor CSV untuk rapor & arsip"
    >
      {/* Control Panel (hidden on print) */}
      <div className="no-print mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Jenis Laporan
            </label>
            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value as TipeLaporan)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="absensi_peserta">Rekap Absensi Peserta</option>
              <option value="absensi_pelatih">Rekap Absensi Pelatih & Jurnal</option>
              {user?.role !== "pelatih" && (
                <option value="nilai_ekskul">Rekap Nilai Rapor per Ekskul</option>
              )}
              {user?.role === "admin" && (
                <option value="nilai_kelas">Rekap Nilai Rapor per Kelas</option>
              )}
            </select>
          </div>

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
                  {ta.tahun_ajaran} — {ta.semester}
                </option>
              ))}
            </select>
          </div>

          {tipe === "nilai_kelas" ? (
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Filter Kelas
              </label>
              <select
                value={selectedKelas}
                onChange={(e) => setSelectedKelas(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">Semua Kelas</option>
                {kelasList.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Ekstrakurikuler
              </label>
              <select
                value={selectedEkskul}
                onChange={(e) => setSelectedEkskul(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {tipe === "absensi_pelatih" && user?.role === "admin" && (
                  <option value="">Semua Ekskul</option>
                )}
                {ekskulList.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nama_ekskul}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-end justify-end gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!report || report.rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              <span>Unduh CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!report || report.rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak PDF</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : !report || report.rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <FileSpreadsheet className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            Belum ada data untuk laporan yang dipilih.
          </p>
        </div>
      ) : (
        <PrintableReport
          report={report}
          settings={settings}
          signerName={user?.nama_lengkap || "Penanggung Jawab"}
          signerTitle={user ? getRoleLabel(user.role) : "Koordinator Ekskul"}
        />
      )}
    </AppShell>
  );
}
