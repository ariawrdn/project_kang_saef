// API Base URL
const API_URL = 'http://localhost:3000/api';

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
  
  // Update modal title
  const modalTitle = document.querySelector('#modalBarang .modal-header h2');
  if (modalTitle) modalTitle.textContent = 'Edit Data Barang';
  
  // Open modal
  openAddModal('barang');
}

// ==================== PEMASUKAN ====================
async function loadPemasukan() {
  try {
    const response = await fetch(`${API_URL}/pemasukan`);
    const result = await response.json();
    
    if (result.success) {
      allPemasukan = result.data;
      paginationState.pemasukan.filteredData = allPemasukan;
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
      let selectId = '';
      if (type === 'pemasukan') selectId = 'id_barang_pemasukan';
      else if (type === 'pengeluaran') selectId = 'id_barang_pengeluaran';
      else if (type === 'stok') selectId = 'id_barang_stok';
      
      const select = document.getElementById(selectId);
      
      if (select) {
        select.innerHTML = '<option value="">-- Pilih Barang --</option>' +
          result.data.map(b => `<option value="${b.id_barang}" data-nama="${b.nama_barang}" data-harga="${b.harga_beli}">${b.nama_barang} (${b.id_barang})</option>`).join('');
        console.log('Dropdown loaded:', result.data.length, 'items');
      }
    }
  } catch (error) {
    console.error('Error loading barang dropdown:', error);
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
      alert(isEdit ? 'Data pemasukan berhasil diupdate!' : 'Data pemasukan berhasil ditambahkan!');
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
      alert(isEdit ? 'Data pengeluaran berhasil diupdate!' : 'Data pengeluaran berhasil ditambahkan!');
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
  
  paginationState[type].currentPage = 1;
  changePage(type, 1);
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
  if (!confirm('Hapus data pemasukan ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/pemasukan/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      alert('Data berhasil dihapus!');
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
  if (!confirm('Hapus data pengeluaran ini?')) return;
  
  try {
    const response = await fetch(`${API_URL}/pengeluaran/${id}`, { method: 'DELETE' });
    const result = await response.json();
    
    if (result.success) {
      alert('Data berhasil dihapus!');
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
