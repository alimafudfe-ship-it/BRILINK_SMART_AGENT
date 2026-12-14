SMART BANK AGEN — PAKET LENGKAP v0.9.1

PAKET INI HANYA SATU ZIP, BERISI DUA BAGIAN:

A. APLIKASI UTAMA (UNTUK PEMBELI)
- index.html
- app.js
- service-worker.js
- manifest.webmanifest
- assets/icon.svg

Aplikasi utama tidak menampilkan generator kode aktivasi. Pembeli hanya melihat ID perangkat dan kolom untuk memasukkan kode aktivasi.

B. PANEL PENJUAL (KHUSUS PEMILIK)
- panel-penjual/index.html
- panel-penjual/README_PENJUAL.txt
- panel-penjual/SELLER_PRIVATE_KEY.txt

Panel penjual digunakan pemilik untuk memasukkan ID perangkat pembeli, memilih paket, dan membuat kode aktivasi yang ditandatangani secara digital.

CARA PAKAI — PENTING
1. Ekstrak ZIP ini di komputer pemilik.
2. Simpan folder "panel-penjual" beserta file kuncinya hanya di komputer pemilik. Jangan kirim folder ini kepada pembeli.
3. Untuk memasang aplikasi pembeli ke hosting, unggah HANYA file aplikasi utama: index.html, app.js, service-worker.js, manifest.webmanifest, dan folder assets.
4. JANGAN unggah folder "panel-penjual" atau file SELLER_PRIVATE_KEY.txt ke hosting publik.
5. Pembeli membuka aplikasi, menyalin ID perangkat BRK-XXXXXXXX, lalu mengirimkannya kepada pemilik.
6. Pemilik membuka panel-penjual/index.html di browser komputer, mengambil kunci dari SELLER_PRIVATE_KEY.txt, memasukkan ID perangkat dan paket, lalu membuat kode.
7. Pemilik mengirim kode aktivasi kepada pembeli. Pembeli menempelkan kode pada kolom aktivasi di aplikasi.

PERUBAHAN PAKET
- Batas uji coba ditetapkan 20 nasabah.
- Setelah 20 nasabah, penambahan nasabah baru dibatasi tanpa lisensi aktif.
- Data lama tidak dihapus. Popup aktivasi dapat ditutup agar pengguna tetap bisa melihat data lama.
- Generator kode dihapus dari tampilan aplikasi utama.
- Perangkat desktop tidak otomatis dianggap admin.
- Kode aktivasi baru diverifikasi dengan tanda tangan digital Ed25519 dan terikat ke ID instalasi perangkat.
- Kunci privat penjual cocok dengan kunci publik yang tertanam di aplikasi utama.
- File aplikasi utama tetap mempertahankan fitur operasional yang ada pada sumber yang diberikan; perubahan difokuskan pada alur aktivasi.

CATATAN PENTING KEAMANAN DAN BATASAN
- ZIP ini adalah paket induk untuk PEMILIK. Jangan membagikan ZIP lengkap kepada pembeli karena di dalamnya terdapat folder panel dan kunci privat penjual.
- Jika pembeli hanya menerima akses ke aplikasi yang sudah di-hosting (file aplikasi utama saja), generator dan kunci privat tidak ikut diberikan.
- ID BRK-XXXXXXXX adalah ID instalasi browser/PWA, bukan nomor seri perangkat fisik. Menghapus data situs atau memakai profil browser baru dapat membuat ID berbeda.
- Sistem bekerja offline; lisensi tidak dapat dicabut dari jarak jauh.
- Masa berlaku memakai jam perangkat pembeli. Pengubahan jam perangkat atau modifikasi aplikasi dapat melemahkan pembatasan offline.
- Kode aktivasi format lama BRK30/BRK365 yang belum diaktifkan tidak lagi diterima. Lisensi lama yang sudah tersimpan di perangkat dipertahankan sesuai mekanisme lama.
- Pendaftaran ID perangkat OWNER khusus belum diselesaikan. Jadi paket ini belum boleh dianggap sudah memiliki mekanisme OWNER otomatis berbasis ID perangkat terdaftar.
- Backup JSON data aplikasi sebelum pembaruan. Uji dahulu pada salinan data, bukan data operasional utama.

PEMERIKSAAN YANG DILAKUKAN
- node --check app.js: lulus.
- node --check service-worker.js: lulus.
- JSON manifest: valid.
- Pasangan kunci Ed25519 panel penjual dan kunci publik aplikasi: cocok.
- ZIP diperiksa setelah dibuat.
- Belum dilakukan uji langsung end-to-end pada semua perangkat/browser, pengujian migrasi data lama, atau uji operasional di HP/PC pengguna.
