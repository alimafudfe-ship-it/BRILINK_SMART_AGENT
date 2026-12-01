BRILINK SMART AGENT — CATATAN PERUBAHAN v0.7.9
================================================
Standar alur aktivasi pembeli dan password pribadi dipisahkan.

ALUR PEMBELI BARU
1. Pembeli membuka aplikasi. Aplikasi menampilkan ID perangkat dan pilihan paket.
2. Pembeli mengirim ID perangkat kepada OWNER melalui WhatsApp.
3. OWNER memproses ID perangkat, memilih paket, lalu membuat kode aktivasi.
4. Pembeli memasukkan kode aktivasi yang terikat pada ID perangkat tersebut.
5. Setelah kode valid, aplikasi meminta pembeli membuat password pribadi dan kode pemulihan.
6. Setelah password disimpan, aplikasi terbuka.
7. Pada kunjungan berikutnya, pembeli cukup memasukkan password pribadi. Kode aktivasi tidak dipakai untuk login lagi.

OWNER
- OWNER tetap menggunakan Mode Pemilik dan generator kode aktivasi.
- Perangkat OWNER yang terdaftar melewati penguncian langganan pembeli.
- Generator menerima ID BRK-XXXXXXXX atau pesan WhatsApp yang memuat ID tersebut.

PERUBAHAN TEKNIS
- Aplikasi pembeli baru dikunci sampai lisensi perangkat valid.
- Kolom kode aktivasi hanya digunakan pada tahap aktivasi awal/perpanjangan.
- Password dan kode pemulihan dibuat terpisah setelah aktivasi pertama.
- Password disimpan sebagai hash di penyimpanan lokal browser.
- Service worker cache diperbarui untuk memaksa versi aset 0.7.9.

PENTING — BATASAN KEAMANAN
Versi ini tetap merupakan aplikasi statis/client-side. Kode aktivasi dihitung di JavaScript dengan salt yang tertanam di file aplikasi, sehingga bukan sistem lisensi server yang tahan pembongkaran. Lisensi tersimpan lokal dan tidak dapat diverifikasi lintas perangkat/server. Untuk lisensi komersial yang benar-benar aman, diperlukan backend/API, penyimpanan lisensi server, dan mekanisme pencabutan/perpanjangan di server.

CARA MEMASANG DI GITHUB PAGES
1. Ekstrak ZIP ini.
2. Unggah isi folder hasil ekstrak langsung ke root repository (index.html harus sejajar dengan app.js).
3. Timpa file versi lama, termasuk service-worker.js dan manifest.webmanifest.
4. Commit perubahan.
5. Di HP/PC, tutup aplikasi/PWA lalu buka ulang. Jika masih versi lama, hapus data/cache situs atau lakukan hard refresh.

Versi: 0.7.9
