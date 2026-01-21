// Backend Server untuk Sistem Inventori Barang
// BYPASS SSL Certificate untuk development (karena self-signed certificate issue)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const sheetsHelper = require('./sheetsHelper');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Set SPREADSHEET_ID di environment (fallback jika belum diset)
process.env.SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8';

// Check if credentials.json exists atau credentials via ENV
const credentialsPath = path.join(__dirname, 'credentials.json');
const hasEnvCredentials = Boolean(
  process.env.GOOGLE_CREDENTIALS_JSON || process.env.GOOGLE_CREDENTIALS_BASE64
);
const credentialsExist = hasEnvCredentials || fs.existsSync(credentialsPath);

// ==================== API ENDPOINTS ====================

// Home route
app.get('/', (req, res) => {
  // Redirect to setup page if credentials not found
  if (!credentialsExist) {
    return res.sendFile(path.join(__dirname, 'public', 'setup.html'));
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==================== DATA BARANG ====================

// Get all data barang
app.get('/api/barang', async (req, res) => {
  try {
    const data = await sheetsHelper.getSheetData('Data_Barang');
    if (!data || data.length === 0) {
      return res.json({ success: true, data: [] });
    }
    const headers = data[0];
    const rows = data.slice(1).filter(row => row && row.length > 0).map(row => ({
      id_barang: row[0] || '',
      nama_barang: row[1] || '',
      supplier: row[2] || '',
      harga_beli: row[3] || '0',
      stok_tersedia: row[4] || '0',
      tanggal_update: row[5] || '',
      catatan: row[6] || '',
    }));
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error loading barang:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      details: 'Pastikan credentials.json ada dan spreadsheet sudah di-share ke service account'
    });
  }
});

// Add new barang
app.post('/api/barang', async (req, res) => {
  try {
    const { nama_barang, supplier, harga_beli, stok_tersedia, catatan } = req.body;
    const id_barang = await sheetsHelper.generateId('Data_Barang', 'BRG');
    const tanggal_update = new Date().toLocaleDateString('id-ID');
    
    await sheetsHelper.appendSheetData('Data_Barang', [
      id_barang,
      nama_barang,
      supplier,
      harga_beli,
      stok_tersedia || '0',
      tanggal_update,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data barang berhasil ditambahkan', id_barang });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update barang
app.put('/api/barang/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_barang, supplier, harga_beli, catatan } = req.body;
    
    // Find row index
    const data = await sheetsHelper.getSheetData('Data_Barang');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const { stok_tersedia } = req.body;
    const tanggal_update = new Date().toLocaleDateString('id-ID');
    await sheetsHelper.updateSheetData('Data_Barang', `A${rowIndex + 1}:G${rowIndex + 1}`, [
      id,
      nama_barang,
      supplier,
      harga_beli,
      stok_tersedia || '0',
      tanggal_update,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data barang berhasil diupdate' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete barang
app.delete('/api/barang/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = await sheetsHelper.getSheetData('Data_Barang');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    await sheetsHelper.deleteSheetRow('Data_Barang', rowIndex + 1);
    res.json({ success: true, message: 'Data barang berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== STOK BARANG ====================

app.get('/api/stok', async (req, res) => {
  try {
    const data = await sheetsHelper.getSheetData('Stok_Barang');
    const rows = data.slice(1).map(row => ({
      id_stok: row[0],
      tanggal: row[1],
      id_barang: row[2],
      nama_barang: row[3],
      stok_awal: row[4],
      stok_masuk: row[5],
      stok_keluar: row[6],
      stok_akhir: row[7],
      harga_beli: row[8],
      harga_jual: row[9],
      kategori: row[10],
      catatan: row[11],
    }));
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/stok', async (req, res) => {
  try {
    const { id_barang, stok_awal, stok_masuk, stok_keluar, harga_beli, harga_jual, kategori, catatan } = req.body;
    
    // Get barang data untuk auto-fill nama
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    const id_stok = await sheetsHelper.generateId('Stok_Barang', 'STK');
    const tanggal = new Date().toLocaleDateString('id-ID');
    const stok_akhir = parseInt(stok_awal || 0) + parseInt(stok_masuk || 0) - parseInt(stok_keluar || 0);
    
    await sheetsHelper.appendSheetData('Stok_Barang', [
      id_stok,
      tanggal,
      id_barang,
      nama_barang,
      stok_awal || 0,
      stok_masuk || 0,
      stok_keluar || 0,
      stok_akhir,
      harga_beli,
      harga_jual,
      kategori,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data stok berhasil ditambahkan', id_stok });
  } catch (error) {
    console.error('Error adding stok:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update stok
app.put('/api/stok/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { id_barang, stok_awal, stok_masuk, stok_keluar, harga_beli, harga_jual, kategori, catatan } = req.body;
    
    // Get barang data
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    const stok_akhir = parseInt(stok_awal || 0) + parseInt(stok_masuk || 0) - parseInt(stok_keluar || 0);
    
    // Find row index
    const data = await sheetsHelper.getSheetData('Stok_Barang');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    // Update row
    await sheetsHelper.updateSheetData('Stok_Barang', rowIndex + 1, [
      id,
      data[rowIndex][1], // Keep original date
      id_barang,
      nama_barang,
      stok_awal || 0,
      stok_masuk || 0,
      stok_keluar || 0,
      stok_akhir,
      harga_beli,
      harga_jual,
      kategori,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data stok berhasil diupdate' });
  } catch (error) {
    console.error('Error updating stok:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PEMASUKAN ====================

app.get('/api/pemasukan', async (req, res) => {
  try {
    const data = await sheetsHelper.getSheetData('Pemasukan');
    if (!data || data.length === 0) {
      return res.json({ success: true, data: [] });
    }
    const rows = data.slice(1).filter(row => row && row.length > 0).map(row => ({
      id_pemasukan: row[0] || '',
      tanggal_in: row[1] || '',
      id_barang: row[2] || '',
      nama_barang: row[3] || '',
      harga_modal: row[4] || '0',
      harga_jual_satuan: row[5] || '0',
      jumlah_terjual: row[6] || '0',
      diskon_persen: row[7] || '0',
      diskon_nominal: row[8] || '0',
      harga_jual_total: row[9] || '0',
      total_modal: row[10] || '0',
      laba_kotor: row[11] || '0',
      status_approval: row[12] || 'Pending',
      total_ditarik: row[13] || '0',
      tanggal_penarikan: row[14] || '',
      keuntungan_bersih: row[15] || '0',
      kategori: row[16] || '',
      metode_pembayaran: row[17] || '',
      catatan: row[18] || '',
    }));
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/pemasukan', async (req, res) => {
  try {
    const { id_barang, harga_jual_satuan, jumlah_terjual, diskon_persen, kategori, metode_pembayaran, catatan } = req.body;
    
    // Get barang data untuk auto-fill nama dan harga modal
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
    
    if (barangIndex === -1) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const barang = barangData.slice(1)[barangIndex];
    const nama_barang = barang[1];
    const harga_modal = parseFloat(barang[3]) || 0;
    const stok_tersedia_sekarang = parseInt(barang[4]) || 0;
    const jumlah = parseInt(jumlah_terjual) || 0;
    
    // VALIDASI: Cek apakah stok cukup
    if (stok_tersedia_sekarang < jumlah) {
      return res.status(400).json({ 
        success: false, 
        error: `Stok tidak cukup! Stok tersedia: ${stok_tersedia_sekarang}, diminta: ${jumlah}` 
      });
    }
    
    // Generate ID
    const id_pemasukan = await sheetsHelper.generateId('Pemasukan', 'MSK');
    const tanggal_in = new Date().toLocaleDateString('id-ID');
    
    // Calculate all formulas
    const harga_satuan = parseFloat(harga_jual_satuan) || 0;
    const diskon = parseFloat(diskon_persen) || 0;
    
    const subtotal = harga_satuan * jumlah;
    const diskon_nominal = subtotal * (diskon / 100);
    const harga_jual_total = subtotal - diskon_nominal;
    const total_modal = harga_modal * jumlah;
    const laba_kotor = harga_jual_total - total_modal;
    const status_approval = 'Pending';
    const total_ditarik = 0;
    const tanggal_penarikan = '';
    const keuntungan_bersih = 0; // Will be updated after approval
    
    // 1. TAMBAH PEMASUKAN
    await sheetsHelper.appendSheetData('Pemasukan', [
      id_pemasukan,
      tanggal_in,
      id_barang,
      nama_barang,
      harga_modal,
      harga_satuan,
      jumlah,
      diskon,
      diskon_nominal,
      harga_jual_total,
      total_modal,
      laba_kotor,
      status_approval,
      total_ditarik,
      tanggal_penarikan,
      keuntungan_bersih,
      kategori,
      metode_pembayaran,
      catatan || '',
    ]);
    
    // 2. UPDATE STOK BARANG (KURANGI stok_tersedia)
    const stok_baru = stok_tersedia_sekarang - jumlah;
    barang[4] = stok_baru;
    barang[5] = tanggal_in; // Update tanggal_update
    
    await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
    
    // 3. CATAT KE STOK_BARANG (stock movement)
    const id_stok = await sheetsHelper.generateId('Stok_Barang', 'STK');
    await sheetsHelper.appendSheetData('Stok_Barang', [
      id_stok,
      tanggal_in,
      id_barang,
      nama_barang,
      stok_tersedia_sekarang, // stok_awal
      0, // stok_masuk
      jumlah, // stok_keluar (PENJUALAN)
      stok_baru, // stok_akhir
      harga_modal, // harga_beli
      harga_satuan, // harga_jual
      'Ready', // kategori
      `Penjualan ${id_pemasukan}`, // catatan
    ]);
    
    res.json({ 
      success: true, 
      message: 'Penjualan berhasil dicatat. Stok berkurang.', 
      id_pemasukan,
      stok_sebelum: stok_tersedia_sekarang,
      stok_sesudah: stok_baru
    });
  } catch (error) {
    console.error('Error adding pemasukan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update pemasukan
app.put('/api/pemasukan/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { id_barang, harga_jual_satuan, jumlah_terjual, diskon_persen, kategori, metode_pembayaran, catatan } = req.body;
    
    // Get existing pemasukan data
    const pemasukanData = await sheetsHelper.getSheetData('Pemasukan');
    const pemasukanIndex = pemasukanData.findIndex(row => row[0] === id);
    
    if (pemasukanIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data pemasukan tidak ditemukan' });
    }
    
    const existingPemasukan = pemasukanData[pemasukanIndex];
    const old_id_barang = existingPemasukan[2];
    const old_jumlah = parseInt(existingPemasukan[6]) || 0;
    const new_jumlah = parseInt(jumlah_terjual) || 0;
    
    // Get barang data
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
    
    if (barangIndex === -1) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const barang = barangData.slice(1)[barangIndex];
    const nama_barang = barang[1];
    const harga_modal = parseFloat(barang[3]) || 0;
    const stok_sekarang = parseInt(barang[4]) || 0;
    
    // Calculate stock adjustment
    let stok_adjustment = 0;
    if (old_id_barang === id_barang) {
      // Same barang: adjust by difference
      stok_adjustment = old_jumlah - new_jumlah; // If sold more, stock reduces more
    } else {
      // Different barang: return old stock, reduce new stock
      const oldBarangIndex = barangData.slice(1).findIndex(row => row[0] === old_id_barang);
      if (oldBarangIndex !== -1) {
        const oldBarang = barangData.slice(1)[oldBarangIndex];
        const oldStok = parseInt(oldBarang[4]) || 0;
        oldBarang[4] = oldStok + old_jumlah; // Return stock
        oldBarang[5] = new Date().toLocaleDateString('id-ID');
        await sheetsHelper.updateSheetData('Data_Barang', `A${oldBarangIndex + 2}:G${oldBarangIndex + 2}`, oldBarang);
      }
      stok_adjustment = -new_jumlah; // Reduce new barang stock
    }
    
    const stok_baru = stok_sekarang + stok_adjustment;
    
    if (stok_baru < 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Stok tidak cukup! Stok tersedia: ${stok_sekarang}, diperlukan: ${new_jumlah}` 
      });
    }
    
    // Calculate formulas
    const harga_satuan = parseFloat(harga_jual_satuan) || 0;
    const diskon = parseFloat(diskon_persen) || 0;
    const diskon_nominal = (harga_satuan * new_jumlah * diskon) / 100;
    const harga_jual_total = (harga_satuan * new_jumlah) - diskon_nominal;
    const total_modal = harga_modal * new_jumlah;
    const laba_kotor = harga_jual_total - total_modal;
    
    // Keep existing approval data
    const status_approval = existingPemasukan[12] || 'Pending';
    const total_ditarik = existingPemasukan[13] || '0';
    const tanggal_penarikan = existingPemasukan[14] || '';
    const keuntungan_bersih = existingPemasukan[15] || '0';
    
    // Update pemasukan
    await sheetsHelper.updateSheetData('Pemasukan', `A${pemasukanIndex + 1}:S${pemasukanIndex + 1}`, [
      id,
      existingPemasukan[1], // Keep original date
      id_barang,
      nama_barang,
      harga_modal,
      harga_satuan,
      new_jumlah,
      diskon,
      diskon_nominal,
      harga_jual_total,
      total_modal,
      laba_kotor,
      status_approval,
      total_ditarik,
      tanggal_penarikan,
      keuntungan_bersih,
      kategori,
      metode_pembayaran,
      catatan || '',
    ]);
    
    // Update stock in Data_Barang
    barang[4] = stok_baru;
    barang[5] = new Date().toLocaleDateString('id-ID');
    await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
    
    res.json({ 
      success: true, 
      message: 'Data pemasukan berhasil diupdate. Stok disesuaikan.',
      stok_adjustment: stok_adjustment,
      stok_baru: stok_baru
    });
  } catch (error) {
    console.error('Error updating pemasukan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PENGELUARAN ====================

app.get('/api/pengeluaran', async (req, res) => {
  try {
    const data = await sheetsHelper.getSheetData('Pengeluaran');
    if (!data || data.length === 0) {
      return res.json({ success: true, data: [] });
    }
    const rows = data.slice(1).filter(row => row && row.length > 0).map(row => ({
      id_pengeluaran: row[0] || '',
      tanggal_out: row[1] || '',
      id_barang: row[2] || '',
      nama_barang: row[3] || '',
      jumlah_barang: row[4] || '0',
      harga_satuan: row[5] || '0',
      harga_total: row[6] || '0',
      kategori: row[7] || '',
      catatan: row[8] || '',
    }));
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/pengeluaran', async (req, res) => {
  try {
    const { id_barang, jumlah_barang, harga_satuan, kategori, catatan } = req.body;
    
    // Get barang data untuk auto-fill nama
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
    
    if (barangIndex === -1) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const barang = barangData.slice(1)[barangIndex];
    const nama_barang = barang[1];
    const stok_tersedia_sekarang = parseInt(barang[4]) || 0;
    const jumlah = parseInt(jumlah_barang) || 0;
    
    const id_pengeluaran = await sheetsHelper.generateId('Pengeluaran', 'OUT');
    const tanggal_out = new Date().toLocaleDateString('id-ID');
    const harga_total = jumlah * (parseFloat(harga_satuan) || 0);
    
    // Kategori validation: Hanya "Market" dan "Non Market" yang menambah stok
    const kategoriTambahStok = ['Market', 'Non Market'];
    const shouldUpdateStock = kategoriTambahStok.includes(kategori);
    
    let stok_baru = stok_tersedia_sekarang;
    
    if (shouldUpdateStock) {
      // 1. TAMBAH PENGELUARAN
      await sheetsHelper.appendSheetData('Pengeluaran', [
        id_pengeluaran,
        tanggal_out,
        id_barang,
        nama_barang,
        jumlah,
        harga_satuan,
        harga_total,
        kategori,
        catatan || '',
      ]);
      
      // 2. UPDATE STOK BARANG (TAMBAH stok_tersedia)
      stok_baru = stok_tersedia_sekarang + jumlah;
      barang[4] = stok_baru;
      barang[3] = harga_satuan; // Update harga_beli dengan harga terbaru
      barang[5] = tanggal_out; // Update tanggal_update
      
      await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
      
      // 3. CATAT KE STOK_BARANG (stock movement)
      const id_stok = await sheetsHelper.generateId('Stok_Barang', 'STK');
      await sheetsHelper.appendSheetData('Stok_Barang', [
        id_stok,
        tanggal_out,
        id_barang,
        nama_barang,
        stok_tersedia_sekarang, // stok_awal
        jumlah, // stok_masuk (PEMBELIAN)
        0, // stok_keluar
        stok_baru, // stok_akhir
        harga_satuan, // harga_beli
        0, // harga_jual (belum ada)
        'Stock update', // kategori
        `Pembelian ${id_pengeluaran} - ${kategori}`, // catatan
      ]);
      
      res.json({ 
        success: true, 
        message: `Pembelian berhasil dicatat (${kategori}). Stok bertambah.`, 
        id_pengeluaran,
        stok_sebelum: stok_tersedia_sekarang,
        stok_sesudah: stok_baru
      });
    } else {
      // Kategori lain (seperti "BELANJA") tidak mempengaruhi stok
      await sheetsHelper.appendSheetData('Pengeluaran', [
        id_pengeluaran,
        tanggal_out,
        id_barang,
        nama_barang,
        jumlah,
        harga_satuan,
        harga_total,
        kategori,
        catatan || '',
      ]);
      
      res.json({ 
        success: true, 
        message: `Pengeluaran berhasil dicatat (${kategori}). Stok tidak berubah.`, 
        id_pengeluaran,
        stok_tetap: stok_tersedia_sekarang
      });
    }
  } catch (error) {
    console.error('Error adding pengeluaran:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update pengeluaran
app.put('/api/pengeluaran/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { id_barang, jumlah_barang, harga_satuan, kategori, catatan } = req.body;
    
    // Get existing pengeluaran data
    const pengeluaranData = await sheetsHelper.getSheetData('Pengeluaran');
    const pengeluaranIndex = pengeluaranData.findIndex(row => row[0] === id);
    
    if (pengeluaranIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data pengeluaran tidak ditemukan' });
    }
    
    const existingPengeluaran = pengeluaranData[pengeluaranIndex];
    const old_id_barang = existingPengeluaran[2];
    const old_jumlah = parseInt(existingPengeluaran[4]) || 0;
    const old_kategori = existingPengeluaran[7];
    const new_jumlah = parseInt(jumlah_barang) || 0;
    
    // Get barang data
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
    
    if (barangIndex === -1) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const barang = barangData.slice(1)[barangIndex];
    const nama_barang = barang[1];
    const stok_sekarang = parseInt(barang[4]) || 0;
    const harga_total = new_jumlah * (parseFloat(harga_satuan) || 0);
    
    const kategoriTambahStok = ['Market', 'Non Market'];
    const oldShouldUpdateStock = kategoriTambahStok.includes(old_kategori);
    const newShouldUpdateStock = kategoriTambahStok.includes(kategori);
    
    let stok_baru = stok_sekarang;
    
    // Calculate stock adjustment
    if (old_id_barang === id_barang) {
      // Same barang
      if (oldShouldUpdateStock && newShouldUpdateStock) {
        // Both affect stock: adjust by difference
        stok_baru = stok_sekarang - old_jumlah + new_jumlah;
      } else if (oldShouldUpdateStock && !newShouldUpdateStock) {
        // Changed to non-stock category: remove old stock addition
        stok_baru = stok_sekarang - old_jumlah;
      } else if (!oldShouldUpdateStock && newShouldUpdateStock) {
        // Changed to stock category: add new stock
        stok_baru = stok_sekarang + new_jumlah;
      }
      // else: both don't affect stock, no change
    } else {
      // Different barang
      if (oldShouldUpdateStock) {
        const oldBarangIndex = barangData.slice(1).findIndex(row => row[0] === old_id_barang);
        if (oldBarangIndex !== -1) {
          const oldBarang = barangData.slice(1)[oldBarangIndex];
          const oldStok = parseInt(oldBarang[4]) || 0;
          oldBarang[4] = Math.max(0, oldStok - old_jumlah); // Remove old addition
          oldBarang[5] = new Date().toLocaleDateString('id-ID');
          await sheetsHelper.updateSheetData('Data_Barang', `A${oldBarangIndex + 2}:G${oldBarangIndex + 2}`, oldBarang);
        }
      }
      
      if (newShouldUpdateStock) {
        stok_baru = stok_sekarang + new_jumlah;
      }
    }
    
    // Update pengeluaran
    await sheetsHelper.updateSheetData('Pengeluaran', `A${pengeluaranIndex + 1}:I${pengeluaranIndex + 1}`, [
      id,
      existingPengeluaran[1], // Keep original date
      id_barang,
      nama_barang,
      new_jumlah,
      harga_satuan,
      harga_total,
      kategori,
      catatan || '',
    ]);
    
    // Update stock in Data_Barang if needed
    if (stok_baru !== stok_sekarang) {
      barang[4] = stok_baru;
      barang[3] = harga_satuan; // Update harga_beli
      barang[5] = new Date().toLocaleDateString('id-ID');
      await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
    }
    
    res.json({ 
      success: true, 
      message: 'Data pengeluaran berhasil diupdate.',
      stok_sebelum: stok_sekarang,
      stok_sesudah: stok_baru
    });
  } catch (error) {
    console.error('Error updating pengeluaran:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== DASHBOARD STATS ====================

app.get('/api/dashboard', async (req, res) => {
  try {
    const barang = await sheetsHelper.getSheetData('Data_Barang');
    const stok = await sheetsHelper.getSheetData('Stok_Barang');
    const pemasukan = await sheetsHelper.getSheetData('Pemasukan');
    const pengeluaran = await sheetsHelper.getSheetData('Pengeluaran');
    
    const totalProduk = Math.max(0, (barang?.length || 1) - 1); // minus header
    const stokData = (stok?.slice(1) || []).filter(row => row && row.length > 0);
    const pemasukanData = (pemasukan?.slice(1) || []).filter(row => row && row.length > 0);
    const pengeluaranData = (pengeluaran?.slice(1) || []).filter(row => row && row.length > 0);
    
    // INVENTORI STATS
    const barangData = (barang?.slice(1) || []).filter(row => row && row.length > 0);
    const nilaiInventori = barangData.reduce((total, row) => {
      const harga = parseFloat(row[3]) || 0;
      const stok = parseInt(row[4]) || 0;
      return total + (harga * stok);
    }, 0);
    const stokRendah = barangData.filter(row => {
      const stok = parseInt(row[4]) || 0;
      return stok > 0 && stok < 10;
    }).length;
    const stokHabis = barangData.filter(row => {
      const stok = parseInt(row[4]) || 0;
      return stok === 0;
    }).length;
    
    // STOK BARANG STATS
    const totalPenerimaan = stokData.length;
    const totalUnitMasuk = stokData.reduce((total, row) => total + (parseInt(row[5]) || 0), 0);
    const selesaiDiproses = stokData.filter(row => (row[10] || '').toLowerCase() === 'ready').length;
    const suppliers = [...new Set(barangData.map(row => row[2]))].filter(s => s).length;
    
    // PEMASUKAN STATS
    const totalPenjualan = pemasukanData.length;
    const totalPendapatan = pemasukanData.reduce((total, row) => total + (parseFloat(row[9]) || 0), 0);
    const totalDitarik = pemasukanData.reduce((total, row) => total + (parseFloat(row[13]) || 0), 0);
    const keuntunganBersih = pemasukanData
      .filter(row => row[12] === 'Approved')
      .reduce((total, row) => total + (parseFloat(row[15]) || 0), 0);
    const unitTerjual = pemasukanData.reduce((total, row) => total + (parseInt(row[6]) || 0), 0);
    const totalPelanggan = [...new Set(pemasukanData.map(row => row[17]))].filter(p => p).length || pemasukanData.length;
    
    // PENGELUARAN STATS
    const totalPengeluaran = pengeluaranData.length;
    const totalBiaya = pengeluaranData.reduce((total, row) => total + (parseFloat(row[6]) || 0), 0);
    const menungguProses = 0; // Bisa disesuaikan jika ada status
    const kategoriPengeluaran = [...new Set(pengeluaranData.map(row => row[7]))].filter(k => k).length;
    
    res.json({
      success: true,
      data: {
        inventori: {
          totalProduk,
          nilaiInventori,
          stokRendah,
          stokHabis,
        },
        stokBarang: {
          totalPenerimaan,
          totalUnitMasuk,
          selesaiDiproses,
          totalSupplier: suppliers,
        },
        pemasukan: {
          totalPenjualan,
          totalPendapatan,
          totalDitarik,
          keuntunganBersih,
          unitTerjual,
          totalPelanggan,
        },
        pengeluaran: {
          totalPengeluaran,
          totalBiaya,
          menungguProses,
          kategori: kategoriPengeluaran,
        },
      },
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.json({
      success: true,
      data: {
        inventori: { totalProduk: 0, nilaiInventori: 0, stokRendah: 0, stokHabis: 0 },
        stokBarang: { totalPenerimaan: 0, totalUnitMasuk: 0, selesaiDiproses: 0, totalSupplier: 0 },
        pemasukan: { totalPenjualan: 0, totalPendapatan: 0, totalDitarik: 0, keuntunganBersih: 0, unitTerjual: 0, totalPelanggan: 0 },
        pengeluaran: { totalPengeluaran: 0, totalBiaya: 0, menungguProses: 0, kategori: 0 },
      },
    });
  }
});

// ==================== APPROVAL PEMASUKAN ====================

// Approve pemasukan (set status menjadi Approved, update keuntungan bersih)
app.post('/api/pemasukan/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    
    const data = await sheetsHelper.getSheetData('Pemasukan');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const row = data[rowIndex];
    const laba_kotor = parseFloat(row[11]) || 0;
    
    // Validasi: harus ada laba (untung)
    if (laba_kotor <= 0) {
      return res.status(400).json({ success: false, error: 'Tidak bisa approve: tidak ada keuntungan (rugi/impas)' });
    }
    
    // Update status menjadi Approved dan set keuntungan_bersih = laba_kotor
    const updatedRow = [...row];
    updatedRow[12] = 'Approved'; // status_approval
    updatedRow[15] = laba_kotor; // keuntungan_bersih
    
    await sheetsHelper.updateSheetData('Pemasukan', `A${rowIndex + 1}:S${rowIndex + 1}`, updatedRow);
    
    res.json({ success: true, message: 'Pemasukan berhasil di-approve', keuntungan_bersih: laba_kotor });
  } catch (error) {
    console.error('Error approving pemasukan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Reject pemasukan
app.post('/api/pemasukan/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    
    const data = await sheetsHelper.getSheetData('Pemasukan');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const row = data[rowIndex];
    const updatedRow = [...row];
    updatedRow[12] = 'Rejected'; // status_approval
    updatedRow[15] = 0; // keuntungan_bersih = 0
    
    await sheetsHelper.updateSheetData('Pemasukan', `A${rowIndex + 1}:S${rowIndex + 1}`, updatedRow);
    
    res.json({ success: true, message: 'Pemasukan di-reject' });
  } catch (error) {
    console.error('Error rejecting pemasukan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PENARIKAN DANA ====================

// Tarik dana dari pemasukan yang sudah approved
app.post('/api/pemasukan/:id/withdraw', async (req, res) => {
  try {
    const { id } = req.params;
    const { jumlah_penarikan } = req.body;
    
    if (!jumlah_penarikan || jumlah_penarikan <= 0) {
      return res.status(400).json({ success: false, error: 'Jumlah penarikan harus lebih dari 0' });
    }
    
    const data = await sheetsHelper.getSheetData('Pemasukan');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const row = data[rowIndex];
    const status_approval = row[12];
    const harga_jual_total = parseFloat(row[9]) || 0;
    const laba_kotor = parseFloat(row[11]) || 0;
    const total_ditarik_sebelumnya = parseFloat(row[13]) || 0;
    
    // Validasi: harus sudah approved
    if (status_approval !== 'Approved') {
      return res.status(400).json({ success: false, error: 'Pemasukan belum di-approve' });
    }
    
    // Validasi: harus untung
    if (laba_kotor <= 0) {
      return res.status(400).json({ success: false, error: 'Tidak bisa tarik dana: tidak ada keuntungan' });
    }
    
    // Validasi: total penarikan tidak boleh melebihi harga_jual_total
    const total_penarikan_baru = total_ditarik_sebelumnya + parseFloat(jumlah_penarikan);
    if (total_penarikan_baru > harga_jual_total) {
      return res.status(400).json({ 
        success: false, 
        error: `Penarikan melebihi total penjualan. Sisa yang bisa ditarik: Rp ${(harga_jual_total - total_ditarik_sebelumnya).toLocaleString('id-ID')}` 
      });
    }
    
    // Update total_ditarik dan tanggal_penarikan
    const updatedRow = [...row];
    updatedRow[13] = total_penarikan_baru; // total_ditarik
    updatedRow[14] = new Date().toLocaleDateString('id-ID'); // tanggal_penarikan
    
    await sheetsHelper.updateSheetData('Pemasukan', `A${rowIndex + 1}:S${rowIndex + 1}`, updatedRow);
    
    res.json({ 
      success: true, 
      message: 'Penarikan berhasil', 
      total_ditarik: total_penarikan_baru,
      sisa_belum_ditarik: harga_jual_total - total_penarikan_baru
    });
  } catch (error) {
    console.error('Error withdrawing:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== DELETE ENDPOINTS WITH STOCK ADJUSTMENT ====================

// Delete pemasukan (restore stock)
app.delete('/api/pemasukan/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get pemasukan data to restore stock
    const pemasukanData = await sheetsHelper.getSheetData('Pemasukan');
    const pemasukanIndex = pemasukanData.findIndex(row => row[0] === id);
    
    if (pemasukanIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const pemasukan = pemasukanData[pemasukanIndex];
    const id_barang = pemasukan[2];
    const jumlah_terjual = parseInt(pemasukan[6]) || 0;
    
    // Restore stock to Data_Barang
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
    
    if (barangIndex !== -1) {
      const barang = barangData.slice(1)[barangIndex];
      const stok_sekarang = parseInt(barang[4]) || 0;
      barang[4] = stok_sekarang + jumlah_terjual; // Restore stock
      barang[5] = new Date().toLocaleDateString('id-ID');
      await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
    }
    
    // Delete pemasukan
    await sheetsHelper.deleteSheetRow('Pemasukan', pemasukanIndex + 1);
    
    res.json({ 
      success: true, 
      message: 'Data pemasukan berhasil dihapus. Stok dikembalikan.',
      stok_dikembalikan: jumlah_terjual
    });
  } catch (error) {
    console.error('Error deleting pemasukan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete pengeluaran (adjust stock)
app.delete('/api/pengeluaran/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get pengeluaran data to adjust stock
    const pengeluaranData = await sheetsHelper.getSheetData('Pengeluaran');
    const pengeluaranIndex = pengeluaranData.findIndex(row => row[0] === id);
    
    if (pengeluaranIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    const pengeluaran = pengeluaranData[pengeluaranIndex];
    const id_barang = pengeluaran[2];
    const jumlah_barang = parseInt(pengeluaran[4]) || 0;
    const kategori = pengeluaran[7];
    
    const kategoriTambahStok = ['Market', 'Non Market'];
    const shouldUpdateStock = kategoriTambahStok.includes(kategori);
    
    // Remove stock from Data_Barang if it was added
    if (shouldUpdateStock) {
      const barangData = await sheetsHelper.getSheetData('Data_Barang');
      const barangIndex = barangData.slice(1).findIndex(row => row[0] === id_barang);
      
      if (barangIndex !== -1) {
        const barang = barangData.slice(1)[barangIndex];
        const stok_sekarang = parseInt(barang[4]) || 0;
        barang[4] = Math.max(0, stok_sekarang - jumlah_barang); // Remove added stock
        barang[5] = new Date().toLocaleDateString('id-ID');
        await sheetsHelper.updateSheetData('Data_Barang', `A${barangIndex + 2}:G${barangIndex + 2}`, barang);
      }
    }
    
    // Delete pengeluaran
    await sheetsHelper.deleteSheetRow('Pengeluaran', pengeluaranIndex + 1);
    
    res.json({ 
      success: true, 
      message: shouldUpdateStock 
        ? 'Data pengeluaran berhasil dihapus. Stok dikurangi.' 
        : 'Data pengeluaran berhasil dihapus.',
      stok_dikurangi: shouldUpdateStock ? jumlah_barang : 0
    });
  } catch (error) {
    console.error('Error deleting pengeluaran:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete stok
app.delete('/api/stok/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = await sheetsHelper.getSheetData('Stok_Barang');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    await sheetsHelper.deleteSheetRow('Stok_Barang', rowIndex + 1);
    res.json({ success: true, message: 'Data stok berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server (hanya saat dijalankan langsung)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
