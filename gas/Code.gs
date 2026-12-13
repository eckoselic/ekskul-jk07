/**
 * SI-EKSKUL JK07 — Backend Google Apps Script
 * Sistem Manajemen Ekstrakurikuler SDN Jatinegara Kaum 07
 *
 * Cara Setup:
 * 1. Buat Google Spreadsheet baru -> Extensions > Apps Script.
 * 2. Tempel seluruh isi file ini ke Code.gs dan simpan.
 * 3. Jalankan fungsi setupDatabase() sekali dan berikan izin akses Sheets & Drive.
 * 4. Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * 5. Salin URL /exec ke NEXT_PUBLIC_GAS_URL di .env.local / Vercel.
 */

var SHEET_SCHEMAS = {
  Users: [
    "id",
    "username",
    "password",
    "nama_lengkap",
    "nip",
    "no_hp",
    "spesialisasi",
    "role",
    "status",
    "created_at",
  ],
  Tahun_Ajaran: ["id", "tahun_ajaran", "semester", "is_aktif", "created_at"],
  Ekskul: [
    "id",
    "nama_ekskul",
    "kategori",
    "deskripsi",
    "hari",
    "jam_mulai",
    "jam_selesai",
    "lokasi",
    "kuota",
    "pembina_id",
    "pelatih_id",
    "status",
    "created_at",
  ],
  Siswa: [
    "id",
    "nis",
    "nama_siswa",
    "kelas",
    "jenis_kelamin",
    "status",
    "created_at",
  ],
  Anggota_Ekskul: [
    "id",
    "tahun_ajaran_id",
    "ekskul_id",
    "siswa_id",
    "tanggal_daftar",
    "didaftarkan_oleh",
    "status_keanggotaan",
    "created_at",
  ],
  Jurnal_Pertemuan: [
    "id",
    "tahun_ajaran_id",
    "ekskul_id",
    "tanggal",
    "pertemuan_ke",
    "materi_kegiatan",
    "catatan",
    "pelatih_id",
    "status_pelatih",
    "foto_file_id",
    "foto_url",
    "diinput_oleh",
    "created_at",
  ],
  Absensi_Peserta: [
    "id",
    "jurnal_id",
    "tahun_ajaran_id",
    "ekskul_id",
    "siswa_id",
    "tanggal",
    "status_kehadiran",
    "keterangan",
    "created_at",
  ],
  Nilai_Ekskul: [
    "id",
    "tahun_ajaran_id",
    "ekskul_id",
    "siswa_id",
    "predikat",
    "deskripsi_rapor",
    "diinput_oleh",
    "updated_at",
  ],
  Pengumuman: [
    "id",
    "judul",
    "isi",
    "kategori",
    "target_role",
    "is_aktif",
    "dibuat_oleh",
    "created_at",
  ],
  Pengaturan: [
    "id",
    "nama_sekolah",
    "npsn",
    "alamat_sekolah",
    "dinas",
    "kepala_sekolah",
    "nip_kepala_sekolah",
    "logo_file_id",
    "logo_url",
    "kop_surat_file_id",
    "kop_surat_url",
    "updated_at",
  ],
};

function getSpreadsheet_() {
  var id = SpreadsheetApp.getActiveSpreadsheet().getId();
  return SpreadsheetApp.openById(id);
}

/**
 * Jalankan fungsi ini SEKALI saat inisialisasi awal database.
 */
function setupDatabase() {
  var ss = getSpreadsheet_();
  var props = PropertiesService.getScriptProperties();

  if (!props.getProperty("TOKEN_SECRET")) {
    props.setProperty("TOKEN_SECRET", Utilities.getUuid() + "-" + Date.now());
  }

  if (!props.getProperty("DRIVE_FOLDER_ID")) {
    var folderName = "Dokumentasi Ekskul SDN JK 07";
    var folders = DriveApp.getFoldersByName(folderName);
    var folder = folders.hasNext()
      ? folders.next()
      : DriveApp.createFolder(folderName);
    props.setProperty("DRIVE_FOLDER_ID", folder.getId());
  }

  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    var headers = SHEET_SCHEMAS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
    // Format kolom teks tertentu agar angka nol di depan tidak hilang
    sheet.getRange(1, 1, Math.max(2, sheet.getMaxRows()), headers.length).setNumberFormat("@");
  });

  // Hapus sheet default "Sheet1" jika ada dan kosong
  var defaultSheet = ss.getSheetByName("Sheet1");
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  // Buat akun admin otomatis (admin / admin2026) jika Users kosong
  var users = readSheet_("Users");
  var hasAdmin = users.some(function (u) {
    return String(u.username).toLowerCase() === "admin";
  });
  if (!hasAdmin) {
    appendRow_("Users", {
      id: "U001",
      username: "admin",
      password: hashPassword_("admin2026"),
      nama_lengkap: "Administrator Ekskul SDN JK 07",
      nip: "",
      no_hp: "",
      spesialisasi: "",
      role: "admin",
      status: "aktif",
      created_at: new Date().toISOString(),
    });
  }

  // Seed 1 Tahun Ajaran awal jika kosong
  var taList = readSheet_("Tahun_Ajaran");
  if (taList.length === 0) {
    appendRow_("Tahun_Ajaran", {
      id: "TA001",
      tahun_ajaran: "2026/2027",
      semester: "Ganjil",
      is_aktif: true,
      created_at: new Date().toISOString(),
    });
  }

  // Seed pengaturan sekolah default jika kosong
  var setList = readSheet_("Pengaturan");
  if (setList.length === 0) {
    appendRow_("Pengaturan", defaultPengaturan_());
  }

  return "Setup database SI-EKSKUL JK07 selesai. Akun default: admin / admin2026";
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || "getPublicPortalData";
    if (action === "getPublicPortalData") {
      return jsonResponse_(true, "Data portal publik dimuat", getPublicPortalData_());
    }
    return jsonResponse_(false, "Action GET tidak didukung", null);
  } catch (err) {
    return jsonResponse_(false, "Server error: " + err.message, null);
  }
}

