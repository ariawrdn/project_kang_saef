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

// Set SPREADSHEET_ID di environment
process.env.SPREADSHEET_ID = '1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8';

// Check if credentials.json exists
const credentialsPath = path.join(__dirname, 'credentials.json');
const credentialsExist = fs.existsSync(credentialsPath);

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
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    const harga_modal = parseFloat(barang[3]) || 0;
    
    // Generate ID
    const id_pemasukan = await sheetsHelper.generateId('Pemasukan', 'MSK');
    const tanggal_in = new Date().toLocaleDateString('id-ID');
    
    // Calculate all formulas
    const jumlah = parseInt(jumlah_terjual) || 0;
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
    
    res.json({ success: true, message: 'Data pemasukan berhasil ditambahkan', id_pemasukan });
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
    
    // Get barang data
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    const harga_modal = parseFloat(barang[3]) || 0;
    
    // Calculate formulas
    const jumlah = parseInt(jumlah_terjual) || 0;
    const harga_satuan = parseFloat(harga_jual_satuan) || 0;
    const diskon = parseFloat(diskon_persen) || 0;
    const diskon_nominal = (harga_satuan * jumlah * diskon) / 100;
    const harga_jual_total = (harga_satuan * jumlah) - diskon_nominal;
    const total_modal = harga_modal * jumlah;
    const laba_kotor = harga_jual_total - total_modal;
    
    // Find row index
    const data = await sheetsHelper.getSheetData('Pemasukan');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    // Keep existing approval data
    const existingRow = data[rowIndex];
    const status_approval = existingRow[12] || 'Pending';
    const total_ditarik = existingRow[13] || '0';
    const tanggal_penarikan = existingRow[14] || '';
    const keuntungan_bersih = existingRow[15] || '0';
    
    // Update row
    await sheetsHelper.updateSheetData('Pemasukan', rowIndex + 1, [
      id,
      existingRow[1], // Keep original date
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
    
    res.json({ success: true, message: 'Data pemasukan berhasil diupdate' });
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
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    
    const id_pengeluaran = await sheetsHelper.generateId('Pengeluaran', 'OUT');
    const tanggal_out = new Date().toLocaleDateString('id-ID');
    const harga_total = (parseInt(jumlah_barang) || 0) * (parseFloat(harga_satuan) || 0);
    
    await sheetsHelper.appendSheetData('Pengeluaran', [
      id_pengeluaran,
      tanggal_out,
      id_barang,
      nama_barang,
      jumlah_barang,
      harga_satuan,
      harga_total,
      kategori,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data pengeluaran berhasil ditambahkan', id_pengeluaran });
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
    
    // Get barang data
    const barangData = await sheetsHelper.getSheetData('Data_Barang');
    const barang = barangData.slice(1).find(row => row[0] === id_barang);
    
    if (!barang) {
      return res.status(404).json({ success: false, error: 'Barang tidak ditemukan' });
    }
    
    const nama_barang = barang[1];
    const harga_total = (parseInt(jumlah_barang) || 0) * (parseFloat(harga_satuan) || 0);
    
    // Find row index
    const data = await sheetsHelper.getSheetData('Pengeluaran');
    const rowIndex = data.findIndex(row => row[0] === id);
    
    if (rowIndex === -1) {
      return res.status(404).json({ success: false, error: 'Data tidak ditemukan' });
    }
    
    // Update row
    await sheetsHelper.updateSheetData('Pengeluaran', rowIndex + 1, [
      id,
      data[rowIndex][1], // Keep original date
      id_barang,
      nama_barang,
      jumlah_barang,
      harga_satuan,
      harga_total,
      kategori,
      catatan || '',
    ]);
    
    res.json({ success: true, message: 'Data pengeluaran berhasil diupdate' });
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

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
