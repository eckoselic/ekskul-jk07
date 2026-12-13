"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  GraduationCap,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { callGasApi } from "@/lib/api";
import { clearSession, getRoleLabel, getSessionUser, hasRole } from "@/lib/auth";
import { IS_PREVIEW, SCHOOL_INFO } from "@/lib/config";
import { resetPreviewDB } from "@/lib/preview-store";
import { SchoolSettings, SessionUser, UserRole } from "@/lib/types";
import { Modal } from "./Modal";
import { SchoolLogo } from "./SchoolLogo";
import { useTheme } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/anggota",
    label: "Anggota Ekskul",
    icon: UserCheck,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/presensi",
    label: "Presensi & Jurnal",
    icon: CalendarCheck,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/nilai",
    label: "Nilai Rapor",
    icon: Award,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/laporan",
    label: "Rekap & Laporan",
    icon: FileSpreadsheet,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/master/ekskul",
    label: "Master Ekskul",
    icon: BookOpen,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/master/siswa",
    label: "Master Siswa",
    icon: GraduationCap,
    roles: ["admin"],
  },
  {
    href: "/master/pengguna",
    label: "Akun & Periode",
    icon: Users,
    roles: ["admin"],
  },
  {
    href: "/pengumuman",
    label: "Pengumuman",
    icon: Megaphone,
    roles: ["admin", "pembina", "pelatih"],
  },
  {
    href: "/pengaturan",
    label: "Pengaturan",
    icon: Settings,
    roles: ["admin"],
  },
];

interface AppShellProps {
  title: string;
  subtitle?: string;
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  allowedRoles = ["admin", "pembina", "pelatih"],
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null);
  const [checked, setChecked] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    const current = getSessionUser();
    if (!current) {
      router.replace("/login");
      return;
    }
    setUser(current);
    setChecked(true);
    callGasApi<{ pengaturan: SchoolSettings }>("getPengaturan", {}).then((res) => {
      if (res.success && res.data?.pengaturan) {
        setSchoolSettings(res.data.pengaturan);
      }
    });
  }, [router, pathname]);

  const handleLogout = () => {
    clearSession();
    showToast("Anda telah keluar dari sistem.", "info");
    router.push("/login");
  };

  const handleResetDemo = () => {
    resetPreviewDB();
    showToast("Data dummy Mode Preview direset ke kondisi awal.", "success");
    window.location.reload();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    const res = await callGasApi("changePassword", {
      old_password: oldPassword,
      new_password: newPassword,
    });
    setSavingPwd(false);
    if (res.success) {
      showToast(res.message, "success");
      setOldPassword("");
      setNewPassword("");
      setPwdModalOpen(false);
    } else {
      showToast(res.message, "error");
    }
  };

  if (!checked || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <SchoolLogo className="h-12 w-12 animate-pulse" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Memeriksa sesi pengguna...
          </p>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const authorized = hasRole(user, allowedRoles);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950">
      {/* Sidebar Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-700 via-brand-600 to-red-400" />
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          {schoolSettings?.logo_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={schoolSettings.logo_url}
              alt="Logo Sekolah"
              className="h-10 w-10 shrink-0 rounded-lg object-contain"
            />
          ) : (
            <SchoolLogo className="h-10 w-10 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {SCHOOL_INFO.shortName}
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {schoolSettings?.nama_sekolah || SCHOOL_INFO.name}
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleNav.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 space-y-2 dark:border-slate-800">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Home className="h-4 w-4" />
            <span>Lihat Portal Publik</span>
          </Link>
          <button
            type="button"
            onClick={() => setPwdModalOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <KeyRound className="h-4 w-4" />
            <span>Ubah Password</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] flex flex-col bg-white dark:bg-slate-900 h-full shadow-2xl">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                {schoolSettings?.logo_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={schoolSettings.logo_url}
                    alt="Logo Sekolah"
                    className="h-9 w-9 rounded-lg object-contain"
                  />
                ) : (
                  <SchoolLogo className="h-9 w-9" />
                )}
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {schoolSettings?.nama_sekolah || SCHOOL_INFO.shortName}
                  </p>
                  <p className="text-[11px] text-slate-500">{getRoleLabel(user.role)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? "bg-brand-600 text-white"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-3 space-y-1.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setPwdModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <KeyRound className="h-4 w-4" />
                <span>Ubah Password</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-16 lg:pb-0">
        {IS_PREVIEW && (
          <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 dark:bg-amber-950/40 dark:border-amber-800/70 dark:text-amber-200">
            <span>
              <strong>Mode Preview Aktif:</strong> Menggunakan data dummy lokal browser (perubahan tersimpan sementara di localStorage).
            </span>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 rounded-md bg-amber-200/70 px-2 py-0.5 font-semibold hover:bg-amber-300/80 dark:bg-amber-900/70 dark:hover:bg-amber-800"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Data Demo
            </button>
          </div>
        )}

        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title={theme === "light" ? "Aktifkan Dark Mode" : "Aktifkan Light Mode"}
                aria-label="Ubah tema"
              >
                {theme === "light" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>

              <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800/80">
                <div className="h-7 w-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
                  {user.nama_lengkap.charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-slate-900 dark:text-white max-w-[140px] truncate">
                    {user.nama_lengkap}
                  </p>
                  <p className="text-[10px] font-semibold text-brand-600 dark:text-brand-400">
                    {getRoleLabel(user.role)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {authorized ? (
            children
          ) : (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900 dark:bg-red-950/30">
              <ShieldAlert className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" />
              <h2 className="mt-3 text-lg font-bold text-red-900 dark:text-red-200">
                Akses Terbatas
              </h2>
              <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                Role Anda ({getRoleLabel(user.role)}) tidak memiliki izin untuk membuka halaman ini.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          )}
        </main>

        {/* Bottom Navigation Mobile */}
        <nav className="no-print fixed bottom-0 inset-x-0 z-30 flex lg:hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {[
            { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
            { href: "/anggota", label: "Anggota", icon: UserCheck },
            { href: "/presensi", label: "Presensi", icon: CalendarCheck },
            { href: "/laporan", label: "Laporan", icon: FileSpreadsheet },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center py-2 text-[11px] font-semibold ${
                  active
                    ? "text-brand-600 dark:text-brand-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-4 w-4 mb-0.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Modal Ubah Password */}
      <Modal
        open={pwdModalOpen}
        onClose={() => setPwdModalOpen(false)}
        title="Ubah Password"
        subtitle={`Akun: ${user.username}`}
        maxWidth="sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Password Lama
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Password Baru (minimal 6 karakter)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwdModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingPwd}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {savingPwd ? "Menyimpan..." : "Simpan Password"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
