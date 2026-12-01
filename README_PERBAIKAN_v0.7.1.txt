BRILINK SMART AGENT v0.7.1 — MENU LANGGANAN

Perbaikan dari v0.7.0:
- Menambahkan tombol Langganan pada header aplikasi.
- Tombol membuka panel aktivasi/perpanjangan tanpa harus mengunci aplikasi.
- Menampilkan ID perangkat, pilihan bulanan Rp15.000/30 hari dan tahunan Rp150.000/365 hari, instruksi pembayaran, serta kolom kode aktivasi.
- Kode aktivasi tetap terikat pada ID perangkat sesuai mekanisme lisensi pada app.js.

Cara uji: buka aplikasi, klik tombol Langganan di header. Pilih paket, salin ID perangkat, lalu kode aktivasi harus dibuat untuk ID tersebut. Setelah aktivasi, periksa localStorage key brilink-license-binding-v1. Untuk simulasi kedaluwarsa di browser uji, ubah properti expiresAt menjadi 1 lalu muat ulang.

Catatan: uji ini bersifat simulasi lokal browser. Jangan mengubah data perangkat operasional tanpa backup.
