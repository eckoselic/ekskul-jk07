"use client";

import React, { useEffect, useState } from "react";
import { CalendarRange, CheckCircle2, Edit2, Plus, Trash2, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import { callGasApi } from "@/lib/api";
import { getRoleLabel } from "@/lib/auth";
import { SemesterType, TahunAjaran, User, UserRole, UserStatus } from "@/lib/types";

export default function MasterPenggunaPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"users" | "periode">("users");
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [periodeList, setPeriodeList] = useState<TahunAjaran[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    id: "",
    username: "",
    password: "",
    nama_lengkap: "",
    nip: "",
    no_hp: "",
    spesialisasi: "",
    role: "pembina" as UserRole,
    status: "aktif" as UserStatus,
  });

  const [taModalOpen, setTaModalOpen] = useState(false);
  const [taForm, setTaForm] = useState({
    id: "",
    tahun_ajaran: "2026/2027",
    semester: "Ganjil" as SemesterType,
  });

  const loadAll = async () => {
    setLoading(true);
    const [uRes, taRes] = await Promise.all([
      callGasApi<User[]>("getUsers", {}),
      callGasApi<TahunAjaran[]>("getTahunAjaran", {}),
    ]);
    if (uRes.success && uRes.data) setUsers(uRes.data);
    if (taRes.success && taRes.data) setPeriodeList(taRes.data);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredUsers = users.filter((u) =>
    roleFilter ? u.role === roleFilter : true
  );

  const openCreateUser = () => {
    setUserForm({
      id: "",
      username: "",
      password: "",
      nama_lengkap: "",
      nip: "",
      no_hp: "",
      spesialisasi: "",
      role: "pembina",
      status: "aktif",
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: User) => {
    setUserForm({
      id: u.id,
      username: u.username,
      password: "",
      nama_lengkap: u.nama_lengkap,
      nip: u.nip || "",
      no_hp: u.no_hp || "",
      spesialisasi: u.spesialisasi || "",
      role: u.role,
      status: u.status,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await callGasApi("saveUser", userForm);
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setUserModalOpen(false);
      loadAll();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (!confirm(`Hapus pengguna "${u.nama_lengkap}" (${u.username})?`)) return;
    const res = await callGasApi("deleteUser", { id: u.id });
    if (res.success) {
      showToast(res.message, "success");
      loadAll();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleSaveTa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await callGasApi("saveTahunAjaran", taForm);
    setSaving(false);
    if (res.success) {
      showToast(res.message, "success");
      setTaModalOpen(false);
      loadAll();
    } else {
      showToast(res.message, "error");
    }
  };

  const handleSetAktif = async (ta: TahunAjaran) => {
    const res = await callGasApi<TahunAjaran[]>("setTahunAjaranAktif", { id: ta.id });
    if (res.success) {
      showToast(`Periode ${ta.tahun_ajaran} (${ta.semester}) diaktifkan.`, "success");
      loadAll();
    } else {
      showToast(res.message, "error");
    }
  };

  return (
    <AppShell
      title="Manajemen Akun & Tahun Ajaran"
      subtitle="Kelola akun Admin, 10 Pembina, 10 Pelatih Ekskul serta periode semester aktif"
      allowedRoles={["admin"]}
    >
      {/* Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab("users")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
            tab === "users"
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Akun Pengguna ({users.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("periode")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
            tab === "periode"
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700"
          }`}
        >
          <CalendarRange className="h-4 w-4" />
          <span>Tahun Ajaran & Semester ({periodeList.length})</span>
        </button>
      </div>

      {tab === "users" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">Semua Role</option>
              <option value="admin">Admin</option>
              <option value="pembina">Pembina Ekskul</option>
              <option value="pelatih">Pelatih Ekskul</option>
            </select>

            <button
              type="button"
              onClick={openCreateUser}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Akun</span>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Memuat data...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 dark:bg-slate-800/60 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3 font-bold">Username</th>
                      <th className="px-4 py-3 font-bold">Nama Lengkap</th>
                      <th className="px-4 py-3 font-bold">Role</th>
                      <th className="px-4 py-3 font-bold">NIP / Spesialisasi</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 text-right font-bold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-mono text-xs">{u.username}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          <p>{u.nama_lengkap}</p>
                          {u.no_hp && (
                            <p className="text-[11px] font-normal text-slate-500">
                              {u.no_hp}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                              u.role === "admin"
                                ? "bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                                : u.role === "pembina"
                                ? "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            }`}
                          >
                            {getRoleLabel(u.role)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {u.role === "pelatih" ? u.spesialisasi || "-" : u.nip || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              u.status === "aktif"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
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
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setTaForm({ id: "", tahun_ajaran: "2026/2027", semester: "Genap" });
                setTaModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Periode</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {periodeList.map((ta) => (
              <div
                key={ta.id}
                className={`rounded-2xl border p-5 shadow-sm ${
                  ta.is_aktif
                    ? "border-brand-500 bg-brand-50/40 dark:border-brand-700 dark:bg-brand-950/20"
                    : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-base font-extrabold text-slate-900 dark:text-white">
                      {ta.tahun_ajaran}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Semester {ta.semester}
                    </p>
                  </div>
                  {ta.is_aktif ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <CheckCircle2 className="h-3 w-3" /> Aktif
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetAktif(ta)}
                      className="rounded-xl border border-brand-600 px-3 py-1 text-xs font-bold text-brand-600 hover:bg-brand-600 hover:text-white transition"
                    >
                      Jadikan Aktif
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal User */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={userForm.id ? "Edit Akun Pengguna" : "Tambah Akun Pengguna"}
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Role *</label>
              <select
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({ ...userForm, role: e.target.value as UserRole })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="admin">Admin</option>
                <option value="pembina">Pembina Ekskul</option>
                <option value="pelatih">Pelatih Ekskul</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Status</label>
              <select
                value={userForm.status}
                onChange={(e) =>
                  setUserForm({ ...userForm, status: e.target.value as UserStatus })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">Username *</label>
              <input
                type="text"
                required
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {userForm.id ? "Password Baru (opsional)" : "Password *"}
              </label>
              <input
                type="password"
                required={!userForm.id}
                minLength={6}
                placeholder={userForm.id ? "Kosongkan jika tetap" : "Min. 6 karakter"}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={userForm.nama_lengkap}
              onChange={(e) =>
                setUserForm({ ...userForm, nama_lengkap: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold mb-1">No. HP</label>
              <input
                type="text"
                value={userForm.no_hp}
                onChange={(e) => setUserForm({ ...userForm, no_hp: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            {userForm.role === "pelatih" ? (
              <div>
                <label className="block text-xs font-bold mb-1">Spesialisasi</label>
                <input
                  type="text"
                  placeholder="Contoh: Futsal / Pramuka"
                  value={userForm.spesialisasi}
                  onChange={(e) =>
                    setUserForm({ ...userForm, spesialisasi: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold mb-1">NIP / NUPTK</label>
                <input
                  type="text"
                  value={userForm.nip}
                  onChange={(e) => setUserForm({ ...userForm, nip: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Akun"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Tahun Ajaran */}
      <Modal
        open={taModalOpen}
        onClose={() => setTaModalOpen(false)}
        title="Tambah Tahun Ajaran & Semester"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveTa} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1">Tahun Ajaran *</label>
            <input
              type="text"
              required
              placeholder="2026/2027"
              value={taForm.tahun_ajaran}
              onChange={(e) => setTaForm({ ...taForm, tahun_ajaran: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Semester *</label>
            <select
              value={taForm.semester}
              onChange={(e) =>
                setTaForm({ ...taForm, semester: e.target.value as SemesterType })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTaModalOpen(false)}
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
    </AppShell>
  );
}
