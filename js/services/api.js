/**
 * SITTA - API Service Module
 * Loads data via fetch() or embedded SITTA_DATA fallback
 */

const ApiService = {
  async fetchBahanAjar() {
    // Try fetch first (HTTP server)
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch('./data/dataBahanAjar.json');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return await res.json();
      } catch (e) {
        console.warn('[SITTA] fetch() gagal:', e.message);
      }
    }

    // Fallback to embedded data (file://)
    if (window.SITTA_DATA) return window.SITTA_DATA;

    throw new Error('Data tidak tersedia. Jalankan via HTTP server.');
  }
};
