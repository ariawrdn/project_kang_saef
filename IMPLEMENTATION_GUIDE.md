# 🚀 IMPLEMENTASI SISTEM MANAJEMEN INVENTORI - PANDUAN LENGKAP

## ✅ BACKEND SUDAH SELESAI DIIMPLEMENTASI

### Endpoint API yang Tersedia:

#### 1. **DATA BARANG**
- `GET /api/barang` - Get all barang (dengan stok_tersedia)
- `POST /api/barang` - Tambah barang baru
- `PUT /api/barang/:id` - Update barang
- `DELETE /api/barang/:id` - Hapus barang

**Struktur Data:**
```javascript
{
  id_barang, nama_barang, supplier, harga_beli, 
  stok_tersedia, tanggal_update, catatan
}
```

---

#### 2. **PEMASUKAN (Lengkap dengan Formula & Approval)**
- `GET /api/pemasukan` - Get all pemasukan
- `POST /api/pemasukan` - Tambah pemasukan (auto-calculate semua formula)
- `POST /api/pemasukan/:id/approve` - Approve pemasukan
- `POST /api/pemasukan/:id/reject` - Reject pemasukan
- `POST /api/pemasukan/:id/withdraw` - Tarik dana (dengan validasi)

**Struktur Data:**
```javascript
{
  id_pemasukan, tanggal_in, id_barang, nama_barang,
  harga_modal (auto dari Data_Barang),
  harga_jual_satuan, jumlah_terjual,
  diskon_persen (optional, default 0),
  diskon_nominal (auto: subtotal × diskon%),
  harga_jual_total (auto: subtotal - diskon_nominal),
  total_modal (auto: harga_modal × jumlah),
  laba_kotor (auto: harga_jual_total - total_modal),
  status_approval (Pending/Approved/Rejected),
  total_ditarik (update setiap penarikan),
  tanggal_penarikan,
  keuntungan_bersih (= laba_kotor jika approved),
  kategori, metode_pembayaran, catatan
}
```

**Formula Matematika:**
```javascript
subtotal = harga_satuan × jumlah
diskon_nominal = subtotal × (diskon_persen / 100)
harga_jual_total = subtotal - diskon_nominal
total_modal = harga_modal × jumlah
laba_kotor = harga_jual_total - total_modal
```

**Validasi Approval:**
- Hanya bisa approve jika `laba_kotor > 0` (harus untung)
- Saat approve: `keuntungan_bersih = laba_kotor`

**Validasi Penarikan:**
- Hanya bisa tarik jika status = "Approved"
- Hanya bisa tarik jika `laba_kotor > 0`
- Total penarikan tidak boleh melebihi `harga_jual_total`

---

#### 3. **PENGELUARAN**
- `GET /api/pengeluaran` - Get all pengeluaran
- `POST /api/pengeluaran` - Tambah pengeluaran (auto-fill nama barang)

**Struktur Data:**
```javascript
{
  id_pengeluaran, tanggal_out, id_barang,
  nama_barang (auto dari Data_Barang),
  jumlah_barang, harga_satuan,
  harga_total (auto: jumlah × harga_satuan),
  kategori (Non Market / Market),
  catatan
}
```

---

#### 4. **STOK BARANG**
- `GET /api/stok` - Get all stok
- `POST /api/stok` - Tambah stok

**Struktur Data:**
```javascript
{
  id_stok, tanggal, id_barang, nama_barang,
  stok_awal, stok_masuk, stok_keluar, stok_akhir,
  harga_beli, harga_jual, kategori, catatan
}
```

---

#### 5. **DASHBOARD STATS (Comprehensive)**
- `GET /api/dashboard` - Get semua stats per tab

**Response:**
```javascript
{
  inventori: {
    totalProduk, nilaiInventori, stokRendah, stokHabis
  },
  stokBarang: {
    totalPenerimaan, totalUnitMasuk, selesaiDiproses, totalSupplier
  },
  pemasukan: {
    totalPenjualan, totalPendapatan,
    totalDitarik, keuntunganBersih,
    unitTerjual, totalPelanggan
  },
  pengeluaran: {
    totalPengeluaran, totalBiaya, menungguProses, kategori
  }
}
```