function doOptions() {
  return jsonResponse_(true, "OK", null);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_(false, "Request body kosong.", null);
    }

    var body = JSON.parse(e.postData.contents);
    var action = String(body.action || "");
    var payload = body.payload || {};
    var token = body.token || "";

    if (action === "getPublicPortalData") {
      return jsonResponse_(true, "Data portal publik dimuat", getPublicPortalData_());
    }

    if (action === "login") {
      return handleLogin_(payload);
    }

    var currentUser = verifyToken_(token);
    if (!currentUser) {
      return jsonResponse_(
        false,
        "Sesi berakhir atau tidak berwenang. Silakan login kembali.",
        null
      );
    }

    switch (action) {
      case "getDashboardData":
        return jsonResponse_(true, "Dashboard dimuat", getDashboardData_(currentUser, payload));
      case "getUsers":
        return handleGetUsers_(currentUser, payload);
      case "saveUser":
        return withLock_(function () {
          return handleSaveUser_(currentUser, payload);
        });
      case "deleteUser":
        return withLock_(function () {
          return handleDeleteUser_(currentUser, payload);
        });
      case "changePassword":
        return withLock_(function () {
          return handleChangePassword_(currentUser, payload);
        });
      case "getTahunAjaran":
        return jsonResponse_(true, "Tahun ajaran dimuat", readSheet_("Tahun_Ajaran"));
      case "saveTahunAjaran":
        return withLock_(function () {
          return handleSaveTahunAjaran_(currentUser, payload);
        });
      case "setTahunAjaranAktif":
        return withLock_(function () {
          return handleSetTahunAjaranAktif_(currentUser, payload);
        });
      case "getMasterEkskulPelatih":
        return jsonResponse_(true, "Master ekskul dimuat", getMasterEkskulPelatih_(currentUser));
      case "saveEkskul":
        return withLock_(function () {
          return handleSaveEkskul_(currentUser, payload);
        });
      case "deleteEkskul":
        return withLock_(function () {
          return handleDeleteEkskul_(currentUser, payload);
        });
      case "getSiswa":
        return handleGetSiswa_(currentUser, payload);
      case "saveSiswa":
        return withLock_(function () {
          return handleSaveSiswa_(currentUser, payload);
        });
      case "importSiswaBatch":
        return withLock_(function () {
          return handleImportSiswaBatch_(currentUser, payload);
        });
      case "deleteSiswa":
        return withLock_(function () {
          return handleDeleteSiswa_(currentUser, payload);
        });
      case "getAnggotaEkskul":
        return handleGetAnggotaEkskul_(currentUser, payload);
      case "registerAnggotaEkskul":
        return withLock_(function () {
          return handleRegisterAnggotaEkskul_(currentUser, payload);
        });
      case "removeAnggotaEkskul":
        return withLock_(function () {
          return handleRemoveAnggotaEkskul_(currentUser, payload);
        });
      case "getJurnalDanAbsensi":
        return handleGetJurnalDanAbsensi_(currentUser, payload);
      case "uploadDokumentasiDrive":
        return handleUploadDokumentasiDrive_(currentUser, payload);
      case "saveJurnalDanAbsensi":
        return withLock_(function () {
          return handleSaveJurnalDanAbsensi_(currentUser, payload);
        });
      case "deleteJurnalPertemuan":
        return withLock_(function () {
          return handleDeleteJurnalPertemuan_(currentUser, payload);
        });
      case "getNilaiEkskul":
        return handleGetNilaiEkskul_(currentUser, payload);
      case "saveNilaiEkskulBatch":
        return withLock_(function () {
          return handleSaveNilaiEkskulBatch_(currentUser, payload);
        });
      case "getLaporanRekap":
        return handleGetLaporanRekap_(currentUser, payload);
      case "getPengumuman":
        return handleGetPengumuman_(currentUser);
      case "savePengumuman":
        return withLock_(function () {
          return handleSavePengumuman_(currentUser, payload);
        });
      case "deletePengumuman":
        return withLock_(function () {
          return handleDeletePengumuman_(currentUser, payload);
        });
      case "getPengaturan":
        return jsonResponse_(true, "Pengaturan sekolah dimuat", getPengaturanPayload_());
      case "uploadAssetDrive":
        return handleUploadAssetDrive_(currentUser, payload);
      case "savePengaturan":
        return withLock_(function () {
          return handleSavePengaturan_(currentUser, payload);
        });
      default:
        return jsonResponse_(false, "Action tidak dikenal: " + action, null);
    }
  } catch (err) {
    return jsonResponse_(false, "Terjadi kesalahan pada server: " + err.message, null);
  }
}

/* ==================== HELPER UTILITAS ==================== */

function jsonResponse_(success, message, data) {
  return ContentService.createTextOutput(
    JSON.stringify({ success: success, message: message, data: data })
  ).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function makeId_(prefix) {
  return (
    prefix +
    Utilities.getUuid()
      .replace(/-/g, "")
      .substring(0, 8)
      .toUpperCase()
  );
}

function hashPassword_(plain) {
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(plain || ""),
    Utilities.Charset.UTF_8
  );
  return digest
    .map(function (b) {
      var v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? "0" + v : v;
    })
    .join("");
}

function signToken_(userId, role) {
  var secret = PropertiesService.getScriptProperties().getProperty("TOKEN_SECRET") || "jk07";
  var payloadObj = {
    userId: userId,
    role: role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  var encoded = Utilities.base64EncodeWebSafe(JSON.stringify(payloadObj));
  var sigBytes = Utilities.computeHmacSha256Signature(encoded, secret);
  var sig = Utilities.base64EncodeWebSafe(sigBytes);
  return encoded + "." + sig;
}

function verifyToken_(token) {
  if (!token || String(token).indexOf(".") === -1) return null;
  var parts = String(token).split(".");
  if (parts.length !== 2) return null;
  var secret = PropertiesService.getScriptProperties().getProperty("TOKEN_SECRET") || "jk07";
  var expectedSig = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(parts[0], secret)
  );
  if (parts[1] !== expectedSig) return null;
  var decoded = JSON.parse(
    Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()
  );
  if (!decoded || !decoded.userId || Date.now() > Number(decoded.exp || 0)) return null;

  var users = readSheet_("Users");
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].id === decoded.userId && users[i].status === "aktif") {
      found = users[i];
      break;
    }
  }
  return found;
}

function readSheet_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var headers = SHEET_SCHEMAS[sheetName];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  var tz = Session.getScriptTimeZone();

  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (col, idx) {
      var val = row[idx];
      if (val instanceof Date) {
        if (col === "jam_mulai" || col === "jam_selesai") {
          val = Utilities.formatDate(val, tz, "HH:mm");
        } else if (col === "tanggal" || col === "tanggal_daftar") {
          val = Utilities.formatDate(val, tz, "yyyy-MM-dd");
        } else {
          val = val.toISOString();
        }
      } else if (col === "is_aktif") {
        val = val === true || String(val).toLowerCase() === "true";
      } else if (col === "kuota" || col === "pertemuan_ke") {
        val = Number(val || 0);
      } else {
        val = val === null || val === undefined ? "" : String(val);
      }
      obj[col] = val;
    });
    return obj;
  });
}

function appendRow_(sheetName, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var row = headers.map(function (col) {
    var v = obj[col];
    return v === undefined || v === null ? "" : v;
  });
  sheet.appendRow(row);
}

function updateRowById_(sheetName, id, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  if (sheet.getLastRow() < 2) return false;
  var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      var row = headers.map(function (col) {
        var v = obj[col];
        return v === undefined || v === null ? "" : v;
      });
      sheet.getRange(i + 2, 1, 1, headers.length).setValues([row]);
      return true;
    }
  }
  return false;
}

function deleteRowById_(sheetName, id) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (sheet.getLastRow() < 2) return false;
  var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function stripPassword_(u) {
  return {
    id: u.id,
    username: u.username,
    nama_lengkap: u.nama_lengkap,
    nip: u.nip || "",
    no_hp: u.no_hp || "",
    spesialisasi: u.spesialisasi || "",
    role: u.role,
    status: u.status,
    created_at: u.created_at,
  };
}

function canAccessEkskul_(user, ekskul) {
  if (!user || !ekskul) return false;
  if (user.role === "admin") return true;
  if (user.role === "pembina") return ekskul.pembina_id === user.id;
  if (user.role === "pelatih") return ekskul.pelatih_id === user.id;
  return false;
}

function getActiveTahunAjaran_() {
  var list = readSheet_("Tahun_Ajaran");
  for (var i = 0; i < list.length; i++) {
    if (list[i].is_aktif) return list[i];
  }
  return list[0] || null;
}

function enrichEkskulList_(ekskulList, users, anggota, taId) {
  var userMap = {};
  users.forEach(function (u) {
    userMap[u.id] = u;
  });
  return ekskulList.map(function (e) {
    var terisi = anggota.filter(function (a) {
      return (
        a.ekskul_id === e.id &&
        a.tahun_ajaran_id === taId &&
        a.status_keanggotaan === "aktif"
      );
    }).length;
    return {
      id: e.id,
      nama_ekskul: e.nama_ekskul,
      kategori: e.kategori,
      deskripsi: e.deskripsi,
      hari: e.hari,
      jam_mulai: e.jam_mulai,
      jam_selesai: e.jam_selesai,
      lokasi: e.lokasi,
      kuota: e.kuota,
      pembina_id: e.pembina_id,
      pelatih_id: e.pelatih_id,
      status: e.status,
      created_at: e.created_at,
      pembina_nama: userMap[e.pembina_id] ? userMap[e.pembina_id].nama_lengkap : "-",
      pelatih_nama: userMap[e.pelatih_id] ? userMap[e.pelatih_id].nama_lengkap : "-",
      terisi: terisi,
    };
  });
}

