import {
  DummyNilaiRecord,
  DummyUserWithPassword,
  INITIAL_ABSENSI,
  INITIAL_ANGGOTA,
  INITIAL_EKSKUL,
  INITIAL_JURNAL,
  INITIAL_NILAI,
  INITIAL_PENGATURAN,
  INITIAL_PENGUMUMAN,
  INITIAL_SISWA,
  INITIAL_TAHUN_AJARAN,
  INITIAL_USERS,
} from "./dummy-data";
import {
  AbsensiPeserta,
  AnggotaEkskul,
  ApiResponse,
  DashboardData,
  Ekskul,
  JurnalPertemuan,
  LaporanResult,
  NilaiEkskulItem,
  Pengumuman,
  PredikatNilai,
  SchoolSettings,
  SessionUser,
  Siswa,
  TahunAjaran,
  User,
} from "./types";

interface PreviewDB {
  users: DummyUserWithPassword[];
  tahunAjaran: TahunAjaran[];
  ekskul: Ekskul[];
  siswa: Siswa[];
  anggota: AnggotaEkskul[];
  jurnal: JurnalPertemuan[];
  absensi: AbsensiPeserta[];
  nilai: DummyNilaiRecord[];
  pengumuman: Pengumuman[];
  pengaturan: SchoolSettings;
}

const DB_KEY = "si_ekskul_jk07_preview_db_v1";

function cloneInitialDB(): PreviewDB {
  return {
    users: structuredClone(INITIAL_USERS),
    tahunAjaran: structuredClone(INITIAL_TAHUN_AJARAN),
    ekskul: structuredClone(INITIAL_EKSKUL),
    siswa: structuredClone(INITIAL_SISWA),
    anggota: structuredClone(INITIAL_ANGGOTA),
    jurnal: structuredClone(INITIAL_JURNAL),
    absensi: structuredClone(INITIAL_ABSENSI),
    nilai: structuredClone(INITIAL_NILAI),
    pengumuman: structuredClone(INITIAL_PENGUMUMAN),
    pengaturan: structuredClone(INITIAL_PENGATURAN),
  };
}

