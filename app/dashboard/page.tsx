"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarCheck,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  UserCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { callGasApi } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { DashboardData, SessionUser } from "@/lib/types";

export default function DashboardPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    const res = await callGasApi<DashboardData>("getDashboardData", {});
    if (res.success && res.data) {
      setData(res.data);
    } else {
      setError(res.message || "Gagal memuat dashboard.");
    }
    setLoading(false);
  };

  useEffect(() => {
    setUser(getSessionUser());
    loadDashboard();
  }, []);

  return (
    <AppShell
      title="Dashboard Ekstrakurikuler"
      subtitle={
        data?.tahunAjaranAktif
          ? `Periode Aktif: ${data.tahunAjaranAktif.tahun_ajaran} • Semester ${data.tahunAjaranAktif.semester}`
          : "Ringkasan operasional kegiatan ekskul"
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center justify-between dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Kartu Statistik */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {user?.role === "admin" ? "Total Ekskul" : "Ekskul Saya"}
                </span>
                <div className="rounded-xl bg-brand-50 p-2 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                  <BookOpen className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {data.stats.totalEkskul}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {user?.role === "admin"
                  ? `${data.stats.totalSiswa} siswa induk aktif`
                  : "Terdaftar pada semester aktif"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Anggota Terdaftar
                </span>
                <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {data.stats.totalAnggotaAktif}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Peserta aktif semester ini
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Pertemuan & Jurnal
                </span>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CalendarCheck className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {data.stats.totalPertemuanSemester}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Kehadiran pelatih: {data.stats.persentaseKehadiranPelatih}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Nilai Rapor Tersimpan
                </span>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Award className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {data.stats.nilaiTersimpan}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Predikat & deskripsi semester ini
              </p>
            </div>
          </div>

          {/* Aksi Cepat */}
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <Link
              href="/anggota"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-brand-400 transition dark:border-slate-800 dark:bg-slate-900"
            >
              <UserCheck className="h-5 w-5 text-brand-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">Anggota Ekskul</p>
                <p className="text-slate-500 dark:text-slate-400">
                  {user?.role === "pelatih" ? "Lihat peserta" : "Daftarkan siswa"}
                </p>
              </div>
            </Link>

            <Link
              href="/presensi"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-brand-400 transition dark:border-slate-800 dark:bg-slate-900"
            >
              <CalendarCheck className="h-5 w-5 text-brand-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">Presensi & Jurnal</p>
                <p className="text-slate-500 dark:text-slate-400">Input absen & foto</p>
              </div>
            </Link>

            <Link
              href="/nilai"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-brand-400 transition dark:border-slate-800 dark:bg-slate-900"
            >
              <Award className="h-5 w-5 text-brand-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">Nilai Rapor</p>
                <p className="text-slate-500 dark:text-slate-400">
                  {user?.role === "pelatih" ? "Lihat predikat" : "Input predikat"}
                </p>
              </div>
            </Link>

            <Link
              href={user?.role === "admin" ? "/master/siswa" : "/laporan"}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-brand-400 transition dark:border-slate-800 dark:bg-slate-900"
            >
              {user?.role === "admin" ? (
                <GraduationCap className="h-5 w-5 text-brand-600 shrink-0" />
              ) : (
                <FileSpreadsheet className="h-5 w-5 text-brand-600 shrink-0" />
              )}
              <div className="text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  {user?.role === "admin" ? "Master Siswa" : "Cetak Laporan"}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {user?.role === "admin" ? "Kelola 410 siswa" : "PDF & Ekspor CSV"}
                </p>
              </div>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Daftar Ekskul & Pertemuan Terbaru */}
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {user?.role === "admin"
                      ? "Ringkasan 10 Ekstrakurikuler"
                      : "Ekstrakurikuler yang Anda Kelola"}
                  </h2>
                  <Link
                    href="/master/ekskul"
                    className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                  >
                    Lihat Semua
                  </Link>
                </div>

                {data.ekskulSaya.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    Belum ada ekskul yang ditugaskan ke akun Anda.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="py-2 pr-3 font-semibold">Ekskul</th>
                          <th className="py-2 px-3 font-semibold">Jadwal</th>
                          <th className="py-2 px-3 font-semibold">Pembina / Pelatih</th>
                          <th className="py-2 pl-3 text-right font-semibold">Kuota</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {data.ekskulSaya.map((e) => (
                          <tr key={e.id}>
                            <td className="py-2.5 pr-3">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {e.nama_ekskul}
                              </p>
                              <p className="text-[11px] text-slate-500">{e.lokasi}</p>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                              <span className="font-semibold">{e.hari}</span>, {e.jam_mulai}–
                              {e.jam_selesai}
                            </td>
                            <td className="py-2.5 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                              <p>Pembina: {e.pembina_nama}</p>
                              <p className="text-slate-400">Pelatih: {e.pelatih_nama}</p>
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-bold text-brand-600 dark:text-brand-400">
                              {e.terisi ?? 0}/{e.kuota}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Aktivitas Pertemuan Terbaru
                  </h2>
                  <Link
                    href="/presensi"
                    className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                  >
                    Buka Presensi
                  </Link>
                </div>

                {data.pertemuanTerbaru.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    Belum ada jurnal pertemuan tercatat semester ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.pertemuanTerbaru.map((j) => (
                      <div
                        key={j.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              {j.nama_ekskul}
                            </span>
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              Pertemuan #{j.pertemuan_ke}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Clock className="h-3 w-3" /> {j.tanggal}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 truncate">
                            {j.materi_kegiatan}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            j.status_pelatih === "Hadir"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          Pelatih: {j.status_pelatih}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Widget Pengumuman */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm h-fit dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-brand-600" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Pengumuman Aktif
                  </h2>
                </div>
                <Link
                  href="/pengumuman"
                  className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  Semua
                </Link>
              </div>

              {data.pengumumanAktif.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Tidak ada pengumuman aktif.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.pengumumanAktif.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <span className="inline-block rounded-md bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        {p.kategori}
                      </span>
                      <h3 className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        {p.judul}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {p.isi}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