function filterPengumuman_(list, role) {
  return list
    .filter(function (p) {
      if (!p.is_aktif) return false;
      if (!role) return p.target_role === "semua";
      if (role === "admin") return true;
      if (role === "pembina") {
        return p.target_role === "semua" || p.target_role === "pembina" || p.target_role === "internal";
      }
      if (role === "pelatih") {
        return p.target_role === "semua" || p.target_role === "pelatih" || p.target_role === "internal";
      }
      return false;
    })
    .sort(function (a, b) {
      return String(b.created_at).localeCompare(String(a.created_at));
    });
}

/* ==================== IMPLEMENTASI ACTION API ==================== */

function getPublicPortalData_() {
  var ta = getActiveTahunAjaran_();
  var taId = ta ? ta.id : "";
  var users = readSheet_("Users");
  var anggota = readSheet_("Anggota_Ekskul");
  var ekskuls = readSheet_("Ekskul").filter(function (e) {
    return e.status === "aktif";
  });
  var pengumuman = filterPengumuman_(readSheet_("Pengumuman"), null);
  return {
    tahunAjaranAktif: ta,
    ekskulList: enrichEkskulList_(ekskuls, users, anggota, taId),
    pengumumanList: pengumuman,
    pengaturan: getOrInitPengaturan_(),
  };
}

function handleLogin_(payload) {
  var username = String(payload.username || "").trim().toLowerCase();
  var passwordHash = hashPassword_(payload.password || "");
  var users = readSheet_("Users");
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (
      String(users[i].username).toLowerCase() === username &&
      users[i].password === passwordHash &&
      users[i].status === "aktif"
    ) {
      found = users[i];
      break;
    }
  }
  if (!found) {
    return jsonResponse_(
      false,
      "Username atau password salah, atau akun tidak aktif.",
      null
    );
  }
  var token = signToken_(found.id, found.role);
  return jsonResponse_(true, "Login berhasil", {
    token: token,
    user: {
      id: found.id,
      username: found.username,
      nama_lengkap: found.nama_lengkap,
      role: found.role,
    },
  });
}

function getDashboardData_(user, payload) {
  var taList = readSheet_("Tahun_Ajaran");
  var taAktif = getActiveTahunAjaran_();
  var taId = payload.tahun_ajaran_id || (taAktif ? taAktif.id : "");
  var taObj = taAktif;
  for (var i = 0; i < taList.length; i++) {
    if (taList[i].id === taId) taObj = taList[i];
  }

  var users = readSheet_("Users");
  var anggota = readSheet_("Anggota_Ekskul");
  var ekskuls = readSheet_("Ekskul").filter(function (e) {
    return canAccessEkskul_(user, e);
  });
  var enrichedEkskul = enrichEkskulList_(ekskuls, users, anggota, taId);

  var allowedIds = {};
  enrichedEkskul.forEach(function (e) {
    allowedIds[e.id] = e;
  });

  var anggotaAktifCount = anggota.filter(function (a) {
    return (
      a.tahun_ajaran_id === taId &&
      a.status_keanggotaan === "aktif" &&
      Boolean(allowedIds[a.ekskul_id])
    );
  }).length;

  var jurnals = readSheet_("Jurnal_Pertemuan").filter(function (j) {
    return j.tahun_ajaran_id === taId && Boolean(allowedIds[j.ekskul_id]);
  });
  var hadirPelatih = jurnals.filter(function (j) {
    return j.status_pelatih === "Hadir";
  }).length;
  var pctPelatih = jurnals.length > 0 ? Math.round((hadirPelatih / jurnals.length) * 100) : 0;

  var nilaiCount = readSheet_("Nilai_Ekskul").filter(function (n) {
    return n.tahun_ajaran_id === taId && Boolean(allowedIds[n.ekskul_id]);
  }).length;

  var siswaAktifCount = readSheet_("Siswa").filter(function (s) {
    return s.status === "aktif";
  }).length;

  var userMap = {};
  users.forEach(function (u) {
    userMap[u.id] = u;
  });

  var terbaru = jurnals
    .slice()
    .sort(function (a, b) {
      return String(b.tanggal).localeCompare(String(a.tanggal));
    })
    .slice(0, 5)
    .map(function (j) {
      j.nama_ekskul = allowedIds[j.ekskul_id] ? allowedIds[j.ekskul_id].nama_ekskul : "-";
      j.pelatih_nama = userMap[j.pelatih_id] ? userMap[j.pelatih_id].nama_lengkap : "-";
      return j;
    });

  return {
    tahunAjaranAktif: taObj,
    stats: {
      totalEkskul: enrichedEkskul.length,
      totalSiswa: siswaAktifCount,
      totalAnggotaAktif: anggotaAktifCount,
      totalPertemuanSemester: jurnals.length,
      persentaseKehadiranPelatih: pctPelatih,
      nilaiTersimpan: nilaiCount,
    },
    ekskulSaya: enrichedEkskul,
    pengumumanAktif: filterPengumuman_(readSheet_("Pengumuman"), user.role),
    pertemuanTerbaru: terbaru,
  };
}

function handleGetUsers_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var roleFilter = payload.role ? String(payload.role) : "";
  var list = readSheet_("Users")
    .filter(function (u) {
      return !roleFilter || u.role === roleFilter;
    })
    .map(stripPassword_);
  return jsonResponse_(true, "Daftar pengguna dimuat", list);
}

function handleSaveUser_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = payload.id ? String(payload.id) : "";
  var username = String(payload.username || "").trim().toLowerCase();
  var nama = String(payload.nama_lengkap || "").trim();
  var role = String(payload.role || "pembina");
  var status = String(payload.status || "aktif");

  if (!username || !nama) {
    return jsonResponse_(false, "Username dan nama lengkap wajib diisi.", null);
  }

  var users = readSheet_("Users");
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].username).toLowerCase() === username && users[i].id !== id) {
      return jsonResponse_(false, "Username sudah digunakan.", null);
    }
  }

  if (id) {
    var existing = users.filter(function (u) {
      return u.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Pengguna tidak ditemukan.", null);
    var updated = {
      id: id,
      username: username,
      password: payload.password ? hashPassword_(payload.password) : existing.password,
      nama_lengkap: nama,
      nip: String(payload.nip || ""),
      no_hp: String(payload.no_hp || ""),
      spesialisasi: String(payload.spesialisasi || ""),
      role: role,
      status: status,
      created_at: existing.created_at,
    };
    updateRowById_("Users", id, updated);
    return jsonResponse_(true, "Data pengguna diperbarui", stripPassword_(updated));
  } else {
    var rawPwd = String(payload.password || "");
    if (rawPwd.length < 6) {
      return jsonResponse_(false, "Password minimal 6 karakter.", null);
    }
    var created = {
      id: makeId_("U"),
      username: username,
      password: hashPassword_(rawPwd),
      nama_lengkap: nama,
      nip: String(payload.nip || ""),
      no_hp: String(payload.no_hp || ""),
      spesialisasi: String(payload.spesialisasi || ""),
      role: role,
      status: status,
      created_at: new Date().toISOString(),
    };
    appendRow_("Users", created);
    return jsonResponse_(true, "Pengguna baru ditambahkan", stripPassword_(created));
  }
}

function handleDeleteUser_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = String(payload.id || "");
  if (id === user.id) {
    return jsonResponse_(false, "Tidak dapat menghapus akun yang sedang login.", null);
  }
  var ok = deleteRowById_("Users", id);
  return ok
    ? jsonResponse_(true, "Pengguna dihapus", { id: id })
    : jsonResponse_(false, "Pengguna tidak ditemukan.", null);
}

function handleChangePassword_(user, payload) {
  var oldHash = hashPassword_(payload.old_password || "");
  var newPwd = String(payload.new_password || "");
  if (user.password !== oldHash) {
    return jsonResponse_(false, "Password lama tidak sesuai.", null);
  }
  if (newPwd.length < 6) {
    return jsonResponse_(false, "Password baru minimal 6 karakter.", null);
  }
  user.password = hashPassword_(newPwd);
  updateRowById_("Users", user.id, user);
  return jsonResponse_(true, "Password berhasil diubah", { updated: true });
}

