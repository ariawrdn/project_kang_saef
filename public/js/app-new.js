// API Base URL
const API_URL = '/api';
// const API_URL = 'https://localhost:3000/api'

// Global data storage
let allBarang = [];
let allPemasukan = [];
let allPengeluaran = [];
let allStok = [];

// Edit mode tracking
let editMode = {
  barang: null,
  pemasukan: null,
  pengeluaran: null,
  stok: null
};

// Pagination state for each table
const paginationState = {
  barang: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  stok: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  pemasukan: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  pengeluaran: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
};

// Sorting state for each table (default: newest first)
const sortingState = {
  barang: 'newest',
  stok: 'newest',
  pemasukan: 'newest',
  pengeluaran: 'newest'
};

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing...');
  
  // Load dashboard stats first
  loadDashboardStats();
  
  // Load initial tab (inventori)
  loadTabData('inventori');
  
  // Tab navigation
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      console.log('Switching to tab:', tabName);
      
      // Remove active class from all tabs and buttons
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      
      // Add active class to clicked tab
      btn.classList.add('active');
      const tabPane = document.getElementById(tabName);
      if (tabPane) {
        tabPane.classList.add('active');
      }
      
      // Load data for the active tab
      loadTabData(tabName);
    });
  });
  
  console.log('Initialization complete');
});

