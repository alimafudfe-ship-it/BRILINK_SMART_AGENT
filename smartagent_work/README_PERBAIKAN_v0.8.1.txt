BRILINK SMART AGENT v0.8.1
PERBAIKAN SESI LOGIN & ALUR TRANSAKSI

Perubahan dari v0.8.0:
1. Sesi login pembeli disimpan di localStorage. Setelah login, refresh halaman atau menutup/membuka browser tidak meminta password lagi.
2. Tombol Kunci Aplikasi Sekarang dan auto-lock tetap mengakhiri sesi sehingga password diminta lagi.
3. Saat memilih nasabah dari dropdown transaksi, aplikasi tetap berada di bagian Transaksi dan tidak membuka form edit data nasabah.
4. Tombol Transaksi pada daftar Kartu Tersimpan langsung membuka bagian Transaksi, memilih nasabah, menutup form data nasabah, dan memfokuskan jenis transaksi.
5. Setelah transaksi disimpan, data nasabah terpilih tidak memaksa form edit data nasabah terbuka.
6. Ditambahkan tombol “Simpan & Lanjut Transaksi” untuk nasabah baru: data disimpan, lalu aplikasi langsung membuka formulir transaksi dengan nasabah tersebut terpilih.
7. Cache Service Worker dinaikkan ke v0.8.1 agar browser mengambil berkas versi baru.

Pemasangan:
- Ekstrak ZIP.
- Unggah SELURUH ISI folder ini ke root repository GitHub Pages dan timpa file lama.
- Commit perubahan.
- Buka aplikasi lalu refresh. Jika masih memakai versi lama, tutup tab aplikasi dan buka kembali; pada browser HP, hapus cache situs bila perlu.

Catatan sesi:
- Sesi bertahan sampai pengguna memilih Kunci Aplikasi, auto-lock aktif, atau data situs/browser dihapus.
- Jika auto-lock disetel lebih dari 0 menit, aplikasi akan mengunci setelah tidak aktif selama waktu tersebut.
- Menghapus data situs/browser dapat menghapus sesi dan data lokal aplikasi.