function handleSaveTahunAjaran_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = payload.id ? String(payload.id) : "";
  var ta = String(payload.tahun_ajaran || "").trim();
  var sem = String(payload.semester || "Ganjil");
  if (!ta) return jsonResponse_(false, "Tahun ajaran wajib diisi.", null);

  var list = readSheet_("Tahun_Ajaran");
  for (var i = 0; i < list.length; i++) {
    if (list[i].tahun_ajaran === ta && list[i].semester === sem && list[i].id !== id) {
      return jsonResponse_(false, "Tahun ajaran dan semester sudah terdaftar.", null);
    }
  }
  if (id) {
    var existing = list.filter(function (t) {
      return t.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Data tidak ditemukan.", null);
    existing.tahun_ajaran = ta;
    existing.semester = sem;
    updateRowById_("Tahun_Ajaran", id, existing);
    return jsonResponse_(true, "Tahun ajaran diperbarui", existing);
  }
  var created = {
    id: makeId_("TA"),
    tahun_ajaran: ta,
    semester: sem,
    is_aktif: false,
    created_at: new Date().toISOString(),
  };
  appendRow_("Tahun_Ajaran", created);
  return jsonResponse_(true, "Tahun ajaran ditambahkan", created);
}

function handleSetTahunAjaranAktif_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = String(payload.id || "");
  var list = readSheet_("Tahun_Ajaran");
  var found = list.some(function (t) {
    return t.id === id;
  });
  if (!found) return jsonResponse_(false, "Data tidak ditemukan.", null);

  list.forEach(function (t) {
    t.is_aktif = t.id === id;
    updateRowById_("Tahun_Ajaran", t.id, t);
  });
  return jsonResponse_(true, "Periode aktif diperbarui", readSheet_("Tahun_Ajaran"));
}

function getMasterEkskulPelatih_(user) {
  var ta = getActiveTahunAjaran_();
  var taId = ta ? ta.id : "";
  var users = readSheet_("Users");
  var anggota = readSheet_("Anggota_Ekskul");
  var ekskuls = readSheet_("Ekskul").filter(function (e) {
    return canAccessEkskul_(user, e);
  });

  var pembinaList = users
    .filter(function (u) {
      return u.role === "pembina" && u.status === "aktif";
    })
    .map(stripPassword_);
  var pelatihList = users
    .filter(function (u) {
      return u.role === "pelatih" && u.status === "aktif";
    })
    .map(stripPassword_);

  return {
    ekskulList: enrichEkskulList_(ekskuls, users, anggota, taId),
    pembinaList: pembinaList,
    pelatihList: pelatihList,
  };
}

function handleSaveEkskul_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = payload.id ? String(payload.id) : "";
  var nama = String(payload.nama_ekskul || "").trim();
  var jamMulai = String(payload.jam_mulai || "");
  var jamSelesai = String(payload.jam_selesai || "");
  var kuota = Number(payload.kuota || 0);

  if (!nama || !payload.pembina_id) {
    return jsonResponse_(false, "Nama ekskul dan pembina wajib diisi.", null);
  }
  if (jamSelesai <= jamMulai) {
    return jsonResponse_(false, "Jam selesai harus lebih akhir dari jam mulai.", null);
  }
  if (kuota <= 0) return jsonResponse_(false, "Kuota harus lebih dari 0.", null);

  var list = readSheet_("Ekskul");
  for (var i = 0; i < list.length; i++) {
    if (
      String(list[i].nama_ekskul).toLowerCase() === nama.toLowerCase() &&
      list[i].id !== id
    ) {
      return jsonResponse_(false, "Nama ekskul sudah terdaftar.", null);
    }
  }

  var obj = {
    id: id || makeId_("EKS"),
    nama_ekskul: nama,
    kategori: String(payload.kategori || "Umum"),
    deskripsi: String(payload.deskripsi || ""),
    hari: String(payload.hari || "Sabtu"),
    jam_mulai: jamMulai,
    jam_selesai: jamSelesai,
    lokasi: String(payload.lokasi || ""),
    kuota: kuota,
    pembina_id: String(payload.pembina_id),
    pelatih_id: String(payload.pelatih_id || ""),
    status: String(payload.status || "aktif"),
    created_at: new Date().toISOString(),
  };

  if (id) {
    var existing = list.filter(function (e) {
      return e.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
    obj.created_at = existing.created_at;
    updateRowById_("Ekskul", id, obj);
    return jsonResponse_(true, "Data ekskul diperbarui", obj);
  }
  appendRow_("Ekskul", obj);
  return jsonResponse_(true, "Ekskul baru ditambahkan", obj);
}

function handleDeleteEkskul_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = String(payload.id || "");
  var ok = deleteRowById_("Ekskul", id);
  return ok
    ? jsonResponse_(true, "Ekskul dihapus", { id: id })
    : jsonResponse_(false, "Ekskul tidak ditemukan.", null);
}

function handleGetSiswa_(user, payload) {
  if (user.role === "pelatih") {
    return jsonResponse_(false, "Akses ditolak untuk Pelatih.", null);
  }
  var kelas = String(payload.kelas || "").trim();
  var search = String(payload.search || "").trim().toLowerCase();
  var status = String(payload.status || "").trim();

  var list = readSheet_("Siswa").filter(function (s) {
    if (kelas && s.kelas !== kelas) return false;
    if (status && s.status !== status) return false;
    if (
      search &&
      s.nama_siswa.toLowerCase().indexOf(search) === -1 &&
      s.nis.toLowerCase().indexOf(search) === -1
    ) {
      return false;
    }
    return true;
  });
  return jsonResponse_(true, "Data siswa dimuat", list);
}

function handleSaveSiswa_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = payload.id ? String(payload.id) : "";
  var nis = String(payload.nis || "").trim();
  var nama = String(payload.nama_siswa || "").trim();
  var kelas = String(payload.kelas || "").trim().toUpperCase();
  var jk = String(payload.jenis_kelamin || "L") === "P" ? "P" : "L";
  var status = String(payload.status || "aktif");

  if (!nis || !nama || !kelas) {
    return jsonResponse_(false, "NIS, nama siswa, dan kelas wajib diisi.", null);
  }
  var list = readSheet_("Siswa");
  for (var i = 0; i < list.length; i++) {
    if (list[i].nis === nis && list[i].id !== id) {
      return jsonResponse_(false, "NIS sudah terdaftar.", null);
    }
  }
  var obj = {
    id: id || makeId_("SIS"),
    nis: nis,
    nama_siswa: nama,
    kelas: kelas,
    jenis_kelamin: jk,
    status: status,
    created_at: new Date().toISOString(),
  };
  if (id) {
    var existing = list.filter(function (s) {
      return s.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Siswa tidak ditemukan.", null);
    obj.created_at = existing.created_at;
    updateRowById_("Siswa", id, obj);
    return jsonResponse_(true, "Data siswa diperbarui", obj);
  }
  appendRow_("Siswa", obj);
  return jsonResponse_(true, "Siswa baru ditambahkan", obj);
}

function handleImportSiswaBatch_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var rows = payload.rows || [];
  var existing = readSheet_("Siswa");
  var nisMap = {};
  existing.forEach(function (s) {
    nisMap[s.nis] = true;
  });

  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName("Siswa");
  var toInsert = [];
  var skippedErrors = [];
  var now = new Date().toISOString();

  rows.forEach(function (r, idx) {
    var nis = String(r.nis || "").trim();
    var nama = String(r.nama_siswa || "").trim();
    var kelas = String(r.kelas || "").trim().toUpperCase();
    var jk = String(r.jenis_kelamin || "L").trim().toUpperCase() === "P" ? "P" : "L";
    if (!nis || !nama || !kelas) {
      skippedErrors.push("Baris " + (idx + 1) + ": kolom wajib kosong");
      return;
    }
    if (nisMap[nis]) {
      skippedErrors.push("Baris " + (idx + 1) + " (" + nis + "): NIS duplikat");
      return;
    }
    nisMap[nis] = true;
    toInsert.push([makeId_("SIS"), nis, nama, kelas, jk, "aktif", now]);
  });

  if (toInsert.length > 0) {
    sheet
      .getRange(sheet.getLastRow() + 1, 1, toInsert.length, SHEET_SCHEMAS.Siswa.length)
      .setValues(toInsert);
  }
  return jsonResponse_(true, "Impor selesai: " + toInsert.length + " siswa ditambahkan", {
    insertedCount: toInsert.length,
    skippedErrors: skippedErrors,
  });
}

