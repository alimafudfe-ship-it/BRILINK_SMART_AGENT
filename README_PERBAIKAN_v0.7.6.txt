BRILINK SMART AGENT v0.7.6 — OWNER DEVICE & CUSTOMER LICENSE FLOW

ALUR OWNER
1. Buka aplikasi pada perangkat khusus milik pemilik.
2. Klik tombol Mode Pemilik dan masukkan kunci OWNER satu kali.
3. Aplikasi menyimpan ID perangkat BRK-XXXXXXXX sebagai perangkat OWNER.
4. Pada pembukaan berikutnya di browser/perangkat yang sama, OWNER dikenali otomatis.
5. OWNER tidak melihat pemberitahuan langganan, tidak dibatasi menambah nasabah, dan dapat memakai Generator Kode Aktivasi.

ALUR PEMBELI
1. Pembeli membuka aplikasi dan menyalin ID Perangkat (BRK-XXXXXXXX).
2. Pembeli mengirim ID tersebut kepada OWNER.
3. OWNER memasukkan ID pembeli, memilih paket bulanan/tahunan, lalu membuat kode aktivasi.
4. Pembeli memasukkan kode aktivasi pada perangkat yang ID-nya dikirim.
5. Kode hanya cocok untuk ID perangkat dan paket yang dibuat. Masa aktif dihitung sejak aktivasi.
6. Tanpa lisensi aktif atau setelah kedaluwarsa, pelanggan tetap dapat melihat/mengelola data lama tetapi tidak dapat menambah nasabah baru.

PENGAMANAN TAMBAHAN DI VERSI INI
- Generator, salin kode, dan salin pesan aktivasi diperiksa lagi di fungsi JavaScript, bukan hanya disembunyikan dari tampilan.
- ID perangkat pembeli divalidasi dengan format BRK-XXXXXXXX.
- Status OWNER tersimpan dengan ID perangkat dan versi pendaftaran.
- Cache Service Worker dinaikkan agar file baru dimuat.
- Pendaftaran OWNER lama dari v0.7.5 dimigrasikan jika penanda Mode Pemilik lama masih tersimpan.

PENTING — BATAS KEAMANAN
Aplikasi ini masih berjalan offline di browser. ID BRK-XXXXXXXX adalah ID instalasi aplikasi yang disimpan di browser/localStorage, bukan nomor hardware HP/PC yang tidak bisa berubah. Kunci dan algoritma aktivasi masih berada di JavaScript sisi pengguna. Karena itu versi ini cocok untuk uji coba alur, tetapi belum aman untuk distribusi komersial anti-pemalsuan. Untuk keamanan penjualan sungguhan, penerbitan dan verifikasi kode harus dilakukan oleh backend/server; jangan mengandalkan rahasia yang ditanam di JavaScript.

JANGAN HAPUS DATA SITUS BROWSER OWNER. Jika localStorage dihapus, browser diganti, atau aplikasi dibuka dari origin/domain berbeda, ID instalasi dapat berubah dan OWNER perlu didaftarkan kembali.
