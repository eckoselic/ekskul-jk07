import { SessionUser, UserRole } from "./types";

const TOKEN_KEY = "si_ekskul_jk07_token";
const USER_KEY = "si_ekskul_jk07_user";

export function saveSession(token: string, user: SessionUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function hasRole(user: SessionUser | null, allowed: UserRole[]): boolean {
  if (!user) return false;
  return allowed.includes(user.role);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "admin":
      return "Admin / Koordinator";
    case "pembina":
      return "Pembina Ekskul";
    case "pelatih":
      return "Pelatih Ekskul";
  }
}
