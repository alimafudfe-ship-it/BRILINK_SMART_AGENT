SMART BANK AGEN — PAKET PEMBELI v0.9.0

ISI PAKET
- index.html
- app.js
- service-worker.js
- manifest.webmanifest
- assets/icon.svg

PERUBAHAN UTAMA
1. Batas uji coba 20 nasabah.
2. Setelah 20 nasabah, penambahan nasabah baru diblokir jika belum ada lisensi aktif.
3. Data lama tidak dihapus. Popup aktivasi dapat ditutup melalui tombol "Tutup — Lihat Data Lama" sehingga nasabah tetap dapat membuka data, transaksi, dan laporan lama.
4. Generator kode penjual dan kode master admin dihapus dari aplikasi pembeli.
5. Semua perangkat desktop tidak lagi otomatis dianggap admin.
6. Kode aktivasi baru memakai tanda tangan digital Ed25519 dan terikat pada ID instalasi BRK-XXXXXXXX.
7. Lisensi yang sudah tersimpan di perangkat dari versi sebelumnya tetap dipertahankan selama data browser/local storage tidak dihapus.

CARA MEMASANG
1. Ekstrak folder ini.
2. Upload isi folder ke hosting aplikasi pembeli seperti biasa, atau buka index.html untuk pengujian lokal.
3. Jangan upload folder Panel Penjual ke hosting pembeli.
4. Jika aplikasi pernah dipasang sebagai PWA, tutup aplikasi lalu buka ulang agar service worker baru mengambil versi terbaru. Jika masih menampilkan versi lama, hapus cache situs/PWA lalu buka kembali.

CARA AKTIVASI
1. Pembeli membuka popup aktivasi dan menyalin ID HP/PC.
2. Pembeli mengirim ID tersebut kepada penjual.
3. Penjual membuka Panel Penjual terpisah, memasukkan kunci privat, ID perangkat, dan paket.
4. Penjual membuat kode SBA1 dan mengirimkannya kepada pembeli.
5. Pembeli menempelkan kode SBA1 pada kolom kode aktivasi.

CATATAN PENTING
- ID perangkat ini adalah ID instalasi browser/PWA, bukan nomor seri perangkat fisik. Menghapus data situs/browser atau memasang ulang di profil browser baru dapat menghasilkan ID berbeda.
- Sistem aktivasi ini bekerja offline dan tidak memakai Supabase/Vercel. Karena tidak ada server, penjual tidak dapat mencabut lisensi dari jarak jauh.
- Masa berlaku diperiksa memakai jam perangkat. Pengguna yang sengaja mengubah jam perangkat atau memodifikasi aplikasi dapat melemahkan pemeriksaan offline.
- Kode lama format BRK30/BRK365 yang belum pernah diaktifkan tidak lagi diterima. Lisensi lama yang sudah tersimpan tetap dipertahankan.
- Data dan lisensi disimpan di browser/perangkat. Lakukan Backup JSON secara rutin. Jangan menghapus data situs sebelum membuat backup.
- Perangkat OWNER khusus berdasarkan ID yang didaftarkan belum dikonfigurasi di paket ini. Jangan menganggap seluruh PC sebagai OWNER; pendaftaran OWNER harus dilakukan secara khusus sebelum distribusi final.
- Ini merupakan penguatan aktivasi offline, bukan sistem lisensi anti-pembajakan yang tidak dapat ditembus.

PENGUJIAN
Pemeriksaan statis dan pemeriksaan tanda tangan digital dilakukan. Belum dilakukan uji end-to-end pada semua HP/PC, browser, migrasi data lama, dan skenario backup/restore. Uji dahulu pada salinan data sebelum dipakai untuk operasional.