function handleDeleteSiswa_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = String(payload.id || "");
  var ok = deleteRowById_("Siswa", id);
  return ok
    ? jsonResponse_(true, "Siswa dihapus", { id: id })
    : jsonResponse_(false, "Siswa tidak ditemukan.", null);
}

function handleGetAnggotaEkskul_(user, payload) {
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var siswaMap = {};
  readSheet_("Siswa").forEach(function (s) {
    siswaMap[s.id] = s;
  });

  var anggotaList = readSheet_("Anggota_Ekskul")
    .filter(function (a) {
      return (
        a.tahun_ajaran_id === taId &&
        a.ekskul_id === ekskulId &&
        a.status_keanggotaan === "aktif"
      );
    })
    .map(function (a) {
      var s = siswaMap[a.siswa_id] || {};
      a.nis = s.nis || "-";
      a.nama_siswa = s.nama_siswa || "-";
      a.kelas = s.kelas || "-";
      a.jenis_kelamin = s.jenis_kelamin || "L";
      return a;
    })
    .sort(function (a, b) {
      return String(a.nama_siswa).localeCompare(String(b.nama_siswa));
    });

  return jsonResponse_(true, "Daftar anggota dimuat", {
    anggotaList: anggotaList,
    kuota: ekskul.kuota,
    terisi: anggotaList.length,
  });
}

function handleRegisterAnggotaEkskul_(user, payload) {
  if (user.role === "pelatih") {
    return jsonResponse_(
      false,
      "Akses ditolak: Pendaftaran anggota hanya dilakukan oleh Admin atau Pembina.",
      null
    );
  }
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var siswaIds = payload.siswa_ids || [];

  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var existing = readSheet_("Anggota_Ekskul").filter(function (a) {
    return (
      a.tahun_ajaran_id === taId &&
      a.ekskul_id === ekskulId &&
      a.status_keanggotaan === "aktif"
    );
  });
  var existingSet = {};
  existing.forEach(function (a) {
    existingSet[a.siswa_id] = true;
  });

  var terisi = existing.length;
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  var now = new Date().toISOString();
  var toInsert = [];
  var skipped = [];

  siswaIds.forEach(function (sId) {
    if (existingSet[sId]) {
      skipped.push(sId + " (sudah terdaftar)");
      return;
    }
    if (terisi >= ekskul.kuota) {
      skipped.push(sId + " (kuota penuh)");
      return;
    }
    existingSet[sId] = true;
    terisi++;
    toInsert.push([
      makeId_("ANG"),
      taId,
      ekskulId,
      sId,
      today,
      user.id,
      "aktif",
      now,
    ]);
  });

  if (toInsert.length === 0) {
    return jsonResponse_(false, "Gagal mendaftarkan: kuota penuh atau siswa sudah terdaftar.", null);
  }

  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName("Anggota_Ekskul");
  sheet
    .getRange(
      sheet.getLastRow() + 1,
      1,
      toInsert.length,
      SHEET_SCHEMAS.Anggota_Ekskul.length
    )
    .setValues(toInsert);

  return jsonResponse_(true, toInsert.length + " siswa berhasil didaftarkan", {
    registeredCount: toInsert.length,
    skipped: skipped,
  });
}

function handleRemoveAnggotaEkskul_(user, payload) {
  if (user.role === "pelatih") {
    return jsonResponse_(false, "Akses ditolak.", null);
  }
  var id = String(payload.id || "");
  var target = readSheet_("Anggota_Ekskul").filter(function (a) {
    return a.id === id;
  })[0];
  if (!target) return jsonResponse_(false, "Data keanggotaan tidak ditemukan.", null);

  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === target.ekskul_id;
  })[0];
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  target.status_keanggotaan = "keluar";
  updateRowById_("Anggota_Ekskul", id, target);
  return jsonResponse_(true, "Anggota dikeluarkan dari ekskul", { id: id });
}

function handleGetJurnalDanAbsensi_(user, payload) {
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var userMap = {};
  readSheet_("Users").forEach(function (u) {
    userMap[u.id] = u;
  });

  var allAbsensi = readSheet_("Absensi_Peserta").filter(function (a) {
    return a.tahun_ajaran_id === taId && a.ekskul_id === ekskulId;
  });

  var absensiByJurnal = {};
  allAbsensi.forEach(function (a) {
    if (!absensiByJurnal[a.jurnal_id]) absensiByJurnal[a.jurnal_id] = [];
    absensiByJurnal[a.jurnal_id].push(a);
  });

  var jurnalList = readSheet_("Jurnal_Pertemuan")
    .filter(function (j) {
      return j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId;
    })
    .sort(function (a, b) {
      return Number(b.pertemuan_ke) - Number(a.pertemuan_ke);
    })
    .map(function (j) {
      var rows = absensiByJurnal[j.id] || [];
      var ringkasan = { H: 0, I: 0, S: 0, A: 0 };
      rows.forEach(function (r) {
        if (ringkasan[r.status_kehadiran] !== undefined) {
          ringkasan[r.status_kehadiran]++;
        }
      });
      j.pelatih_nama = userMap[j.pelatih_id] ? userMap[j.pelatih_id].nama_lengkap : "-";
      j.ringkasan_hadir = ringkasan;
      return j;
    });

  return jsonResponse_(true, "Jurnal dan absensi dimuat", {
    jurnalList: jurnalList,
    absensiByJurnal: absensiByJurnal,
  });
}

function handleUploadDokumentasiDrive_(user, payload) {
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul || !canAccessEkskul_(user, ekskul)) {
    return jsonResponse_(false, "Akses ditolak untuk unggah foto ekskul ini.", null);
  }

  var mimeType = String(payload.mimeType || "image/jpeg");
  if (["image/jpeg", "image/png", "image/webp"].indexOf(mimeType) === -1) {
    return jsonResponse_(false, "Format file tidak didukung.", null);
  }
  var base64Data = String(payload.base64Data || "");
  if (!base64Data) return jsonResponse_(false, "Data foto kosong.", null);

  var bytes = Utilities.base64Decode(base64Data);
  if (bytes.length > 2 * 1024 * 1024) {
    return jsonResponse_(false, "Ukuran foto melebihi batas maksimal 2 MB.", null);
  }

  var folderId = PropertiesService.getScriptProperties().getProperty("DRIVE_FOLDER_ID");
  var folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  var fileName =
    (ekskul.nama_ekskul || ekskulId) +
    "_" +
    String(payload.tanggal || "dok") +
    "_" +
    String(payload.fileName || "foto.jpg");
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = file.getId();
  var fotoUrl = "https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1000";

  return jsonResponse_(true, "Foto berhasil diunggah ke Google Drive", {
    foto_file_id: fileId,
    foto_url: fotoUrl,
  });
}

