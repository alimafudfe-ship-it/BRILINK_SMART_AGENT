BRILINK SMART AGENT v0.7.7 — ALUR OWNER & PEMBELI DIPERJELAS

ALUR A. PERANGKAT OWNER
1. Buka aplikasi pada perangkat OWNER.
2. Klik tombol Mode Pemilik.
3. Masukkan kunci OWNER satu kali.
4. Perangkat tersebut didaftarkan sebagai OWNER dan dikenali otomatis pada pembukaan berikutnya di browser/perangkat yang sama.

ALUR B. PERANGKAT PEMBELI
1. Pembeli membuka aplikasi.
2. Pembeli menyalin ID Perangkat yang tampil di aplikasi.
3. Pembeli mengirim ID tersebut kepada OWNER melalui WhatsApp.
4. OWNER membuka Generator Kode Aktivasi pada perangkat OWNER.
5. OWNER memasukkan ID Perangkat pembeli.
6. OWNER memilih paket bulanan (30 hari) atau tahunan (365 hari).
7. OWNER membuat kode aktivasi dan mengirimkannya kepada pembeli melalui WhatsApp (tombol Salin Pesan WA menyiapkan pesan).
8. Pembeli memasukkan kode aktivasi pada perangkat yang memiliki ID tersebut.

PERUBAHAN v0.7.7
- Tombol WhatsApp di panel langganan pembeli sekarang menyiapkan pesan berisi ID Perangkat pembeli untuk dikirim ke OWNER.
- Pilihan paket untuk penerbitan kode dilakukan oleh OWNER melalui Generator Kode Aktivasi.
- Instruksi panel pembeli dan petunjuk Generator OWNER diperjelas.
- Generator memvalidasi ID dengan format BRK-XXXXXXXX dan hanya tersedia pada perangkat OWNER terdaftar.
- Kode aktivasi terikat pada ID perangkat dan paket yang dipilih. Masa aktif mulai dihitung saat kode diaktifkan pembeli.
- Cache aplikasi diperbarui ke v0.7.7.

CATATAN PENTING
- Jangan hapus data situs/localStorage browser pada perangkat OWNER. Jika data situs dihapus, browser diganti, atau origin/domain berubah, pendaftaran OWNER/ID instalasi dapat hilang atau berubah.
- ID Perangkat merupakan ID instalasi aplikasi di browser, bukan nomor hardware permanen.
- Aplikasi masih berbasis HTML/JavaScript lokal. Kunci OWNER dan algoritma pembuat kode berada di sisi browser sehingga belum aman sebagai proteksi komersial anti-pemalsuan. Untuk keamanan penjualan sungguhan, penerbitan dan verifikasi lisensi perlu dipindahkan ke backend/server.
- Lakukan backup JSON sebelum mengganti versi.
