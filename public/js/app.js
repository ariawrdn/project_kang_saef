// API Base URL
const API_URL = '/api';
// const API_URL = 'https://localhost:3000/api';

// Pagination state for each table
const paginationState = {
  barang: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  stok: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  pemasukan: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
  pengeluaran: { currentPage: 1, entriesPerPage: 10, filteredData: [] },
};

// Original data storage
const originalData = {
  barang: [],
  stok: [],
  pemasukan: [],
  pengeluaran: [],
};

// ==================== TAB NAVIGATION ====================
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.getAttribute('data-tab');
    
    // Remove active class from all tabs and buttons
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    
    // Add active class to clicked tab
    btn.classList.add('active');
    document.getElementById(tabName).classList.add('active');
    
    // Load data for the active tab
    loadTabData(tabName);
  });
});

// ==================== MODAL FUNCTIONS ====================
function openAddModal(type) {
  const modalId = `modal${type.charAt(0).toUpperCase() + type.slice(1)}`;
  const modal = document.getElementById(modalId);
  modal.classList.add('show');
  
  // Reset form
  const form = modal.querySelector('form');
  if (form) form.reset();
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.classList.remove('show');
}

// Close modal when clicking outside
window.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('show');
  }
});

// ==================== LOAD DASHBOARD STATS ====================
async function loadDashboardStats() {
  try {
    const [barangRes, stokRes, pemasukanRes] = await Promise.all([
      fetch(`${API_URL}/barang`),
      fetch(`${API_URL}/stok`),
      fetch(`${API_URL}/pemasukan`)
    ]);
    
    const barang = await barangRes.json();
    const stok = await stokRes.json();
    const pemasukan = await pemasukanRes.json();
    
    // Total Inventori (jumlah jenis produk)
    const totalInventori = barang.success ? barang.data.length : 0;
    document.getElementById('totalInventori').textContent = totalInventori;
    
    // Total Stok (jumlah unit tersedia)
    const totalStok = stok.success ? stok.data.reduce((sum, item) => sum + parseInt(item.stok_akhir || 0), 0) : 0;
    document.getElementById('totalStok').textContent = totalStok + ' unit';
    
    // Penjualan Bulan Ini
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const penjualanBulan = pemasukan.success ? pemasukan.data
      .filter(item => {
        const itemDate = new Date(item.tanggal_in);
        return itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear;
      })
      .reduce((sum, item) => sum + parseInt(item.harga_jual_total || 0), 0) : 0;
    document.getElementById('penjualanBulan').textContent = formatRupiah(penjualanBulan);
    
    // Perlu Restok (stok < 10)
    const perluRestok = stok.success ? stok.data.filter(item => parseInt(item.stok_akhir || 0) < 10).length : 0;
    document.getElementById('perluRestok').textContent = perluRestok;
    
  } catch (error) {
    console.error('Error loading dashboard stats:', error);
  }
}

// ==================== PAGINATION & SEARCH ====================
function changeEntries(type) {
  const entriesSelect = document.getElementById(`entries${type.charAt(0).toUpperCase() + type.slice(1)}`);
  paginationState[type].entriesPerPage = parseInt(entriesSelect.value);
  paginationState[type].currentPage = 1;
  renderTable(type);
}

function searchTable(type) {
  const searchInput = document.getElementById(`search${type.charAt(0).toUpperCase() + type.slice(1)}`);
  const searchTerm = searchInput.value.toLowerCase();
  
  if (searchTerm === '') {
    paginationState[type].filteredData = [...originalData[type]];
  } else {
    paginationState[type].filteredData = originalData[type].filter(item => {
      return Object.values(item).some(value => 
        String(value).toLowerCase().includes(searchTerm)
      );
    });
  }
  
  paginationState[type].currentPage = 1;
  renderTable(type);
}

function renderPagination(type) {
  const state = paginationState[type];
  const totalPages = Math.ceil(state.filteredData.length / state.entriesPerPage);
  const paginationContainer = document.getElementById(`pagination${type.charAt(0).toUpperCase() + type.slice(1)}`);
  
  let html = '';
  
  // Previous button
  html += `<button onclick="changePage('${type}', ${state.currentPage - 1})" ${state.currentPage === 1 ? 'disabled' : ''}>Previous</button>`;
  
  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= state.currentPage - 1 && i <= state.currentPage + 1)) {
      html += `<button onclick="changePage('${type}', ${i})" class="${i === state.currentPage ? 'active' : ''}">${i}</button>`;
    } else if (i === state.currentPage - 2 || i === state.currentPage + 2) {
      html += `<button disabled>...</button>`;
    }
  }
  
  // Next button
  html += `<button onclick="changePage('${type}', ${state.currentPage + 1})" ${state.currentPage === totalPages || totalPages === 0 ? 'disabled' : ''}>Next</button>`;
  
  paginationContainer.innerHTML = html;
  
  // Update info
  const start = (state.currentPage - 1) * state.entriesPerPage + 1;
  const end = Math.min(state.currentPage * state.entriesPerPage, state.filteredData.length);
  const infoContainer = document.getElementById(`paginationInfo${type.charAt(0).toUpperCase() + type.slice(1)}`);
  infoContainer.textContent = `Showing ${state.filteredData.length > 0 ? start : 0} to ${end} of ${state.filteredData.length} entries`;
}

