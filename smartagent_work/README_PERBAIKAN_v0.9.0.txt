BRILINK SMART AGENT v0.9.0

Dasar revisi: arsip v0.8.9 BUYER DEVICE ACTIVATION.

Perubahan v0.9.0:
- Tombol AKTIVASI PERANGKAT tidak lagi tampil terus-menerus pada header pembeli.
- Aktivasi pertama kali ditawarkan saat masa uji coba habis melalui layar lisensi.
- Jika lisensi pernah aktif tetapi sudah kedaluwarsa, layar menampilkan alur KODE PERPANJANGAN.
- Jika masa uji coba habis dan perangkat belum memiliki lisensi, layar menampilkan alur KODE AKTIVASI pertama kali.
- Pembeli dengan langganan aktif tidak melihat tombol aktivasi/perpanjangan yang tidak diperlukan.
- Generator kode OWNER dan pengikatan kode ke ID perangkat tetap menggunakan mekanisme versi dasar.
- Tidak ada penghapusan atau reset data nasabah, transaksi, profil toko, password, lisensi, maupun penanda OWNER.
- Kode versi app.js diperbarui untuk membantu browser mengambil file terbaru.

Catatan: verifikasi kode masih mengikuti mekanisme lokal pada versi dasar; penggunaan produksi dengan keamanan anti-pemalsuan memerlukan backend.
