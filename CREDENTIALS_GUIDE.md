# CARA MENDAPATKAN CREDENTIALS.JSON DARI GOOGLE CLOUD

## Langkah-langkah:

### 1. Buka Google Cloud Console
- Pergi ke: https://console.cloud.google.com/

### 2. Pilih atau Buat Project
- Pilih project `penjualan-483703` (atau buat baru jika belum ada)

### 3. Aktifkan Google Sheets API
- Di menu kiri, pilih **APIs & Services** > **Library**
- Cari "Google Sheets API"
- Klik dan pilih **Enable**

### 4. Buat Service Account
- Di menu kiri, pilih **APIs & Services** > **Credentials**
- Klik **Create Credentials** > **Service Account**
- Isi nama: `penjualan-saef`
- Klik **Create and Continue**
- Role: Pilih **Editor** atau **Owner**
- Klik **Done**

### 5. Download Credentials JSON
- Di halaman **Credentials**, cari service account yang baru dibuat
- Klik pada email service account (penjualan-saef@penjualan-483703.iam.gserviceaccount.com)
- Klik tab **KEYS**
- Klik **Add Key** > **Create new key**
- Pilih **JSON**
- File akan otomatis terdownload

### 6. Simpan File Credentials
- Rename file yang didownload menjadi: `credentials.json`
- Letakkan di folder project: `D:\project kang saef\credentials.json`

### 7. Share Spreadsheet
- Buka Google Spreadsheet kamu
- Klik tombol **Share** di kanan atas
- Masukkan email: `penjualan-saef@penjualan-483703.iam.gserviceaccount.com`
- Pilih role: **Editor**
- Hilangkan centang "Notify people"
- Klik **Share**

### 8. Setup Spreadsheet
Pastikan spreadsheet punya 4 sheet dengan nama dan header berikut:

**Sheet 1: Data_Barang**
```
Id_Barang | Nama_Barang | Supplier | Harga_Beli | Tanggal_update_Harga | Catatan
```

**Sheet 2: Stok_Barang**
```
Id_Stok | Tanggal | Id_Barang | Nama_Barang | Stok_Awal | Stok_Masuk | Stok_Keluar | Stok_Akhir | Harga_Beli | Harga_Jual | Kategori | Catatan
```

**Sheet 3: Pemasukan**
```
Id_Pemasukan | Tanggal_In | Id_Barang | Nama_Barang | Jumlah_Terjual | Harga_Jual_Satuan | Harga_Jual_Total | Kategori | Metode Pembayaran | Catatan
```

**Sheet 4: Pengeluaran**
```
Id_Pengeluaran | Tanggal_Out | Id_Barang | Nama_Barang | Jumlah_Barang | Harga_Satuan | Harga_Total | Kategori | Catatan
```

### 9. Restart Server
```bash
node app.js
```

### 10. Test Aplikasi
- Buka browser: http://localhost:3000
- Coba tambah data
- Cek spreadsheet, data harus masuk

---

## Troubleshooting

### Error: ENOENT credentials.json
- Pastikan file `credentials.json` ada di folder `D:\project kang saef\`
- Pastikan nama file persis: `credentials.json` (huruf kecil semua)

### Error: self-signed certificate
- Sudah diatasi dengan `NODE_TLS_REJECT_UNAUTHORIZED=0` di app.js
- Jika masih error, jalankan: `set NODE_TLS_REJECT_UNAUTHORIZED=0` di terminal sebelum `node app.js`

### Error: 403 Forbidden
- Pastikan spreadsheet sudah di-share ke service account email
- Pastikan Google Sheets API sudah diaktifkan di Google Cloud

### Error: 404 Not Found
- Pastikan SPREADSHEET_ID sudah benar di file `.env`
- Pastikan sheet name persis sama (case-sensitive): `Data_Barang`, `Stok_Barang`, dll

---

**PENTING:** File `credentials.json` berisi private key, jangan share atau commit ke GitHub!
