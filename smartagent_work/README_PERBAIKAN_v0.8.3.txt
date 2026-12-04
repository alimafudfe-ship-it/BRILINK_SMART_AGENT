BRILINK SMART AGENT v0.8.3
PERBAIKAN FORM NASABAH SETELAH SIMPAN & LANJUT TRANSAKSI

Perubahan:
1. Setelah nasabah baru disimpan melalui tombol “Simpan & Lanjut Transaksi”, kolom identitas nasabah (nama dan nomor HP) tetap kosong untuk input nasabah berikutnya.
2. Nasabah yang baru disimpan tetap otomatis dipilih pada formulir transaksi pertama.
3. Saat nasabah dipilih untuk transaksi, form data nasabah tidak lagi disembunyikan otomatis.
4. Form data nasabah tetap terbuka; tombol sembunyikan/tampilkan tetap tersedia jika pengguna ingin mengaturnya sendiri.
5. Saat memilih nasabah lama dari daftar transaksi, pilihan transaksi diperbarui tanpa menimpa kolom input nasabah yang sedang terbuka.
6. Cache Service Worker diperbarui agar browser mengambil file versi terbaru.

Pemasangan:
Ekstrak seluruh isi ZIP dan unggah langsung ke root GitHub Pages, timpa file versi sebelumnya. Setelah deploy, buka aplikasi dan lakukan refresh paksa. Jangan hapus data situs/browser agar data nasabah dan transaksi lokal tetap aman.