// ==================== MODAL FUNCTIONS ====================
function openAddModal(type) {
  const modalId = `modal${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const modal = document.getElementById(modalId);
  if (!modal) return;
  
  modal.classList.add('show');
  
  // Reset form
  const form = modal.querySelector('form');
  if (form) form.reset();
  
  // Reset info boxes
  if (type === 'pemasukan') {
    document.getElementById('info_stok_pemasukan').style.display = 'none';
    document.getElementById('preview_perhitungan_pemasukan').style.display = 'none';
  } else if (type === 'pengeluaran') {
    document.getElementById('info_stok_pengeluaran').style.display = 'none';
    document.getElementById('preview_perhitungan_pengeluaran').style.display = 'none';
  }
  
  // Load dropdown barang untuk pemasukan, pengeluaran, dan stok
  if (type === 'pemasukan' || type === 'pengeluaran' || type === 'stok') {
    loadBarangDropdown(type);
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('show');
    
    // Reset edit mode when closing modal
    if (modalId === 'modalBarang') {
      editMode.barang = null;
      const modalTitle = modal.querySelector('.modal-header h2');
      if (modalTitle) modalTitle.textContent = 'Tambah Data Barang';
    } else if (modalId === 'modalPemasukan') {
      editMode.pemasukan = null;
      const modalTitle = modal.querySelector('.modal-header h2');
      if (modalTitle) modalTitle.textContent = 'Tambah Data Pemasukan';
    } else if (modalId === 'modalPengeluaran') {
      editMode.pengeluaran = null;
      const modalTitle = modal.querySelector('.modal-header h2');
      if (modalTitle) modalTitle.textContent = 'Tambah Data Pengeluaran';
    } else if (modalId === 'modalStok') {
      editMode.stok = null;
      const modalTitle = modal.querySelector('.modal-header h2');
      if (modalTitle) modalTitle.textContent = 'Tambah Data Stok';
    }
  }
}

// Close modal when clicking outside
window.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('show');
  }
});

// ==================== LOAD TAB DATA ====================
function loadTabData(tabName) {
  console.log('Loading data for tab:', tabName);
  switch(tabName) {
    case 'inventori':
      loadBarang();
      break;
    case 'stok':
      loadStok();
      break;
    case 'pemasukan':
      loadPemasukan();
      break;
    case 'pengeluaran':
      loadPengeluaran();
      break;
    default:
      console.warn('Unknown tab:', tabName);
  }
}

// ==================== DASHBOARD STATS ====================
async function loadDashboardStats() {
  console.log('Loading dashboard stats...');
  try {
    const response = await fetch(`${API_URL}/dashboard`);
    const result = await response.json();
    console.log('Dashboard stats:', result);
    
    if (result.success) {
      const { inventori, stokBarang, pemasukan, pengeluaran } = result.data;
      
      // Update Inventori Stats
      document.getElementById('inv-total-produk').textContent = inventori.totalProduk;
      document.getElementById('inv-nilai-inventori').textContent = formatRupiah(inventori.nilaiInventori);
      document.getElementById('inv-stok-rendah').textContent = inventori.stokRendah;
      document.getElementById('inv-stok-habis').textContent = inventori.stokHabis;
      
      // Update Stok Barang Stats
      document.getElementById('stok-total-penerimaan').textContent = stokBarang.totalPenerimaan;
      document.getElementById('stok-total-unit').textContent = stokBarang.totalUnitMasuk;
      document.getElementById('stok-selesai').textContent = stokBarang.selesaiDiproses;
      document.getElementById('stok-total-supplier').textContent = stokBarang.totalSupplier;
      
      // Update Pemasukan Stats
      document.getElementById('pemasukan-total-penjualan').textContent = pemasukan.totalPenjualan;
      document.getElementById('pemasukan-total-pendapatan').textContent = formatRupiah(pemasukan.totalPendapatan);
      document.getElementById('pemasukan-unit-terjual').textContent = pemasukan.unitTerjual;
      document.getElementById('pemasukan-total-pelanggan').textContent = pemasukan.totalPelanggan;
      
      // Update Pengeluaran Stats
      document.getElementById('pengeluaran-total-pengeluaran').textContent = pengeluaran.totalPengeluaran;
      document.getElementById('pengeluaran-total-biaya').textContent = formatRupiah(pengeluaran.totalBiaya);
      document.getElementById('pengeluaran-menunggu-proses').textContent = pengeluaran.menungguProses;
      document.getElementById('pengeluaran-kategori').textContent = pengeluaran.kategori;
      
      console.log('Dashboard stats updated successfully');
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

// ==================== BARANG ====================
async function loadBarang() {
  console.log('loadBarang called');
  try {
    const response = await fetch(`${API_URL}/barang`);
    const result = await response.json();
    console.log('Barang data:', result);
    
    if (result.success) {
      allBarang = result.data;
      paginationState.barang.filteredData = allBarang;
      // Sort by default (newest first)
      applySorting('barang');
      renderBarangTable();
    }
  } catch (error) {
    console.error('Error loading barang:', error);
  }
}

function renderBarangTable() {
  console.log('renderBarangTable called, data count:', paginationState.barang.filteredData.length);
  const tbody = document.getElementById('tableBarang');
  const { currentPage, entriesPerPage, filteredData } = paginationState.barang;
  
  if (!tbody) {
    console.error('tableBarang element not found!');
    return;
  }
  
  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  const start = (currentPage - 1) * entriesPerPage;
  const end = start + entriesPerPage;
  const pageData = filteredData.slice(start, end);
  
  console.log('Rendering', pageData.length, 'items');
  
  tbody.innerHTML = pageData.map(item => `
    <tr>
      <td>${item.id_barang}</td>
      <td>${item.nama_barang}</td>
      <td>${item.supplier}</td>
      <td>${formatRupiah(item.harga_beli)}</td>
      <td>${item.stok_tersedia} unit</td>
      <td>${item.tanggal_update}</td>
      <td>${item.catatan || '-'}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editBarang('${item.id_barang}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteBarang('${item.id_barang}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
  
  renderPagination('barang');
}

async function submitBarang() {
  const form = document.getElementById('formBarang');
  const formData = {
    nama_barang: document.getElementById('nama_barang').value,
    supplier: document.getElementById('supplier').value,
    harga_beli: document.getElementById('harga_beli').value,
    stok_tersedia: document.getElementById('stok_tersedia')?.value || '0',
    catatan: document.getElementById('catatan_barang')?.value || '',
  };
  
  try {
    // Check if we're in edit mode
    const isEdit = editMode.barang !== null;
    const url = isEdit ? `${API_URL}/barang/${editMode.barang}` : `${API_URL}/barang`;
    const method = isEdit ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert(isEdit ? 'Data barang berhasil diupdate!' : 'Data barang berhasil ditambahkan!');
      closeModal('modalBarang');
      editMode.barang = null; // Reset edit mode
      loadBarang();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function editBarang(idBarang) {
  const item = allBarang.find(b => b.id_barang === idBarang);
  if (!item) return;
  
  // Set edit mode
  editMode.barang = idBarang;
  
  // Fill form with existing data
  document.getElementById('nama_barang').value = item.nama_barang;
  document.getElementById('supplier').value = item.supplier;
  document.getElementById('harga_beli').value = item.harga_beli;
  document.getElementById('stok_tersedia').value = item.stok_tersedia || '0';
  document.getElementById('catatan_barang').value = item.catatan || '';
  // Tidak ada info box khusus barang

  // Open modal setelah data diisi
  const modal = document.getElementById('modalBarang');
  if (modal) {
    modal.classList.add('show');
    // Update modal title
    const modalTitle = modal.querySelector('.modal-header h2');
    if (modalTitle) modalTitle.textContent = 'Edit Data Barang';
  }
}

// ==================== PEMASUKAN ====================
async function loadPemasukan() {
  try {
    const response = await fetch(`${API_URL}/pemasukan`);
    const result = await response.json();
    
    if (result.success) {
      allPemasukan = result.data;
      paginationState.pemasukan.filteredData = allPemasukan;
      // Sort by default (newest first)
      applySorting('pemasukan');
      renderPemasukanTable();
    }
  } catch (error) {
    console.error('Error loading pemasukan:', error);
  }
}

function renderPemasukanTable() {
  const tbody = document.getElementById('tablePemasukan');
  const { currentPage, entriesPerPage, filteredData } = paginationState.pemasukan;
  
  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="12" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  const start = (currentPage - 1) * entriesPerPage;
  const end = start + entriesPerPage;
  const pageData = filteredData.slice(start, end);
  
  tbody.innerHTML = pageData.map(item => {
    const statusClass = item.status_approval === 'Approved' ? 'badge-success' : 
                       item.status_approval === 'Rejected' ? 'badge-danger' : 'badge-warning';
    
    return `
      <tr>
        <td>${item.id_pemasukan}</td>
        <td>${item.tanggal_in}</td>
        <td>${item.nama_barang}</td>
        <td>${item.jumlah_terjual}</td>
        <td>${formatRupiah(item.harga_modal)}</td>
        <td>${formatRupiah(item.harga_jual_satuan)}</td>
        <td>${item.diskon_persen}%</td>
        <td>${formatRupiah(item.harga_jual_total)}</td>
        <td>${formatRupiah(item.laba_kotor)}</td>
        <td><span class="badge ${statusClass}">${item.status_approval}</span></td>
        <td>${formatRupiah(item.total_ditarik)}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="editPemasukan('${item.id_pemasukan}')" title="Edit">
            <i class="fas fa-edit"></i>
          </button>
          ${item.status_approval === 'Pending' ? `
            <button class="btn btn-sm btn-success" onclick="approvePemasukan('${item.id_pemasukan}')" title="Approve">
              <i class="fas fa-check"></i>
            </button>
            <button class="btn btn-sm btn-danger" onclick="rejectPemasukan('${item.id_pemasukan}')" title="Reject">
              <i class="fas fa-times"></i>
            </button>
          ` : item.status_approval === 'Approved' ? `
            <button class="btn btn-sm btn-info" onclick="withdrawPemasukan('${item.id_pemasukan}', ${item.harga_jual_total}, ${item.total_ditarik})" title="Tarik Uang">
              <i class="fas fa-money-bill-wave"></i>
            </button>
          ` : ''}
          <button class="btn btn-sm btn-danger" onclick="deletePemasukan('${item.id_pemasukan}')" title="Hapus">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');
  
  renderPagination('pemasukan');
}

async function loadBarangDropdown(type) {
  console.log('Loading barang dropdown for:', type);
  try {
    const response = await fetch(`${API_URL}/barang`);
    const result = await response.json();
    
    if (result.success) {
      // Store in global for quick access
      allBarang = result.data;
      
      let selectId = '';
      if (type === 'pemasukan') selectId = 'id_barang_pemasukan';
      else if (type === 'pengeluaran') selectId = 'id_barang_pengeluaran';
      else if (type === 'stok') selectId = 'id_barang_stok';
      
      const select = document.getElementById(selectId);
      
      if (select) {
        select.innerHTML = '<option value="">-- Pilih Barang --</option>' +
          result.data.map(b => `<option value="${b.id_barang}" 
            data-nama="${b.nama_barang}" 
            data-harga="${b.harga_beli}"
            data-stok="${b.stok_tersedia}"
          >${b.nama_barang} (${b.id_barang}) - Stok: ${b.stok_tersedia}</option>`).join('');
        console.log('Dropdown loaded:', result.data.length, 'items');
      }
    }
  } catch (error) {
    console.error('Error loading barang dropdown:', error);
  }
}

// ==================== AUTO-FILL & REAL-TIME INFO ====================

function updateStokInfo(type) {
  let selectId, infoBoxId, stokSpanId, hargaSpanId;
  
  if (type === 'pemasukan') {
    selectId = 'id_barang_pemasukan';
    infoBoxId = 'info_stok_pemasukan';
    stokSpanId = 'stok_tersedia_pemasukan';
    hargaSpanId = 'harga_modal_pemasukan';
  } else if (type === 'pengeluaran') {
    selectId = 'id_barang_pengeluaran';
    infoBoxId = 'info_stok_pengeluaran';
    stokSpanId = 'stok_tersedia_pengeluaran';
    hargaSpanId = 'harga_beli_pengeluaran';
  }
  
  const select = document.getElementById(selectId);
  const selectedOption = select.options[select.selectedIndex];
  const infoBox = document.getElementById(infoBoxId);
  
  if (select.value && selectedOption) {
    const stok = selectedOption.getAttribute('data-stok') || '0';
    const harga = selectedOption.getAttribute('data-harga') || '0';
    
    // Update info display
    document.getElementById(stokSpanId).textContent = stok;
    document.getElementById(hargaSpanId).textContent = formatRupiah(harga);
    
    // Show info box
    infoBox.style.display = 'block';
    
    // Auto-fill harga for pengeluaran
    if (type === 'pengeluaran') {
      document.getElementById('harga_satuan_pengeluaran').value = harga;
    }
    
    // Trigger calculation
    if (type === 'pemasukan') {
      calculatePreviewPemasukan();
    } else if (type === 'pengeluaran') {
      calculatePreviewPengeluaran();
    }
  } else {
    infoBox.style.display = 'none';
  }
}

function validateStokPemasukan() {
  const select = document.getElementById('id_barang_pemasukan');
  const selectedOption = select.options[select.selectedIndex];
  const jumlahInput = document.getElementById('jumlah_terjual');
  
  if (select.value && selectedOption) {
    const stokTersedia = parseInt(selectedOption.getAttribute('data-stok') || '0');
    const jumlahTerjual = parseInt(jumlahInput.value || '0');
    
    if (jumlahTerjual > stokTersedia) {
      jumlahInput.style.borderColor = 'red';
      jumlahInput.title = `Stok tidak cukup! Maksimal: ${stokTersedia}`;
    } else {
      jumlahInput.style.borderColor = '';
      jumlahInput.title = '';
    }
  }
  
  calculatePreviewPemasukan();
}

function calculatePreviewPemasukan() {
  const select = document.getElementById('id_barang_pemasukan');
  const selectedOption = select.options[select.selectedIndex];
  const jumlah = parseInt(document.getElementById('jumlah_terjual').value || '0');
  const hargaJual = parseFloat(document.getElementById('harga_jual_satuan').value || '0');
  const diskon = parseFloat(document.getElementById('diskon_persen').value || '0');
  
  const previewBox = document.getElementById('preview_perhitungan_pemasukan');
  
  if (select.value && jumlah > 0 && hargaJual > 0) {
    const hargaModal = parseFloat(selectedOption.getAttribute('data-harga') || '0');
    
    const subtotal = hargaJual * jumlah;
    const diskonNominal = subtotal * (diskon / 100);
    const totalPenjualan = subtotal - diskonNominal;
    const totalModal = hargaModal * jumlah;
    const laba = totalPenjualan - totalModal;
    
    // Update preview
    document.getElementById('preview_subtotal_pemasukan').textContent = formatRupiah(subtotal);
    document.getElementById('preview_diskon_pemasukan').textContent = formatRupiah(diskonNominal);
    document.getElementById('preview_total_pemasukan').textContent = formatRupiah(totalPenjualan);
    document.getElementById('preview_laba_pemasukan').textContent = formatRupiah(laba);
    document.getElementById('preview_laba_pemasukan').style.color = laba >= 0 ? '#388e3c' : '#d32f2f';
    
    previewBox.style.display = 'block';
  } else {
    previewBox.style.display = 'none';
  }
}

function calculatePreviewPengeluaran() {
  const select = document.getElementById('id_barang_pengeluaran');
  const selectedOption = select.options[select.selectedIndex];
  const jumlah = parseInt(document.getElementById('jumlah_barang_pengeluaran').value || '0');
  const hargaSatuan = parseFloat(document.getElementById('harga_satuan_pengeluaran').value || '0');
  const kategori = document.getElementById('kategori_pengeluaran').value;
  
  const previewBox = document.getElementById('preview_perhitungan_pengeluaran');
  
  if (select.value && jumlah > 0 && hargaSatuan > 0) {
    const stokSekarang = parseInt(selectedOption.getAttribute('data-stok') || '0');
    const totalBiaya = hargaSatuan * jumlah;
    
    // Update total
    document.getElementById('preview_total_pengeluaran').textContent = formatRupiah(totalBiaya);
    
    // Calculate new stock based on category
    const kategoriTambahStok = ['Market', 'Non Market'];
    let stokBaru = stokSekarang;
    
    if (kategoriTambahStok.includes(kategori)) {
      stokBaru = stokSekarang + jumlah;
      document.getElementById('preview_stok_baru_pengeluaran').style.display = 'flex';
      document.getElementById('stok_baru_pengeluaran').textContent = `${stokBaru} unit (+${jumlah})`;
      document.getElementById('stok_baru_pengeluaran').style.color = '#388e3c';
    } else {
      document.getElementById('preview_stok_baru_pengeluaran').style.display = 'none';
    }
    
    previewBox.style.display = 'block';
  } else {
    previewBox.style.display = 'none';
  }
}

async function submitPemasukan() {
  const idBarang = document.getElementById('id_barang_pemasukan').value;
  const hargaJualSatuan = document.getElementById('harga_jual_satuan').value;
  const jumlahTerjual = document.getElementById('jumlah_terjual').value;
  const diskonPersen = document.getElementById('diskon_persen')?.value || '0';
  const kategori = document.getElementById('kategori_pemasukan').value;
  const metodePembayaran = document.getElementById('metode_pembayaran').value;
  const catatan = document.getElementById('catatan_pemasukan')?.value || '';
  
  if (!idBarang || !hargaJualSatuan || !jumlahTerjual) {
    alert('Harap isi semua field yang wajib!');
    return;
  }

  // Validasi stok tidak boleh kurang dari jumlah terjual
  const select = document.getElementById('id_barang_pemasukan');
  const selectedOption = select.options[select.selectedIndex];
  const stokTersedia = parseInt(selectedOption.getAttribute('data-stok') || '0');
  if (parseInt(jumlahTerjual) > stokTersedia) {
    alert(`Jumlah terjual tidak boleh melebihi stok tersedia!\nStok tersedia: ${stokTersedia}`);
    document.getElementById('jumlah_terjual').focus();
    return;
  }
  
  const formData = {
    id_barang: idBarang,
    harga_jual_satuan: hargaJualSatuan,
    jumlah_terjual: jumlahTerjual,
    diskon_persen: diskonPersen,
    kategori: kategori,
    metode_pembayaran: metodePembayaran,
    catatan: catatan,
  };
  
  try {
    const isEdit = editMode.pemasukan !== null;
    const url = isEdit ? `${API_URL}/pemasukan/${editMode.pemasukan}` : `${API_URL}/pemasukan`;
    const method = isEdit ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Show detailed message with stock info
      let message = isEdit ? 'Data pemasukan berhasil diupdate!' : 'Data pemasukan berhasil ditambahkan!';
      if (result.stok_sebelum !== undefined && result.stok_sesudah !== undefined) {
        message += `\n\n📦 Stok: ${result.stok_sebelum} → ${result.stok_sesudah} unit`;
      }
      if (result.stok_adjustment !== undefined) {
        message += `\nPenyesuaian: ${result.stok_adjustment > 0 ? '+' : ''}${result.stok_adjustment} unit`;
      }
      alert(message);
      closeModal('modalPemasukan');
      editMode.pemasukan = null;
      loadPemasukan();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function editPemasukan(idPemasukan) {
  const item = allPemasukan.find(p => p.id_pemasukan === idPemasukan);
  if (!item) return;
  
  // Set edit mode
  editMode.pemasukan = idPemasukan;
  
  // Fill form with existing data
  loadBarangDropdown('pemasukan').then(() => {
    document.getElementById('id_barang_pemasukan').value = item.id_barang || '';
    document.getElementById('harga_jual_satuan').value = item.harga_jual_satuan;
    document.getElementById('jumlah_terjual').value = item.jumlah_terjual;
    document.getElementById('diskon_persen').value = item.diskon_persen || '0';
    document.getElementById('kategori_pemasukan').value = item.kategori || '';
    document.getElementById('metode_pembayaran').value = item.metode_pembayaran || '';
    document.getElementById('catatan_pemasukan').value = item.catatan || '';
    // Trigger info & preview update
    updateStokInfo('pemasukan');
    validateStokPemasukan();
    calculatePreviewPemasukan();
  });
  
  // Update modal title
  const modalTitle = document.querySelector('#modalPemasukan .modal-header h2');
  if (modalTitle) modalTitle.textContent = 'Edit Data Pemasukan';
  
  // Open modal
  document.getElementById('modalPemasukan').classList.add('show');
}

async function approvePemasukan(id) {
  if (!confirm('Approve pemasukan ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/pemasukan/${id}/approve`, {
      method: 'POST',
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert('Pemasukan berhasil di-approve!');
      loadPemasukan();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function rejectPemasukan(id) {
  if (!confirm('Reject pemasukan ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/pemasukan/${id}/reject`, {
      method: 'POST',
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert('Pemasukan di-reject!');
      loadPemasukan();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function withdrawPemasukan(id, totalPenjualan, totalDitarik) {
  const sisa = totalPenjualan - totalDitarik;
  const jumlah = prompt(`Masukkan jumlah penarikan (Sisa: Rp ${formatRupiah(sisa)}):`);
  
  if (!jumlah || isNaN(jumlah) || parseFloat(jumlah) <= 0) {
    alert('Jumlah tidak valid!');
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/pemasukan/${id}/withdraw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jumlah_penarikan: parseFloat(jumlah) }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert(`Penarikan berhasil! Total ditarik: ${formatRupiah(result.total_ditarik)}`);
      loadPemasukan();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

// ==================== PENGELUARAN ====================
async function loadPengeluaran() {
  try {
    const response = await fetch(`${API_URL}/pengeluaran`);
    const result = await response.json();
    
    if (result.success) {
      allPengeluaran = result.data;
      paginationState.pengeluaran.filteredData = allPengeluaran;
      // Sort by default (newest first)
      applySorting('pengeluaran');
      renderPengeluaranTable();
    }
  } catch (error) {
    console.error('Error loading pengeluaran:', error);
  }
}

function renderPengeluaranTable() {
  const tbody = document.getElementById('tablePengeluaran');
  const { currentPage, entriesPerPage, filteredData } = paginationState.pengeluaran;
  
  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  const start = (currentPage - 1) * entriesPerPage;
  const end = start + entriesPerPage;
  const pageData = filteredData.slice(start, end);
  
  tbody.innerHTML = pageData.map(item => `
    <tr>
      <td>${item.id_pengeluaran}</td>
      <td>${item.tanggal_out}</td>
      <td>${item.nama_barang}</td>
      <td>${item.jumlah_barang}</td>
      <td>${formatRupiah(item.harga_satuan)}</td>
      <td>${formatRupiah(item.harga_total)}</td>
      <td><span class="badge badge-info">${item.kategori}</span></td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editPengeluaran('${item.id_pengeluaran}')" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="deletePengeluaran('${item.id_pengeluaran}')" title="Hapus">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
  
  renderPagination('pengeluaran');
}

async function submitPengeluaran() {
  const idBarang = document.getElementById('id_barang_pengeluaran').value;
  const jumlahBarang = document.getElementById('jumlah_barang_pengeluaran').value;
  const hargaSatuan = document.getElementById('harga_satuan_pengeluaran').value;
  const kategori = document.getElementById('kategori_pengeluaran').value;
  const catatan = document.getElementById('catatan_pengeluaran')?.value || '';
  
  if (!idBarang || !jumlahBarang || !hargaSatuan || !kategori) {
    alert('Harap isi semua field yang wajib!');
    return;
  }
  
  const formData = {
    id_barang: idBarang,
    jumlah_barang: jumlahBarang,
    harga_satuan: hargaSatuan,
    kategori: kategori,
    catatan: catatan,
  };
  
  try {
    const isEdit = editMode.pengeluaran !== null;
    const url = isEdit ? `${API_URL}/pengeluaran/${editMode.pengeluaran}` : `${API_URL}/pengeluaran`;
    const method = isEdit ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    
    const result = await response.json();
    
    if (result.success) {
      // Show detailed message with stock info
      let message = isEdit ? 'Data pengeluaran berhasil diupdate!' : 'Data pengeluaran berhasil ditambahkan!';
      if (result.stok_sebelum !== undefined && result.stok_sesudah !== undefined) {
        message += `\n\n📦 Stok: ${result.stok_sebelum} → ${result.stok_sesudah} unit`;
      }
      if (result.stok_tetap !== undefined) {
        message += `\n\n📦 Stok tetap: ${result.stok_tetap} unit\n(Kategori "${kategori}" tidak mempengaruhi stok)`;
      }
      alert(message);
      closeModal('modalPengeluaran');
      editMode.pengeluaran = null;
      loadPengeluaran();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function editPengeluaran(idPengeluaran) {
  const item = allPengeluaran.find(p => p.id_pengeluaran === idPengeluaran);
  if (!item) return;
  
  // Set edit mode
  editMode.pengeluaran = idPengeluaran;
  
  // Fill form with existing data
  loadBarangDropdown('pengeluaran').then(() => {
    document.getElementById('id_barang_pengeluaran').value = item.id_barang || '';
    document.getElementById('jumlah_barang_pengeluaran').value = item.jumlah_barang;
    document.getElementById('harga_satuan_pengeluaran').value = item.harga_satuan;
    document.getElementById('kategori_pengeluaran').value = item.kategori;
    document.getElementById('catatan_pengeluaran').value = item.catatan || '';
    // Trigger info & preview update
    updateStokInfo('pengeluaran');
    calculatePreviewPengeluaran();
  });
  
  // Update modal title
  const modalTitle = document.querySelector('#modalPengeluaran .modal-header h2');
  if (modalTitle) modalTitle.textContent = 'Edit Data Pengeluaran';
  
  // Open modal
  document.getElementById('modalPengeluaran').classList.add('show');
}

// ==================== STOK ====================
async function loadStok() {
  console.log('loadStok called');
  try {
    const response = await fetch(`${API_URL}/stok`);
    const result = await response.json();
    console.log('Stok data:', result);
    
    if (result.success) {
      allStok = result.data;
      paginationState.stok.filteredData = allStok;
      // Sort by default (newest first)
      applySorting('stok');
      renderStokTable();
    }
  } catch (error) {
    console.error('Error loading stok:', error);
  }
}

function renderStokTable() {
  console.log('renderStokTable called, data count:', paginationState.stok.filteredData.length);
  const tbody = document.getElementById('tableStok');
  const { currentPage, entriesPerPage, filteredData } = paginationState.stok;
  
  if (!tbody) {
    console.error('tableStok element not found!');
    return;
  }
  
  if (filteredData.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  const start = (currentPage - 1) * entriesPerPage;
  const end = start + entriesPerPage;
  const pageData = filteredData.slice(start, end);
  
  tbody.innerHTML = pageData.map(item => `
    <tr>
      <td>${item.id_stok}</td>
      <td>${item.tanggal}</td>
      <td>${item.nama_barang}</td>
      <td>${item.stok_awal}</td>
      <td>${item.stok_masuk}</td>
      <td>${item.stok_keluar}</td>
      <td>${item.stok_akhir}</td>
      <td>${formatRupiah(item.harga_beli)}</td>
      <td>${formatRupiah(item.harga_jual)}</td>
      <td>${item.kategori}</td>
      <td>
        <button class="btn btn-sm btn-primary" onclick="editStok('${item.id_stok}')" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteStok('${item.id_stok}')" title="Hapus">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
  
  renderPagination('stok');
}

async function submitStok() {
  const idBarang = document.getElementById('id_barang_stok').value;
  const stokAwal = document.getElementById('stok_awal').value;
  const stokMasuk = document.getElementById('stok_masuk').value;
  const stokKeluar = document.getElementById('stok_keluar').value;
  const hargaBeli = document.getElementById('harga_beli_stok').value;
  const hargaJual = document.getElementById('harga_jual_stok').value;
  const kategori = document.getElementById('kategori_stok').value;
  const catatan = document.getElementById('catatan_stok')?.value || '';
  
  if (!idBarang || !stokAwal || !hargaBeli || !hargaJual || !kategori) {
    alert('Harap isi semua field yang wajib!');
    return;
  }
  
  const formData = {
    id_barang: idBarang,
    stok_awal: stokAwal,
    stok_masuk: stokMasuk || '0',
    stok_keluar: stokKeluar || '0',
    harga_beli: hargaBeli,
    harga_jual: hargaJual,
    kategori: kategori,
    catatan: catatan,
  };
  
  try {
    const isEdit = editMode.stok !== null;
    const url = isEdit ? `${API_URL}/stok/${editMode.stok}` : `${API_URL}/stok`;
    const method = isEdit ? 'PUT' : 'POST';
    
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert(isEdit ? 'Data stok berhasil diupdate!' : 'Data stok berhasil ditambahkan!');
      closeModal('modalStok');
      editMode.stok = null;
      loadStok();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

function editStok(idStok) {
  const item = allStok.find(s => s.id_stok === idStok);
  if (!item) return;
  
  // Set edit mode
  editMode.stok = idStok;
  
  // Fill form with existing data
  loadBarangDropdown('stok').then(() => {
    document.getElementById('id_barang_stok').value = item.id_barang || '';
    document.getElementById('stok_awal').value = item.stok_awal;
    document.getElementById('stok_masuk').value = item.stok_masuk || '0';
    document.getElementById('stok_keluar').value = item.stok_keluar || '0';
    document.getElementById('harga_beli_stok').value = item.harga_beli;
    document.getElementById('harga_jual_stok').value = item.harga_jual;
    document.getElementById('kategori_stok').value = item.kategori;
    document.getElementById('catatan_stok').value = item.catatan || '';
    // Tidak ada info box khusus stok, tapi bisa tambahkan trigger preview jika ada
  });
  
  // Update modal title
  const modalTitle = document.querySelector('#modalStok .modal-header h2');
  if (modalTitle) modalTitle.textContent = 'Edit Data Stok';
  
  // Open modal
  document.getElementById('modalStok').classList.add('show');
}

// ==================== HELPER FUNCTIONS ====================
function formatRupiah(angka) {
  const number = parseFloat(angka) || 0;
  return 'Rp ' + number.toLocaleString('id-ID');
}

function renderPagination(type) {
  const { currentPage, entriesPerPage, filteredData } = paginationState[type];
  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  
  const start = (currentPage - 1) * entriesPerPage + 1;
  const end = Math.min(currentPage * entriesPerPage, filteredData.length);
  
  // Update info
  const infoId = `paginationInfo${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const infoEl = document.getElementById(infoId);
  if (infoEl) {
    infoEl.textContent = `Showing ${start} to ${end} of ${filteredData.length} entries`;
  }
  
  // Render pagination buttons
  const paginationId = `pagination${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const paginationEl = document.getElementById(paginationId);
  
  if (!paginationEl) return;
  
  let html = '';
  
  // Previous button
  html += `<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage('${type}', ${currentPage - 1})">Previous</button>`;
  
  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === currentPage) {
      html += `<button class="pagination-btn active">${i}</button>`;
    } else if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      html += `<button class="pagination-btn" onclick="changePage('${type}', ${i})">${i}</button>`;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      html += `<span>...</span>`;
    }
  }
  
  // Next button
  html += `<button class="pagination-btn" ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''} onclick="changePage('${type}', ${currentPage + 1})">Next</button>`;
  
  paginationEl.innerHTML = html;
}

function changePage(type, page) {
  paginationState[type].currentPage = page;
  
  switch(type) {
    case 'barang': renderBarangTable(); break;
    case 'stok': renderStokTable(); break;
    case 'pemasukan': renderPemasukanTable(); break;
    case 'pengeluaran': renderPengeluaranTable(); break;
  }
}

function changeEntries(type) {
  const selectId = `entries${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const entries = parseInt(document.getElementById(selectId).value);
  paginationState[type].entriesPerPage = entries;
  paginationState[type].currentPage = 1;
  changePage(type, 1);
}

function searchTable(type) {
  const searchId = `search${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const query = document.getElementById(searchId).value.toLowerCase();
  
  let allData = [];
  switch(type) {
    case 'barang': allData = allBarang; break;
    case 'stok': allData = allStok; break;
    case 'pemasukan': allData = allPemasukan; break;
    case 'pengeluaran': allData = allPengeluaran; break;
  }
  
  paginationState[type].filteredData = allData.filter(item => {
    return Object.values(item).some(val => 
      String(val).toLowerCase().includes(query)
    );
  });
  
  // Apply current sorting after search
  applySorting(type);
  paginationState[type].currentPage = 1;
  changePage(type, 1);
}

// ==================== SORTING FUNCTIONS ====================
function toggleSorting(type) {
  sortingState[type] = sortingState[type] === 'newest' ? 'oldest' : 'newest';
  applySorting(type);
  
  // Update button icon
  const btnId = `sortBtn${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const btn = document.getElementById(btnId);
  if (btn) {
    const icon = btn.querySelector('i');
    if (sortingState[type] === 'newest') {
      icon.className = 'fas fa-sort-amount-down';
      btn.title = 'Urutkan: Terbaru ke Terlama';
    } else {
      icon.className = 'fas fa-sort-amount-up';
      btn.title = 'Urutkan: Terlama ke Terbaru';
    }
  }
  
  // Re-render table
  switch(type) {
    case 'barang': renderBarangTable(); break;
    case 'stok': renderStokTable(); break;
    case 'pemasukan': renderPemasukanTable(); break;
    case 'pengeluaran': renderPengeluaranTable(); break;
  }
}

function applySorting(type) {
  const order = sortingState[type];
  const data = paginationState[type].filteredData;
  
  if (!data || data.length === 0) return;
  
  // Get ID field name based on type
  let idField;
  switch(type) {
    case 'barang': idField = 'id_barang'; break;
    case 'stok': idField = 'id_stok'; break;
    case 'pemasukan': idField = 'id_pemasukan'; break;
    case 'pengeluaran': idField = 'id_pengeluaran'; break;
    default: return;
  }
  
  // Sort data
  paginationState[type].filteredData.sort((a, b) => {
    const idA = a[idField] || '';
    const idB = b[idField] || '';
    
    // Extract number from ID (e.g., MSK-001 -> 1)
    const numA = parseInt(idA.split('-')[1]) || 0;
    const numB = parseInt(idB.split('-')[1]) || 0;
    
    if (order === 'newest') {
      return numB - numA; // Descending (newest first)
    } else {
      return numA - numB; // Ascending (oldest first)
    }
  });
}

// ==================== DELETE FUNCTIONS ====================
async function deleteBarang(id) {
  if (!confirm('Hapus data barang ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/barang/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      alert('Data berhasil dihapus!');
      loadBarang();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function deletePemasukan(id) {
  if (!confirm('Hapus data pemasukan ini?\n\nStok akan dikembalikan.')) return;
  
  try {
    const response = await fetch(`${API_URL}/pemasukan/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      let message = 'Data berhasil dihapus!';
      if (result.stok_dikembalikan) {
        message += `\n\n✅ Stok dikembalikan: +${result.stok_dikembalikan} unit`;
      }
      alert(message);
      loadPemasukan();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function deletePengeluaran(id) {
  if (!confirm('Hapus data pengeluaran ini?\n\nStok mungkin akan disesuaikan.')) return;
  
  try {
    const response = await fetch(`${API_URL}/pengeluaran/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      let message = 'Data berhasil dihapus!';
      if (result.stok_dikurangi) {
        message += `\n\n✅ Stok dikurangi: -${result.stok_dikurangi} unit`;
      }
      alert(message);
      loadPengeluaran();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}

async function deleteStok(id) {
  if (!confirm('Hapus data stok ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/stok/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      alert('Data berhasil dihapus!');
      loadStok();
      loadDashboardStats();
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    alert('Error: ' + error.message);
  }
}
