"use client";

import React, { useEffect, useState } from "react";
import { Edit2, Megaphone, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import {
  KategoriPengumuman,
  Pengumuman,
  SessionUser,
  TargetRolePengumuman,
} from "@/lib/types";

export default function PengumumanPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [list, setList] = useState<Pengumuman[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    id: "",
    judul: "",
    isi: "",
    kategori: "Umum" as KategoriPengumuman,
    target_role: "semua" as TargetRolePengumuman,
    is_aktif: true,
  });

  const loadData = async () => {
    setLoading(true);
    const res = await callGasApi<Pengumuman[]>("getPengumuman", {});
    if (res.success && res.data) {
      setList(res.data);
    } else {
      showToast(res.message || "Gagal memuat pengumuman.", "error");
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
      id: "",
      judul: "",
      isi: "",
      kategori: "Umum",
      target_role: "semua",
      is_aktif: true,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Pengumuman) => {
    setForm({
      id: p.id,
      judul: p.judul,
      isi: p.isi,
      kategori: p.kategori,
      target_role: p.target_role,
      is_aktif: p.is_aktif,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await callGasApi("savePengumuman", form);
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setModalOpen(false);
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleDelete = async (p: Pengumuman) => {
    if (!confirm(`Hapus pengumuman "${p.judul}"?`)) return;
    const res = await callGasApi("deletePengumuman", { id: p.id });
    if (res.success) {
      showToast(res.message, "success");
      loadData();
    } else {
      showToast(res.message, "error");
    }
  };

  const targetLabel = (t: TargetRolePengumuman) => {
    switch (t) {
      case "semua":
        return "Publik & Semua User";
      case "pembina":
        return "Khusus Pembina";
      case "pelatih":
        return "Khusus Pelatih";
      case "internal":
        return "Pembina & Pelatih";
    }
  };

  return (
    <AppShell
      title="Pengumuman Kegiatan Ekskul"
      subtitle="Informasi dan edaran resmi sekolah untuk Pembina, Pelatih, dan Publik"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          Total <strong>{list.length}</strong> pengumuman
        </p>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Pengumuman</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Megaphone className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-sm text-slate-500">Belum ada pengumuman.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {p.kategori}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Target: {targetLabel(p.target_role)}
                    </span>
                    {!p.is_aktif && (
                      <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        Diarsipkan
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {new Date(p.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {p.judul}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {p.isi}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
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
        title={form.id ? "Edit Pengumuman" : "Buat Pengumuman Baru"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Judul *</label>
            <input
              type="text"
              required
              value={form.judul}
              onChange={(e) => setForm({ ...form, judul: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Kategori</label>
              <select
                value={form.kategori}
                onChange={(e) =>
                  setForm({
                    ...form,
                    kategori: e.target.value as KategoriPengumuman,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Umum">Umum</option>
                <option value="Jadwal">Jadwal</option>
                <option value="Lomba">Lomba</option>
                <option value="Penting">Penting</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Target Penerima</label>
              <select
                value={form.target_role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    target_role: e.target.value as TargetRolePengumuman,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="semua">Publik & Semua User</option>
                <option value="internal">Pembina & Pelatih</option>
                <option value="pembina">Khusus Pembina</option>
                <option value="pelatih">Khusus Pelatih</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Isi Pengumuman *</label>
            <textarea
              rows={4}
              required
              value={form.isi}
              onChange={(e) => setForm({ ...form, isi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.is_aktif}
              onChange={(e) => setForm({ ...form, is_aktif: e.target.checked })}
              className="h-4 w-4 accent-brand-600"
            />
            <span>Publikasikan (Aktif)</span>
          </label>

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
              {saving ? "Menyimpan..." : "Simpan Pengumuman"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
