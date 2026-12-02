BRILINK SMART AGENT v0.8.9

Dasar revisi: v0.8.8 OWNER PC / PEMBELI per perangkat.

Perubahan v0.8.9:
- Menambahkan tombol AKTIVASI PERANGKAT pada header untuk perangkat PEMBELI.
- Tombol membuka halaman aktivasi, menampilkan ID perangkat, petunjuk mengirim ID kepada OWNER, dan kolom kode aktivasi.
- Kode diverifikasi menggunakan mekanisme lisensi terikat ID perangkat yang sudah ada.
- Setelah kode valid, pembeli diarahkan membuat password pribadi dan kode pemulihan.
- Login berikutnya tetap menggunakan password pribadi; kode aktivasi bukan password login.
- Tombol aktivasi disembunyikan pada perangkat OWNER. Logika dan penanda OWNER PC tidak diubah.
- Data nasabah, transaksi, profil toko, dan penyimpanan lokal tidak dihapus.

Catatan: mekanisme kode aktivasi pada versi dasar merupakan generator lokal berbasis salt di aplikasi. Untuk keamanan produksi yang tidak dapat dipalsukan dari source publik, verifikasi kode perlu dipindahkan ke server/backend.