---

## 📋 TODO: UPDATE FRONTEND

### Yang Perlu Diupdate di `public/index.html`:

#### 1. Update Script Source
```html
<!-- Ganti dari app.js ke app-new.js -->
<script src="js/app-new.js"></script>
```

#### 2. Update Tabel Pemasukan (Tambah Kolom)
```html
<thead>
  <tr>
    <th>ID</th>
    <th>Tanggal</th>
    <th>Nama Barang</th>
    <th>Jumlah</th>
    <th>Harga Modal</th>
    <th>Harga Jual</th>
    <th>Diskon (%)</th>
    <th>Total Harga</th>
    <th>Laba</th>
    <th>Status</th>
    <th>Total Ditarik</th>
    <th>Aksi</th>
  </tr>
</thead>
<tbody id="tablePemasukan">
  <tr><td colspan="12" class="text-center">Memuat data...</td></tr>
</tbody>
```

#### 3. Update Form Modal Pemasukan
```html
<div id="modalPemasukan" class="modal">
  <div class="modal-content">
    <div class="modal-header">
      <h3>Tambah Pemasukan</h3>
      <button class="close-btn" onclick="closeModal('modalPemasukan')">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="modal-body">
      <form id="formPemasukan" onsubmit="event.preventDefault(); submitPemasukan();">
        <div class="form-group">
          <label>Pilih Barang *</label>
          <select id="id_barang_pemasukan" required>
            <option value="">-- Pilih Barang --</option>
          </select>
        </div>
        <div class="form-group">
          <label>Harga Jual Satuan (Rp) *</label>
          <input type="number" id="harga_jual_satuan" required>
        </div>
        <div class="form-group">
          <label>Jumlah Terjual *</label>
          <input type="number" id="jumlah_terjual" required>
        </div>
        <div class="form-group">
          <label>Diskon (%) - Optional</label>
          <input type="number" id="diskon_persen" placeholder="0" value="0">
        </div>
        <div class="form-group">
          <label>Kategori *</label>
          <select id="kategori_pemasukan" required>
            <option value="Non Market">Non Market (Pembeli Langsung)</option>
            <option value="Market">Market (Shopee/Marketplace)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Metode Pembayaran *</label>
          <select id="metode_pembayaran" required>
            <option value="Cash">Cash</option>
            <option value="Transfer">Transfer</option>
            <option value="COD">COD</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>
        <div class="form-group">
          <label>Catatan</label>
          <textarea id="catatan_pemasukan"></textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('modalPemasukan')">Batal</button>
      <button class="btn btn-primary" onclick="submitPemasukan()">Simpan</button>
    </div>
  </div>
</div>
```

#### 4. Update Form Modal Pengeluaran
```html
<div id="modalPengeluaran" class="modal">
  <div class="modal-content">
    <div class="modal-header">
      <h3>Tambah Pengeluaran</h3>
      <button class="close-btn" onclick="closeModal('modalPengeluaran')">
        <i class="fas fa-times"></i>
      </button>
    </div>
    <div class="modal-body">
      <form id="formPengeluaran" onsubmit="event.preventDefault(); submitPengeluaran();">
        <div class="form-group">
          <label>Pilih Barang *</label>
          <select id="id_barang_pengeluaran" required>
            <option value="">-- Pilih Barang --</option>
          </select>
        </div>
        <div class="form-group">
          <label>Jumlah Barang *</label>
          <input type="number" id="jumlah_barang_pengeluaran" required>
        </div>
        <div class="form-group">
          <label>Harga Satuan (Rp) *</label>
          <input type="number" id="harga_satuan_pengeluaran" required>
        </div>
        <div class="form-group">
          <label>Kategori *</label>
          <select id="kategori_pengeluaran" required>
            <option value="Non Market">Non Market (Pembeli Langsung)</option>
            <option value="Market">Market (Shopee/Marketplace)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Catatan</label>
          <textarea id="catatan_pengeluaran"></textarea>
        </div>
      </form>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="closeModal('modalPengeluaran')">Batal</button>
      <button class="btn btn-primary" onclick="submitPengeluaran()">Simpan</button>
    </div>
  </div>
</div>
```

