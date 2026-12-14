# Smart Bank Agen — Paket Perbaikan Teknis v0.8.2

## Isi paket
- `index.html` — halaman aplikasi yang sudah diperbaiki.
- `app.js` — logika aplikasi yang sudah diperbaiki.
- `service-worker.js` — cache/offline worker yang diperbarui.
- `manifest.webmanifest` — manifest PWA yang sebelumnya dirujuk tetapi tidak disertakan.
- `assets/icon.svg` — ikon PWA yang sebelumnya dirujuk tetapi tidak disertakan.

## Perbaikan yang diterapkan
1. Mematikan pemberian hak Admin otomatis hanya karena aplikasi dibuka dari PC/layar lebar.
2. Memperbaiki pengecekan batas 20 nasabah agar pelanggan dengan lisensi aktif dan sesi Admin tidak ikut terblokir.
3. Memperbaiki format aktivasi paket permanen (`BRKLIFE`) yang sebelumnya dapat dibuat tetapi tidak diterima oleh form aktivasi utama.
4. Generator kode memvalidasi format ID perangkat dan hanya tampil/berjalan pada sesi Admin.
5. Memperbaiki pemetaan bank agar ID profil bank yang valid tetap dipertahankan saat migrasi, termasuk profil bank kustom yang memiliki nama tampilan berbeda.
6. Memperbaiki migrasi transaksi agar transaksi tetap mengikuti bank nasabah yang terkait bila data relasinya tersedia.
7. Memperbaiki restore tarif agar ID bank spesifik tidak semuanya diubah menjadi `unidentified`.
8. Menambahkan validasi struktur backup sebelum proses penggantian data dimulai.
9. Menghapus skrip profil bank tambahan yang berjalan lewat klik dan dapat berlomba dengan mekanisme pergantian bank utama.
10. Menghapus beberapa handler trial-limit tambahan yang tumpang tindih dan menghitung nasabah lintas-bank secara global.
11. Memperbaiki fungsi status lisensi agar bentuk data yang dibaca sama dengan yang dipakai UI dan pemeriksaan masa berlaku.
12. Menghapus pemanggilan boot ganda, memperbaiki satu kesalahan CSS, dan menghapus skrip lama yang dapat menghapus cache Service Worker.
13. Menambahkan manifest dan ikon yang sebelumnya hilang sehingga daftar file instalasi offline tidak gagal karena dua aset tersebut.
14. Memperbarui strategi cache agar halaman navigasi dapat dibuka saat offline dan aset yang hilang tidak diganti dengan HTML halaman utama.

## Status pemeriksaan
- `node --check app.js`: lulus.
- `node --check service-worker.js`: lulus.
- Parsing HTML: lulus.
- Parsing JSON manifest: lulus.
- Pemeriksaan keberadaan file lokal yang dirujuk: lulus.

Pemeriksaan ini adalah pemeriksaan statis. Belum dilakukan uji end-to-end pada HP Android dan PC dengan data nyata, beberapa profil bank, database lama, serta skenario backup/restore.

## PENTING — belum layak dipasarkan sebagai aplikasi berlisensi aman
Paket ini belum boleh dianggap sebagai rilis final siap jual. Dari sumber yang diberikan, sistem lisensi masih berjalan sepenuhnya di sisi browser:
- Kunci Admin dan bahan pembentuk kode aktivasi berada di dalam JavaScript yang dikirim ke pengguna.
- Validasi kode aktivasi dilakukan di perangkat pengguna, bukan oleh server yang dapat dipercaya.
- ID perangkat disimpan di `localStorage`, sehingga dapat hilang saat data browser dibersihkan dan dapat disalin/dimanipulasi oleh pengguna yang menguasai perangkat.
- Status sesi Admin juga disimpan di `localStorage`.
- Belum ditemukan mekanisme pendaftaran ID perangkat OWNER khusus yang tervalidasi. Perbaikan ini hanya menghapus hak Admin otomatis untuk semua PC; belum menggantinya dengan OWNER device binding yang aman.

Akibatnya, orang yang memahami JavaScript dapat memeriksa atau memodifikasi pemeriksaan lisensi. Untuk penjualan komersial, generator dan verifikasi aktivasi perlu dipindahkan ke backend/API dengan secret hanya di server, tanda tangan lisensi, pencabutan/perpanjangan lisensi, dan registrasi perangkat OWNER di sisi server. Jangan mengiklankan perlindungan lisensi sebagai anti-bobol sebelum hal tersebut dibuat.

## Batas paket sumber
File yang diterima untuk pemeriksaan hanya `app.js`, `index.html`, dan `service-worker.js`. Karena itu, paket ini disusun dari tiga file tersebut ditambah manifest dan ikon yang hilang. Integrasi hosting/domain, database lama milik pengguna, dan seluruh alur operasional belum dapat diverifikasi dari file yang tersedia.

## Uji wajib sebelum rilis
1. Buat profil BRI, BSI, BNI, Mandiri, BCA, dan satu bank kustom. Pastikan profil toko, nasabah, transaksi, tarif, buku kas, biaya, dan laporan tidak tercampur saat berpindah bank.
2. Uji database lama yang sudah berisi data sebelum versi multi-bank. Bandingkan jumlah kartu/transaksi sebelum dan sesudah migrasi.
3. Buat backup dari beberapa bank, hapus data uji, lalu restore. Cocokkan jumlah data dan tarif untuk setiap bank.
4. Uji paket bulanan, tahunan, permanen, kode salah, kode untuk perangkat lain, dan lisensi kedaluwarsa.
5. Uji 20 nasabah percobaan, nasabah ke-21 tanpa lisensi, serta nasabah ke-21 dengan lisensi aktif.
6. Uji refresh, tutup-buka browser, offline, online kembali, dan pembaruan versi Service Worker.
7. Uji cetak, PDF/JPEG bukti, WhatsApp, laporan periode, serta hitungan komisi/admin/laba/arus kas.
8. Uji di beberapa browser dan perangkat. Pastikan backup disimpan di luar perangkat sebelum pembaruan.

**Jangan gunakan data nasabah asli untuk uji awal. Buat backup sebelum membuka versi ini pada database produksi.**
