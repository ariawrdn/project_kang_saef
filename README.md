# Sistem Inventori Barang

Aplikasi web untuk mengelola inventori barang, stok, pemasukan, dan pengeluaran dengan database menggunakan Google Spreadsheet.

## 🚀 Fitur

- **Dashboard Statistik**: Overview total produk, stok menipis, penjualan hari ini, dan barang masuk
- **Manajemen Data Barang**: CRUD untuk data produk/barang
- **Manajemen Stok**: Kelola stok masuk, keluar, dan stok akhir
- **Pemasukan**: Catat transaksi penjualan dan pemasukan lainnya
- **Pengeluaran**: Catat pembelian dan pengeluaran operasional
- **Modal Pop-up**: Form input yang user-friendly
- **SweetAlert2**: Notifikasi interaktif untuk setiap aksi
- **Responsive Design**: Tampilan optimal di desktop dan mobile

## 📋 Prasyarat

- Node.js (v14 atau lebih tinggi)
- Google Cloud Service Account dengan akses Google Sheets API
- File `credentials.json` dari Google Cloud

## ⚡ Quick Start (3 Langkah Mudah)

### 1️⃣ Download Credentials dari Google Cloud

Ikuti panduan lengkap di file: **[CREDENTIALS_GUIDE.md](CREDENTIALS_GUIDE.md)**

Singkatnya:
- Buka https://console.cloud.google.com/
- Pilih project `penjualan-483703`
- Aktifkan **Google Sheets API**
- Buat **Service Account** (atau gunakan yang sudah ada)
- Download file JSON credentials
- Simpan sebagai `credentials.json` di folder project ini

### 2️⃣ Share Spreadsheet ke Service Account

```
Email Service Account: penjualan-saef@penjualan-483703.iam.gserviceaccount.com
```

- Buka spreadsheet kamu: https://docs.google.com/spreadsheets/d/1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8/edit
- Klik tombol **Share**
- Masukkan email di atas
- Pilih role: **Editor**
- Klik **Share**

### 3️⃣ Setup & Jalankan Aplikasi

```bash
# Setup spreadsheet dengan header otomatis (opsional, tapi direkomendasikan)
npm run setup

# Jalankan aplikasi
npm start
```

Buka browser: **http://localhost:3000**

## 🎯 Cara Menjalankan

### Windows (dengan PowerShell)
```powershell
# Cara 1: Dengan script otomatis (recommended)
.\start.ps1

# Cara 2: Manual
$env:NODE_TLS_REJECT_UNAUTHORIZED = "0"
node app.js
```

### Linux/Mac
```bash
export NODE_TLS_REJECT_UNAUTHORIZED=0
node app.js
```

## 📂 Struktur Project

```
project-kang-saef/
├── app.js                     # Backend server Express.js
├── sheetsHelper.js            # Helper untuk operasi Google Sheets
├── setup-spreadsheet.js       # Script auto-setup spreadsheet
├── credentials.json           # Credentials Google Cloud (JANGAN COMMIT!)
├── credentials.json.example   # Template credentials
├── .env                       # Environment variables
├── package.json              # Dependencies
├── start.ps1                 # PowerShell script untuk startup
├── README.md                 # Dokumentasi utama
├── CREDENTIALS_GUIDE.md      # Panduan lengkap credentials
├── public/                   # Frontend files
│   ├── index.html           # Main HTML
│   ├── css/
│   │   └── style.css        # Styling
│   └── js/
│       └── app.js           # Frontend JavaScript
```

## 🔧 Setup Spreadsheet Manual

Jika tidak menggunakan `npm run setup`, buat manual 4 sheet dengan header berikut:

### Sheet 1: Data_Barang
```
Id_Barang | Nama_Barang | Supplier | Harga_Beli | Tanggal_update_Harga | Catatan
```

### Sheet 2: Stok_Barang
```
Id_Stok | Tanggal | Id_Barang | Nama_Barang | Stok_Awal | Stok_Masuk | Stok_Keluar | Stok_Akhir | Harga_Beli | Harga_Jual | Kategori | Catatan
```

