// Script untuk setup spreadsheet dengan header yang benar
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

require('dotenv').config();
const { google } = require('googleapis');
const path = require('path');

const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8';

const auth = new google.auth.GoogleAuth({
  keyFile: CREDENTIALS_PATH,
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const sheets = {
  'Data_Barang': ['Id_Barang', 'Nama_Barang', 'Supplier', 'Harga_Beli', 'Tanggal_update_Harga', 'Catatan'],
  'Stok_Barang': ['Id_Stok', 'Tanggal', 'Id_Barang', 'Nama_Barang', 'Stok_Awal', 'Stok_Masuk', 'Stok_Keluar', 'Stok_Akhir', 'Harga_Beli', 'Harga_Jual', 'Kategori', 'Catatan'],
  'Pemasukan': ['Id_Pemasukan', 'Tanggal_In', 'Id_Barang', 'Nama_Barang', 'Jumlah_Terjual', 'Harga_Jual_Satuan', 'Harga_Jual_Total', 'Kategori', 'Metode Pembayaran', 'Catatan'],
  'Pengeluaran': ['Id_Pengeluaran', 'Tanggal_Out', 'Id_Barang', 'Nama_Barang', 'Jumlah_Barang', 'Harga_Satuan', 'Harga_Total', 'Kategori', 'Catatan']
};

async function setupSpreadsheet() {
  try {
    console.log('🚀 Memulai setup spreadsheet...\n');
    
    const client = await auth.getClient();
    const sheetsAPI = google.sheets({ version: 'v4', auth: client });
    
    // Get existing sheets
    const spreadsheet = await sheetsAPI.spreadsheets.get({
      spreadsheetId: SPREADSHEET_ID,
    });
    
    const existingSheets = spreadsheet.data.sheets.map(s => s.properties.title);
    console.log('📋 Sheet yang sudah ada:', existingSheets.join(', '));
    console.log('');
    
    // Create missing sheets
    for (const sheetName of Object.keys(sheets)) {
      if (!existingSheets.includes(sheetName)) {
        console.log(`➕ Membuat sheet: ${sheetName}...`);
        await sheetsAPI.spreadsheets.batchUpdate({
          spreadsheetId: SPREADSHEET_ID,
          resource: {
            requests: [{
              addSheet: {
                properties: {
                  title: sheetName,
                },
              },
            }],
          },
        });
      }
      
      // Add headers
      console.log(`📝 Menambahkan header ke sheet: ${sheetName}...`);
      await sheetsAPI.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `${sheetName}!A1`,
        valueInputOption: 'RAW',
        resource: {
          values: [sheets[sheetName]],
        },
      });
    }
    
    console.log('\n✅ Setup spreadsheet selesai!');
    console.log('📊 Spreadsheet siap digunakan.');
    console.log(`🔗 Link: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n💡 Tips:');
    console.log('1. Pastikan file credentials.json ada');
    console.log('2. Pastikan spreadsheet sudah di-share ke service account');
    console.log('3. Pastikan Google Sheets API sudah diaktifkan');
  }
}

setupSpreadsheet();