function loadDB(): PreviewDB {
  if (typeof window === "undefined") return cloneInitialDB();
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const initial = cloneInitialDB();
    localStorage.setItem(DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PreviewDB>;
    const initial = cloneInitialDB();
    return {
      users: parsed.users || initial.users,
      tahunAjaran: parsed.tahunAjaran || initial.tahunAjaran,
      ekskul: parsed.ekskul || initial.ekskul,
      siswa: parsed.siswa || initial.siswa,
      anggota: parsed.anggota || initial.anggota,
      jurnal: parsed.jurnal || initial.jurnal,
      absensi: parsed.absensi || initial.absensi,
      nilai: parsed.nilai || initial.nilai,
      pengumuman: parsed.pengumuman || initial.pengumuman,
      pengaturan: parsed.pengaturan || initial.pengaturan,
    };
  } catch {
    const initial = cloneInitialDB();
    localStorage.setItem(DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveDB(db: PreviewDB): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function resetPreviewDB(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(DB_KEY, JSON.stringify(cloneInitialDB()));
}

function ok<T>(message: string, data: T): ApiResponse<T> {
  return { success: true, message, data };
}

function fail<T = null>(message: string): ApiResponse<T> {
  return { success: false, message, data: null as unknown as T };
}

function stripPassword(u: DummyUserWithPassword): User {
  const { password: _pwd, ...rest } = u;
  void _pwd;
  return rest;
}

function makeId(prefix: string): string {
  return `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;
}

function resolveUserFromToken(db: PreviewDB, token?: string): DummyUserWithPassword | null {
  if (!token) return null;
  if (token.startsWith("preview-token:")) {
    const userId = token.replace("preview-token:", "");
    return db.users.find((u) => u.id === userId && u.status === "aktif") || null;
  }
  return null;
}

function enrichEkskul(db: PreviewDB, ekskul: Ekskul, tahunAjaranId?: string): Ekskul {
  const pembina = db.users.find((u) => u.id === ekskul.pembina_id);
  const pelatih = db.users.find((u) => u.id === ekskul.pelatih_id);
  const activeTA =
    tahunAjaranId || db.tahunAjaran.find((t) => t.is_aktif)?.id || db.tahunAjaran[0]?.id;
  const terisi = db.anggota.filter(
    (a) =>
      a.ekskul_id === ekskul.id &&
      a.tahun_ajaran_id === activeTA &&
      a.status_keanggotaan === "aktif"
  ).length;
  return {
    ...ekskul,
    pembina_nama: pembina?.nama_lengkap || "-",
    pelatih_nama: pelatih?.nama_lengkap || "-",
    terisi,
  };
}

function canAccessEkskul(user: DummyUserWithPassword, ekskul: Ekskul): boolean {
  if (user.role === "admin") return true;
  if (user.role === "pembina") return ekskul.pembina_id === user.id;
  if (user.role === "pelatih") return ekskul.pelatih_id === user.id;
  return false;
}

function filterPengumumanForRole(list: Pengumuman[], role?: string): Pengumuman[] {
  return list
    .filter((p) => {
      if (!p.is_aktif) return false;
      if (!role) return p.target_role === "semua";
      if (role === "admin") return true;
      if (role === "pembina")
        return p.target_role === "semua" || p.target_role === "pembina" || p.target_role === "internal";
      if (role === "pelatih")
        return p.target_role === "semua" || p.target_role === "pelatih" || p.target_role === "internal";
      return false;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function handlePreviewAction<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  token?: string
): Promise<ApiResponse<T>> {
  // Simulasi latensi jaringan ringan agar loading state terlihat alami
  await new Promise((r) => setTimeout(r, 150));
  const db = loadDB();
  const activeTA = db.tahunAjaran.find((t) => t.is_aktif) || db.tahunAjaran[0] || null;

  if (action === "getPublicPortalData") {
    const ekskulList = db.ekskul
      .filter((e) => e.status === "aktif")
      .map((e) => enrichEkskul(db, e, activeTA?.id));
    const pengumumanList = filterPengumumanForRole(db.pengumuman);
    return ok("Data portal publik berhasil dimuat", {
      tahunAjaranAktif: activeTA,
      ekskulList,
      pengumumanList,
      pengaturan: db.pengaturan,
    }) as ApiResponse<T>;
  }

  if (action === "login") {
    const username = String(payload.username || "").trim().toLowerCase();
    const password = String(payload.password || "");
    const found = db.users.find(
      (u) => u.username.toLowerCase() === username && u.password === password
    );
    if (!found || found.status !== "aktif") {
      return fail("Username atau password salah, atau akun tidak aktif.");
    }
    const sessionUser: SessionUser = {
      id: found.id,
      username: found.username,
      nama_lengkap: found.nama_lengkap,
      role: found.role,
    };
    return ok("Login berhasil", {
      token: `preview-token:${found.id}`,
      user: sessionUser,
    }) as ApiResponse<T>;
  }

  // Semua aksi di bawah memerlukan token valid
  const currentUser = resolveUserFromToken(db, token);
  if (!currentUser) {
    return fail("Sesi berakhir atau token tidak valid. Silakan login ulang.");
  }

  switch (action) {
    case "getDashboardData": {
      const taId = String(payload.tahun_ajaran_id || activeTA?.id || "");
      const taObj = db.tahunAjaran.find((t) => t.id === taId) || activeTA;
      const ekskulSaya = db.ekskul
        .filter((e) => canAccessEkskul(currentUser, e))
        .map((e) => enrichEkskul(db, e, taId));
      const allowedIds = new Set(ekskulSaya.map((e) => e.id));

      const anggotaAktif = db.anggota.filter(
        (a) =>
          a.tahun_ajaran_id === taId &&
          a.status_keanggotaan === "aktif" &&
          allowedIds.has(a.ekskul_id)
      );
      const jurnalScope = db.jurnal.filter(
        (j) => j.tahun_ajaran_id === taId && allowedIds.has(j.ekskul_id)
      );
      const hadirPelatih = jurnalScope.filter((j) => j.status_pelatih === "Hadir").length;
      const persentaseKehadiranPelatih =
        jurnalScope.length > 0 ? Math.round((hadirPelatih / jurnalScope.length) * 100) : 0;
      const nilaiTersimpan = db.nilai.filter(
        (n) => n.tahun_ajaran_id === taId && allowedIds.has(n.ekskul_id)
      ).length;

      const pertemuanTerbaru = jurnalScope
        .slice()
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
        .slice(0, 5)
        .map((j) => ({
          ...j,
          nama_ekskul: db.ekskul.find((e) => e.id === j.ekskul_id)?.nama_ekskul || "-",
          pelatih_nama: db.users.find((u) => u.id === j.pelatih_id)?.nama_lengkap || "-",
        }));

      const data: DashboardData = {
        tahunAjaranAktif: taObj,
        stats: {
          totalEkskul: ekskulSaya.length,
          totalSiswa: db.siswa.filter((s) => s.status === "aktif").length,
          totalAnggotaAktif: anggotaAktif.length,
          totalPertemuanSemester: jurnalScope.length,
          persentaseKehadiranPelatih,
          nilaiTersimpan,
        },
        ekskulSaya,
        pengumumanAktif: filterPengumumanForRole(db.pengumuman, currentUser.role),
        pertemuanTerbaru,
      };
      return ok("Dashboard dimuat", data) as ApiResponse<T>;
    }

    case "getUsers": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const roleFilter = payload.role ? String(payload.role) : "";
      const list = db.users
        .filter((u) => (!roleFilter ? true : u.role === roleFilter))
        .map(stripPassword);
      return ok("Daftar pengguna dimuat", list) as ApiResponse<T>;
    }

    case "saveUser": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = payload.id ? String(payload.id) : "";
      const username = String(payload.username || "").trim().toLowerCase();
      const nama_lengkap = String(payload.nama_lengkap || "").trim();
      const role = String(payload.role || "pembina") as User["role"];
      const status = String(payload.status || "aktif") as User["status"];
      if (!username || !nama_lengkap) return fail("Username dan nama lengkap wajib diisi.");
      const dup = db.users.find((u) => u.username.toLowerCase() === username && u.id !== id);
      if (dup) return fail("Username sudah digunakan.");

      if (id) {
        const idx = db.users.findIndex((u) => u.id === id);
        if (idx === -1) return fail("Pengguna tidak ditemukan.");
        db.users[idx] = {
          ...db.users[idx],
          username,
          nama_lengkap,
          nip: String(payload.nip || ""),
          no_hp: String(payload.no_hp || ""),
          spesialisasi: String(payload.spesialisasi || ""),
          role,
          status,
          password: payload.password ? String(payload.password) : db.users[idx].password,
        };
        saveDB(db);
        return ok("Data pengguna diperbarui", stripPassword(db.users[idx])) as ApiResponse<T>;
      } else {
        const password = String(payload.password || "");
        if (password.length < 6) return fail("Password minimal 6 karakter untuk akun baru.");
        const newUser: DummyUserWithPassword = {
          id: makeId("U"),
          username,
          password,
          nama_lengkap,
          nip: String(payload.nip || ""),
          no_hp: String(payload.no_hp || ""),
          spesialisasi: String(payload.spesialisasi || ""),
          role,
          status,
          created_at: new Date().toISOString(),
        };
        db.users.push(newUser);
        saveDB(db);
        return ok("Pengguna baru ditambahkan", stripPassword(newUser)) as ApiResponse<T>;
      }
    }

    case "deleteUser": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = String(payload.id || "");
      if (id === currentUser.id) return fail("Tidak dapat menghapus akun yang sedang login.");
      const idx = db.users.findIndex((u) => u.id === id);
      if (idx === -1) return fail("Pengguna tidak ditemukan.");
      db.users.splice(idx, 1);
      saveDB(db);
      return ok("Pengguna dihapus", { id }) as ApiResponse<T>;
    }

    case "changePassword": {
      const oldPwd = String(payload.old_password || "");
      const newPwd = String(payload.new_password || "");
      if (currentUser.password !== oldPwd) return fail("Password lama tidak sesuai.");
      if (newPwd.length < 6) return fail("Password baru minimal 6 karakter.");
      const idx = db.users.findIndex((u) => u.id === currentUser.id);
      db.users[idx].password = newPwd;
      saveDB(db);
      return ok("Password berhasil diubah", { updated: true }) as ApiResponse<T>;
    }

    case "getTahunAjaran": {
      return ok("Daftar tahun ajaran dimuat", db.tahunAjaran) as ApiResponse<T>;
    }

    case "saveTahunAjaran": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = payload.id ? String(payload.id) : "";
      const tahun_ajaran = String(payload.tahun_ajaran || "").trim();
      const semester = String(payload.semester || "Ganjil") as TahunAjaran["semester"];
      if (!tahun_ajaran) return fail("Tahun ajaran wajib diisi.");
      const dup = db.tahunAjaran.find(
        (t) => t.tahun_ajaran === tahun_ajaran && t.semester === semester && t.id !== id
      );
      if (dup) return fail("Kombinasi Tahun Ajaran dan Semester sudah ada.");
      if (id) {
        const idx = db.tahunAjaran.findIndex((t) => t.id === id);
        if (idx === -1) return fail("Tahun ajaran tidak ditemukan.");
        db.tahunAjaran[idx] = { ...db.tahunAjaran[idx], tahun_ajaran, semester };
        saveDB(db);
        return ok("Tahun ajaran diperbarui", db.tahunAjaran[idx]) as ApiResponse<T>;
      }
      const item: TahunAjaran = {
        id: makeId("TA"),
        tahun_ajaran,
        semester,
        is_aktif: false,
        created_at: new Date().toISOString(),
      };
      db.tahunAjaran.unshift(item);
      saveDB(db);
      return ok("Tahun ajaran ditambahkan", item) as ApiResponse<T>;
    }

    case "setTahunAjaranAktif": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = String(payload.id || "");
      if (!db.tahunAjaran.some((t) => t.id === id)) return fail("Data tidak ditemukan.");
      db.tahunAjaran = db.tahunAjaran.map((t) => ({ ...t, is_aktif: t.id === id }));
      saveDB(db);
      return ok("Periode aktif diperbarui", db.tahunAjaran) as ApiResponse<T>;
    }

    case "getMasterEkskulPelatih": {
      const ekskulList = db.ekskul
        .filter((e) => (currentUser.role === "admin" ? true : canAccessEkskul(currentUser, e)))
        .map((e) => enrichEkskul(db, e, activeTA?.id));
      const pembinaList = db.users
        .filter((u) => u.role === "pembina" && u.status === "aktif")
        .map(stripPassword);
      const pelatihList = db.users
        .filter((u) => u.role === "pelatih" && u.status === "aktif")
        .map(stripPassword);
      return ok("Master ekskul dimuat", {
        ekskulList,
        pembinaList,
        pelatihList,
      }) as ApiResponse<T>;
    }

    case "saveEkskul": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = payload.id ? String(payload.id) : "";
      const nama_ekskul = String(payload.nama_ekskul || "").trim();
      const jam_mulai = String(payload.jam_mulai || "");
      const jam_selesai = String(payload.jam_selesai || "");
      const kuota = Number(payload.kuota || 0);
      if (!nama_ekskul || !payload.pembina_id) return fail("Nama ekskul dan pembina wajib diisi.");
      if (jam_selesai <= jam_mulai) return fail("Jam selesai harus lebih akhir dari jam mulai.");
      if (kuota <= 0) return fail("Kuota harus lebih dari 0.");
      const dup = db.ekskul.find(
        (e) => e.nama_ekskul.toLowerCase() === nama_ekskul.toLowerCase() && e.id !== id
      );
      if (dup) return fail("Nama ekskul sudah terdaftar.");

      if (id) {
        const idx = db.ekskul.findIndex((e) => e.id === id);
        if (idx === -1) return fail("Ekskul tidak ditemukan.");
        db.ekskul[idx] = {
          ...db.ekskul[idx],
          nama_ekskul,
          kategori: String(payload.kategori || "Umum"),
          deskripsi: String(payload.deskripsi || ""),
          hari: (payload.hari as Ekskul["hari"]) || "Sabtu",
          jam_mulai,
          jam_selesai,
          lokasi: String(payload.lokasi || ""),
          kuota,
          pembina_id: String(payload.pembina_id),
          pelatih_id: String(payload.pelatih_id || ""),
          status: (payload.status as Ekskul["status"]) || "aktif",
        };
        saveDB(db);
        return ok("Data ekskul diperbarui", enrichEkskul(db, db.ekskul[idx])) as ApiResponse<T>;
      }
      const created: Ekskul = {
        id: makeId("EKS"),
        nama_ekskul,
        kategori: String(payload.kategori || "Umum"),
        deskripsi: String(payload.deskripsi || ""),
        hari: (payload.hari as Ekskul["hari"]) || "Sabtu",
        jam_mulai,
        jam_selesai,
        lokasi: String(payload.lokasi || ""),
        kuota,
        pembina_id: String(payload.pembina_id),
        pelatih_id: String(payload.pelatih_id || ""),
        status: (payload.status as Ekskul["status"]) || "aktif",
        created_at: new Date().toISOString(),
      };
      db.ekskul.push(created);
      saveDB(db);
      return ok("Ekskul baru ditambahkan", enrichEkskul(db, created)) as ApiResponse<T>;
    }

    case "deleteEkskul": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = String(payload.id || "");
      const idx = db.ekskul.findIndex((e) => e.id === id);
      if (idx === -1) return fail("Ekskul tidak ditemukan.");
      db.ekskul.splice(idx, 1);
      saveDB(db);
      return ok("Ekskul dihapus", { id }) as ApiResponse<T>;
    }

    case "getSiswa": {
      if (currentUser.role === "pelatih") {
        return fail("Akses ditolak: Pelatih tidak mengakses master seluruh siswa.");
      }
      const kelas = String(payload.kelas || "").trim();
      const search = String(payload.search || "").trim().toLowerCase();
      const status = String(payload.status || "").trim();
      const filtered = db.siswa.filter((s) => {
        if (kelas && s.kelas !== kelas) return false;
        if (status && s.status !== status) return false;
        if (
          search &&
          !s.nama_siswa.toLowerCase().includes(search) &&
          !s.nis.toLowerCase().includes(search)
        ) {
          return false;
        }
        return true;
      });
      return ok("Data siswa dimuat", filtered) as ApiResponse<T>;
    }

    case "saveSiswa": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = payload.id ? String(payload.id) : "";
      const nis = String(payload.nis || "").trim();
      const nama_siswa = String(payload.nama_siswa || "").trim();
      const kelas = String(payload.kelas || "").trim().toUpperCase();
      const jenis_kelamin = (payload.jenis_kelamin === "P" ? "P" : "L") as "L" | "P";
      const status = (payload.status as Siswa["status"]) || "aktif";
      if (!nis || !nama_siswa || !kelas) return fail("NIS, nama siswa, dan kelas wajib diisi.");
      const dup = db.siswa.find((s) => s.nis === nis && s.id !== id);
      if (dup) return fail("NIS sudah terdaftar pada siswa lain.");

      if (id) {
        const idx = db.siswa.findIndex((s) => s.id === id);
        if (idx === -1) return fail("Siswa tidak ditemukan.");
        db.siswa[idx] = { ...db.siswa[idx], nis, nama_siswa, kelas, jenis_kelamin, status };
        saveDB(db);
        return ok("Data siswa diperbarui", db.siswa[idx]) as ApiResponse<T>;
      }
      const created: Siswa = {
        id: makeId("SIS"),
        nis,
        nama_siswa,
        kelas,
        jenis_kelamin,
        status,
        created_at: new Date().toISOString(),
      };
      db.siswa.push(created);
      saveDB(db);
      return ok("Siswa baru ditambahkan", created) as ApiResponse<T>;
    }

    case "importSiswaBatch": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const rows = (payload.rows as Array<Record<string, string>>) || [];
      let insertedCount = 0;
      const skippedErrors: string[] = [];
      const existingNis = new Set(db.siswa.map((s) => s.nis));

      rows.forEach((r, idx) => {
        const nis = String(r.nis || "").trim();
        const nama_siswa = String(r.nama_siswa || "").trim();
        const kelas = String(r.kelas || "").trim().toUpperCase();
        const jk = String(r.jenis_kelamin || "L").trim().toUpperCase() === "P" ? "P" : "L";
        if (!nis || !nama_siswa || !kelas) {
          skippedErrors.push(`Baris ${idx + 1}: kolom wajib kosong`);
          return;
        }
        if (existingNis.has(nis)) {
          skippedErrors.push(`Baris ${idx + 1} (${nis}): NIS sudah terdaftar`);
          return;
        }
        existingNis.add(nis);
        db.siswa.push({
          id: makeId("SIS"),
          nis,
          nama_siswa,
          kelas,
          jenis_kelamin: jk,
          status: "aktif",
          created_at: new Date().toISOString(),
        });
        insertedCount++;
      });
      saveDB(db);
      return ok(`Impor selesai: ${insertedCount} siswa ditambahkan`, {
        insertedCount,
        skippedErrors,
      }) as ApiResponse<T>;
    }

    case "deleteSiswa": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = String(payload.id || "");
      const idx = db.siswa.findIndex((s) => s.id === id);
      if (idx === -1) return fail("Siswa tidak ditemukan.");
      db.siswa.splice(idx, 1);
      saveDB(db);
      return ok("Siswa dihapus", { id }) as ApiResponse<T>;
    }

    case "getAnggotaEkskul": {
      const taId = String(payload.tahun_ajaran_id || activeTA?.id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");

      const anggotaList = db.anggota
        .filter(
          (a) =>
            a.tahun_ajaran_id === taId &&
            a.ekskul_id === ekskulId &&
            a.status_keanggotaan === "aktif"
        )
        .map((a) => {
          const s = db.siswa.find((item) => item.id === a.siswa_id);
          return {
            ...a,
            nis: s?.nis || "-",
            nama_siswa: s?.nama_siswa || "-",
            kelas: s?.kelas || "-",
            jenis_kelamin: s?.jenis_kelamin || "L",
          };
        })
        .sort((a, b) => (a.nama_siswa || "").localeCompare(b.nama_siswa || ""));

      return ok("Daftar anggota dimuat", {
        anggotaList,
        kuota: ekskul.kuota,
        terisi: anggotaList.length,
      }) as ApiResponse<T>;
    }

    case "registerAnggotaEkskul": {
      if (currentUser.role === "pelatih") {
        return fail("Akses ditolak: Pendaftaran anggota hanya dilakukan oleh Admin atau Pembina.");
      }
      const taId = String(payload.tahun_ajaran_id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const siswaIds = (payload.siswa_ids as string[]) || [];
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");
      if (!siswaIds.length) return fail("Pilih minimal 1 siswa untuk didaftarkan.");

      let terisi = db.anggota.filter(
        (a) =>
          a.tahun_ajaran_id === taId &&
          a.ekskul_id === ekskulId &&
          a.status_keanggotaan === "aktif"
      ).length;

      let registeredCount = 0;
      const skipped: string[] = [];
      const today = new Date().toISOString().slice(0, 10);

      for (const sId of siswaIds) {
        const sObj = db.siswa.find((s) => s.id === sId);
        const nama = sObj?.nama_siswa || sId;
        const already = db.anggota.some(
          (a) =>
            a.tahun_ajaran_id === taId &&
            a.ekskul_id === ekskulId &&
            a.siswa_id === sId &&
            a.status_keanggotaan === "aktif"
        );
        if (already) {
          skipped.push(`${nama} (sudah terdaftar)`);
          continue;
        }
        if (terisi >= ekskul.kuota) {
          skipped.push(`${nama} (kuota penuh)`);
          continue;
        }
        db.anggota.push({
          id: makeId("ANG"),
          tahun_ajaran_id: taId,
          ekskul_id: ekskulId,
          siswa_id: sId,
          tanggal_daftar: today,
          didaftarkan_oleh: currentUser.id,
          status_keanggotaan: "aktif",
          created_at: new Date().toISOString(),
        });
        terisi++;
        registeredCount++;
      }

      if (registeredCount === 0 && skipped.length > 0) {
        return fail(`Gagal mendaftarkan: ${skipped[0]}`);
      }
      saveDB(db);
      return ok(`${registeredCount} siswa berhasil didaftarkan`, {
        registeredCount,
        skipped,
      }) as ApiResponse<T>;
    }

    case "removeAnggotaEkskul": {
      if (currentUser.role === "pelatih") {
        return fail("Akses ditolak: Penghapusan anggota hanya dilakukan oleh Admin atau Pembina.");
      }
      const id = String(payload.id || "");
      const idx = db.anggota.findIndex((a) => a.id === id);
      if (idx === -1) return fail("Data keanggotaan tidak ditemukan.");
      const ekskul = db.ekskul.find((e) => e.id === db.anggota[idx].ekskul_id);
      if (!ekskul || !canAccessEkskul(currentUser, ekskul)) {
        return fail("Akses ditolak untuk ekskul ini.");
      }
      db.anggota[idx].status_keanggotaan = "keluar";
      saveDB(db);
      return ok("Anggota dikeluarkan dari ekskul", { id }) as ApiResponse<T>;
    }

    case "getJurnalDanAbsensi": {
      const taId = String(payload.tahun_ajaran_id || activeTA?.id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");

      const jurnalList = db.jurnal
        .filter((j) => j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId)
        .sort((a, b) => b.pertemuan_ke - a.pertemuan_ke)
        .map((j) => {
          const absRows = db.absensi.filter((a) => a.jurnal_id === j.id);
          const ringkasan = { H: 0, I: 0, S: 0, A: 0 };
          absRows.forEach((r) => {
            ringkasan[r.status_kehadiran]++;
          });
          return {
            ...j,
            pelatih_nama: db.users.find((u) => u.id === j.pelatih_id)?.nama_lengkap || "-",
            ringkasan_hadir: ringkasan,
          };
        });

      const absensiByJurnal: Record<string, AbsensiPeserta[]> = {};
      jurnalList.forEach((j) => {
        absensiByJurnal[j.id] = db.absensi.filter((a) => a.jurnal_id === j.id);
      });

      return ok("Riwayat jurnal dan absensi dimuat", {
        jurnalList,
        absensiByJurnal,
      }) as ApiResponse<T>;
    }

    case "uploadDokumentasiDrive": {
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul || !canAccessEkskul(currentUser, ekskul)) {
        return fail("Akses ditolak untuk unggah dokumentasi ekskul ini.");
      }
      const mimeType = String(payload.mimeType || "image/jpeg");
      const base64Data = String(payload.base64Data || "");
      if (!base64Data) return fail("Data foto kosong.");
      const dataUrl = base64Data.startsWith("data:")
        ? base64Data
        : `data:${mimeType};base64,${base64Data}`;
      return ok("Foto dokumentasi berhasil diunggah (Simulasi Drive)", {
        foto_file_id: makeId("DRV"),
        foto_url: dataUrl,
      }) as ApiResponse<T>;
    }

    case "saveJurnalDanAbsensi": {
      const id = payload.id ? String(payload.id) : "";
      const taId = String(payload.tahun_ajaran_id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");

      const tanggal = String(payload.tanggal || "");
      const pertemuan_ke = Number(payload.pertemuan_ke || 1);
      const materi_kegiatan = String(payload.materi_kegiatan || "").trim();
      if (!tanggal || !materi_kegiatan) return fail("Tanggal dan materi kegiatan wajib diisi.");

      const absensiInput =
        (payload.absensi as Array<{
          siswa_id: string;
          status_kehadiran: AbsensiPeserta["status_kehadiran"];
          keterangan?: string;
        }>) || [];

      let jurnalObj: JurnalPertemuan;
      if (id) {
        const idx = db.jurnal.findIndex((j) => j.id === id);
        if (idx === -1) return fail("Jurnal tidak ditemukan.");
        jurnalObj = {
          ...db.jurnal[idx],
          tanggal,
          pertemuan_ke,
          materi_kegiatan,
          catatan: String(payload.catatan || ""),
          pelatih_id: String(payload.pelatih_id || ekskul.pelatih_id || ""),
          status_pelatih:
            (payload.status_pelatih as JurnalPertemuan["status_pelatih"]) || "Hadir",
          foto_file_id: String(payload.foto_file_id || db.jurnal[idx].foto_file_id || ""),
          foto_url: String(payload.foto_url || db.jurnal[idx].foto_url || ""),
        };
        db.jurnal[idx] = jurnalObj;
        db.absensi = db.absensi.filter((a) => a.jurnal_id !== id);
      } else {
        jurnalObj = {
          id: makeId("JRN"),
          tahun_ajaran_id: taId,
          ekskul_id: ekskulId,
          tanggal,
          pertemuan_ke,
          materi_kegiatan,
          catatan: String(payload.catatan || ""),
          pelatih_id: String(payload.pelatih_id || ekskul.pelatih_id || ""),
          status_pelatih:
            (payload.status_pelatih as JurnalPertemuan["status_pelatih"]) || "Hadir",
          foto_file_id: String(payload.foto_file_id || ""),
          foto_url: String(payload.foto_url || ""),
          diinput_oleh: currentUser.id,
          created_at: new Date().toISOString(),
        };
        db.jurnal.push(jurnalObj);
      }

      absensiInput.forEach((row) => {
        db.absensi.push({
          id: makeId("ABS"),
          jurnal_id: jurnalObj.id,
          tahun_ajaran_id: taId,
          ekskul_id: ekskulId,
          siswa_id: row.siswa_id,
          tanggal,
          status_kehadiran: row.status_kehadiran,
          keterangan: row.keterangan || "",
          created_at: new Date().toISOString(),
        });
      });

      saveDB(db);
      return ok("Jurnal pertemuan dan absensi berhasil disimpan", {
        jurnal: jurnalObj,
        absensiCount: absensiInput.length,
      }) as ApiResponse<T>;
    }

    case "deleteJurnalPertemuan": {
      const id = String(payload.id || "");
      const idx = db.jurnal.findIndex((j) => j.id === id);
      if (idx === -1) return fail("Jurnal pertemuan tidak ditemukan.");
      const ekskul = db.ekskul.find((e) => e.id === db.jurnal[idx].ekskul_id);
      if (!ekskul || !canAccessEkskul(currentUser, ekskul)) {
        return fail("Akses ditolak untuk menghapus jurnal ini.");
      }
      db.jurnal.splice(idx, 1);
      db.absensi = db.absensi.filter((a) => a.jurnal_id !== id);
      saveDB(db);
      return ok("Jurnal pertemuan dihapus", { id }) as ApiResponse<T>;
    }

    case "getNilaiEkskul": {
      const taId = String(payload.tahun_ajaran_id || activeTA?.id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");

      const anggota = db.anggota.filter(
        (a) =>
          a.tahun_ajaran_id === taId &&
          a.ekskul_id === ekskulId &&
          a.status_keanggotaan === "aktif"
      );
      const totalPertemuan = db.jurnal.filter(
        (j) => j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId
      ).length;

      const anggotaNilaiList: NilaiEkskulItem[] = anggota
        .map((a) => {
          const s = db.siswa.find((item) => item.id === a.siswa_id);
          const absSiswa = db.absensi.filter(
            (ab) =>
              ab.tahun_ajaran_id === taId &&
              ab.ekskul_id === ekskulId &&
              ab.siswa_id === a.siswa_id
          );
          const hadirCount = absSiswa.filter((ab) => ab.status_kehadiran === "H").length;
          const persentase =
            totalPertemuan > 0 ? Math.round((hadirCount / totalPertemuan) * 100) : 0;
          const existing = db.nilai.find(
            (n) =>
              n.tahun_ajaran_id === taId &&
              n.ekskul_id === ekskulId &&
              n.siswa_id === a.siswa_id
          );
          return {
            id: existing?.id,
            tahun_ajaran_id: taId,
            ekskul_id: ekskulId,
            siswa_id: a.siswa_id,
            nis: s?.nis || "-",
            nama_siswa: s?.nama_siswa || "-",
            kelas: s?.kelas || "-",
            hadir_count: hadirCount,
            total_pertemuan: totalPertemuan,
            persentase_hadir: persentase,
            predikat: (existing?.predikat || "") as PredikatNilai | "",
            deskripsi_rapor: existing?.deskripsi_rapor || "",
            updated_at: existing?.updated_at,
          };
        })
        .sort((a, b) => a.nama_siswa.localeCompare(b.nama_siswa));

      return ok("Data nilai ekskul dimuat", { anggotaNilaiList }) as ApiResponse<T>;
    }

    case "saveNilaiEkskulBatch": {
      if (currentUser.role === "pelatih") {
        return fail("Akses ditolak: Input nilai rapor hanya dilakukan oleh Admin atau Pembina.");
      }
      const taId = String(payload.tahun_ajaran_id || "");
      const ekskulId = String(payload.ekskul_id || "");
      const ekskul = db.ekskul.find((e) => e.id === ekskulId);
      if (!ekskul) return fail("Ekskul tidak ditemukan.");
      if (!canAccessEkskul(currentUser, ekskul)) return fail("Akses ditolak untuk ekskul ini.");

      const items =
        (payload.items as Array<{
          siswa_id: string;
          predikat: "A" | "B" | "C" | "D";
          deskripsi_rapor: string;
        }>) || [];

      let savedCount = 0;
      const now = new Date().toISOString();
      items.forEach((item) => {
        if (!item.predikat) return;
        const idx = db.nilai.findIndex(
          (n) =>
            n.tahun_ajaran_id === taId &&
            n.ekskul_id === ekskulId &&
            n.siswa_id === item.siswa_id
        );
        if (idx >= 0) {
          db.nilai[idx] = {
            ...db.nilai[idx],
            predikat: item.predikat,
            deskripsi_rapor: item.deskripsi_rapor || "",
            diinput_oleh: currentUser.id,
            updated_at: now,
          };
        } else {
          db.nilai.push({
            id: makeId("NIL"),
            tahun_ajaran_id: taId,
            ekskul_id: ekskulId,
            siswa_id: item.siswa_id,
            predikat: item.predikat,
            deskripsi_rapor: item.deskripsi_rapor || "",
            diinput_oleh: currentUser.id,
            updated_at: now,
          });
        }
        savedCount++;
      });

      saveDB(db);
      return ok(`${savedCount} nilai rapor berhasil disimpan`, { savedCount }) as ApiResponse<T>;
    }

    case "getLaporanRekap": {
      const taId = String(payload.tahun_ajaran_id || activeTA?.id || "");
      const taObj = db.tahunAjaran.find((t) => t.id === taId);
      const tipe = String(payload.tipe || "absensi_peserta");
      const ekskulId = String(payload.ekskul_id || "");
      const kelas = String(payload.kelas || "");

      if (currentUser.role === "pelatih" && (tipe === "nilai_ekskul" || tipe === "nilai_kelas")) {
        return fail("Akses ditolak: Pelatih hanya dapat mencetak rekap absensi peserta & pelatih.");
      }
      if (tipe === "nilai_kelas" && currentUser.role !== "admin") {
        return fail("Akses ditolak: Rekap nilai lintas ekskul per kelas hanya untuk Admin.");
      }

      const taLabel = taObj ? `${taObj.tahun_ajaran} (${taObj.semester})` : "-";

      if (tipe === "absensi_peserta") {
        const ekskul = db.ekskul.find((e) => e.id === ekskulId);
        if (!ekskul || !canAccessEkskul(currentUser, ekskul)) {
          return fail("Ekskul tidak ditemukan atau Anda tidak berwenang.");
        }
        const anggota = db.anggota.filter(
          (a) =>
            a.tahun_ajaran_id === taId &&
            a.ekskul_id === ekskulId &&
            a.status_keanggotaan === "aktif"
        );
        const totalPertemuan = db.jurnal.filter(
          (j) => j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId
        ).length;

        const rows = anggota.map((a, index) => {
          const s = db.siswa.find((item) => item.id === a.siswa_id);
          const abs = db.absensi.filter(
            (ab) =>
              ab.tahun_ajaran_id === taId &&
              ab.ekskul_id === ekskulId &&
              ab.siswa_id === a.siswa_id
          );
          const H = abs.filter((x) => x.status_kehadiran === "H").length;
          const I = abs.filter((x) => x.status_kehadiran === "I").length;
          const S = abs.filter((x) => x.status_kehadiran === "S").length;
          const A = abs.filter((x) => x.status_kehadiran === "A").length;
          const pct = totalPertemuan > 0 ? `${Math.round((H / totalPertemuan) * 100)}%` : "0%";
          return {
            No: index + 1,
            NIS: s?.nis || "-",
            "Nama Siswa": s?.nama_siswa || "-",
            Kelas: s?.kelas || "-",
            Hadir: H,
            Izin: I,
            Sakit: S,
            Alpha: A,
            "Persentase Hadir": pct,
          };
        });

        const result: LaporanResult = {
          judul: `REKAPITULASI ABSENSI PESERTA EKSKUL ${ekskul.nama_ekskul.toUpperCase()}`,
          subjudul: `Tahun Ajaran ${taLabel}`,
          headers: ["No", "NIS", "Nama Siswa", "Kelas", "Hadir", "Izin", "Sakit", "Alpha", "Persentase Hadir"],
          rows,
          summary: [
            { label: "Total Anggota", value: rows.length },
            { label: "Total Pertemuan", value: totalPertemuan },
          ],
        };
        return ok("Laporan dimuat", result) as ApiResponse<T>;
      }

      if (tipe === "absensi_pelatih") {
        const allowedEkskul = db.ekskul.filter((e) =>
          ekskulId ? e.id === ekskulId && canAccessEkskul(currentUser, e) : canAccessEkskul(currentUser, e)
        );
        const allowedIds = new Set(allowedEkskul.map((e) => e.id));
        const jurnals = db.jurnal
          .filter((j) => j.tahun_ajaran_id === taId && allowedIds.has(j.ekskul_id))
          .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

        const rows = jurnals.map((j, index) => {
          const eks = db.ekskul.find((e) => e.id === j.ekskul_id);
          const plt = db.users.find((u) => u.id === j.pelatih_id);
          return {
            No: index + 1,
            Tanggal: j.tanggal,
            "Pertemuan Ke": j.pertemuan_ke,
            Ekskul: eks?.nama_ekskul || "-",
            "Nama Pelatih": plt?.nama_lengkap || "-",
            "Status Kehadiran": j.status_pelatih,
            "Materi Kegiatan": j.materi_kegiatan,
          };
        });
        const hadirCount = jurnals.filter((j) => j.status_pelatih === "Hadir").length;
        const result: LaporanResult = {
          judul: "REKAPITULASI KEHADIRAN PELATIH & JURNAL KEGIATAN",
          subjudul: `Tahun Ajaran ${taLabel}`,
          headers: ["No", "Tanggal", "Pertemuan Ke", "Ekskul", "Nama Pelatih", "Status Kehadiran", "Materi Kegiatan"],
          rows,
          summary: [
            { label: "Total Pertemuan", value: jurnals.length },
            { label: "Pelatih Hadir", value: hadirCount },
          ],
        };
        return ok("Laporan dimuat", result) as ApiResponse<T>;
      }

      if (tipe === "nilai_ekskul") {
        const ekskul = db.ekskul.find((e) => e.id === ekskulId);
        if (!ekskul || !canAccessEkskul(currentUser, ekskul)) {
          return fail("Ekskul tidak ditemukan atau Anda tidak berwenang.");
        }
        const anggota = db.anggota.filter(
          (a) =>
            a.tahun_ajaran_id === taId &&
            a.ekskul_id === ekskulId &&
            a.status_keanggotaan === "aktif"
        );
        const rows = anggota.map((a, index) => {
          const s = db.siswa.find((item) => item.id === a.siswa_id);
          const n = db.nilai.find(
            (x) =>
              x.tahun_ajaran_id === taId &&
              x.ekskul_id === ekskulId &&
              x.siswa_id === a.siswa_id
          );
          return {
            No: index + 1,
            NIS: s?.nis || "-",
            "Nama Siswa": s?.nama_siswa || "-",
            Kelas: s?.kelas || "-",
            Predikat: n?.predikat || "-",
            "Deskripsi Rapor": n?.deskripsi_rapor || "Belum dinilai",
          };
        });
        const result: LaporanResult = {
          judul: `REKAP NILAI RAPOR EKSKUL ${ekskul.nama_ekskul.toUpperCase()}`,
          subjudul: `Tahun Ajaran ${taLabel}`,
          headers: ["No", "NIS", "Nama Siswa", "Kelas", "Predikat", "Deskripsi Rapor"],
          rows,
          summary: [
            { label: "Total Anggota", value: rows.length },
            { label: "Sudah Dinilai", value: rows.filter((r) => r.Predikat !== "-").length },
          ],
        };
        return ok("Laporan dimuat", result) as ApiResponse<T>;
      }

      // nilai_kelas (Admin only)
      const siswaKelas = db.siswa.filter((s) =>
        kelas ? s.kelas === kelas && s.status === "aktif" : s.status === "aktif"
      );
      const rows: Array<Record<string, string | number>> = [];
      let no = 1;
      siswaKelas.forEach((s) => {
        const keikutsertaan = db.anggota.filter(
          (a) =>
            a.tahun_ajaran_id === taId &&
            a.siswa_id === s.id &&
            a.status_keanggotaan === "aktif"
        );
        keikutsertaan.forEach((ang) => {
          const eks = db.ekskul.find((e) => e.id === ang.ekskul_id);
          const n = db.nilai.find(
            (x) =>
              x.tahun_ajaran_id === taId &&
              x.ekskul_id === ang.ekskul_id &&
              x.siswa_id === s.id
          );
          rows.push({
            No: no++,
            NIS: s.nis,
            "Nama Siswa": s.nama_siswa,
            Kelas: s.kelas,
            Ekskul: eks?.nama_ekskul || "-",
            Predikat: n?.predikat || "-",
            "Deskripsi Rapor": n?.deskripsi_rapor || "Belum dinilai",
          });
        });
      });

      const result: LaporanResult = {
        judul: `REKAP NILAI EKSKUL RAPOR ${kelas ? `KELAS ${kelas}` : "SEMUA KELAS"}`,
        subjudul: `Tahun Ajaran ${taLabel}`,
        headers: ["No", "NIS", "Nama Siswa", "Kelas", "Ekskul", "Predikat", "Deskripsi Rapor"],
        rows,
        summary: [{ label: "Total Catatan Nilai", value: rows.length }],
      };
      return ok("Laporan dimuat", result) as ApiResponse<T>;
    }

    case "getPengumuman": {
      const list =
        currentUser.role === "admin"
          ? db.pengumuman.slice().sort((a, b) => b.created_at.localeCompare(a.created_at))
          : filterPengumumanForRole(db.pengumuman, currentUser.role);
      return ok("Daftar pengumuman dimuat", list) as ApiResponse<T>;
    }

    case "savePengumuman": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = payload.id ? String(payload.id) : "";
      const judul = String(payload.judul || "").trim();
      const isi = String(payload.isi || "").trim();
      if (!judul || !isi) return fail("Judul dan isi pengumuman wajib diisi.");

      if (id) {
        const idx = db.pengumuman.findIndex((p) => p.id === id);
        if (idx === -1) return fail("Pengumuman tidak ditemukan.");
        db.pengumuman[idx] = {
          ...db.pengumuman[idx],
          judul,
          isi,
          kategori: (payload.kategori as Pengumuman["kategori"]) || "Umum",
          target_role: (payload.target_role as Pengumuman["target_role"]) || "semua",
          is_aktif: Boolean(payload.is_aktif),
        };
        saveDB(db);
        return ok("Pengumuman diperbarui", db.pengumuman[idx]) as ApiResponse<T>;
      }
      const created: Pengumuman = {
        id: makeId("PNG"),
        judul,
        isi,
        kategori: (payload.kategori as Pengumuman["kategori"]) || "Umum",
        target_role: (payload.target_role as Pengumuman["target_role"]) || "semua",
        is_aktif: payload.is_aktif !== undefined ? Boolean(payload.is_aktif) : true,
        dibuat_oleh: currentUser.id,
        dibuat_oleh_nama: currentUser.nama_lengkap,
        created_at: new Date().toISOString(),
      };
      db.pengumuman.unshift(created);
      saveDB(db);
      return ok("Pengumuman dipublikasikan", created) as ApiResponse<T>;
    }

    case "deletePengumuman": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const id = String(payload.id || "");
      const idx = db.pengumuman.findIndex((p) => p.id === id);
      if (idx === -1) return fail("Pengumuman tidak ditemukan.");
      db.pengumuman.splice(idx, 1);
      saveDB(db);
      return ok("Pengumuman dihapus", { id }) as ApiResponse<T>;
    }

    case "getPengaturan": {
      return ok("Pengaturan sekolah dimuat", {
        pengaturan: db.pengaturan,
        tahunAjaranAktif: activeTA,
        tahunAjaranList: db.tahunAjaran,
      }) as ApiResponse<T>;
    }

    case "uploadAssetDrive": {
      if (currentUser.role !== "admin") {
        return fail("Akses ditolak: Hanya Admin yang dapat mengunggah aset sekolah.");
      }
      const mimeType = String(payload.mimeType || "image/jpeg");
      const base64Data = String(payload.base64Data || "");
      if (!base64Data) return fail("Data gambar kosong.");
      const dataUrl = base64Data.startsWith("data:")
        ? base64Data
        : `data:${mimeType};base64,${base64Data}`;
      return ok("Aset berhasil diunggah (Simulasi Drive)", {
        file_id: makeId("AST"),
        url: dataUrl,
      }) as ApiResponse<T>;
    }

    case "savePengaturan": {
      if (currentUser.role !== "admin") return fail("Akses ditolak.");
      const nama_sekolah = String(payload.nama_sekolah || "").trim();
      if (!nama_sekolah) return fail("Nama sekolah wajib diisi.");

      db.pengaturan = {
        ...db.pengaturan,
        nama_sekolah,
        npsn: String(payload.npsn ?? db.pengaturan.npsn),
        alamat_sekolah: String(payload.alamat_sekolah ?? db.pengaturan.alamat_sekolah),
        dinas: String(payload.dinas ?? db.pengaturan.dinas),
        kepala_sekolah: String(payload.kepala_sekolah ?? db.pengaturan.kepala_sekolah),
        nip_kepala_sekolah: String(
          payload.nip_kepala_sekolah ?? db.pengaturan.nip_kepala_sekolah
        ),
        logo_file_id: String(payload.logo_file_id ?? db.pengaturan.logo_file_id),
        logo_url: String(payload.logo_url ?? db.pengaturan.logo_url),
        kop_surat_file_id: String(
          payload.kop_surat_file_id ?? db.pengaturan.kop_surat_file_id
        ),
        kop_surat_url: String(payload.kop_surat_url ?? db.pengaturan.kop_surat_url),
        updated_at: new Date().toISOString(),
      };

      // Sinkronkan Tahun Ajaran & Semester aktif jika dikirim
      const tahunAjaranStr = String(payload.tahun_ajaran || "").trim();
      const semesterStr = String(payload.semester || "").trim() as TahunAjaran["semester"];
      if (tahunAjaranStr && (semesterStr === "Ganjil" || semesterStr === "Genap")) {
        let target = db.tahunAjaran.find(
          (t) => t.tahun_ajaran === tahunAjaranStr && t.semester === semesterStr
        );
        if (!target) {
          target = {
            id: makeId("TA"),
            tahun_ajaran: tahunAjaranStr,
            semester: semesterStr,
            is_aktif: true,
            created_at: new Date().toISOString(),
          };
          db.tahunAjaran.unshift(target);
        }
        db.tahunAjaran = db.tahunAjaran.map((t) => ({
          ...t,
          is_aktif: t.id === target!.id,
        }));
      }

      saveDB(db);
      const nextActive = db.tahunAjaran.find((t) => t.is_aktif) || null;
      return ok("Pengaturan sekolah & periode aktif berhasil disimpan", {
        pengaturan: db.pengaturan,
        tahunAjaranAktif: nextActive,
        tahunAjaranList: db.tahunAjaran,
      }) as ApiResponse<T>;
    }

    default:
      return fail(`Action tidak dikenal: ${action}`);
  }
}
