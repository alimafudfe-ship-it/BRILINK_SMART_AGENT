BRILINK SMART AGENT v0.8.7 — PROFIL TOKO TETAP & BATAS UJI COBA 10 NASABAH

PERBAIKAN
1. Nama toko, nama agen, nomor agen, dan alamat toko disimpan terpisah sebagai profil perangkat. Nilainya dipertahankan setelah refresh dan tetap terisi ketika form nasabah dikosongkan.
2. Jika profil belum pernah tersimpan, aplikasi mencoba memulihkannya dari data nasabah tersimpan terbaru.
3. Setelah nasabah ke-10 berhasil disimpan pada perangkat pembeli tanpa lisensi, aplikasi langsung menampilkan pemberitahuan bahwa batas uji coba gratis telah tercapai. Pemberitahuan dapat ditutup agar pembeli tetap dapat mengakses data lama dan menyelesaikan transaksi gratis yang masih tersedia.
4. Pendaftaran nasabah ke-11 dan seterusnya diblokir sampai lisensi diaktifkan. Nasabah lama tetap dapat dibuka dan diedit.
5. OWNER dan perangkat dengan lisensi aktif tetap tidak terkena batas nasabah. Jika perangkat yang sedang diuji sudah terdaftar sebagai OWNER, batas uji coba memang dilewati; lakukan uji pembeli pada perangkat/browser yang bukan OWNER.
6. Batas 10 transaksi gratis tetap terpisah dari batas 10 nasabah.

PEMASANGAN
Ekstrak ZIP dan unggah seluruh isi langsung ke root GitHub Pages, timpa file lama, lalu commit. Cache service worker dinaikkan agar app.js versi baru diambil. Refresh halaman/PWA setelah deployment. Jangan menghapus data situs karena dapat menghapus data nasabah dan transaksi.

CATATAN
Kuota dan profil perangkat masih disimpan lokal. Untuk penegakan lisensi yang tahan reset/pergantian perangkat, diperlukan backend/server.
