"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Edit2, FileUp, Plus, Search, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { Siswa } from "@/lib/types";

const PAGE_SIZE = 15;

export default function MasterSiswaPage() {
  const { showToast } = useToast();
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kelasFilter, setKelasFilter] = useState("");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [csvText, setCsvText] = useState(
    "20260125,Fathurrahman Alfariz,4A,L\n20260126,Salsabila Azzahra,5B,P"
  );
  const [form, setForm] = useState({
    id: "",
    nis: "",
    nama_siswa: "",
    kelas: "1A",
    jenis_kelamin: "L" as "L" | "P",
    status: "aktif" as Siswa["status"],
  });

  const loadData = async () => {
    setLoading(true);
    const res = await callGasApi<Siswa[]>("getSiswa", {});
    if (res.success && res.data) {
      setSiswaList(res.data);
    } else {
      showToast(res.message || "Gagal memuat data siswa.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kelasOptions = useMemo(
    () => Array.from(new Set(siswaList.map((s) => s.kelas))).sort(),
    [siswaList]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return siswaList.filter((s) => {
      if (kelasFilter && s.kelas !== kelasFilter) return false;
      if (
        q &&
        !s.nama_siswa.toLowerCase().includes(q) &&
        !s.nis.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [siswaList, search, kelasFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setForm({
      id: "",
      nis: "",
      nama_siswa: "",
      kelas: "1A",
      jenis_kelamin: "L",
      status: "aktif",
    });
    setModalOpen(true);
  };

  const openEdit = (s: Siswa) => {
    setForm({
      id: s.id,
      nis: s.nis,
      nama_siswa: s.nama_siswa,
      kelas: s.kelas,
      jenis_kelamin: s.jenis_kelamin,
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await callGasApi("saveSiswa", form);
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setModalOpen(false);
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleDelete = async (s: Siswa) => {
    if (!confirm(`Hapus siswa "${s.nama_siswa}" (${s.nis})?`)) return;
    const res = await callGasApi("deleteSiswa", { id: s.id });
    if (res.success) {
      showToast(res.message, "success");
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showToast("Tempel minimal 1 baris data CSV.", "error");
      return;
    }

    const rows = lines
      .filter((line, idx) => {
        if (idx === 0 && line.toLowerCase().startsWith("nis")) return false;
        return true;
      })
      .map((line) => {
        const sep = line.includes(";") ? ";" : line.includes("\t") ? "\t" : ",";
        const [nis = "", nama_siswa = "", kelas = "", jenis_kelamin = "L"] = line
          .split(sep)
          .map((c) => c.trim());
        return { nis, nama_siswa, kelas, jenis_kelamin };
      });

    setSaving(true);
    const res = await callGasApi<{ insertedCount: number; skippedErrors: string[] }>(
      "importSiswaBatch",
      { rows }
    );
    setSaving(false);

    if (res.success && res.data) {
      showToast(res.message, "success");
      if (res.data.skippedErrors.length > 0) {
        showToast(
          `${res.data.skippedErrors.length} baris dilewati: ${res.data.skippedErrors[0]}`,
          "info"
        );
      }
      setImportOpen(false);
      loadData();
    } else {
      showToast(res.message || "Impor gagal.", "error");
    }
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  };

  return (
    <AppShell
      title="Master Data Siswa"
      subtitle="Kelola data induk seluruh siswa (mendukung 410+ siswa & impor CSV)"
      allowedRoles={["admin"]}
    >
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari NIS atau nama siswa..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={kelasFilter}
            onChange={(e) => {
              setKelasFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Semua Kelas</option>
            {kelasOptions.map((k) => (
              <option key={k} value={k}>
                Kelas {k}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileUp className="h-4 w-4" />
            <span>Impor CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Siswa</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
              />
            ))}
          </div>
        ) : paged.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada data siswa yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/60 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-bold">NIS</th>
                  <th className="px-4 py-3 font-bold">Nama Siswa</th>
                  <th className="px-4 py-3 font-bold">Kelas</th>
                  <th className="px-4 py-3 font-bold">L/P</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paged.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs">{s.nis}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {s.nama_siswa}
                    </td>
                    <td className="px-4 py-3">{s.kelas}</td>
                    <td className="px-4 py-3">{s.jenis_kelamin}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          s.status === "aktif"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                          title="Edit"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                          title="Hapus"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
          <span>
            Menampilkan {paged.length} dari {filtered.length} siswa
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
            >
              Prev
            </button>
            <span>
              Hal {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Modal Tambah/Edit Siswa */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Data Siswa" : "Tambah Siswa Baru"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">NIS / NISN *</label>
              <input
                type="text"
                required
                value={form.nis}
                onChange={(e) => setForm({ ...form, nis: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Kelas *</label>
              <input
                type="text"
                required
                placeholder="Contoh: 4A"
                value={form.kelas}
                onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={form.nama_siswa}
              onChange={(e) => setForm({ ...form, nama_siswa: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Jenis Kelamin</label>
              <select
                value={form.jenis_kelamin}
                onChange={(e) =>
                  setForm({ ...form, jenis_kelamin: e.target.value as "L" | "P" })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as Siswa["status"] })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="aktif">Aktif</option>
                <option value="lulus">Lulus</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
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
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Impor CSV */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Impor Data Siswa Massal (CSV / Excel)"
        subtitle="Format per baris: nis,nama_siswa,kelas,jenis_kelamin (L/P)"
        maxWidth="2xl"
      >
        <form onSubmit={handleImportCsv} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">
              Unggah File .CSV (Opsional) atau Tempel Langsung di Bawah
            </label>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleCsvFileUpload}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
            />
          </div>

          <div>
            <textarea
              rows={8}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="nis,nama_siswa,kelas,jenis_kelamin"
              className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Mengimpor..." : "Proses Impor Batch"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
