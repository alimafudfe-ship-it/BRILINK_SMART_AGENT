BRILINK SMART AGENT v0.7.3 — PERBAIKAN LOGIKA OWNER & PELANGGAN

Perubahan:
1. OWNER/ADMIN yang membuka Mode Admin mendapat akses penuh, termasuk menambah nasabah dan membuat kode aktivasi pelanggan.
2. Pelanggan tanpa lisensi aktif atau dengan lisensi kedaluwarsa tidak dapat menambah nasabah baru.
3. Data yang sudah ada tetap dapat dilihat dan diedit meskipun lisensi belum aktif/kedaluwarsa.
4. Lisensi dan password aplikasi sekarang terpisah. Lisensi aktif tidak menghapus password aplikasi.
5. Aktivasi lisensi tidak otomatis melewati password aplikasi. Jika password sudah diaktifkan, pelanggan tetap harus memasukkan password setelah aktivasi.
6. Notifikasi menjelaskan bahwa aktivasi diperlukan untuk menambah nasabah baru.
7. Versi cache Service Worker diperbarui agar browser mengambil file terbaru.

CARA UJI PEMILIK:
1. Buka aplikasi dan masukkan kunci OWNER/ADMIN yang saat ini sudah digunakan aplikasi.
2. Pastikan Mode Admin aktif dan panel Generator Kode Aktivasi Penjual tampil.
3. Pastikan pemilik dapat menambah nasabah walaupun perangkat belum memiliki lisensi pelanggan.
4. Buat kode untuk ID perangkat uji pelanggan dan paket bulanan/tahunan.

CARA UJI PELANGGAN:
1. Gunakan profil browser/perangkat uji yang belum memiliki lisensi.
2. Pastikan notifikasi aktivasi tampil dan tombol Simpan Nasabah Baru tidak bisa digunakan.
3. Aktifkan kode untuk ID perangkat tersebut. Setelah lisensi aktif, pelanggan dapat menambah nasabah.
4. Jika password aplikasi telah dipasang, aktivasi lisensi harus tetap meminta password aplikasi.
5. Uji masa kedaluwarsa dengan mengubah expiresAt di localStorage menjadi 1 pada perangkat uji. Nasabah baru harus diblokir, sedangkan data lama tetap bisa dilihat/diedit.

PENTING — BATAS KEAMANAN:
Aplikasi ini masih berjalan sepenuhnya di browser (HTML/JavaScript) dan menyimpan status lisensi di localStorage. Kunci OWNER dan pembuat kode aktivasi juga masih berada di sisi browser. Karena itu, pengguna yang memahami Developer Tools dapat memeriksa atau mengubah logika lokal. Perbaikan ini membenahi alur fungsi dan pengujian, tetapi BELUM merupakan proteksi lisensi komersial yang aman. Untuk penjualan sungguhan, validasi OWNER, pembayaran, kode aktivasi, masa aktif, dan perangkat harus dipindahkan ke backend/server dengan autentikasi.

Data pengguna tidak dihapus oleh perubahan ini. Tetap lakukan Backup JSON sebelum mengganti versi.