function handleSaveJurnalDanAbsensi_(user, payload) {
  var id = payload.id ? String(payload.id) : "";
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var tanggal = String(payload.tanggal || "");
  var pertemuanKe = Number(payload.pertemuan_ke || 1);
  var materi = String(payload.materi_kegiatan || "").trim();
  if (!tanggal || !materi) {
    return jsonResponse_(false, "Tanggal dan materi kegiatan wajib diisi.", null);
  }

  var jurnalObj = {
    id: id || makeId_("JRN"),
    tahun_ajaran_id: taId,
    ekskul_id: ekskulId,
    tanggal: tanggal,
    pertemuan_ke: pertemuanKe,
    materi_kegiatan: materi,
    catatan: String(payload.catatan || ""),
    pelatih_id: String(payload.pelatih_id || ekskul.pelatih_id || ""),
    status_pelatih: String(payload.status_pelatih || "Hadir"),
    foto_file_id: String(payload.foto_file_id || ""),
    foto_url: String(payload.foto_url || ""),
    diinput_oleh: user.id,
    created_at: new Date().toISOString(),
  };

  if (id) {
    var existing = readSheet_("Jurnal_Pertemuan").filter(function (j) {
      return j.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Jurnal tidak ditemukan.", null);
    jurnalObj.created_at = existing.created_at;
    updateRowById_("Jurnal_Pertemuan", id, jurnalObj);

    // Hapus absensi lama milik jurnal ini sebelum menulis ulang batch
    deleteAbsensiByJurnal_(id);
  } else {
    appendRow_("Jurnal_Pertemuan", jurnalObj);
  }

  var absensiInput = payload.absensi || [];
  if (absensiInput.length > 0) {
    var now = new Date().toISOString();
    var rows = absensiInput.map(function (r) {
      return [
        makeId_("ABS"),
        jurnalObj.id,
        taId,
        ekskulId,
        String(r.siswa_id),
        tanggal,
        String(r.status_kehadiran || "H"),
        String(r.keterangan || ""),
        now,
      ];
    });
    var ss = getSpreadsheet_();
    var absSheet = ss.getSheetByName("Absensi_Peserta");
    absSheet
      .getRange(
        absSheet.getLastRow() + 1,
        1,
        rows.length,
        SHEET_SCHEMAS.Absensi_Peserta.length
      )
      .setValues(rows);
  }

  return jsonResponse_(true, "Jurnal pertemuan dan absensi berhasil disimpan", {
    jurnal: jurnalObj,
    absensiCount: absensiInput.length,
  });
}

function deleteAbsensiByJurnal_(jurnalId) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName("Absensi_Peserta");
  if (!sheet || sheet.getLastRow() < 2) return;
  var data = sheet.getDataRange().getValues();
  for (var r = data.length - 1; r >= 1; r--) {
    if (String(data[r][1]) === String(jurnalId)) {
      sheet.deleteRow(r + 1);
    }
  }
}

function handleDeleteJurnalPertemuan_(user, payload) {
  var id = String(payload.id || "");
  var target = readSheet_("Jurnal_Pertemuan").filter(function (j) {
    return j.id === id;
  })[0];
  if (!target) return jsonResponse_(false, "Jurnal tidak ditemukan.", null);

  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === target.ekskul_id;
  })[0];
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  deleteAbsensiByJurnal_(id);
  deleteRowById_("Jurnal_Pertemuan", id);
  return jsonResponse_(true, "Jurnal pertemuan dihapus", { id: id });
}

function handleGetNilaiEkskul_(user, payload) {
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var siswaMap = {};
  readSheet_("Siswa").forEach(function (s) {
    siswaMap[s.id] = s;
  });
  var anggota = readSheet_("Anggota_Ekskul").filter(function (a) {
    return (
      a.tahun_ajaran_id === taId &&
      a.ekskul_id === ekskulId &&
      a.status_keanggotaan === "aktif"
    );
  });
  var totalPertemuan = readSheet_("Jurnal_Pertemuan").filter(function (j) {
    return j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId;
  }).length;
  var absensi = readSheet_("Absensi_Peserta").filter(function (a) {
    return a.tahun_ajaran_id === taId && a.ekskul_id === ekskulId;
  });
  var nilaiList = readSheet_("Nilai_Ekskul").filter(function (n) {
    return n.tahun_ajaran_id === taId && n.ekskul_id === ekskulId;
  });

  var result = anggota
    .map(function (a) {
      var s = siswaMap[a.siswa_id] || {};
      var hadirCount = absensi.filter(function (ab) {
        return ab.siswa_id === a.siswa_id && ab.status_kehadiran === "H";
      }).length;
      var pct = totalPertemuan > 0 ? Math.round((hadirCount / totalPertemuan) * 100) : 0;
      var existing = nilaiList.filter(function (n) {
        return n.siswa_id === a.siswa_id;
      })[0];
      return {
        id: existing ? existing.id : "",
        tahun_ajaran_id: taId,
        ekskul_id: ekskulId,
        siswa_id: a.siswa_id,
        nis: s.nis || "-",
        nama_siswa: s.nama_siswa || "-",
        kelas: s.kelas || "-",
        hadir_count: hadirCount,
        total_pertemuan: totalPertemuan,
        persentase_hadir: pct,
        predikat: existing ? existing.predikat : "",
        deskripsi_rapor: existing ? existing.deskripsi_rapor : "",
        updated_at: existing ? existing.updated_at : "",
      };
    })
    .sort(function (a, b) {
      return String(a.nama_siswa).localeCompare(String(b.nama_siswa));
    });

  return jsonResponse_(true, "Data nilai dimuat", { anggotaNilaiList: result });
}

function handleSaveNilaiEkskulBatch_(user, payload) {
  if (user.role === "pelatih") {
    return jsonResponse_(
      false,
      "Akses ditolak: Input nilai rapor hanya dilakukan oleh Admin atau Pembina.",
      null
    );
  }
  var taId = String(payload.tahun_ajaran_id || "");
  var ekskulId = String(payload.ekskul_id || "");
  var ekskul = readSheet_("Ekskul").filter(function (e) {
    return e.id === ekskulId;
  })[0];
  if (!ekskul) return jsonResponse_(false, "Ekskul tidak ditemukan.", null);
  if (!canAccessEkskul_(user, ekskul)) return jsonResponse_(false, "Akses ditolak.", null);

  var items = payload.items || [];
  var existingList = readSheet_("Nilai_Ekskul").filter(function (n) {
    return n.tahun_ajaran_id === taId && n.ekskul_id === ekskulId;
  });
  var existingBySiswa = {};
  existingList.forEach(function (n) {
    existingBySiswa[n.siswa_id] = n;
  });

  var now = new Date().toISOString();
  var savedCount = 0;

  items.forEach(function (item) {
    if (!item.predikat) return;
    var existing = existingBySiswa[item.siswa_id];
    if (existing) {
      existing.predikat = String(item.predikat);
      existing.deskripsi_rapor = String(item.deskripsi_rapor || "");
      existing.diinput_oleh = user.id;
      existing.updated_at = now;
      updateRowById_("Nilai_Ekskul", existing.id, existing);
    } else {
      appendRow_("Nilai_Ekskul", {
        id: makeId_("NIL"),
        tahun_ajaran_id: taId,
        ekskul_id: ekskulId,
        siswa_id: String(item.siswa_id),
        predikat: String(item.predikat),
        deskripsi_rapor: String(item.deskripsi_rapor || ""),
        diinput_oleh: user.id,
        updated_at: now,
      });
    }
    savedCount++;
  });

  return jsonResponse_(true, savedCount + " nilai rapor berhasil disimpan", {
    savedCount: savedCount,
  });
}

