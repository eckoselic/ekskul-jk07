"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, LogIn, Moon, Sun } from "lucide-react";
import { callGasApi, fetchPublicPortalData } from "@/lib/api";
import { getSessionUser, saveSession } from "@/lib/auth";
import { IS_PREVIEW, SCHOOL_INFO } from "@/lib/config";
import { SchoolLogo } from "@/components/SchoolLogo";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";
import { SchoolSettings, SessionUser } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pengaturan, setPengaturan] = useState<SchoolSettings | null>(null);

  useEffect(() => {
    if (getSessionUser()) {
      router.replace("/dashboard");
      return;
    }
    fetchPublicPortalData<{ pengaturan?: SchoolSettings | null }>().then((res) => {
      if (res.success && res.data?.pengaturan) {
        setPengaturan(res.data.pengaturan);
      }
    });
  }, [router]);

  const submitLogin = async (u: string, p: string) => {
    setErrorMsg("");
    setLoading(true);
    const res = await callGasApi<{ token: string; user: SessionUser }>(
      "login",
      { username: u.trim(), password: p },
      { skipAuth: true }
    );
    setLoading(false);

    if (res.success && res.data?.token && res.data?.user) {
      saveSession(res.data.token, res.data.user);
      showToast(`Selamat datang, ${res.data.user.nama_lengkap}!`, "success");
      router.push("/dashboard");
    } else {
      setErrorMsg(res.message || "Login gagal.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLogin(username, password);
  };

  const quickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    submitLogin(u, p);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <div className="h-1.5 w-full bg-gradient-to-r from-brand-700 via-brand-600 to-red-400" />
      <div className="flex items-center justify-between px-4 sm:px-8 py-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-brand-600 dark:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Portal Publik</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          aria-label="Ubah tema"
        >
          {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col items-center text-center mb-6">
              {pengaturan?.logo_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={pengaturan.logo_url}
                  alt="Logo Sekolah"
                  className="h-14 w-14 mb-3 rounded-xl object-contain"
                />
              ) : (
                <SchoolLogo className="h-14 w-14 mb-3" />
              )}
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Masuk {SCHOOL_INFO.shortName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {pengaturan?.nama_sekolah || SCHOOL_INFO.name} • Admin, Pembina & Pelatih Ekskul
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Tampilkan password"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 transition"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>{loading ? "Memverifikasi..." : "Masuk Sistem"}</span>
              </button>
            </form>
          </div>

          {IS_PREVIEW && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs dark:border-amber-800/70 dark:bg-amber-950/30">
              <p className="font-bold text-amber-900 dark:text-amber-200 mb-2">
                Akun Demo Cepat (Mode Preview):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill("admin", "admin123")}
                  className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-left hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <p className="font-bold text-brand-600 dark:text-brand-400">Admin</p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    admin / admin123
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill("pembina", "pembina123")}
                  className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-left hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <p className="font-bold text-brand-600 dark:text-brand-400">Pembina</p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    pembina / pembina123
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill("pelatih", "pelatih123")}
                  className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-left hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <p className="font-bold text-brand-600 dark:text-brand-400">Pelatih</p>
                  <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    pelatih / pelatih123
                  </p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
