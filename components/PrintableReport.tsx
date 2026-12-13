"use client";

import React from "react";
import { SCHOOL_INFO } from "@/lib/config";
import { LaporanResult, SchoolSettings } from "@/lib/types";
import { SchoolLogo } from "./SchoolLogo";

interface PrintableReportProps {
  report: LaporanResult;
  signerName?: string;
  signerTitle?: string;
  settings?: SchoolSettings | null;
}

export function PrintableReport({
  report,
  signerName = "Koordinator / Pembina Ekskul",
  signerTitle = "Penanggung Jawab Kegiatan",
  settings,
}: PrintableReportProps) {
  const schoolName = settings?.nama_sekolah || SCHOOL_INFO.name;
  const dinas = settings?.dinas || SCHOOL_INFO.dinas;
  const npsn = settings?.npsn || SCHOOL_INFO.npsn;
  const address = settings?.alamat_sekolah || SCHOOL_INFO.address;
  const kepala = settings?.kepala_sekolah || SCHOOL_INFO.principalPlaceholder;
  const nipKepala = settings?.nip_kepala_sekolah || "....................................";

  const todayStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="print-area rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Kop Resmi Sekolah */}
      {settings?.kop_surat_url ? (
        <div className="mb-5 border-b-2 border-slate-800 pb-3 dark:border-slate-300">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.kop_surat_url}
            alt={`Kop Surat ${schoolName}`}
            className="w-full max-h-36 object-contain mx-auto"
          />
        </div>
      ) : (
        <div className="flex items-center gap-4 border-b-4 border-double border-slate-800 pb-4 mb-5 dark:border-slate-300">
          {settings?.logo_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={settings.logo_url}
              alt={`Logo ${schoolName}`}
              className="h-16 w-16 shrink-0 object-contain"
            />
          ) : (
            <SchoolLogo className="h-16 w-16 shrink-0" />
          )}
          <div className="flex-1 text-center">
            <p className="text-[11px] font-bold tracking-widest uppercase text-slate-600 dark:text-slate-300">
              {dinas}
            </p>
            <h2 className="text-xl font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
              {schoolName}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              NPSN: {npsn} • {address}
            </p>
          </div>
        </div>
      )}

      {/* Judul Laporan */}
      <div className="text-center mb-5">
        <h3 className="text-base font-bold uppercase tracking-wide text-slate-900 dark:text-white">
          {report.judul}
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
          {report.subjudul}
        </p>
      </div>

      {/* Ringkasan */}
      {report.summary.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          {report.summary.map((s) => (
            <div
              key={s.label}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <span className="text-slate-500 dark:text-slate-400">{s.label}: </span>
              <span className="font-bold text-slate-900 dark:text-white">{s.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabel Data */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-brand-600 text-white">
              {report.headers.map((h) => (
                <th
                  key={h}
                  className="border border-slate-300 px-3 py-2.5 font-semibold dark:border-slate-700"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row, idx) => (
              <tr
                key={idx}
                className="odd:bg-white even:bg-slate-50 dark:odd:bg-slate-900 dark:even:bg-slate-800/40"
              >
                {report.headers.map((h) => (
                  <td
                    key={h}
                    className="border border-slate-200 px-3 py-2 text-slate-800 dark:border-slate-700 dark:text-slate-200"
                  >
                    {String(row[h] ?? "-")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Blok Tanda Tangan */}
      <div className="mt-8 grid grid-cols-2 gap-8 text-xs text-slate-700 dark:text-slate-300">
        <div className="text-center">
          <p>Mengetahui,</p>
          <p className="font-semibold">Kepala {schoolName}</p>
          <div className="h-16" />
          <p className="font-bold underline">{kepala}</p>
          <p>NIP. {nipKepala}</p>
        </div>
        <div className="text-center">
          <p>Jakarta, {todayStr}</p>
          <p className="font-semibold">{signerTitle}</p>
          <div className="h-16" />
          <p className="font-bold underline">{signerName}</p>
        </div>
      </div>
    </div>
  );
}
