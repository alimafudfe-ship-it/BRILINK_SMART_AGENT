BRILINK SMART AGENT v0.9.1

Dasar revisi: arsip v0.9.0 ACTIVATION RENEWAL ONLY.

Perubahan v0.9.1:
- Kolom nomor HP nasabah memakai type tel dan inputmode numeric agar ponsel menampilkan keypad angka.
- Kolom nomor rekening/kartu, ID pelanggan/tagihan, nomor HP/ID e-wallet, dan nomor meter pada rincian transaksi menampilkan keypad angka.
- Nilai nomor tetap disimpan/dibaca sebagai teks, bukan angka, sehingga angka nol di depan tetap terjaga.
- Pengguna tetap dapat mengetik atau menempelkan nilai; tidak ada pemotongan panjang nomor atau penghapusan otomatis karakter.
- Kolom nominal transaksi, biaya admin, dan komisi tetap menggunakan input angka seperti sebelumnya.
- Cache service worker diperbarui agar browser mengambil file versi terbaru.

Dipertahankan:
- Fitur dan struktur data dari v0.9.0.
- Data nasabah, transaksi, profil toko, password, lisensi, dan penanda OWNER tidak di-reset atau dihapus.
- Kolom No. agen tetap berupa teks karena contoh formatnya dapat mengandung huruf/tanda hubung (mis. BRI-001).

Catatan:
- Perubahan inputmode terutama berpengaruh pada keyboard ponsel. Pada komputer, kolom tetap dapat diisi dengan keyboard biasa.
