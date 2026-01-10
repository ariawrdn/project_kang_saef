# Testing Guide - Inventory Management System

## Test Environment Setup
✅ Server: `node app.js` running on http://localhost:3000
✅ Database: Google Sheets connected via credentials.json
✅ Frontend: Accessible at http://localhost:3000

## Test Scenarios

### 1. Tab Navigation
**Test Steps:**
1. Open http://localhost:3000
2. Click each tab: Inventori, Stok Barang, Pemasukan, Pengeluaran
3. Verify dashboard stats display correctly
4. Verify tables display data

**Expected Results:**
- ✅ All tabs switch without blank screens
- ✅ Console logs show: "Switching to tab: [name]"
- ✅ Dashboard stats show accurate counts
- ✅ Tables display with correct column headers

---

### 2. Data Barang (Inventori Tab)

#### Test 2.1: Add New Item
**Test Steps:**
1. Click "Tambah Barang" button
2. Modal opens with form fields
3. Fill in:
   - Nama Barang: "Laptop ASUS ROG"
   - Supplier: "PT Tech Indonesia"
   - Harga Beli: 15000000
   - Stok Tersedia: 10
   - Catatan: "Gaming laptop"
4. Click "Simpan"

**Expected Results:**
- ✅ Alert: "Data barang berhasil ditambahkan!"
- ✅ Modal closes
- ✅ New item appears in table with ID: BRG-XXX
- ✅ Dashboard stats update (+1 total barang)

#### Test 2.2: Delete Item
**Test Steps:**
1. Click delete (trash) icon on any item
2. Confirm deletion

**Expected Results:**
- ✅ Item removed from table
- ✅ Dashboard stats update (-1 total barang)

---

### 3. Stok Barang Tab

#### Test 3.1: Add Stock Entry with Dropdown
**Test Steps:**
1. Switch to "Stok Barang" tab
2. Click "Tambah Stok" button
3. Modal opens - verify dropdown loads barang items
4. Select barang from dropdown (e.g., "Laptop ASUS ROG")
5. Fill in:
   - Stok Awal: 10
   - Stok Masuk: 5
   - Stok Keluar: 2
   - Harga Beli: 15000000
   - Harga Jual: 18000000
   - Kategori: Ready
   - Catatan: "Initial stock"
6. Click "Simpan"

**Expected Results:**
- ✅ Dropdown populated with barang list
- ✅ Alert: "Data stok berhasil ditambahkan!"
- ✅ Modal closes
- ✅ New entry appears in table with:
  - ID Stok: STK-XXX
  - Stok Akhir: 13 (10 + 5 - 2)
  - Harga Beli: Rp 15,000,000
  - Harga Jual: Rp 18,000,000
- ✅ Dashboard stats update

#### Test 3.2: Verify Table Columns
**Expected Columns (11 total):**
1. ID Stok
2. Tanggal
3. Nama Barang
4. Stok Awal
5. Masuk
6. Keluar
7. Stok Akhir
8. Harga Beli
9. Harga Jual
10. Kategori
11. Aksi

---

### 4. Pemasukan Tab (Sales with Approval)

#### Test 4.1: Add Sales Entry
**Test Steps:**
1. Switch to "Pemasukan" tab
2. Click "Tambah Pemasukan" button
3. Modal opens - verify dropdown loads barang items
4. Select barang from dropdown
5. Fill in:
   - Jumlah Barang: 3
   - Harga Satuan: 20000
   - Diskon (%): 10
   - Harga Beli Satuan: 15000
   - Kategori: Tunai
   - Catatan: "Direct sale"
6. Click "Simpan"

**Expected Results:**
- ✅ Alert: "Data pemasukan berhasil ditambahkan!"
- ✅ Server calculates:
  - diskon_nominal = 20000 × 3 × 0.1 = 6000
  - harga_total = 60000 - 6000 = 54000
  - laba_kotor = (20000 - 15000) × 3 = 15000
  - total_modal = 15000 × 3 = 45000
- ✅ New entry appears with "Belum Disetujui" status
- ✅ "Setujui" button visible

#### Test 4.2: Approve Sales (with Profit)
**Test Steps:**
1. Find entry with laba_kotor > 0
2. Click "Setujui" button

**Expected Results:**
- ✅ Alert: "Pemasukan berhasil disetujui!"
- ✅ Status changes to "Disetujui"
- ✅ keuntungan_bersih = laba_kotor
- ✅ "Tarik Uang" button appears
- ✅ "Setujui" button disappears

