function doGet(e) {
  var callback = e && e.parameter && e.parameter.callback;
  if (!callback || !/^__umkmCallback_[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput("Callback tidak valid.")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  try {
    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) {
      throw new Error("Hubungkan Apps Script ini ke Google Sheets katalog.");
    }

    var data = {
      umkm: bacaTab_(spreadsheet, "umkm"),
      produk: bacaTab_(spreadsheet, "produk")
    };
    return keluaran_(callback, data);
  } catch (error) {
    return keluaran_(callback, { error: String(error.message || error) });
  }
}

function bacaTab_(spreadsheet, namaTab) {
  var sheet = spreadsheet.getSheetByName(namaTab);
  if (!sheet) {
    throw new Error('Tab "' + namaTab + '" tidak ditemukan.');
  }

  var range = sheet.getDataRange();
  var values = range.getValues();
  var displayValues = range.getDisplayValues();
  if (!displayValues.length) return [];

  var headers = displayValues[0].map(normalisasiHeader_);
  return values.slice(1).map(function (row, rowIndex) {
    var result = {};
    row.forEach(function (value, columnIndex) {
      var header = headers[columnIndex];
      if (!header) return;

      if (value && value.valueType === SpreadsheetApp.ValueType.IMAGE) {
        result[header] = gambarDataUrl_(value);
      } else {
        result[header] = displayValues[rowIndex + 1][columnIndex];
      }
    });
    return result;
  }).filter(function (row) {
    return Object.keys(row).some(function (key) { return row[key] !== ""; });
  });
}

function normalisasiHeader_(header) {
  var key = String(header || "").trim().toLowerCase();
  return ["foto", "gambar", "foto_produk", "gambar_produk"].indexOf(key) >= 0
    ? "foto_url"
    : key;
}

function gambarDataUrl_(image) {
  var response = UrlFetchApp.fetch(image.getContentUrl());
  if (response.getResponseCode() !== 200) {
    throw new Error("Gagal mengambil gambar dari Google Sheets.");
  }

  var blob = response.getBlob();
  var contentType = blob.getContentType();
  if (contentType !== "image/jpeg" && contentType !== "image/png") {
    throw new Error("Gambar di Sheets harus berformat JPG atau PNG.");
  }
  return "data:" + contentType + ";base64," + Utilities.base64Encode(blob.getBytes());
}

function keluaran_(callback, data) {
  var json = JSON.stringify(data).replace(/</g, "\\u003c");
  return ContentService.createTextOutput(callback + "(" + json + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
