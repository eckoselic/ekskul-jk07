"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  LogIn,
  MapPin,
  Megaphone,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { fetchPublicPortalData } from "@/lib/api";
import { IS_PREVIEW, SCHOOL_INFO } from "@/lib/config";
import { SchoolLogo } from "@/components/SchoolLogo";
import { useTheme } from "@/components/ThemeProvider";
import { Ekskul, Pengumuman, SchoolSettings, TahunAjaran } from "@/lib/types";

interface PublicPortalPayload {
  tahunAjaranAktif: TahunAjaran | null;
  ekskulList: Ekskul[];
  pengumumanList: Pengumuman[];
  pengaturan?: SchoolSettings | null;
}

export default function PublicHomePage() {
  const { theme, toggleTheme } = useTheme();
  const [data, setData] = useState<PublicPortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedKategori, setSelectedKategori] = useState<string>("Semua");

  useEffect(() => {
    let mounted = true;
    fetchPublicPortalData<PublicPortalPayload>().then((res) => {
      if (!mounted) return;
      if (res.success && res.data) {
        setData(res.data);
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const categories = [
    "Semua",
    ...Array.from(new Set((data?.ekskulList || []).map((e) => e.kategori))),
  ];
  const filteredEkskul = (data?.ekskulList || []).filter((e) =>
    selectedKategori === "Semua" ? true : e.kategori === selectedKategori
  );
  const schoolName = data?.pengaturan?.nama_sekolah || SCHOOL_INFO.name;
  const schoolLogoUrl = data?.pengaturan?.logo_url || "";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <div className="h-1.5 w-full bg-gradient-to-r from-brand-700 via-brand-600 to-red-400" />
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {schoolLogoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={schoolLogoUrl}
                alt={`Logo ${schoolName}`}
                className="h-10 w-10 shrink-0 rounded-lg object-contain"
              />
            ) : (
              <SchoolLogo className="h-10 w-10 shrink-0" />
            )}
            <div>
              <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {schoolName}
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Portal Informasi Kegiatan Ekstrakurikuler
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Ubah tema"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-brand-700 transition"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk Portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Formal */}
        <section className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-700 via-brand-600 to-red-600 p-6 sm:p-8 text-white shadow-lg dark:border-brand-900">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                {data?.tahunAjaranAktif
                  ? `Tahun Ajaran ${data.tahunAjaranAktif.tahun_ajaran} • Semester ${data.tahunAjaranAktif.semester}`
                  : "Tahun Ajaran Aktif"}
              </span>
              {IS_PREVIEW && (
                <span className="rounded-full bg-amber-400/90 px-3 py-1 text-xs font-bold text-slate-900">
                  Mode Preview Demo
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Ekstrakurikuler {schoolName}
            </h1>
            <p className="text-sm sm:text-base text-red-50 leading-relaxed">
              Wadah pengembangan bakat, minat, kedisiplinan, dan karakter peserta didik. Pantau jadwal latihan mingguan dan pengumuman resmi kegiatan sekolah di sini.
            </p>
          </div>
        </section>

        {/* Pengumuman Resmi */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Pengumuman Kegiatan Ekskul
            </h2>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : data?.pengumumanList?.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {data.pengumumanList.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {item.kategori}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {new Date(item.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.judul}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.isi}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Belum ada pengumuman aktif saat ini.
            </div>
          )}
        </section>

        {/* Daftar Ekskul & Jadwal */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Daftar & Jadwal Ekstrakurikuler ({filteredEkskul.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pendaftaran peserta dilakukan melalui Pembina masing-masing ekskul.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedKategori(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selectedKategori === cat
                      ? "bg-brand-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEkskul.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {item.nama_ekskul}
                      </h3>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.kategori}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.deskripsi || "Kegiatan pembinaan bakat dan minat siswa."}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                      <span className="font-semibold">{item.hari}</span>
                      <Clock className="h-3.5 w-3.5 text-slate-400 ml-1 shrink-0" />
                      <span>
                        {item.jam_mulai} – {item.jam_selesai} WIB
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                      <span>{item.lokasi}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">
                        Pembina: {item.pembina_nama || "-"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                        <Users className="h-3 w-3" />
                        {item.terisi ?? 0}/{item.kuota}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        © 2026 {schoolName} • Sistem Manajemen Ekstrakurikuler (SI-EKSKUL JK07)
      </footer>
    </div>
  );
}
