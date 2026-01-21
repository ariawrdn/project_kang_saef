// Google Sheets Helper untuk operasi CRUD
const { google } = require('googleapis');
const path = require('path');

// Path ke file credential JSON
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');

// Credentials via environment (Netlify/hosting)
let envCredentials = null;
try {
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    envCredentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
  } else if (process.env.GOOGLE_CREDENTIALS_BASE64) {
    const decoded = Buffer.from(process.env.GOOGLE_CREDENTIALS_BASE64, 'base64').toString('utf8');
    envCredentials = JSON.parse(decoded);
  }
} catch (error) {
  console.error('Error parsing GOOGLE_CREDENTIALS env:', error.message);
}

// ID spreadsheet (ganti dengan ID spreadsheet kamu)
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || 'YOUR_SPREADSHEET_ID_HERE';

// Inisialisasi auth Google
const authOptions = {
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
};

if (envCredentials) {
  authOptions.credentials = envCredentials;
} else {
  authOptions.keyFile = CREDENTIALS_PATH;
}

const auth = new google.auth.GoogleAuth(authOptions);

// Fungsi untuk mendapatkan data dari sheet
async function getSheetData(sheetName, range = '') {
  try {
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });
    
    const fullRange = range ? `${sheetName}!${range}` : sheetName;
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: fullRange,
    });
    
    return res.data.values || [];
  } catch (error) {
    console.error('Error getting sheet data:', error);
    throw error;
  }
}

// Fungsi untuk menambah data ke sheet
async function appendSheetData(sheetName, values) {
  try {
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });
    
    const res = await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!A:Z`,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [values],
      },
    });
    
    return res.data;
  } catch (error) {
    console.error('Error appending sheet data:', error);
    throw error;
  }
}

// Fungsi untuk update data di sheet
async function updateSheetData(sheetName, range, values) {
  try {
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });
    
    const res = await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!${range}`,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [values],
      },
    });
    
    return res.data;
  } catch (error) {
    console.error('Error updating sheet data:', error);
    throw error;
  }
}

// Fungsi untuk hapus data (set kosong)
async function deleteSheetRow(sheetName, rowIndex) {
  try {
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });
    
    // Clear the row
    const res = await sheets.spreadsheets.values.clear({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!A${rowIndex}:Z${rowIndex}`,
    });
    
    return res.data;
  } catch (error) {
    console.error('Error deleting sheet row:', error);
    throw error;
  }
}

// Fungsi untuk generate ID otomatis
async function generateId(sheetName, prefix) {
  try {
    const data = await getSheetData(sheetName);
    if (data.length <= 1) return `${prefix}-001`; // Jika hanya header
    
    const lastRow = data[data.length - 1];
    const lastId = lastRow[0] || `${prefix}-000`;
    const lastNumber = parseInt(lastId.split('-')[1]) || 0;
    const newNumber = lastNumber + 1;
    
    return `${prefix}-${String(newNumber).padStart(3, '0')}`;
  } catch (error) {
    return `${prefix}-001`;
  }
}

module.exports = {
  getSheetData,
  appendSheetData,
  updateSheetData,
  deleteSheetRow,
  generateId,
};
