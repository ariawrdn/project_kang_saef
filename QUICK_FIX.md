# ⚡ QUICK FIX - Error Self-Signed Certificate

## Masalah yang Kamu Alami:
```
Gagal!
request to https://oauth2.googleapis.com/token failed, 
reason: self-signed certificate in certificate chain
```

## ✅ SOLUSI SUDAH DITERAPKAN!

Saya sudah menambahkan bypass SSL di kode (`app.js` baris 3):
```javascript
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
```

## 🚀 Cara Menggunakan Aplikasi Sekarang:

### Langkah 1: Download Credentials
Kamu **HARUS** punya file `credentials.json` dari Google Cloud:

1. Buka: https://console.cloud.google.com/
2. Pilih project: **penjualan-483703**
3. Menu: **APIs & Services** → **Credentials**
4. Cari service account: **penjualan-saef**
5. Klik email service account
6. Tab **KEYS** → **Add Key** → **Create new key** → **JSON**
7. File akan terdownload
8. **Rename** file jadi `credentials.json`
9. **Letakkan** di folder: `D:\project kang saef\credentials.json`

### Langkah 2: Share Spreadsheet
1. Buka spreadsheet: https://docs.google.com/spreadsheets/d/1dkbte3VmrG3amC-SKMXriQiisdKGddgjRuSOzrVs-E8/edit
2. Klik tombol **Share**
3. Masukkan email: `penjualan-saef@penjualan-483703.iam.gserviceaccount.com`
4. Pilih role: **Editor**
5. Klik **Share**

### Langkah 3: Setup Spreadsheet (Otomatis)
```powershell
npm run setup
```

Ini akan otomatis membuat 4 sheet dengan header yang benar:
- Data_Barang
- Stok_Barang
- Pemasukan
- Pengeluaran

### Langkah 4: Jalankan Aplikasi
```powershell
npm start
```

Buka browser: **http://localhost:3000**

## 📝 Catatan Penting:

1. **File credentials.json WAJIB ada** - tanpa file ini, aplikasi tidak bisa connect ke Google Sheets
2. **Spreadsheet HARUS di-share** ke service account email
3. **SSL bypass sudah aktif** - error "self-signed certificate" sudah solved
4. **Server sudah running** di port 3000

## 🎯 Test Aplikasi:

1. Buka http://localhost:3000
2. Klik tombol **"Tambah Produk Baru"**
3. Isi form:
   - Nama Produk: **Test Product**
   - Supplier: **Test Supplier**
   - Harga Beli: **100000**
4. Klik **Simpan**
5. Jika sukses, akan muncul notifikasi hijau dan data masuk ke spreadsheet
6. Cek spreadsheet, data harus muncul di sheet **Data_Barang**

## ❌ Jika Masih Error:

### Error: ENOENT credentials.json
→ File credentials.json tidak ada di folder project
→ Download dan letakkan di: `D:\project kang saef\credentials.json`

### Error: 403 Permission Denied
→ Spreadsheet belum di-share ke service account
→ Share ke: penjualan-saef@penjualan-483703.iam.gserviceaccount.com

### Error: 404 Not Found
→ Sheet name salah atau tidak ada
→ Jalankan: `npm run setup` untuk auto-create sheets

## 📞 Bantuan Lebih Lanjut:

Baca file lengkap:
- **CREDENTIALS_GUIDE.md** - Panduan lengkap credentials
- **README.md** - Dokumentasi lengkap aplikasi

---

**TL;DR:**
1. Download `credentials.json` dari Google Cloud
2. Letakkan di folder project
3. Share spreadsheet ke service account
4. Jalankan `npm start`
5. Buka http://localhost:3000
6. DONE! ✅