function handleGetLaporanRekap_(user, payload) {
  var taId = String(payload.tahun_ajaran_id || "");
  var tipe = String(payload.tipe || "absensi_peserta");
  var ekskulId = String(payload.ekskul_id || "");
  var kelas = String(payload.kelas || "");

  if (user.role === "pelatih" && (tipe === "nilai_ekskul" || tipe === "nilai_kelas")) {
    return jsonResponse_(
      false,
      "Akses ditolak: Pelatih hanya dapat mencetak rekap absensi.",
      null
    );
  }
  if (tipe === "nilai_kelas" && user.role !== "admin") {
    return jsonResponse_(false, "Akses ditolak.", null);
  }

  var taObj = readSheet_("Tahun_Ajaran").filter(function (t) {
    return t.id === taId;
  })[0];
  var taLabel = taObj ? taObj.tahun_ajaran + " (" + taObj.semester + ")" : "-";

  var ekskulList = readSheet_("Ekskul");
  var ekskulMap = {};
  ekskulList.forEach(function (e) {
    ekskulMap[e.id] = e;
  });
  var siswaMap = {};
  var siswaList = readSheet_("Siswa");
  siswaList.forEach(function (s) {
    siswaMap[s.id] = s;
  });

  if (tipe === "absensi_peserta") {
    var eks = ekskulMap[ekskulId];
    if (!eks || !canAccessEkskul_(user, eks)) {
      return jsonResponse_(false, "Ekskul tidak ditemukan atau akses ditolak.", null);
    }
    var anggota = readSheet_("Anggota_Ekskul").filter(function (a) {
      return (
        a.tahun_ajaran_id === taId &&
        a.ekskul_id === ekskulId &&
        a.status_keanggotaan === "aktif"
      );
    });
    var totalPert = readSheet_("Jurnal_Pertemuan").filter(function (j) {
      return j.tahun_ajaran_id === taId && j.ekskul_id === ekskulId;
    }).length;
    var absList = readSheet_("Absensi_Peserta").filter(function (a) {
      return a.tahun_ajaran_id === taId && a.ekskul_id === ekskulId;
    });

    var rows = anggota.map(function (a, idx) {
      var s = siswaMap[a.siswa_id] || {};
      var abs = absList.filter(function (x) {
        return x.siswa_id === a.siswa_id;
      });
      var H = abs.filter(function (x) { return x.status_kehadiran === "H"; }).length;
      var I = abs.filter(function (x) { return x.status_kehadiran === "I"; }).length;
      var S = abs.filter(function (x) { return x.status_kehadiran === "S"; }).length;
      var A = abs.filter(function (x) { return x.status_kehadiran === "A"; }).length;
      var pct = totalPert > 0 ? Math.round((H / totalPert) * 100) + "%" : "0%";
      return {
        No: idx + 1,
        NIS: s.nis || "-",
        "Nama Siswa": s.nama_siswa || "-",
        Kelas: s.kelas || "-",
        Hadir: H,
        Izin: I,
        Sakit: S,
        Alpha: A,
        "Persentase Hadir": pct,
      };
    });

    return jsonResponse_(true, "Laporan dimuat", {
      judul: "REKAPITULASI ABSENSI PESERTA EKSKUL " + eks.nama_ekskul.toUpperCase(),
      subjudul: "Tahun Ajaran " + taLabel,
      headers: ["No", "NIS", "Nama Siswa", "Kelas", "Hadir", "Izin", "Sakit", "Alpha", "Persentase Hadir"],
      rows: rows,
      summary: [
        { label: "Total Anggota", value: rows.length },
        { label: "Total Pertemuan", value: totalPert },
      ],
    });
  }

  if (tipe === "absensi_pelatih") {
    var userMap = {};
    readSheet_("Users").forEach(function (u) {
      userMap[u.id] = u;
    });
    var allowedIds = {};
    ekskulList.forEach(function (e) {
      if ((!ekskulId || e.id === ekskulId) && canAccessEkskul_(user, e)) {
        allowedIds[e.id] = e;
      }
    });
    var jurnals = readSheet_("Jurnal_Pertemuan")
      .filter(function (j) {
        return j.tahun_ajaran_id === taId && Boolean(allowedIds[j.ekskul_id]);
      })
      .sort(function (a, b) {
        return String(a.tanggal).localeCompare(String(b.tanggal));
      });

    var rowsPelatih = jurnals.map(function (j, idx) {
      return {
        No: idx + 1,
        Tanggal: j.tanggal,
        "Pertemuan Ke": j.pertemuan_ke,
        Ekskul: allowedIds[j.ekskul_id] ? allowedIds[j.ekskul_id].nama_ekskul : "-",
        "Nama Pelatih": userMap[j.pelatih_id] ? userMap[j.pelatih_id].nama_lengkap : "-",
        "Status Kehadiran": j.status_pelatih,
        "Materi Kegiatan": j.materi_kegiatan,
      };
    });
    var hadirPelatih = jurnals.filter(function (j) {
      return j.status_pelatih === "Hadir";
    }).length;

    return jsonResponse_(true, "Laporan dimuat", {
      judul: "REKAPITULASI KEHADIRAN PELATIH & JURNAL KEGIATAN",
      subjudul: "Tahun Ajaran " + taLabel,
      headers: ["No", "Tanggal", "Pertemuan Ke", "Ekskul", "Nama Pelatih", "Status Kehadiran", "Materi Kegiatan"],
      rows: rowsPelatih,
      summary: [
        { label: "Total Pertemuan", value: jurnals.length },
        { label: "Pelatih Hadir", value: hadirPelatih },
      ],
    });
  }

  if (tipe === "nilai_ekskul") {
    var eksN = ekskulMap[ekskulId];
    if (!eksN || !canAccessEkskul_(user, eksN)) {
      return jsonResponse_(false, "Ekskul tidak ditemukan atau akses ditolak.", null);
    }
    var angN = readSheet_("Anggota_Ekskul").filter(function (a) {
      return (
        a.tahun_ajaran_id === taId &&
        a.ekskul_id === ekskulId &&
        a.status_keanggotaan === "aktif"
      );
    });
    var nilList = readSheet_("Nilai_Ekskul").filter(function (n) {
      return n.tahun_ajaran_id === taId && n.ekskul_id === ekskulId;
    });
    var rowsN = angN.map(function (a, idx) {
      var s = siswaMap[a.siswa_id] || {};
      var n = nilList.filter(function (x) {
        return x.siswa_id === a.siswa_id;
      })[0];
      return {
        No: idx + 1,
        NIS: s.nis || "-",
        "Nama Siswa": s.nama_siswa || "-",
        Kelas: s.kelas || "-",
        Predikat: n ? n.predikat : "-",
        "Deskripsi Rapor": n ? n.deskripsi_rapor : "Belum dinilai",
      };
    });

    return jsonResponse_(true, "Laporan dimuat", {
      judul: "REKAP NILAI RAPOR EKSKUL " + eksN.nama_ekskul.toUpperCase(),
      subjudul: "Tahun Ajaran " + taLabel,
      headers: ["No", "NIS", "Nama Siswa", "Kelas", "Predikat", "Deskripsi Rapor"],
      rows: rowsN,
      summary: [
        { label: "Total Anggota", value: rowsN.length },
        {
          label: "Sudah Dinilai",
          value: rowsN.filter(function (r) {
            return r.Predikat !== "-";
          }).length,
        },
      ],
    });
  }

  // nilai_kelas (Admin)
  var siswaKelas = siswaList.filter(function (s) {
    return s.status === "aktif" && (!kelas || s.kelas === kelas);
  });
  var allAnggota = readSheet_("Anggota_Ekskul").filter(function (a) {
    return a.tahun_ajaran_id === taId && a.status_keanggotaan === "aktif";
  });
  var allNilai = readSheet_("Nilai_Ekskul").filter(function (n) {
    return n.tahun_ajaran_id === taId;
  });

  var rowsKelas = [];
  var no = 1;
  siswaKelas.forEach(function (s) {
    allAnggota
      .filter(function (a) {
        return a.siswa_id === s.id;
      })
      .forEach(function (ang) {
        var n = allNilai.filter(function (x) {
          return x.ekskul_id === ang.ekskul_id && x.siswa_id === s.id;
        })[0];
        rowsKelas.push({
          No: no++,
          NIS: s.nis,
          "Nama Siswa": s.nama_siswa,
          Kelas: s.kelas,
          Ekskul: ekskulMap[ang.ekskul_id] ? ekskulMap[ang.ekskul_id].nama_ekskul : "-",
          Predikat: n ? n.predikat : "-",
          "Deskripsi Rapor": n ? n.deskripsi_rapor : "Belum dinilai",
        });
      });
  });

  return jsonResponse_(true, "Laporan dimuat", {
    judul: "REKAP NILAI EKSKUL RAPOR " + (kelas ? "KELAS " + kelas : "SEMUA KELAS"),
    subjudul: "Tahun Ajaran " + taLabel,
    headers: ["No", "NIS", "Nama Siswa", "Kelas", "Ekskul", "Predikat", "Deskripsi Rapor"],
    rows: rowsKelas,
    summary: [{ label: "Total Catatan Nilai", value: rowsKelas.length }],
  });
}

