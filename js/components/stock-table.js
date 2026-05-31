/**
 * SITTA - Stock Table Component
 * Handles inventory management for bahan ajar (teaching materials)
 */

Vue.component('ba-stock-table', {
  template: `
    <div>
      <!-- Filters -->
      <div class="mb-4">
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="filter-label">UT-Daerah</label>
            <select v-model="selectedUPBJJ" class="filter-select w-48">
              <option value="">Semua UT-Daerah</option>
              <option v-for="(item, i) in upbjjList" :key="i" :value="item">{{ item }}</option>
            </select>
          </div>

          <div>
            <label class="filter-label">Kategori</label>
            <select v-if="selectedUPBJJ" v-model="selectedKategori" class="filter-select w-44">
              <option value="">Semua Kategori</option>
              <option v-for="(item, i) in kategoriList" :key="i" :value="item">{{ item }}</option>
            </select>
            <select v-else disabled class="filter-select w-44">
              <option>Pilih UT-Daerah dulu</option>
            </select>
          </div>

          <div>
            <label class="filter-label">Urutkan</label>
            <select v-model="sortOrder" class="filter-select w-48">
              <option value="asc">Kode A &rarr; Z</option>
              <option value="desc">Kode Z &rarr; A</option>
              <option value="harga-asc">Harga Terendah</option>
              <option value="harga-desc">Harga Tertinggi</option>
              <option value="stok-asc">Stok Terendah</option>
              <option value="stok-desc">Stok Tertinggi</option>
            </select>
          </div>

          <button v-if="hasActiveFilters" @click="clearFilters" class="clear-btn">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Reset
          </button>
        </div>

        <div class="mt-3 flex items-center gap-2 text-xs text-navy-400">
          <span>Menampilkan <strong class="text-navy-700">{{ filteredStock.length }}</strong> dari <strong class="text-navy-700">{{ stock.length }}</strong> item</span>
          <span v-if="hasActiveFilters" class="inline-flex items-center px-2 py-0.5 bg-amber-100 text-amber-700 rounded font-semibold">Filter aktif</span>
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th class="w-10 text-center">No</th>
              <th class="w-24">Kode</th>
              <th>Judul Bahan Ajar</th>
              <th class="w-28">Kategori</th>
              <th class="w-24">UT-Daerah</th>
              <th class="w-16">Rak</th>
              <th class="w-24 text-right">Harga</th>
              <th class="w-14 text-center">Stok</th>
              <th class="w-14 text-center">Safety</th>
              <th class="w-20 text-center">Status</th>
              <th class="w-14 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, index) in filteredStock"
              :key="item.kode"
              :class="getRowClass(item)"
              @mouseover="showTooltip($event, item)"
              @mouseleave="hideTooltip"
            >
              <td class="text-center text-navy-300 text-xs">{{ index + 1 }}</td>
              <td><span class="font-mono text-xs bg-navy-50 text-navy-600 px-1.5 py-0.5 rounded">{{ item.kode }}</span></td>
              <td class="font-medium text-navy-800">{{ item.judul }}</td>
              <td><span class="category-badge" :class="getCategoryClass(item.kategori)">{{ item.kategori }}</span></td>
              <td class="text-xs text-navy-500">{{ item.upbjj }}</td>
              <td class="font-mono text-xs text-navy-500">{{ item.lokasiRak }}</td>
              <td class="text-right font-semibold text-navy-700 text-xs">{{ item.harga | formatRupiah }}</td>
              <td class="text-center"><span class="font-bold text-sm" :class="getStockClass(item)">{{ item.qty }}</span></td>
              <td class="text-center text-xs text-navy-400">{{ item.safety }}</td>
              <td class="text-center"><span class="status-badge" :class="getStatusClass(item)">{{ getStatusText(item) }}</span></td>
              <td class="text-center">
                <button @click="confirmDelete(item)" class="delete-btn" title="Hapus item">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                  </svg>
                </button>
              </td>
            </tr>
            <tr v-if="filteredStock.length === 0">
              <td colspan="11" class="text-center py-10">
                <svg class="w-10 h-10 mx-auto mb-2 text-navy-200" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
                </svg>
                <p class="text-sm font-medium text-navy-400">Tidak ada data ditemukan</p>
                <p class="text-xs text-navy-300 mt-0.5">Coba ubah filter pencarian Anda</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Tooltip -->
      <transition name="tooltip-fade">
        <div v-if="tooltip.visible" class="floating-tooltip" :style="tooltip.style">
          <div class="tooltip-header">
            <span class="font-mono text-xs" style="color:#34d399">{{ tooltip.data.kode }}</span>
            <span class="text-white font-semibold text-sm">{{ tooltip.data.judul }}</span>
          </div>
          <div class="tooltip-body" v-html="tooltip.data.catatanHTML"></div>
          <div class="tooltip-footer">
            <span>Rak: {{ tooltip.data.lokasiRak }}</span>
            <span>{{ tooltip.data.qty | formatBuah }}</span>
          </div>
        </div>
      </transition>
    </div>
  `,

  props: {
    stock: { type: Array, default: () => [] },
    upbjjList: { type: Array, default: () => [] },
    kategoriList: { type: Array, default: () => [] }
  },

  data() {
    return {
      selectedUPBJJ: '',
      selectedKategori: '',
      sortOrder: 'asc',
      tooltip: { visible: false, data: {}, style: {} }
    };
  },

  computed: {
    filteredStock() {
      let result = [...this.stock];
      if (this.selectedUPBJJ) {
        result = result.filter(item => item.upbjj === this.selectedUPBJJ);
      }
      if (this.selectedKategori) {
        result = result.filter(item => item.kategori === this.selectedKategori);
      }
      result.sort((a, b) => {
        switch (this.sortOrder) {
          case 'asc': return a.kode.localeCompare(b.kode);
          case 'desc': return b.kode.localeCompare(a.kode);
          case 'harga-asc': return a.harga - b.harga;
          case 'harga-desc': return b.harga - a.harga;
          case 'stok-asc': return a.qty - b.qty;
          case 'stok-desc': return b.qty - a.qty;
          default: return 0;
        }
      });
      return result;
    },

    hasActiveFilters() {
      return this.selectedUPBJJ !== '' || this.selectedKategori !== '';
    }
  },

  methods: {
    getStockClass(item) {
      if (item.qty <= 0) return 'text-red-600';
      if (item.qty < item.safety) return 'text-amber-600';
      return 'text-emerald-600';
    },

    getStatusText(item) {
      if (item.qty <= 0) return 'Habis';
      if (item.qty < item.safety) return 'Menipis';
      return 'Aman';
    },

    getStatusClass(item) {
      if (item.qty <= 0) return 'status-danger';
      if (item.qty < item.safety) return 'status-warning';
      return 'status-success';
    },

    getCategoryClass(kategori) {
      const map = { 'MK Wajib': 'cat-wajib', 'MK Pilihan': 'cat-pilihan', 'Praktikum': 'cat-praktikum', 'Problem-Based': 'cat-problem' };
      return map[kategori] || '';
    },

    getRowClass(item) {
      if (item.qty <= 0) return 'row-danger';
      if (item.qty < item.safety) return 'row-warning';
      return '';
    },

    showTooltip(event, item) {
      const rect = event.target.closest('tr').getBoundingClientRect();
      this.tooltip = {
        visible: true,
        data: item,
        style: {
          top: (rect.bottom + window.scrollY + 8) + 'px',
          left: Math.min(rect.left + window.scrollX, window.innerWidth - 320) + 'px'
        }
      };
    },

    hideTooltip() {
      this.tooltip.visible = false;
    },

    confirmDelete(item) {
      Swal.fire({
        title: 'Hapus Item?',
        html: '<div style="text-align:left;font-size:14px">'
          + '<p>Yakin ingin menghapus item ini?</p>'
          + '<div style="background:#f7fafc;padding:10px 12px;border-radius:6px;border-left:3px solid #dc2626;margin:8px 0">'
          + '<p style="margin:0"><strong>Kode:</strong> <code style="font-family:monospace;background:#e2e8f0;padding:1px 4px;border-radius:3px">' + item.kode + '</code></p>'
          + '<p style="margin:4px 0 0"><strong>Judul:</strong> ' + item.judul + '</p>'
          + '</div>'
          + '<p style="color:#b91c1c;font-size:12px;margin:0">Tindakan ini tidak dapat dibatalkan.</p>'
          + '</div>',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#627d98',
        confirmButtonText: 'Ya, Hapus',
        cancelButtonText: 'Batal'
      }).then((result) => {
        if (result.isConfirmed) {
          const idx = this.stock.findIndex(s => s.kode === item.kode);
          if (idx !== -1) {
            this.stock.splice(idx, 1);
            this.$emit('stock-deleted', item);
            Toastify({
              text: 'Item ' + item.kode + ' berhasil dihapus',
              duration: 3000,
              gravity: 'top',
              position: 'right',
              style: { background: 'linear-gradient(135deg,#047857,#10b981)', borderRadius: '6px', fontWeight: '600' },
              offset: { y: 70 }
            }).showToast();
          }
        }
      });
    },

    clearFilters() {
      this.selectedUPBJJ = '';
      this.selectedKategori = '';
      this.sortOrder = 'asc';
    }
  },

  watch: {
    selectedUPBJJ() {
      this.selectedKategori = '';
    }
  }
});

Vue.filter('formatRupiah', function(value) {
  if (typeof value !== 'number') return value;
  return 'Rp ' + value.toLocaleString('id-ID');
});

Vue.filter('formatBuah', function(value) {
  if (typeof value !== 'number') return value;
  return value.toLocaleString('id-ID') + ' buah';
});