function changePage(type, page) {
  const state = paginationState[type];
  const totalPages = Math.ceil(state.filteredData.length / state.entriesPerPage);
  
  if (page >= 1 && page <= totalPages) {
    state.currentPage = page;
    renderTable(type);
  }
}

// ==================== LOAD TAB DATA ====================
function loadTabData(tabName) {
  switch (tabName) {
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
  }
}

// ==================== RENDER TABLE ====================
function renderTable(type) {
  const state = paginationState[type];
  const start = (state.currentPage - 1) * state.entriesPerPage;
  const end = start + state.entriesPerPage;
  const pageData = state.filteredData.slice(start, end);
  
  switch(type) {
    case 'barang':
      renderBarangTable(pageData);
      break;
    case 'stok':
      renderStokTable(pageData);
      break;
    case 'pemasukan':
      renderPemasukanTable(pageData);
      break;
    case 'pengeluaran':
      renderPengeluaranTable(pageData);
      break;
  }
  
  renderPagination(type);
}

// ==================== DATA BARANG ====================
async function loadBarang() {
  try {
    const response = await fetch(`${API_URL}/barang`);
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      originalData.barang = result.data;
      paginationState.barang.filteredData = [...result.data];
      paginationState.barang.currentPage = 1;
      renderTable('barang');
    } else {
      document.getElementById('tableBarang').innerHTML = '<tr><td colspan="7" class="text-center">Tidak ada data</td></tr>';
    }
  } catch (error) {
    console.error('Error loading barang:', error);
    document.getElementById('tableBarang').innerHTML = '<tr><td colspan="7" class="text-center">Error loading data</td></tr>';
  }
}

function renderBarangTable(data) {
  const tbody = document.getElementById('tableBarang');
  
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  tbody.innerHTML = data.map(item => `
    <tr>
      <td>${item.id_barang || '-'}</td>
      <td><strong>${item.nama_barang || '-'}</strong></td>
      <td>${item.supplier || '-'}</td>
      <td>${formatRupiah(item.harga_beli || 0)}</td>
      <td>${item.tanggal_update || '-'}</td>
      <td>${item.catatan || '-'}</td>
      <td>
        <button class="btn btn-warning" onclick="openEditModal('barang','${item.id_barang}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-danger" onclick="deleteBarang('${item.id_barang}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

async function submitBarang() {
  const nama_barang = document.getElementById('nama_barang').value;
  const supplier = document.getElementById('supplier').value;
  const harga_beli = document.getElementById('harga_beli').value;
  const catatan = document.getElementById('catatan_barang').value;
  
  if (!nama_barang || !supplier || !harga_beli) {
    Swal.fire({
      icon: 'warning',
      title: 'Data Tidak Lengkap',
      text: 'Mohon isi semua field yang diperlukan',
    });
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/barang`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama_barang, supplier, harga_beli, catatan }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Produk berhasil ditambahkan',
        timer: 2000,
        showConfirmButton: false,
      });
      closeModal('modalBarang');
      loadBarang();
      loadDashboardStats();
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal!',
      text: error.message || 'Terjadi kesalahan saat menambahkan produk',
    });
  }
}

