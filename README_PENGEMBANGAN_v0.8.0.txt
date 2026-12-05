SMART AGENT v0.8.0 - PEMISAHAN DATA BRI DAN BSI

Dasar: SMART_AGENT_v0.7.9.zip

Perubahan utama:
1. Profil agen yang didukung pada pilihan profil aplikasi dibatasi ke BRI/BRILink dan BSI.
2. Saat profil BRI aktif, seluruh data baru (kartu, transaksi, tarif, kas masuk/keluar, dan pengeluaran) disimpan dengan bankId conventional.
3. Saat profil BSI aktif, seluruh data baru disimpan dengan bankId syariah.
4. Perubahan bank melalui pilihan profil maupun bilah bank aktif memuat ulang kartu, transaksi, laporan, dan ringkasan keuangan sesuai bank yang dipilih.
5. Backup tetap mencakup data kedua bank sekaligus.
6. Restore mempertahankan bankId yang valid dan tidak mengisi bankId kosong menggunakan bank aktif saat restore.
7. Data historis yang bank-nya dapat dikenali dari bankId atau identitas bank pada data tetap dipetakan ke bank tersebut.
8. Data historis yang tidak memiliki bukti identitas bank diberi bankId "unidentified". Data tersebut tidak ditampilkan di BRI maupun BSI, tetapi tetap dipertahankan dalam database dan backup agar tidak salah klasifikasi.
9. Tarif historis yang tidak memiliki identitas bank juga dipertahankan sebagai unidentified, bukan ditebak dari profil terakhir.
10. Versi cache service worker diperbarui agar file aplikasi terbaru dimuat.

Catatan penting:
- Buat backup JSON dari versi lama sebelum memasang versi ini.
- Setelah update, periksa kedua profil bank.
- Data "unidentified" perlu diperiksa dan ditetapkan secara manual pada pengembangan berikutnya. Jangan mengubah identitasnya berdasarkan bank yang kebetulan sedang aktif.
- Aplikasi tetap menggunakan penyimpanan lokal browser (IndexedDB/localStorage) seperti versi dasar.
