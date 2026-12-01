BRILINK SMART AGENT v0.7.4 — PERBAIKAN AKSES PEMILIK

Masalah pada v0.7.3:
- Kunci OWNER hanya bisa dimasukkan melalui layar buka aplikasi/password. Jika password aplikasi tidak aktif, layar tersebut tidak muncul sehingga pemilik tidak punya tempat yang jelas untuk mengaktifkan Mode Admin.
- Akibatnya aplikasi menganggap perangkat sebagai pelanggan biasa dan menampilkan pesan “Belum ada langganan aktif”.

Perbaikan v0.7.4:
1. Ditambahkan tombol “Mode Pemilik” pada bagian atas aplikasi.
2. Pemilik dapat memasukkan kunci OWNER kapan saja, tanpa harus menunggu layar password muncul.
3. Jika kunci benar, sesi OWNER disimpan pada localStorage perangkat/browser tersebut.
4. Saat Mode Pemilik aktif, pemberitahuan langganan pelanggan disembunyikan dan penambahan nasabah tidak dibatasi oleh lisensi pelanggan.
5. Pelanggan tetap menggunakan alur aktivasi langganan biasa.
6. Cache Service Worker dinaikkan agar browser mengambil versi baru.

CARA PAKAI PEMILIK:
1. Buka versi 0.7.4.
2. Klik tombol “Mode Pemilik” di bagian atas.
3. Masukkan kunci OWNER yang sudah digunakan pada aplikasi: ADMIN-ALIMAFUD-2026.
4. Setelah berhasil, pesan langganan pelanggan tidak muncul dan pemilik dapat menambah nasabah.
5. Mode Pemilik tersimpan untuk browser/perangkat tersebut. Jika memakai browser atau profil berbeda, aktivasi Mode Pemilik perlu dilakukan di sana juga.

PENTING:
Aplikasi masih berbasis HTML/JavaScript lokal. Kunci OWNER di sisi browser bukan sistem keamanan komersial yang kuat. Untuk distribusi berbayar, autentikasi OWNER dan validasi lisensi pelanggan perlu dipindahkan ke backend/server.

Data nasabah tidak dihapus oleh perbaikan ini. Tetap lakukan backup sebelum mengganti versi.