async function deleteBarang(id) {
  const result = await Swal.fire({
    title: 'Hapus Produk?',
    text: 'Data yang dihapus tidak dapat dikembalikan!',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Ya, Hapus!',
    cancelButtonText: 'Batal',
  });
  
  if (result.isConfirmed) {
    try {
      const response = await fetch(`${API_URL}/barang/${id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      
      if (data.success) {
        Swal.fire({
          icon: 'success',
          title: 'Terhapus!',
          text: 'Produk berhasil dihapus',
          timer: 2000,
          showConfirmButton: false,
        });
        loadBarang();
        loadDashboardStats();
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: error.message || 'Terjadi kesalahan saat menghapus produk',
      });
    }
  }
}

// ==================== STOK BARANG ====================
async function loadStok() {
  try {
    const response = await fetch(`${API_URL}/stok`);
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      originalData.stok = result.data;
      paginationState.stok.filteredData = [...result.data];
      paginationState.stok.currentPage = 1;
      renderTable('stok');
    } else {
      document.getElementById('tableStok').innerHTML = '<tr><td colspan="10" class="text-center">Tidak ada data</td></tr>';
    }
  } catch (error) {
    console.error('Error loading stok:', error);
    document.getElementById('tableStok').innerHTML = '<tr><td colspan="10" class="text-center">Error loading data</td></tr>';
  }
}

function renderStokTable(data) {
  const tbody = document.getElementById('tableStok');
  
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  tbody.innerHTML = data.map(item => {
    const stokAkhir = parseInt(item.stok_akhir || 0);
    let statusBadge = '';
    
    if (stokAkhir === 0) {
      statusBadge = '<span class="badge badge-danger">Habis</span>';
    } else if (stokAkhir < 10) {
      statusBadge = '<span class="badge badge-warning">Stok Rendah</span>';
    } else {
      statusBadge = '<span class="badge badge-success">Tersedia</span>';
    }
    
    return `
      <tr>
        <td>${item.id_stok || '-'}</td>
        <td>${item.tanggal || '-'}</td>
        <td><strong>${item.nama_barang || '-'}</strong></td>
        <td>${item.stok_awal || 0}</td>
        <td>${item.stok_masuk || 0}</td>
        <td>${item.stok_keluar || 0}</td>
        <td><strong>${item.stok_akhir || 0} unit</strong></td>
        <td>${formatRupiah(item.harga_jual || 0)}</td>
        <td>${item.kategori || '-'}</td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn btn-warning" onclick="openEditModal('stok','${item.id_stok}')">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-danger" onclick="deleteStok('${item.id_stok}')">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function submitStok() {
  const nama_barang = document.getElementById('nama_barang_stok').value;
  const stok_awal = document.getElementById('stok_awal').value;
  const stok_masuk = document.getElementById('stok_masuk').value;
  const stok_keluar = document.getElementById('stok_keluar').value;
  const harga_jual = document.getElementById('harga_jual').value;
  const kategori = document.getElementById('kategori_stok').value;
  const catatan = document.getElementById('catatan_stok').value;
  
  if (!nama_barang || !harga_jual) {
    Swal.fire({
      icon: 'warning',
      title: 'Data Tidak Lengkap',
      text: 'Mohon isi nama barang dan harga jual',
    });
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/stok`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_barang: 'AUTO',
        nama_barang,
        stok_awal,
        stok_masuk,
        stok_keluar,
        harga_beli: 0,
        harga_jual,
        kategori,
        catatan,
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Data stok berhasil ditambahkan',
        timer: 2000,
        showConfirmButton: false,
      });
      closeModal('modalStok');
      loadStok();
      loadDashboardStats();
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal!',
      text: error.message || 'Terjadi kesalahan saat menambahkan stok',
    });
  }
}

// ==================== PEMASUKAN ====================
async function loadPemasukan() {
  try {
    const response = await fetch(`${API_URL}/pemasukan`);
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      originalData.pemasukan = result.data;
      paginationState.pemasukan.filteredData = [...result.data];
      paginationState.pemasukan.currentPage = 1;
      renderTable('pemasukan');
    } else {
      document.getElementById('tablePemasukan').innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    }
  } catch (error) {
    console.error('Error loading pemasukan:', error);
    document.getElementById('tablePemasukan').innerHTML = '<tr><td colspan="8" class="text-center">Error loading data</td></tr>';
  }
}

function renderPemasukanTable(data) {
  const tbody = document.getElementById('tablePemasukan');
  
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  tbody.innerHTML = data.map(item => `
    <tr>
      <td>${item.id_pemasukan || '-'}</td>
      <td>${item.tanggal_in || '-'}</td>
      <td><strong>${item.nama_barang || '-'}</strong></td>
      <td>${item.jumlah_terjual || 0} unit</td>
      <td>${formatRupiah(item.harga_jual_satuan || 0)}</td>
      <td><strong>${formatRupiah(item.harga_jual_total || 0)}</strong></td>
      <td>${item.kategori || '-'}</td>
      <td>${item.metode_pembayaran || '-'}</td>
      <td>
        <button class="btn btn-warning" onclick="openEditModal('pemasukan','${item.id_pemasukan}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-danger" onclick="deletePemasukan('${item.id_pemasukan}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

async function submitPemasukan() {
  const nama_barang = document.getElementById('nama_barang_pemasukan').value;
  const jumlah_terjual = document.getElementById('jumlah_terjual').value;
  const harga_jual_satuan = document.getElementById('harga_jual_satuan').value;
  const kategori = document.getElementById('kategori_pemasukan').value;
  const metode_pembayaran = document.getElementById('metode_pembayaran').value;
  const catatan = document.getElementById('catatan_pemasukan').value;
  
  if (!nama_barang || !jumlah_terjual || !harga_jual_satuan) {
    Swal.fire({
      icon: 'warning',
      title: 'Data Tidak Lengkap',
      text: 'Mohon isi semua field yang diperlukan',
    });
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/pemasukan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_barang: 'AUTO',
        nama_barang,
        jumlah_terjual,
        harga_jual_satuan,
        kategori,
        metode_pembayaran,
        catatan,
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Data pemasukan berhasil ditambahkan',
        timer: 2000,
        showConfirmButton: false,
      });
      closeModal('modalPemasukan');
      loadPemasukan();
      loadDashboardStats();
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal!',
      text: error.message || 'Terjadi kesalahan saat menambahkan pemasukan',
    });
  }
}

// ==================== PENGELUARAN ====================
async function loadPengeluaran() {
  try {
    const response = await fetch(`${API_URL}/pengeluaran`);
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      originalData.pengeluaran = result.data;
      paginationState.pengeluaran.filteredData = [...result.data];
      paginationState.pengeluaran.currentPage = 1;
      renderTable('pengeluaran');
    } else {
      document.getElementById('tablePengeluaran').innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    }
  } catch (error) {
    console.error('Error loading pengeluaran:', error);
    document.getElementById('tablePengeluaran').innerHTML = '<tr><td colspan="8" class="text-center">Error loading data</td></tr>';
  }
}

function renderPengeluaranTable(data) {
  const tbody = document.getElementById('tablePengeluaran');
  
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
    return;
  }
  
  tbody.innerHTML = data.map(item => `
    <tr>
      <td>${item.id_pengeluaran || '-'}</td>
      <td>${item.tanggal_out || '-'}</td>
      <td><strong>${item.nama_barang || '-'}</strong></td>
      <td>${item.jumlah_barang || 0}</td>
      <td>${formatRupiah(item.harga_satuan || 0)}</td>
      <td><strong>${formatRupiah(item.harga_total || 0)}</strong></td>
      <td>${item.kategori || '-'}</td>
      <td>${item.catatan || '-'}</td>
      <td>
        <button class="btn btn-warning" onclick="openEditModal('pengeluaran','${item.id_pengeluaran}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn btn-danger" onclick="deletePengeluaran('${item.id_pengeluaran}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
// ==================== EDIT MODAL PLACEHOLDER ====================
function openEditModal(type, id) {
  Swal.fire({
    icon: 'info',
    title: 'Edit Data',
    text: `Fitur edit untuk ${type} dengan ID ${id} belum diimplementasikan.`,
    confirmButtonText: 'OK'
  });
}
}

async function submitPengeluaran() {
  const nama_barang = document.getElementById('nama_barang_pengeluaran').value;
  const jumlah_barang = document.getElementById('jumlah_barang').value;
  const harga_satuan = document.getElementById('harga_satuan').value;
  const kategori = document.getElementById('kategori_pengeluaran').value;
  const catatan = document.getElementById('catatan_pengeluaran').value;
  
  if (!nama_barang || !jumlah_barang || !harga_satuan) {
    Swal.fire({
      icon: 'warning',
      title: 'Data Tidak Lengkap',
      text: 'Mohon isi semua field yang diperlukan',
    });
    return;
  }
  
  try {
    const response = await fetch(`${API_URL}/pengeluaran`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_barang: 'AUTO',
        nama_barang,
        jumlah_barang,
        harga_satuan,
        kategori,
        catatan,
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Data pengeluaran berhasil ditambahkan',
        timer: 2000,
        showConfirmButton: false,
      });
      closeModal('modalPengeluaran');
      loadPengeluaran();
      loadDashboardStats();
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    Swal.fire({
      icon: 'error',
      title: 'Gagal!',
      text: error.message || 'Terjadi kesalahan saat menambahkan pengeluaran',
    });
  }
}

// ==================== GENERATE REPORT ====================
async function generateReport(type) {
  Swal.fire({
    title: `Generate Laporan ${type.charAt(0).toUpperCase() + type.slice(1)}?`,
    text: 'Laporan akan diunduh dalam format yang tersedia',
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#10b981',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Ya, Generate!',
    cancelButtonText: 'Batal',
  }).then((result) => {
    if (result.isConfirmed) {
      Swal.fire({
        icon: 'success',
        title: 'Laporan Berhasil!',
        html: `
          <p>Laporan ${type} telah di-generate.</p>
          <p>Data sudah tersimpan di Google Spreadsheet.</p>
          <p><small>Anda dapat mengakses dan export dari spreadsheet.</small></p>
        `,
        confirmButtonText: 'OK',
      });
    }
  });
}

// ==================== UTILITY FUNCTIONS ====================
function formatRupiah(angka) {
  const number = parseInt(angka) || 0;
  return 'Rp ' + number.toLocaleString('id-ID');
}

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  loadDashboardStats();
  loadBarang(); // Load default tab
  
  // Auto refresh dashboard every 60 seconds
  setInterval(loadDashboardStats, 60000);
});
