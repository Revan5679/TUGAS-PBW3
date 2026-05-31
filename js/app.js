/**
 * SITTA - Main Application Instance
 * Root Vue instance with global state and data fetching
 */

new Vue({
  el: '#app',

  data() {
    return {
      activeTab: 'stock',
      isLoading: true,
      loadError: null,
      upbjjList: [],
      kategoriList: [],
      pengirimanList: [],
      paketList: [],
      stockData: [],
      trackingData: {}
    };
  },

  computed: {
    totalStock() { return this.stockData.length; },
    lowStockCount() { return this.stockData.filter(i => i.qty < i.safety).length; },
    activeDOCount() { return Object.keys(this.trackingData).length; }
  },

  created() {
    this.loadData();
  },

  methods: {
    async loadData() {
      this.isLoading = true;
      this.loadError = null;
      try {
        const data = await ApiService.fetchBahanAjar();
        this.upbjjList = data.upbjjList || [];
        this.kategoriList = data.kategoriList || [];
        this.pengirimanList = data.pengirimanList || [];
        this.paketList = data.paket || [];
        this.stockData = data.stok || [];
        this.trackingData = data.tracking || {};
      } catch (e) {
        this.loadError = 'Gagal memuat data. Pastikan file data tersedia.';
      } finally {
        this.isLoading = false;
      }
    },

    switchTab(tab) { this.activeTab = tab; },
    onStockDeleted(item) { console.log('[SITTA] Hapus:', item.kode); },
    retryLoad() { this.loadData(); }
  }
});