function handleGetPengumuman_(user) {
  var list = readSheet_("Pengumuman");
  var result =
    user.role === "admin"
      ? list.sort(function (a, b) {
          return String(b.created_at).localeCompare(String(a.created_at));
        })
      : filterPengumuman_(list, user.role);
  return jsonResponse_(true, "Pengumuman dimuat", result);
}

function handleSavePengumuman_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = payload.id ? String(payload.id) : "";
  var judul = String(payload.judul || "").trim();
  var isi = String(payload.isi || "").trim();
  if (!judul || !isi) return jsonResponse_(false, "Judul dan isi wajib diisi.", null);

  var obj = {
    id: id || makeId_("PNG"),
    judul: judul,
    isi: isi,
    kategori: String(payload.kategori || "Umum"),
    target_role: String(payload.target_role || "semua"),
    is_aktif: payload.is_aktif !== undefined ? Boolean(payload.is_aktif) : true,
    dibuat_oleh: user.id,
    created_at: new Date().toISOString(),
  };

  if (id) {
    var existing = readSheet_("Pengumuman").filter(function (p) {
      return p.id === id;
    })[0];
    if (!existing) return jsonResponse_(false, "Pengumuman tidak ditemukan.", null);
    obj.created_at = existing.created_at;
    updateRowById_("Pengumuman", id, obj);
    return jsonResponse_(true, "Pengumuman diperbarui", obj);
  }
  appendRow_("Pengumuman", obj);
  return jsonResponse_(true, "Pengumuman dipublikasikan", obj);
}

function handleDeletePengumuman_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  var id = String(payload.id || "");
  var ok = deleteRowById_("Pengumuman", id);
  return ok
    ? jsonResponse_(true, "Pengumuman dihapus", { id: id })
    : jsonResponse_(false, "Pengumuman tidak ditemukan.", null);
}

function defaultPengaturan_() {
  return {
    id: "SET001",
    nama_sekolah: "SDN Jatinegara Kaum 07",
    npsn: "20108917",
    alamat_sekolah: "Jl. Jatinegara Kaum No. 07, Pulogadung, Jakarta Timur",
    dinas: "PEMERINTAH PROVINSI DKI JAKARTA • DINAS PENDIDIKAN",
    kepala_sekolah: "Kepala SDN Jatinegara Kaum 07",
    nip_kepala_sekolah: "",
    logo_file_id: "",
    logo_url: "",
    kop_surat_file_id: "",
    kop_surat_url: "",
    updated_at: new Date().toISOString(),
  };
}

function ensurePengaturanSheet_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName("Pengaturan");
  if (!sheet) {
    sheet = ss.insertSheet("Pengaturan");
    var headers = SHEET_SCHEMAS.Pengaturan;
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 10, headers.length).setNumberFormat("@");
  }
  return sheet;
}

function getOrInitPengaturan_() {
  ensurePengaturanSheet_();
  var list = readSheet_("Pengaturan");
  if (list.length > 0) return list[0];
  return defaultPengaturan_();
}

function getPengaturanPayload_() {
  return {
    pengaturan: getOrInitPengaturan_(),
    tahunAjaranAktif: getActiveTahunAjaran_(),
    tahunAjaranList: readSheet_("Tahun_Ajaran"),
  };
}

function handleUploadAssetDrive_(user, payload) {
  if (user.role !== "admin") {
    return jsonResponse_(false, "Akses ditolak: Hanya Admin yang dapat mengunggah aset sekolah.", null);
  }
  var mimeType = String(payload.mimeType || "image/png");
  if (["image/jpeg", "image/png", "image/webp"].indexOf(mimeType) === -1) {
    return jsonResponse_(false, "Format file tidak didukung.", null);
  }
  var base64Data = String(payload.base64Data || "");
  if (!base64Data) return jsonResponse_(false, "Data gambar kosong.", null);

  var bytes = Utilities.base64Decode(base64Data);
  if (bytes.length > 2 * 1024 * 1024) {
    return jsonResponse_(false, "Ukuran gambar melebihi batas maksimal 2 MB.", null);
  }

  var folderId = PropertiesService.getScriptProperties().getProperty("DRIVE_FOLDER_ID");
  var folder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.getRootFolder();
  var assetType = String(payload.asset_type || "aset_sekolah");
  var fileName = assetType + "_" + Date.now() + "_" + String(payload.fileName || "aset.png");
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var fileId = file.getId();
  var url = "https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1200";

  return jsonResponse_(true, "Aset sekolah berhasil diunggah ke Google Drive", {
    file_id: fileId,
    url: url,
  });
}

function handleSavePengaturan_(user, payload) {
  if (user.role !== "admin") return jsonResponse_(false, "Akses ditolak.", null);
  ensurePengaturanSheet_();

  var namaSekolah = String(payload.nama_sekolah || "").trim();
  if (!namaSekolah) {
    return jsonResponse_(false, "Nama sekolah wajib diisi.", null);
  }

  var existingList = readSheet_("Pengaturan");
  var current = existingList.length > 0 ? existingList[0] : defaultPengaturan_();
  var updated = {
    id: current.id || "SET001",
    nama_sekolah: namaSekolah,
    npsn: String(payload.npsn !== undefined ? payload.npsn : current.npsn),
    alamat_sekolah: String(
      payload.alamat_sekolah !== undefined ? payload.alamat_sekolah : current.alamat_sekolah
    ),
    dinas: String(payload.dinas !== undefined ? payload.dinas : current.dinas),
    kepala_sekolah: String(
      payload.kepala_sekolah !== undefined ? payload.kepala_sekolah : current.kepala_sekolah
    ),
    nip_kepala_sekolah: String(
      payload.nip_kepala_sekolah !== undefined
        ? payload.nip_kepala_sekolah
        : current.nip_kepala_sekolah
    ),
    logo_file_id: String(
      payload.logo_file_id !== undefined ? payload.logo_file_id : current.logo_file_id
    ),
    logo_url: String(payload.logo_url !== undefined ? payload.logo_url : current.logo_url),
    kop_surat_file_id: String(
      payload.kop_surat_file_id !== undefined
        ? payload.kop_surat_file_id
        : current.kop_surat_file_id
    ),
    kop_surat_url: String(
      payload.kop_surat_url !== undefined ? payload.kop_surat_url : current.kop_surat_url
    ),
    updated_at: new Date().toISOString(),
  };

  if (existingList.length > 0) {
    updateRowById_("Pengaturan", updated.id, updated);
  } else {
    appendRow_("Pengaturan", updated);
  }

  // Sinkronkan Tahun Ajaran & Semester aktif jika dikirim
  var taStr = String(payload.tahun_ajaran || "").trim();
  var semStr = String(payload.semester || "").trim();
  if (taStr && (semStr === "Ganjil" || semStr === "Genap")) {
    var taList = readSheet_("Tahun_Ajaran");
    var match = taList.filter(function (t) {
      return t.tahun_ajaran === taStr && t.semester === semStr;
    })[0];
    if (!match) {
      match = {
        id: makeId_("TA"),
        tahun_ajaran: taStr,
        semester: semStr,
        is_aktif: true,
        created_at: new Date().toISOString(),
      };
      appendRow_("Tahun_Ajaran", match);
      taList = readSheet_("Tahun_Ajaran");
    }
    taList.forEach(function (t) {
      t.is_aktif = t.id === match.id;
      updateRowById_("Tahun_Ajaran", t.id, t);
    });
  }

  return jsonResponse_(
    true,
    "Pengaturan sekolah & periode aktif berhasil disimpan",
    getPengaturanPayload_()
  );
}