#### Test 4.3: Approve Sales (No Profit - Should Fail)
**Test Steps:**
1. Create entry with harga_satuan = harga_beli_satuan (no profit)
2. Try to approve

**Expected Results:**
- ✅ Alert: "Error: Tidak dapat menyetujui pemasukan dengan laba ≤ 0"
- ✅ Status remains "Belum Disetujui"

#### Test 4.4: Withdraw Funds (Partial)
**Test Steps:**
1. Find approved entry with harga_jual_total = 54000
2. Click "Tarik Uang" button
3. Enter jumlah_ditarik: 20000
4. Click "Tarik"

**Expected Results:**
- ✅ Alert: "Penarikan uang berhasil!"
- ✅ total_ditarik updates to 20000
- ✅ sisa_uang = 54000 - 20000 = 34000
- ✅ Row still shows "Tarik Uang" button (can withdraw more)

#### Test 4.5: Withdraw Funds (Complete)
**Test Steps:**
1. Same entry (sisa_uang = 34000)
2. Click "Tarik Uang" button
3. Enter jumlah_ditarik: 34000
4. Click "Tarik"

**Expected Results:**
- ✅ Alert: "Penarikan uang berhasil!"
- ✅ total_ditarik updates to 54000 (20000 + 34000)
- ✅ sisa_uang = 0
- ✅ status_penarikan = "Lengkap"
- ✅ "Tarik Uang" button becomes disabled

#### Test 4.6: Withdraw Exceeding Limit (Should Fail)
**Test Steps:**
1. Find entry with sisa_uang = 10000
2. Try to withdraw 15000

**Expected Results:**
- ✅ Alert: "Error: Jumlah penarikan melebihi total harga jual"
- ✅ No changes to total_ditarik or sisa_uang

---

### 5. Pengeluaran Tab (Expenses)

#### Test 5.1: Add Expense Entry
**Test Steps:**
1. Switch to "Pengeluaran" tab
2. Click "Tambah Pengeluaran" button
3. Modal opens - verify dropdown loads barang items
4. Select barang from dropdown
5. Fill in:
   - Jumlah Barang: 5
   - Harga Satuan: 10000
   - Kategori: Restock
   - Catatan: "Monthly restock"
6. Click "Simpan"

**Expected Results:**
- ✅ Alert: "Data pengeluaran berhasil ditambahkan!"
- ✅ Server calculates: harga_total = 10000 × 5 = 50000
- ✅ New entry appears in table with:
  - ID Pengeluaran: OUT-XXX
  - Harga Total: Rp 50,000
  - Kategori: Restock
- ✅ Dashboard stats update

---

### 6. Dashboard Stats Verification

**Test Steps:**
1. Add multiple entries across all modules
2. Verify each tab's dashboard stats

**Expected Stats:**

#### Inventori Tab:
- Total Barang: Count of Data_Barang entries
- Total Stok: Sum of stok_tersedia
- Supplier Aktif: Unique suppliers count
- Kategori Barang: Always 4 (placeholder)

#### Stok Barang Tab:
- Total Stok Masuk: Sum of all stok_masuk
- Total Stok Keluar: Sum of all stok_keluar
- Stok Tersedia: Sum of all stok_akhir
- Nilai Stok: Sum of (stok_akhir × harga_jual)

#### Pemasukan Tab:
- Total Pemasukan: Sum of all harga_total
- Keuntungan Bersih: Sum of all keuntungan_bersih (approved only)
- Total Ditarik: Sum of all total_ditarik
- Sisa Uang: Sum of all sisa_uang

#### Pengeluaran Tab:
- Total Pengeluaran: Sum of all harga_total
- Restock: Sum of harga_total where kategori = "Restock"
- Operasional: Sum of harga_total where kategori = "Operasional"
- Lainnya: Sum of harga_total where kategori = "Lainnya"

---

### 7. Edge Cases & Error Handling

#### Test 7.1: Empty Fields Validation
**Test Steps:**
1. Open any "Tambah" modal
2. Leave required fields empty
3. Click "Simpan"

**Expected Results:**
- ✅ Alert: "Harap isi semua field yang wajib!"
- ✅ No API call made
- ✅ Modal remains open

