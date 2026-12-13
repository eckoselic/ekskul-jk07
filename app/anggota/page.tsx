"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, UserCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import {
  AnggotaEkskul,
  Ekskul,
  SessionUser,
  Siswa,
  TahunAjaran,
} from "@/lib/types";

export default function AnggotaPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [taList, setTaList] = useState<TahunAjaran[]>([]);
  const [ekskulList, setEkskulList] = useState<Ekskul[]>([]);
  const [selectedTa, setSelectedTa] = useState("");
  const [selectedEkskul, setSelectedEkskul] = useState("");

  const [anggotaList, setAnggotaList] = useState<AnggotaEkskul[]>([]);
  const [kuota, setKuota] = useState(0);
  const [terisi, setTerisi] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchAnggota, setSearchAnggota] = useState("");

  // Modal Tambah Anggota (Admin & Pembina)
  const [modalOpen, setModalOpen] = useState(false);
  const [allSiswa, setAllSiswa] = useState<Siswa[]>([]);
  const [siswaSearch, setSiswaSearch] = useState("");
  const [siswaKelas, setSiswaKelas] = useState("");
  const [selectedSiswaIds, setSelectedSiswaIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u = getSessionUser();
    setUser(u);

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

  const loadAnggota = async () => {
    if (!selectedTa || !selectedEkskul) return;
    setLoading(true);
    const res = await callGasApi<{
      anggotaList: AnggotaEkskul[];
      kuota: number;
      terisi: number;
    }>("getAnggotaEkskul", {
      tahun_ajaran_id: selectedTa,
      ekskul_id: selectedEkskul,
    });
    if (res.success && res.data) {
      setAnggotaList(res.data.anggotaList);
      setKuota(res.data.kuota);
      setTerisi(res.data.terisi);
    } else {
      showToast(res.message || "Gagal memuat anggota.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAnggota();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTa, selectedEkskul]);

  const canModify = user?.role === "admin" || user?.role === "pembina";

  const openRegisterModal = async () => {
    setSelectedSiswaIds([]);
    setSiswaSearch("");
    setSiswaKelas("");
    setModalOpen(true);
    if (allSiswa.length === 0) {
      const res = await callGasApi<Siswa[]>("getSiswa", { status: "aktif" });
      if (res.success && res.data) {
        setAllSiswa(res.data);
      }
    }
  };

  const registeredIds = useMemo(
    () => new Set(anggotaList.map((a) => a.siswa_id)),
    [anggotaList]
  );

  const kelasOptions = useMemo(
    () => Array.from(new Set(allSiswa.map((s) => s.kelas))).sort(),
    [allSiswa]
  );

  const candidateSiswa = useMemo(() => {
    const q = siswaSearch.trim().toLowerCase();
    return allSiswa.filter((s) => {
      if (registeredIds.has(s.id)) return false;
      if (siswaKelas && s.kelas !== siswaKelas) return false;
      if (
        q &&
        !s.nama_siswa.toLowerCase().includes(q) &&
        !s.nis.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allSiswa, registeredIds, siswaKelas, siswaSearch]);

  const toggleSelectSiswa = (id: string) => {
    setSelectedSiswaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRegister = async () => {
    if (selectedSiswaIds.length === 0) return;
    setSaving(true);
    const res = await callGasApi<{ registeredCount: number; skipped: string[] }>(
      "registerAnggotaEkskul",
      {
        tahun_ajaran_id: selectedTa,
        ekskul_id: selectedEkskul,
        siswa_ids: selectedSiswaIds,
      }
    );
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setModalOpen(false);
      loadAnggota();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleRemove = async (item: AnggotaEkskul) => {
    if (!confirm(`Keluarkan "${item.nama_siswa}" dari ekskul ini?`)) return;
    const res = await callGasApi("removeAnggotaEkskul", { id: item.id });
    if (res.success) {
      showToast(res.message, "success");
      loadAnggota();
    } else {
      showToast(res.message, "error");
    }
  };

  const filteredAnggota = anggotaList.filter((a) => {
    const q = searchAnggota.trim().toLowerCase();
    if (!q) return true;
    return (
      (a.nama_siswa || "").toLowerCase().includes(q) ||
      (a.nis || "").toLowerCase().includes(q) ||
      (a.kelas || "").toLowerCase().includes(q)
    );
  });

  const sisaKuota = Math.max(0, kuota - terisi);

  return (
    <AppShell
      title="Pendaftaran & Anggota Ekskul"
      subtitle={
        user?.role === "pelatih"
          ? "Daftar peserta aktif pada ekskul yang Anda latih (Mode Baca)"
          : "Daftarkan dan kelola anggota ekskul per Tahun Ajaran & Semester"
      }
    >
      {/* Filter Bar */}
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

        <div className="flex items-end justify-between gap-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
            <span className="text-slate-500 dark:text-slate-400">Kuota Terisi: </span>
            <strong className="text-brand-600 dark:text-brand-400">
              {terisi} / {kuota}
            </strong>
            <span className="ml-1 text-[11px] text-slate-400">(Sisa {sisaKuota})</span>
          </div>

          {canModify && selectedEkskul && (
            <button
              type="button"
              onClick={openRegisterModal}
              disabled={sisaKuota === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>Daftarkan Murid</span>
            </button>
          )}
        </div>
      </div>

      {/* Daftar Anggota */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <UserCheck className="h-4 w-4 text-brand-600" />
            <span>Peserta Terdaftar ({filteredAnggota.length})</span>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchAnggota}
              onChange={(e) => setSearchAnggota(e.target.value)}
              placeholder="Cari nama, NIS, kelas..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar anggota...</div>
        ) : filteredAnggota.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada anggota terdaftar pada periode & ekskul ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/60 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-bold">No</th>
                  <th className="px-4 py-3 font-bold">NIS</th>
                  <th className="px-4 py-3 font-bold">Nama Siswa</th>
                  <th className="px-4 py-3 font-bold">Kelas</th>
                  <th className="px-4 py-3 font-bold">L/P</th>
                  <th className="px-4 py-3 font-bold">Tgl Daftar</th>
                  {canModify && <th className="px-4 py-3 text-right font-bold">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAnggota.map((a, idx) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs">{a.nis}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {a.nama_siswa}
                    </td>
                    <td className="px-4 py-3">{a.kelas}</td>
                    <td className="px-4 py-3">{a.jenis_kelamin}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{a.tanggal_daftar}</td>
                    {canModify && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(a)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                          title="Keluarkan dari ekskul"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Daftarkan Siswa */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Daftarkan Murid ke Ekskul"
        subtitle={`Sisa kuota tersedia: ${sisaKuota} kursi`}
        maxWidth="2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={siswaSearch}
              onChange={(e) => setSiswaSearch(e.target.value)}
              placeholder="Cari nama atau NIS siswa..."
              className="flex-1 min-w-[180px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={siswaKelas}
              onChange={(e) => setSiswaKelas(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Semua Kelas</option>
              {kelasOptions.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 dark:border-slate-700 dark:divide-slate-800">
            {candidateSiswa.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                Tidak ada siswa yang tersedia untuk didaftarkan.
              </p>
            ) : (
              candidateSiswa.map((s) => {
                const checked = selectedSiswaIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer text-xs sm:text-sm ${
                      checked
                        ? "bg-brand-50/70 dark:bg-brand-950/30"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectSiswa(s.id)}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {s.nama_siswa}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">{s.nis}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold dark:bg-slate-800">
                      {s.kelas}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Terpilih: <strong>{selectedSiswaIds.length}</strong> siswa
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || selectedSiswaIds.length === 0}
                onClick={handleRegister}
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {saving ? "Mendaftarkan..." : "Daftarkan Terpilih"}
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
