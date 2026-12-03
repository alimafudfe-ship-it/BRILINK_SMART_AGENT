SMART AGENT v0.9.3 - IDENTITAS BANK AGEN

Basis pengembangan: SMART AGENT v0.9.2 BRANDING.

Perubahan:
1. Menambahkan pilihan identitas bank pada formulir kartu nasabah:
   - BRI / BRILink
   - BNI / Agen46
   - Mandiri Agen
   - BSI Agen
   - BCA / Agen
   - Bank lainnya
2. Jika memilih "Bank lainnya", kolom nama bank muncul. Jika pilihan diganti ke bank yang tersedia, kolom tersebut disembunyikan dan nilainya dikosongkan.
3. Identitas bank dan nama bank lainnya menjadi bagian dari data setiap kartu nasabah, sehingga ikut tersimpan saat kartu disimpan dan dimuat kembali.
4. Identitas bank terakhir juga ikut disimpan sebagai nilai awal untuk formulir nasabah baru.
5. Identitas bank ditampilkan pada pratinjau kartu.
6. Cache Service Worker diperbarui agar perangkat mengambil versi aplikasi yang baru.

Kompatibilitas dan perlindungan data:
- Struktur IndexedDB dan nama object store tidak diubah.
- Data nasabah lama tetap dapat dibuka; kartu lama yang belum memiliki identitas bank akan menampilkan "Identitas bank belum dipilih" sampai diedit.
- Data transaksi, komisi, laporan, OWNER, aktivasi, dan langganan tidak sengaja diubah.
- Pengaturan profil lokal lama tetap dibaca; kolom identitas bank ditambahkan secara kompatibel.

Catatan pembaruan:
Unggah isi ZIP ke repository GitHub Pages yang sama. Jangan menghapus data situs / penyimpanan browser ketika memperbarui aplikasi.
