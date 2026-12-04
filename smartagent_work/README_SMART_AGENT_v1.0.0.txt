SMART AGENT v1.0.0 — STABILISASI FONDASI

Basis: SMART_AGENT_v0.9.4_NOMOR_AGEN_SESUAI_BANK.zip

Perubahan:
1. Identitas SMART AGENT tetap dipertahankan.
2. Tulisan internal “Mode: Tambah/Edit Data Nasabah” disembunyikan dari tampilan.
3. Kontrol “Cetak hemat / ringkas” disembunyikan; pengaturan cetak internal tetap ada.
4. Ketika langganan perangkat kedaluwarsa, aplikasi tidak lagi mengunci seluruh layar. Data, transaksi, dan laporan tetap dapat diakses.
5. Penambahan nasabah baru diblokir setelah langganan kedaluwarsa; pengeditan data nasabah yang sudah ada tetap diperbolehkan.
6. Cache PWA diperbarui agar file versi baru dimuat.

Catatan penting:
- Tidak mengubah nama object store IndexedDB maupun kunci data lama.
- Tetap lakukan backup JSON sebelum mengganti file di GitHub Pages.
- Uji restore pada salinan/perangkat uji sebelum penggunaan produksi.
- Ini belum membuktikan isolasi data antar-pelanggan atau keamanan kriptografis OWNER. Aktivasi berbasis kode di sisi klien masih perlu audit keamanan khusus sebelum skala penjualan besar.
