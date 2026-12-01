BRILINK SMART AGENT — CATATAN PERUBAHAN v0.8.0
================================================

STANDAR TAMPILAN OWNER DAN LANGGANAN
- Tombol Mode Pemilik disembunyikan dari header pembeli.
- Akses OWNER tetap tersedia melalui gestur rahasia: ketuk judul “BRILink Smart Agent” sebanyak 5 kali dalam waktu sekitar 2 detik, lalu masukkan kunci OWNER.
- Tombol Langganan di header disembunyikan.
- Pembeli baru yang belum memiliki lisensi tetap melihat halaman aktivasi pertama kali agar dapat mengirim ID perangkat dan memasukkan kode aktivasi.
- Jika paket aktif, halaman aktivasi/perpanjangan tidak ditampilkan saat penggunaan normal. Pembeli cukup login dengan password pribadinya jika kunci aplikasi aktif.
- Peringatan masa langganan hanya ditampilkan setelah lisensi kedaluwarsa; tidak ditampilkan untuk perangkat yang belum diaktivasi dan tidak ditampilkan sebagai peringatan dini sebelum tanggal habis.
- Saat lisensi kedaluwarsa, akses aktivasi/perpanjangan tetap tersedia agar pembeli dapat memasukkan kode perpanjangan dari OWNER.

ALUR PEMBELI
1. Pembeli baru membuka aplikasi dan mendapatkan ID perangkat.
2. Pembeli mengirim ID kepada OWNER melalui WhatsApp.
3. OWNER membuat kode aktivasi khusus perangkat.
4. Pembeli memasukkan kode, lalu membuat password pribadi dan kode pemulihan.
5. Penggunaan berikutnya cukup menggunakan password pribadi.
6. Setelah masa paket habis, aplikasi menampilkan peringatan kedaluwarsa dan meminta perpanjangan untuk melanjutkan akses berlisensi.

AKSES OWNER TERSEMBUNYI
- Ketuk judul aplikasi 5 kali dengan cepat.
- Masukkan kunci OWNER ketika diminta.
- Perangkat OWNER yang sudah terdaftar tetap mendapatkan akses pemilik.

CATATAN KOMPATIBILITAS
- Seluruh file aplikasi lama dipertahankan; perubahan utama ada pada visibilitas tombol, akses rahasia OWNER, dan logika pemberitahuan langganan.
- Service worker memakai nama cache baru untuk memaksa pembaruan aset v0.8.0.
- Karena aplikasi masih statis/client-side, lisensi dan status perangkat disimpan di browser lokal; sistem belum memiliki validasi lisensi server.

CARA MEMASANG DI GITHUB PAGES
1. Ekstrak ZIP.
2. Unggah seluruh isi ZIP langsung ke root repository (index.html sejajar dengan app.js).
3. Timpa file lama termasuk service-worker.js.
4. Commit perubahan.
5. Di HP, tutup PWA/browser lalu buka ulang. Jika tampilan lama masih muncul, hapus cache/data situs lalu muat ulang.

Versi: 0.8.0
