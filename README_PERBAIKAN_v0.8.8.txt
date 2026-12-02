BRILINK SMART AGENT v0.8.8 — STATUS OWNER PER PERANGKAT

DASAR
Menggunakan arsip v0.8.7. Status OWNER disimpan di localStorage browser/perangkat masing-masing.

PERBAIKAN
1. PC yang tetap terdaftar sebagai OWNER tidak berubah dan tetap memiliki akses penuh.
2. Ditambahkan pilihan aman untuk mengubah perangkat/browser yang sedang dipakai dari OWNER menjadi PEMBELI.
3. Cara: ketuk judul aplikasi 5 kali, lalu ketika diminta ketik PEMBELI. Jika tidak ingin mengubah status, tekan Batal atau masukkan teks lain.
4. Perubahan hanya menghapus dua penanda OWNER lokal pada perangkat/browser tersebut. Tidak menghapus ID perangkat, lisensi, profil toko, nasabah, transaksi, maupun database.
5. Setelah perubahan, halaman dimuat ulang dan batas uji coba pembeli diterapkan pada perangkat tersebut.
6. Status OWNER PC/perangkat lain tidak disentuh karena penyimpanan status bersifat lokal per browser/perangkat.
7. Semua fitur v0.8.7 tetap dipertahankan, termasuk profil toko persisten, batas 10 nasabah dan batas 10 transaksi gratis.

PEMASANGAN
Ekstrak ZIP, unggah seluruh isi ke root GitHub Pages, timpa file lama, lalu commit. Cache service worker dinaikkan ke v0.8.8. Setelah deployment, buka ulang/refresh aplikasi.

PENTING
Jangan hapus data situs/browser. Untuk uji HP sebagai pembeli, lakukan langkah ketuk judul 5 kali lalu ketik PEMBELI hanya di HP. Jangan lakukan langkah tersebut di PC OWNER.