#### Test 7.2: Dropdown Not Selected
**Test Steps:**
1. Open Pemasukan/Pengeluaran/Stok modal
2. Don't select barang from dropdown
3. Fill other fields
4. Click "Simpan"

**Expected Results:**
- ✅ Alert: "Harap isi semua field yang wajib!"
- ✅ No submission

#### Test 7.3: Negative Values
**Test Steps:**
1. Try entering negative numbers in amount/price fields
2. Submit form

**Expected Results:**
- ✅ Browser validation prevents negative numbers (type="number")
- ✅ Or alert from validation

---

### 8. Console Logging Verification

**Open Browser Developer Tools (F12) and monitor console for:**

#### On Tab Switch:
```
Switching to tab: inventori
loadBarang called
```

#### On Modal Open:
```
Loading barang dropdown for: pemasukan
Barang dropdown loaded: 5 items
```

#### On Data Load:
```
Stok data: {success: true, data: Array(3)}
renderStokTable called, data count: 3
```

#### On Submit:
```
POST http://localhost:3000/api/stok 200 OK
```

---

## Test Completion Checklist

### Basic Functionality:
- [ ] All tabs load without errors
- [ ] Dashboard stats display correctly
- [ ] Tables render data properly
- [ ] Modals open and close

### CRUD Operations:
- [ ] Create: Add new barang
- [ ] Read: View barang in table
- [ ] Delete: Remove barang
- [ ] Create: Add new stok with dropdown
- [ ] Create: Add new pemasukan with dropdown
- [ ] Create: Add new pengeluaran with dropdown

### Business Logic:
- [ ] Auto-calculation: diskon_nominal
- [ ] Auto-calculation: harga_total
- [ ] Auto-calculation: laba_kotor
- [ ] Auto-calculation: stok_akhir
- [ ] Approval: Approve pemasukan with profit
- [ ] Approval: Reject pemasukan without profit
- [ ] Withdrawal: Partial withdrawal
- [ ] Withdrawal: Full withdrawal (status_penarikan = "Lengkap")
- [ ] Withdrawal: Prevent exceeding limit

### UI/UX:
- [ ] Dropdowns load barang items
- [ ] Forms reset after submission
- [ ] Success alerts display
- [ ] Error alerts display
- [ ] Buttons show/hide based on status
- [ ] Pagination works
- [ ] Search/filter works
- [ ] Rupiah formatting correct

### Dashboard:
- [ ] Inventori stats accurate
- [ ] Stok stats accurate
- [ ] Pemasukan stats accurate (sum keuntungan_bersih, total_ditarik, sisa_uang)
- [ ] Pengeluaran stats accurate by category

---

## Known Issues & Limitations

1. **No Edit Functionality**: Currently only Create and Delete are implemented
2. **No User Authentication**: No login system
3. **Client-Side Validation Only**: Some validations rely on HTML5 required attribute
4. **No Confirmation Dialogs**: Delete actions don't ask for confirmation
5. **Static Kategori Options**: Categories are hardcoded in HTML

---

## Next Steps for Full Production

1. **Add Edit Functionality**: Implement update endpoints and edit modals
2. **Add Confirmation Dialogs**: Use custom confirm dialogs for delete actions
3. **Enhance Validation**: Add comprehensive server-side validation
4. **Add User Management**: Implement login/authentication system
5. **Add Export Features**: Excel/PDF export for reports
6. **Add Date Filters**: Filter pemasukan/pengeluaran by date range
7. **Add Charts**: Visualize sales, profit, and expenses trends
8. **Add Search**: Global search across all modules
9. **Optimize Performance**: Implement pagination on backend
10. **Add Audit Log**: Track all user actions for accountability

---

## Bug Reporting Template

**Issue Title:** [Brief description]

**Steps to Reproduce:**
1. [Step 1]
2. [Step 2]
3. [Step 3]

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happened]

**Console Errors:**
```
[Copy console error logs]
```

**Browser:** [Chrome/Firefox/Safari]
**OS:** [Windows/Mac/Linux]
**Timestamp:** [When it occurred]

---

## Success Criteria

✅ **All test scenarios pass without errors**
✅ **Dashboard stats match database totals**
✅ **Approval workflow prevents invalid approvals**
✅ **Withdrawal workflow prevents overdraw**
✅ **All formulas calculate correctly**
✅ **UI is responsive and user-friendly**

---

**Testing Date:** [To be filled]
**Tested By:** [To be filled]
**Status:** Ready for Testing