#### 5. Update Form Barang (Tambah Stok_Tersedia)
```html
<div class="form-group">
  <label>Stok Tersedia</label>
  <input type="number" id="stok_tersedia" placeholder="0" value="0">
</div>
```

---

## 🗄️ DATABASE SPREADSHEET STRUCTURE

### Sheet: Data_Barang
```
| Id_Barang | Nama_Barang | Supplier | Harga_Beli | Stok_Tersedia | Tanggal_update_Harga | Catatan |
```

### Sheet: Pemasukan
```
| Id_Pemasukan | Tanggal_In | Id_Barang | Nama_Barang | Harga_Modal | Harga_Jual_Satuan | 
| Jumlah_Terjual | Diskon_Persen | Diskon_Nominal | Harga_Jual_Total | Total_Modal | 
| Laba_Kotor | Status_Approval | Total_Ditarik | Tanggal_Penarikan | Keuntungan_Bersih | 
| Kategori | Metode Pembayaran | Catatan |
```

### Sheet: Pengeluaran
```
| Id_Pengeluaran | Tanggal_Out | Id_Barang | Nama_Barang | Jumlah_Barang | 
| Harga_Satuan | Harga_Total | Kategori | Catatan |
```

### Sheet: Stok_Barang
```
| Id_Stok | Tanggal | Id_Barang | Nama_Barang | Stok_Awal | Stok_Masuk | 
| Stok_Keluar | Stok_Akhir | Harga_Beli | Harga_Jual | Kategori | Catatan |
```

---

## 🎯 ALUR SISTEM

### PEMASUKAN (Barang Terjual):
1. User pilih barang dari dropdown
2. Input: harga jual, jumlah, diskon (optional)
3. **Auto-calculate:**
   - Harga modal (dari Data_Barang)
   - Diskon nominal
   - Harga total
   - Laba kotor
4. Status awal: **Pending**
5. Admin **Approve** (hanya jika untung):
   - Status → Approved
   - Keuntungan Bersih = Laba Kotor
6. User bisa **Tarik Dana**:
   - Validasi: sudah approved & untung
   - Total ditarik update terus
   - Tidak boleh melebihi harga_jual_total

### PENGELUARAN (Belanja/Restock):
1. User pilih barang dari dropdown
2. Input: jumlah, harga satuan, kategori
3. **Auto-calculate:**
   - Nama barang (dari Data_Barang)
   - Harga total = jumlah × harga satuan
4. Data sortir dari terbaru (DESC by tanggal)

---

## 🚀 CARA MENJALANKAN

1. **Pastikan spreadsheet headers sudah sesuai struktur di atas**
2. **Ganti script di index.html:**
   ```html
   <script src="js/app-new.js"></script>
   ```
3. **Jalankan server:**
   ```bash
   node app.js
   ```
4. **Buka browser:** http://localhost:3000

---

## ✨ FITUR YANG SUDAH DIIMPLEMENTASI

✅ Auto-fill nama barang & harga modal (dropdown)
✅ Auto-calculate semua formula matematika
✅ Approval system dengan validasi laba
✅ Penarikan dana dengan validasi
✅ Dashboard stats per tab (realtime)
✅ Kategori Non Market / Market
✅ Filter & pagination
✅ Diskon optional (bisa 0%)
✅ Total ditarik terupdate terus
✅ Keuntungan bersih otomatis
✅ Data history tidak terhapus

---

## 📝 CATATAN PENTING

- Semua formula dihitung di **backend** (server-side)
- Data tidak akan salah karena ada validasi ketat
- Approval hanya bisa dilakukan jika **laba > 0**
- Penarikan dana tervalidasi otomatis
- Stats dashboard realtime per tab
- Frontend tinggal ganti script src dan update form/tabel HTML

**STATUS: BACKEND 100% COMPLETE ✅**
**TODO: Update HTML form & tabel (copy dari panduan di atas)**
