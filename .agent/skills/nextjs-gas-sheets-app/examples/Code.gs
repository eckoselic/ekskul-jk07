/**
 * =========================================================================
 * GOOGLE APPS SCRIPT (GAS) - REST-LIKE API BACKEND FOR GOOGLE SHEETS
 * =========================================================================
 * 
 * Fitur:
 * 1. CRUD Lengkap: List, Get by ID, Create, Update, Delete
 * 2. Concurrency Safety: LockService mencegah tabrakan data (race condition)
 * 3. Token Authentication: Memeriksa API_SECRET_KEY di Script Properties
 * 4. Automatic ID (UUID v4) & Timestamps (created_at, updated_at)
 * 5. Standar JSON response: { success: boolean, data?: any, error?: string }
 */

// Konfigurasi Kunci Rahasia dari Script Properties
function getSecretKey() {
  const props = PropertiesService.getScriptProperties();
  return props.getProperty("API_SECRET_KEY") || "DEFAULT_SECRET_CHANGE_ME";
}

/**
 * Handle HTTP GET Request
 * Contoh query: ?sheet=Products&action=list&apiKey=SECRET
 *               ?sheet=Products&action=get&id=123&apiKey=SECRET
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    
    // 1. Verifikasi Autentikasi
    const clientKey = params.apiKey || "";
    if (clientKey !== getSecretKey()) {
      return jsonResponse({ success: false, error: "Unauthorized: Invalid or missing API Key" }, 401);
    }

    const sheetName = params.sheet;
    const action = params.action || "list";

    if (!sheetName) {
      return jsonResponse({ success: false, error: "Missing required parameter: sheet" }, 400);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
    if (!sheet) {
      return jsonResponse({ success: false, error: "Sheet '" + sheetName + "' not found" }, 404);
    }

    // 2. Dispatch Action
    if (action === "list") {
      const records = getAllRows(sheet);
      return jsonResponse({ success: true, data: records });
    } else if (action === "get") {
      const id = params.id;
      if (!id) {
        return jsonResponse({ success: false, error: "Missing required parameter: id" }, 400);
      }
      const record = getRowById(sheet, id);
      if (!record) {
        return jsonResponse({ success: false, error: "Record not found with ID: " + id }, 404);
      }
      return jsonResponse({ success: true, data: record });
    } else {
      return jsonResponse({ success: false, error: "Unsupported GET action: " + action }, 400);
    }
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  }
}

/**
 * Handle HTTP POST Request
 * Body JSON: { "apiKey": "SECRET", "sheet": "Products", "action": "create", "data": {...} }
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // 1. Dapatkan Lock (maksimal 30 detik) untuk keamanan konkurensi data
    lock.waitLock(30000);

    const postData = e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};

    // 2. Verifikasi Autentikasi
    const clientKey = postData.apiKey || "";
    if (clientKey !== getSecretKey()) {
      return jsonResponse({ success: false, error: "Unauthorized: Invalid or missing API Key" }, 401);
    }

    const sheetName = postData.sheet;
    const action = postData.action || "create";

    if (!sheetName) {
      return jsonResponse({ success: false, error: "Missing parameter: sheet" }, 400);
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
    if (!sheet) {
      return jsonResponse({ success: false, error: "Sheet '" + sheetName + "' not found" }, 404);
    }

    // 3. Dispatch Action
    if (action === "create") {
      const newRecord = createRow(sheet, postData.data || {});
      return jsonResponse({ success: true, data: newRecord });
    } else if (action === "update") {
      const id = postData.id;
      if (!id) {
        return jsonResponse({ success: false, error: "Missing parameter: id" }, 400);
      }
      const updated = updateRow(sheet, id, postData.data || {});
      if (!updated) {
        return jsonResponse({ success: false, error: "Record not found to update" }, 404);
      }
      return jsonResponse({ success: true, data: updated });
    } else if (action === "delete") {
      const id = postData.id;
      if (!id) {
        return jsonResponse({ success: false, error: "Missing parameter: id" }, 400);
      }
      const deleted = deleteRow(sheet, id);
      if (!deleted) {
        return jsonResponse({ success: false, error: "Record not found to delete" }, 404);
      }
      return jsonResponse({ success: true, message: "Record deleted successfully" });
    } else {
      return jsonResponse({ success: false, error: "Unsupported POST action: " + action }, 400);
    }
  } catch (error) {
    return jsonResponse({ success: false, error: error.message }, 500);
  } finally {
    // 4. Selalu lepaskan lock
    lock.releaseLock();
  }
}

// =========================================================================
// HELPER FUNCTIONS (CRUD & UTILITIES)
// =========================================================================

function getHeaders(sheet) {
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) return [];
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) {
    return String(h).trim();
  });
}

function getAllRows(sheet) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];

  const headers = getHeaders(sheet);
  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

  return values.map(function(row) {
    const item = {};
    headers.forEach(function(header, idx) {
      item[header] = row[idx];
    });
    return item;
  });
}

function getRowById(sheet, id) {
  const rows = getAllRows(sheet);
  return rows.find(function(r) { return String(r.id) === String(id); }) || null;
}

function createRow(sheet, data) {
  const headers = getHeaders(sheet);
  if (headers.length === 0) {
    throw new Error("Sheet header kosong. Pastikan baris 1 terisi nama kolom.");
  }

  const now = new Date().toISOString();
  const newId = data.id || Utilities.getUuid();
  
  const record = Object.assign({}, data, {
    id: newId,
    created_at: now,
    updated_at: now
  });

  const rowValues = headers.map(function(header) {
    return record[header] !== undefined ? record[header] : "";
  });

  sheet.appendRow(rowValues);
  return record;
}

function updateRow(sheet, id, data) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1) return null;

  const headers = getHeaders(sheet);
  const idColIndex = headers.indexOf("id");
  if (idColIndex === -1) throw new Error("Kolom 'id' tidak ditemukan di baris 1");

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  let targetRowIndex = -1;

  for (let i = 0; i < values.length; i++) {
    if (String(values[i][idColIndex]) === String(id)) {
      targetRowIndex = i + 2; // Baris riil di sheet (1-based index)
      break;
    }
  }

  if (targetRowIndex === -1) return null;

  const existingRowValues = sheet.getRange(targetRowIndex, 1, 1, lastCol).getValues()[0];
  const existingRecord = {};
  headers.forEach(function(h, idx) {
    existingRecord[h] = existingRowValues[idx];
  });

  const updatedRecord = Object.assign({}, existingRecord, data, {
    id: id, // ID tidak boleh berubah
    updated_at: new Date().toISOString()
  });

  const newRowValues = headers.map(function(header) {
    return updatedRecord[header] !== undefined ? updatedRecord[header] : "";
  });

  sheet.getRange(targetRowIndex, 1, 1, lastCol).setValues([newRowValues]);
  return updatedRecord;
}

function deleteRow(sheet, id) {
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1) return false;

  const headers = getHeaders(sheet);
  const idColIndex = headers.indexOf("id");
  if (idColIndex === -1) throw new Error("Kolom 'id' tidak ditemukan");

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][idColIndex]) === String(id)) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function jsonResponse(data, statusCode) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
