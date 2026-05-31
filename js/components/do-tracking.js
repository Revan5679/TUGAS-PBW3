/**
 * SITTA - Delivery Order Tracking Component
 * Handles logistics, delivery orders, and shipment tracking
 */

Vue.component('do-tracking', {
  template: `
    <div>
      <!-- Search & Controls -->
      <div class="mb-5">
        <div class="flex flex-wrap items-center gap-3">
          <div class="search-wrapper">
            <svg class="search-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari DO atau nama penerima..."
              class="search-input"
              @keyup.enter="executeSearch"
              @keyup.esc="clearSearch"
            />
            <button v-if="searchQuery" @click="clearSearch" class="search-clear-btn">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <select v-model="statusFilter" class="filter-select w-44">
            <option value="">Semua Status</option>
            <option value="Dalam Perjalanan">Dalam Perjalanan</option>
            <option value="Dikirim">Dikirim</option>
            <option value="Diterima">Diterima</option>
          </select>

          <button @click="openAddForm" class="add-do-btn">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
            </svg>
            Tambah DO
          </button>
        </div>

        <div v-if="searchQuery" class="mt-2 text-xs text-navy-400">
          Pencarian: <strong class="text-navy-600">"{{ searchQuery }}"</strong>
          &mdash; {{ Object.keys(filteredTracking).length }} hasil
        </div>
      </div>

      <!-- Modal Form -->
      <transition name="modal-fade">
        <div v-if="showAddForm" class="modal-overlay" @click.self="closeAddForm">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="text-base font-bold text-navy-800">Tambah Delivery Order Baru</h3>
              <button @click="closeAddForm" class="text-navy-300 hover:text-navy-600 transition-colors">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>

            <div class="modal-body space-y-3">
              <div class="form-group">
                <label class="form-label">Nomor DO (Otomatis)</label>
                <input type="text" :value="nextDONumber" disabled class="form-input font-mono text-navy-400" />
              </div>

              <div class="form-group">
                <label class="form-label">NIM Penerima <span class="text-red-500">*</span></label>
                <input v-model="newDO.nim" type="text" placeholder="Masukkan NIM" class="form-input" :class="{ 'input-error': formErrors.nim }" />
                <span v-if="formErrors.nim" class="form-error">{{ formErrors.nim }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Nama Penerima <span class="text-red-500">*</span></label>
                <input v-model="newDO.nama" type="text" placeholder="Masukkan nama lengkap" class="form-input" :class="{ 'input-error': formErrors.nama }" />
                <span v-if="formErrors.nama" class="form-error">{{ formErrors.nama }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Paket <span class="text-red-500">*</span></label>
                <select v-model="newDO.paket" class="form-input" :class="{ 'input-error': formErrors.paket }">
                  <option value="">-- Pilih Paket --</option>
                  <option v-for="(item, i) in paketList" :key="i" :value="item.kode">{{ item.nama }}</option>
                </select>
                <span v-if="formErrors.paket" class="form-error">{{ formErrors.paket }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Ekspedisi <span class="text-red-500">*</span></label>
                <select v-model="newDO.ekspedisi" class="form-input" :class="{ 'input-error': formErrors.ekspedisi }">
                  <option value="">-- Pilih Ekspedisi --</option>
                  <option value="JNE">JNE</option>
                  <option value="J&T">J&T Express</option>
                  <option value="SiCepat">SiCepat</option>
                  <option value="AnterAja">AnterAja</option>
                </select>
                <span v-if="formErrors.ekspedisi" class="form-error">{{ formErrors.ekspedisi }}</span>
              </div>

              <div class="form-group">
                <label class="form-label">Jenis Pengiriman</label>
                <select v-model="newDO.tipePengiriman" class="form-input">
                  <option v-for="(item, i) in pengirimanList" :key="i" :value="item.kode">{{ item.nama }}</option>
                </select>
              </div>

              <div v-if="selectedPaketInfo" class="total-display">
                <span class="text-xs text-navy-500 font-medium">Total:</span>
                <span class="text-lg font-bold text-emerald-700">{{ selectedPaketInfo.harga | formatRupiah }}</span>
              </div>
            </div>

            <div class="modal-footer">
              <button @click="closeAddForm" class="cancel-btn">Batal</button>
              <button @click="submitNewDO" class="submit-btn">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
                Simpan DO
              </button>
            </div>
          </div>
        </div>
      </transition>

      <!-- Cards Grid -->
      <div class="tracking-grid">
        <div
          v-for="(item, doNumber) in filteredTracking"
          :key="doNumber"
          class="tracking-card"
          :class="getTrackingCardClass(item.status)"
        >
          <div class="card-header">
            <div class="flex items-center justify-between">
              <span class="do-number">{{ doNumber }}</span>
              <span class="status-pill" :class="getStatusPillClass(item.status)">{{ item.status }}</span>
            </div>
          </div>

          <div class="card-body">
            <div class="info-row"><span class="info-label">Penerima</span><span class="info-value">{{ item.nama }}</span></div>
            <div class="info-row"><span class="info-label">NIM</span><span class="info-value font-mono text-xs">{{ item.nim }}</span></div>
            <div class="info-row"><span class="info-label">Paket</span><span class="info-value">{{ getPaketName(item.paket) }}</span></div>
            <div class="info-row"><span class="info-label">Total</span><span class="info-value font-bold text-emerald-600">{{ item.total | formatRupiah }}</span></div>
            <div class="info-row"><span class="info-label">Ekspedisi</span><span class="info-value">{{ item.ekspedisi }}</span></div>
            <div class="info-row"><span class="info-label">Tgl Kirim</span><span class="info-value font-mono text-xs">{{ item.tanggalKirim }}</span></div>
          </div>

          <div class="card-footer">
            <div class="timeline-header">
              <svg class="w-3.5 h-3.5 text-navy-300" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span class="text-[0.625rem] font-bold text-navy-400 uppercase tracking-wider">Riwayat</span>
            </div>
            <div class="timeline">
              <div v-for="(p, pi) in item.perjalanan" :key="pi" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <span class="timeline-time">{{ formatDateTime(p.waktu) }}</span>
                  <span class="timeline-desc">{{ p.keterangan }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="Object.keys(filteredTracking).length === 0" class="empty-state col-span-full">
          <svg class="w-12 h-12 mx-auto mb-3 text-navy-200" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
          </svg>
          <p class="text-sm font-medium text-navy-400">Tidak ada data tracking</p>
          <p class="text-xs text-navy-300 mt-0.5">Coba ubah kata kunci atau filter</p>
        </div>
      </div>
    </div>
  `,

  props: {
    tracking: { type: Object, default: () => ({}) },
    paketList: { type: Array, default: () => [] },
    pengirimanList: { type: Array, default: () => [] }
  },

  data() {
    return {
      searchQuery: '',
      statusFilter: '',
      showAddForm: false,
      newDO: { nim: '', nama: '', paket: '', ekspedisi: '', tipePengiriman: 'REG' },
      formErrors: {}
    };
  },

  computed: {
    filteredTracking() {
      let result = { ...this.tracking };
      if (this.statusFilter) {
        result = Object.fromEntries(Object.entries(result).filter(([, v]) => v.status === this.statusFilter));
      }
      if (this.searchQuery.trim()) {
        const q = this.searchQuery.toLowerCase().trim();
        result = Object.fromEntries(
          Object.entries(result).filter(([k, v]) =>
            k.toLowerCase().includes(q) || v.nama.toLowerCase().includes(q) || v.nim.includes(q)
          )
        );
      }
      return result;
    },

    nextDONumber() {
      const year = new Date().getFullYear();
      const count = Object.keys(this.tracking).filter(k => k.includes(String(year))).length;
      return 'DO' + year + '-' + String(count + 1).padStart(4, '0');
    },

    selectedPaketInfo() {
      return this.newDO.paket ? this.paketList.find(p => p.kode === this.newDO.paket) || null : null;
    }
  },

  watch: {
    tracking: {
      immediate: true,
      handler(newVal, oldVal) {
        if (oldVal) {
          const added = Object.keys(newVal).filter(k => !oldVal[k]);
          if (added.length) console.log('[SITTA] DO baru:', added);
        }
      },
      deep: true
    },

    statusFilter: {
      immediate: true,
      handler(val) {
        if (val) {
          const count = Object.values(this.tracking).filter(t => t.status === val).length;
          console.log('[SITTA] Filter "' + val + '": ' + count + ' item');
        }
      }
    }
  },

  methods: {
    executeSearch() {
      if (this.searchQuery.trim()) {
        const count = Object.keys(this.filteredTracking).length;
        Toastify({
          text: count === 0
            ? 'Tidak ditemukan hasil untuk "' + this.searchQuery + '"'
            : 'Ditemukan ' + count + ' hasil',
          duration: count === 0 ? 4000 : 3000,
          gravity: 'top',
          position: 'center',
          style: {
            background: count === 0
              ? 'linear-gradient(135deg,#d97706,#f59e0b)'
              : 'linear-gradient(135deg,#047857,#10b981)',
            borderRadius: '6px',
            fontWeight: '600'
          },
          offset: { y: 70 }
        }).showToast();
      }
    },

    clearSearch() {
      this.searchQuery = '';
    },

    openAddForm() {
      this.showAddForm = true;
      this.formErrors = {};
      this.newDO = { nim: '', nama: '', paket: '', ekspedisi: '', tipePengiriman: 'REG' };
    },

    closeAddForm() {
      this.showAddForm = false;
      this.formErrors = {};
    },

    submitNewDO() {
      this.formErrors = {};
      if (!this.newDO.nim.trim()) this.formErrors.nim = 'NIM wajib diisi';
      else if (this.newDO.nim.length < 5) this.formErrors.nim = 'NIM minimal 5 karakter';
      if (!this.newDO.nama.trim()) this.formErrors.nama = 'Nama wajib diisi';
      else if (this.newDO.nama.length < 3) this.formErrors.nama = 'Nama minimal 3 karakter';
      if (!this.newDO.paket) this.formErrors.paket = 'Paket wajib dipilih';
      if (!this.newDO.ekspedisi) this.formErrors.ekspedisi = 'Ekspedisi wajib dipilih';

      if (Object.keys(this.formErrors).length > 0) {
        Object.values(this.formErrors).forEach((msg, i) => {
          setTimeout(() => {
            Toastify({
              text: msg,
              duration: 4000,
              gravity: 'top',
              position: 'right',
              style: {
                background: 'linear-gradient(135deg,#dc2626,#ef4444)',
                borderRadius: '6px',
                fontWeight: '600'
              },
              offset: { y: 70 + (i * 44) }
            }).showToast();
          }, i * 120);
        });
        return;
      }

      const donum = this.nextDONumber;
      const paket = this.paketList.find(p => p.kode === this.newDO.paket);
      const entry = {
        nim: this.newDO.nim.trim(),
        nama: this.newDO.nama.trim(),
        status: 'Dikirim',
        ekspedisi: this.newDO.ekspedisi,
        tanggalKirim: new Date().toISOString().split('T')[0],
        paket: this.newDO.paket,
        total: paket ? paket.harga : 0,
        perjalanan: [{ waktu: this.formatTimestamp(new Date()), keterangan: 'DO dibuat, menunggu pengambilan' }]
      };

      this.$set(this.tracking, donum, entry);

      Swal.fire({
        title: 'DO Berhasil Dibuat!',
        html: '<div style="text-align:left;font-size:14px">'
          + '<div style="background:#ecfdf5;padding:10px 12px;border-radius:6px;border-left:3px solid #047857">'
          + '<p style="margin:0"><strong>DO:</strong> <code style="font-family:monospace;color:#047857">' + donum + '</code></p>'
          + '<p style="margin:4px 0 0"><strong>Penerima:</strong> ' + entry.nama + '</p>'
          + '<p style="margin:4px 0 0"><strong>Paket:</strong> ' + (paket ? paket.nama : '-') + '</p>'
          + '</div></div>',
        icon: 'success',
        confirmButtonColor: '#047857',
        confirmButtonText: 'OK'
      });

      this.closeAddForm();
    },

    getPaketName(kode) {
      const p = this.paketList.find(x => x.kode === kode);
      return p ? p.nama : kode;
    },

    getTrackingCardClass(status) {
      return { 'Dalam Perjalanan': 'card-in-transit', 'Dikirim': 'card-shipped', 'Diterima': 'card-delivered' }[status] || '';
    },

    getStatusPillClass(status) {
      return { 'Dalam Perjalanan': 'pill-transit', 'Dikirim': 'pill-shipped', 'Diterima': 'pill-delivered' }[status] || '';
    },

    formatDateTime(dt) {
      if (!dt) return '-';
      return new Date(dt.replace(' ', 'T')).toLocaleString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    },

    formatTimestamp(date) {
      return date.toISOString().replace('T', ' ').substring(0, 19);
    }
  }
});
