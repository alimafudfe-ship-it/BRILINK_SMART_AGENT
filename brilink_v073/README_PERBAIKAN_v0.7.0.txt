BRILINK SMART AGENT - v0.7.0
Paket perbaikan kebijakan langganan

DASAR PENGEMBANGAN
Dikembangkan dari arsip BRILINK_SMART_AGENT_v0.6.9_SUBSCRIPTION_FIX.zip.
Fitur dan struktur aplikasi sebelumnya dipertahankan.

KEPUTUSAN LANGGANAN
- Kapasitas nasabah: unlimited (tidak ada lagi batas 10 nasabah).
- Paket bulanan: Rp15.000 untuk 30 hari.
- Paket tahunan: Rp150.000 untuk 365 hari.
- Saat langganan berakhir: data nasabah, transaksi, checklist, dan laporan tetap dapat dibuka/dilihat.
- Saat langganan berakhir: penambahan nasabah baru diblokir sampai langganan diperpanjang.
- Edit data nasabah yang sudah tersimpan tetap diperbolehkan.
- Riwayat dan data lokal tidak dihapus ketika langganan berakhir.

PERBAIKAN TEKNIS
- Menghapus penguncian seluruh aplikasi akibat batas 10 nasabah.
- Menghapus penguncian seluruh aplikasi akibat lisensi kedaluwarsa.
- Menambahkan pemeriksaan masa langganan pada proses simpan nasabah baru.
- Tombol simpan dinonaktifkan untuk nasabah baru saat langganan habis; mode edit tetap dapat digunakan.
- Harga tahunan disamakan di tampilan pembelian dan generator kode admin.
- Cache PWA dinaikkan ke v0.7.0 agar perangkat mengambil file aplikasi yang baru.
- Perangkat desktop tidak otomatis dianggap admin; akses admin harus dibuka dengan kunci admin.

CARA MENJALANKAN
1. Ekstrak seluruh isi ZIP ke satu folder.
2. Jalankan melalui server lokal/hosting yang mendukung PWA (bukan membuka file HTML langsung jika ingin menguji service worker).
3. Untuk memperbarui instalasi PWA lama, buka aplikasi saat online dan muat ulang. Jika versi lama masih tampil, tutup lalu buka kembali aplikasi.
4. Lakukan backup JSON sebelum mengganti folder versi lama.

CATATAN PENGUJIAN
Pemeriksaan sintaks JavaScript (node --check) dan struktur arsip dilakukan.
Pengujian end-to-end pada perangkat Android/Windows dan pengujian pembayaran nyata
belum dapat dilakukan dari lingkungan pembuatan ZIP ini.
