"use client";

import React, { useEffect, useState } from "react";
import { Calendar, Clock, Edit2, MapPin, Plus, Trash2, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { Ekskul, HariType, SessionUser, User } from "@/lib/types";

const HARI_LIST: HariType[] = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const KATEGORI_LIST = ["Kepanduan", "Olahraga", "Seni", "Keagamaan", "Akademik"];

const emptyForm = {
  id: "",
  nama_ekskul: "",
  kategori: "Olahraga",
  deskripsi: "",
  hari: "Sabtu" as HariType,
  jam_mulai: "08:00",
  jam_selesai: "10:00",
  lokasi: "",
  kuota: 40,
  pembina_id: "",
  pelatih_id: "",
  status: "aktif" as "aktif" | "nonaktif",
};

export default function MasterEkskulPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ekskulList, setEkskulList] = useState<Ekskul[]>([]);
  const [pembinaList, setPembinaList] = useState<User[]>([]);
  const [pelatihList, setPelatihList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    setLoading(true);
    const res = await callGasApi<{
      ekskulList: Ekskul[];
      pembinaList: User[];
      pelatihList: User[];
    }>("getMasterEkskulPelatih", {});
    if (res.success && res.data) {
      setEkskulList(res.data.ekskulList);
      setPembinaList(res.data.pembinaList);
      setPelatihList(res.data.pelatihList);
    } else {
      showToast(res.message || "Gagal memuat data ekskul.", "error");
    }
    setLoading(false);
  };

  useEffect(() => {
    setUser(getSessionUser());
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAdmin = user?.role === "admin";

  const openCreate = () => {
    setForm({
      ...emptyForm,
      pembina_id: pembinaList[0]?.id || "",
      pelatih_id: pelatihList[0]?.id || "",
    });
    setModalOpen(true);
  };

  const openEdit = (item: Ekskul) => {
    setForm({
      id: item.id,
      nama_ekskul: item.nama_ekskul,
      kategori: item.kategori,
      deskripsi: item.deskripsi || "",
      hari: item.hari,
      jam_mulai: item.jam_mulai,
      jam_selesai: item.jam_selesai,
      lokasi: item.lokasi,
      kuota: item.kuota,
      pembina_id: item.pembina_id,
      pelatih_id: item.pelatih_id || "",
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await callGasApi("saveEkskul", form as unknown as Record<string, unknown>);
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setModalOpen(false);
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleDelete = async (item: Ekskul) => {
    if (!confirm(`Hapus ekskul "${item.nama_ekskul}"?`)) return;
    const res = await callGasApi("deleteEkskul", { id: item.id });
    if (res.success) {
      showToast(res.message, "success");
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <AppShell
      title="Master Data Ekstrakurikuler"
      subtitle="Daftar ekskul, jadwal latihan, penugasan Pembina & Pelatih"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          Menampilkan <strong>{ekskulList.length}</strong> ekstrakurikuler
          {!isAdmin && " (khusus ekskul yang Anda kelola)"}
        </p>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Ekskul</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : ekskulList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Belum ada data ekstrakurikuler.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ekskulList.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {item.kategori}
                    </span>
                    <h2 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                      {item.nama_ekskul}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.status === "aktif"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.deskripsi || "Tidak ada deskripsi."}
                </p>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                    <span>{item.hari}</span>
                    <Clock className="h-3.5 w-3.5 text-slate-400 ml-1 shrink-0" />
                    <span>
                      {item.jam_mulai}–{item.jam_selesai}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                    <span>{item.lokasi}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                    <span>
                      Terisi <strong>{item.terisi ?? 0}</strong> / {item.kuota} siswa
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                  <p className="truncate">Pembina: {item.pembina_nama || "-"}</p>
                  <p className="truncate">Pelatih: {item.pelatih_nama || "-"}</p>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      title="Edit ekskul"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40"
                      title="Hapus ekskul"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Ekstrakurikuler" : "Tambah Ekstrakurikuler"}
        subtitle="Isi detail jadwal, kuota, Pembina, dan Pelatih Ekskul"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Nama Ekskul *</label>
              <input
                type="text"
                required
                value={form.nama_ekskul}
                onChange={(e) => setForm({ ...form, nama_ekskul: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Kategori *</label>
              <select
                value={form.kategori}
                onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {KATEGORI_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold mb-1">Hari *</label>
              <select
                value={form.hari}
                onChange={(e) => setForm({ ...form, hari: e.target.value as HariType })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {HARI_LIST.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Jam Mulai *</label>
              <input
                type="time"
                required
                value={form.jam_mulai}
                onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Jam Selesai *</label>
              <input
                type="time"
                required
                value={form.jam_selesai}
                onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Lokasi *</label>
              <input
                type="text"
                required
                value={form.lokasi}
                onChange={(e) => setForm({ ...form, lokasi: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Kuota Maksimal *</label>
              <input
                type="number"
                required
                min={1}
                value={form.kuota}
                onChange={(e) => setForm({ ...form, kuota: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Pembina Ekskul *</label>
              <select
                required
                value={form.pembina_id}
                onChange={(e) => setForm({ ...form, pembina_id: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">-- Pilih Pembina --</option>
                {pembinaList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama_lengkap}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Pelatih Ekskul</label>
              <select
                value={form.pelatih_id}
                onChange={(e) => setForm({ ...form, pelatih_id: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="">-- Tanpa Pelatih Khusus --</option>
                {pelatihList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama_lengkap}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as "aktif" | "nonaktif" })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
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
              {saving ? "Menyimpan..." : "Simpan Ekskul"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
