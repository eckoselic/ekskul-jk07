export type UserRole = "admin" | "pembina" | "pelatih";
export type UserStatus = "aktif" | "nonaktif";
export type SemesterType = "Ganjil" | "Genap";
export type HariType = "Senin" | "Selasa" | "Rabu" | "Kamis" | "Jumat" | "Sabtu";
export type StatusKehadiranPeserta = "H" | "I" | "S" | "A";
export type StatusKehadiranPelatih = "Hadir" | "Izin" | "Sakit" | "Tidak Hadir";
export type PredikatNilai = "A" | "B" | "C" | "D";
export type KategoriPengumuman = "Umum" | "Jadwal" | "Lomba" | "Penting";
export type TargetRolePengumuman = "semua" | "pembina" | "pelatih" | "internal";

export interface User {
  id: string;
  username: string;
  nama_lengkap: string;
  nip?: string;
  no_hp?: string;
  spesialisasi?: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface SessionUser {
  id: string;
  username: string;
  nama_lengkap: string;
  role: UserRole;
}

export interface TahunAjaran {
  id: string;
  tahun_ajaran: string;
  semester: SemesterType;
  is_aktif: boolean;
  created_at: string;
}

export interface Ekskul {
  id: string;
  nama_ekskul: string;
  kategori: string;
  deskripsi?: string;
  hari: HariType;
  jam_mulai: string;
  jam_selesai: string;
  lokasi: string;
  kuota: number;
  pembina_id: string;
  pelatih_id?: string;
  status: UserStatus;
  created_at: string;
  // Field turunan opsional untuk tampilan UI
  pembina_nama?: string;
  pelatih_nama?: string;
  terisi?: number;
}

export interface Siswa {
  id: string;
  nis: string;
  nama_siswa: string;
  kelas: string;
  jenis_kelamin: "L" | "P";
  status: "aktif" | "lulus" | "nonaktif";
  created_at: string;
}

export interface AnggotaEkskul {
  id: string;
  tahun_ajaran_id: string;
  ekskul_id: string;
  siswa_id: string;
  tanggal_daftar: string;
  didaftarkan_oleh: string;
  status_keanggotaan: "aktif" | "keluar";
  created_at: string;
  // Field join untuk UI
  nis?: string;
  nama_siswa?: string;
  kelas?: string;
  jenis_kelamin?: "L" | "P";
}

export interface JurnalPertemuan {
  id: string;
  tahun_ajaran_id: string;
  ekskul_id: string;
  tanggal: string;
  pertemuan_ke: number;
  materi_kegiatan: string;
  catatan?: string;
  pelatih_id?: string;
  pelatih_nama?: string;
  status_pelatih: StatusKehadiranPelatih;
  foto_file_id?: string;
  foto_url?: string;
  diinput_oleh: string;
  created_at: string;
  ringkasan_hadir?: { H: number; I: number; S: number; A: number };
}

export interface AbsensiPeserta {
  id: string;
  jurnal_id: string;
  tahun_ajaran_id: string;
  ekskul_id: string;
  siswa_id: string;
  tanggal: string;
  status_kehadiran: StatusKehadiranPeserta;
  keterangan?: string;
  created_at: string;
}

export interface NilaiEkskulItem {
  id?: string;
  tahun_ajaran_id: string;
  ekskul_id: string;
  siswa_id: string;
  nis: string;
  nama_siswa: string;
  kelas: string;
  hadir_count: number;
  total_pertemuan: number;
  persentase_hadir: number;
  predikat: PredikatNilai | "";
  deskripsi_rapor: string;
  updated_at?: string;
}

export interface Pengumuman {
  id: string;
  judul: string;
  isi: string;
  kategori: KategoriPengumuman;
  target_role: TargetRolePengumuman;
  is_aktif: boolean;
  dibuat_oleh: string;
  dibuat_oleh_nama?: string;
  created_at: string;
}

export interface SchoolSettings {
  id: string;
  nama_sekolah: string;
  npsn: string;
  alamat_sekolah: string;
  dinas: string;
  kepala_sekolah: string;
  nip_kepala_sekolah: string;
  logo_file_id: string;
  logo_url: string;
  kop_surat_file_id: string;
  kop_surat_url: string;
  updated_at: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
}

export interface DashboardData {
  tahunAjaranAktif: TahunAjaran | null;
  stats: {
    totalEkskul: number;
    totalSiswa: number;
    totalAnggotaAktif: number;
    totalPertemuanSemester: number;
    persentaseKehadiranPelatih: number;
    nilaiTersimpan: number;
  };
  ekskulSaya: Ekskul[];
  pengumumanAktif: Pengumuman[];
  pertemuanTerbaru: Array<JurnalPertemuan & { nama_ekskul: string }>;
}

export interface LaporanResult {
  judul: string;
  subjudul: string;
  headers: string[];
  rows: Array<Record<string, string | number>>;
  summary: Array<{ label: string; value: string | number }>;
}