### Sheet 3: Pemasukan
```
Id_Pemasukan | Tanggal_In | Id_Barang | Nama_Barang | Jumlah_Terjual | Harga_Jual_Satuan | Harga_Jual_Total | Kategori | Metode Pembayaran | Catatan
```

### Sheet 4: Pengeluaran
```
Id_Pengeluaran | Tanggal_Out | Id_Barang | Nama_Barang | Jumlah_Barang | Harga_Satuan | Harga_Total | Kategori | Catatan
```

## 🎨 Teknologi yang Digunakan

- **Backend**: Node.js, Express.js
- **Database**: Google Sheets API
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **UI/UX**: Custom CSS, Font Awesome Icons
- **Notifications**: SweetAlert2

## 📱 Fitur CRUD

### Data Barang
- ✅ Tambah produk baru
- ✅ Lihat daftar produk
- ✅ Hapus produk

### Stok Barang
- ✅ Tambah data stok
- ✅ Lihat status stok (Tersedia/Stok Rendah/Habis)
- ✅ Auto calculate stok akhir

### Pemasukan
- ✅ Catat transaksi penjualan
- ✅ Multiple metode pembayaran
- ✅ Auto calculate total

### Pengeluaran
- ✅ Catat pengeluaran
- ✅ Kategorisasi pengeluaran
- ✅ Auto calculate total

## 🐛 Troubleshooting

### ❌ Error: ENOENT credentials.json
**Solusi:**
- Pastikan file `credentials.json` ada di folder root project
- Download dari Google Cloud Console (lihat CREDENTIALS_GUIDE.md)

### ❌ Error: self-signed certificate in certificate chain
**Solusi:**
- Sudah diatasi otomatis di `app.js` dengan `NODE_TLS_REJECT_UNAUTHORIZED=0`
- Atau gunakan script `start.ps1` untuk Windows

### ❌ Error: 403 Forbidden / Permission Denied
**Solusi:**
- Pastikan spreadsheet sudah di-share ke service account email
- Email: `penjualan-saef@penjualan-483703.iam.gserviceaccount.com`
- Role: **Editor**

### ❌ Error: 404 Not Found
**Solusi:**
- Pastikan SPREADSHEET_ID benar di file `.env`
- Pastikan nama sheet persis: `Data_Barang`, `Stok_Barang`, `Pemasukan`, `Pengeluaran` (case-sensitive)

### ❌ Error: API not enabled
**Solusi:**
- Aktifkan Google Sheets API di Google Cloud Console
- https://console.cloud.google.com/apis/library/sheets.googleapis.com

## 🚀 Deploy ke Netlify

Untuk production, gunakan Netlify Functions:

1. Install Netlify CLI
   ```bash
   npm install -g netlify-cli
   ```

2. Buat folder `netlify/functions` dan convert backend ke serverless

3. Deploy
   ```bash
   netlify deploy --prod
   ```

## 🔐 Keamanan

- ⚠️ **JANGAN** commit file `credentials.json` ke repository (sudah ada di .gitignore)
- 🔒 Simpan credentials di environment variables untuk production
- 🔑 Jangan share private key atau credentials ke siapapun

## 📝 Catatan

- Auto-refresh dashboard setiap 30 detik
- ID otomatis ter-generate untuk setiap data baru (format: BRG-001, STK-001, dll)
- Tanggal otomatis menggunakan tanggal sistem
- Format currency dalam Rupiah (IDR)
- SSL bypass hanya untuk development (aman untuk local testing)

## 👨‍💻 Pengembang

Project ini dibuat untuk sistem inventori barang dengan Google Spreadsheet sebagai database.

**Service Account:** penjualan-saef@penjualan-483703.iam.gserviceaccount.com  
**Spreadsheet ID:** 1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8

## 📄 Lisensi

ISC

---

**Happy Coding! 🎉**

Jika ada masalah, baca [CREDENTIALS_GUIDE.md](CREDENTIALS_GUIDE.md) atau cek bagian Troubleshooting di atas.

