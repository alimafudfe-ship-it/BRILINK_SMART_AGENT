BRILINK SMART AGENT v0.7.5 — OWNER DEVICE AUTO-RECOGNITION

Perubahan:
1. Setelah kunci OWNER dimasukkan satu kali pada tombol Mode Pemilik, perangkat didaftarkan sebagai OWNER.
2. Pendaftaran disimpan di localStorage dan diikat ke ID perangkat aplikasi.
3. Saat aplikasi dibuka kembali pada browser/perangkat yang sama, status OWNER dikenali otomatis.
4. OWNER tidak melihat pemberitahuan langganan dan tidak dibatasi saat menambah nasabah.
5. Perangkat pelanggan yang belum aktivasi tetap melihat pemberitahuan langganan dan tidak dapat menambah nasabah baru.
6. Lisensi pelanggan tetap terikat pada ID perangkat dan masa aktifnya.
7. Status OWNER lama dari v0.7.4 dimigrasikan otomatis apabila penanda admin lama masih tersimpan.
8. Tombol Mode Pemilik duplikat di header dihapus.

Cara pertama kali:
- Buka aplikasi pada perangkat pemilik.
- Klik Mode Pemilik satu kali.
- Masukkan kunci OWNER yang berlaku.
- Setelah berhasil, tidak perlu memasukkan kunci OWNER lagi pada browser/perangkat yang sama.

Catatan:
- Jangan hapus data situs/localStorage browser, jangan gunakan mode Incognito, dan jangan pindah browser/perangkat jika ingin mempertahankan pendaftaran otomatis.
- Jika data situs dihapus atau perangkat/browser diganti, pendaftaran OWNER perlu dilakukan kembali.
- Ini mekanisme lokal untuk uji coba. Karena aplikasi berjalan di browser dan kunci admin masih ada di JavaScript, mekanisme ini belum setara validasi lisensi komersial berbasis server. Untuk distribusi berbayar yang kuat, validasi OWNER dan lisensi pelanggan perlu dipindahkan ke backend.
