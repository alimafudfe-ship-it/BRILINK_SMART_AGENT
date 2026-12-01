BRILINK SMART AGENT v0.7.2 — FIX AKSES LANGGANAN

Perbaikan:
- Bagian paket langganan tidak lagi disembunyikan ketika layar Kunci Aplikasi tampil.
- ID perangkat, pilihan bulanan/tahunan, instruksi pembayaran, dan kolom kode aktivasi dapat diakses dari layar awal.
- Password aplikasi tetap menjadi pengaman; perubahan ini tidak menonaktifkan password.
- Tombol tutup panel disembunyikan selama aplikasi masih terkunci agar panel aktivasi tidak tertutup dan pengguna tidak terjebak.
- Masa langganan dan pembatasan penambahan nasabah tetap mengikuti logika lisensi sebelumnya.
- Cache Service Worker diperbarui agar browser mengambil versi baru.

Pemasangan:
1. Cadangkan data aplikasi terlebih dahulu.
2. Ekstrak ZIP ini ke folder baru (jangan timpa folder lama).
3. Jalankan dari folder baru. Jika memakai server lokal/PWA, tutup tab lama lalu buka ulang dan lakukan hard refresh (Ctrl+Shift+R).
4. Di Chrome, bila versi lama masih tampil, buka DevTools > Application > Service Workers > Unregister, lalu reload. Jangan hapus Local Storage atau IndexedDB.

Catatan pengujian:
- Periksa apakah panel paket langganan terlihat pada layar kunci.
- Uji input password aplikasi seperti biasa.
- Uji kode aktivasi hanya dengan kode yang dihasilkan melalui mekanisme admin resmi untuk ID perangkat tersebut.
