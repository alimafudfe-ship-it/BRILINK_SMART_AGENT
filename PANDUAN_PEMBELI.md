# Panduan Penggunaan BRILink Smart Agent (PWA)

Tautan Aplikasi: https://alimafudfe-ship-it.github.io/BRILINK_SMART_AGENT/

## 1. Cara Instal di HP (Google Chrome)
- Buka tautan aplikasi di atas menggunakan browser **Google Chrome** di HP.
- Ketuk ikon **titik tiga (⋮)** di pojok kanan atas.
- Pilih **Instal aplikasi** atau **Tambahkan ke Layar utama**, lalu konfirmasi.
- Setelah terpasang, ikon aplikasi akan muncul di layar HP dan dapat dibuka seperti aplikasi biasa (mendukung akses offline setelah dimuat).

## 2. Cara Pemakaian Fitur Utama
- **Pilihan Warna Halaman Kerja**: Gunakan tombol pilihan warna (**Biru**, **Mint**, **Krem**, **Ungu**, **Abu**) pada bilah navigasi untuk mengubah warna latar halaman, seluruh kotak panel kerja, kolom isian, kartu nasabah, dan header secara menyeluruh (tersimpan otomatis di perangkat).
- **Atur Tarif Komisi**: Buka bagian **Komisi**, isi nominal komisi per jenis transaksi (Transfer, Tarik tunai, Setor tunai, Pembayaran tagihan, Pembelian pulsa / token, Top up e-wallet, Lainnya), lalu klik **Simpan tarif komisi**.
- **Buat & Simpan Kartu Nasabah**: Isi data toko/agen serta data nasabah, pilih jumlah kotak (`10`, `20`, atau `30`) dan desain kartu, lalu klik **Simpan kartu**.
- **Checklist Transaksi Nasabah (Otomatis 1x Transaksi = 1 Kotak & Terkunci hingga 30 Transaksi)**:
  - Setiap nasabah memiliki riwayat checklist tersendiri. Begitu nasabah dipilih (lewat dropdown nasabah di form transaksi atau tombol **Buka & Transaksi** di daftar kartu tersimpan), kartu dan checklist transaksi sebelumnya langsung tampil otomatis.
  - Kotak checklist **tidak bisa diklik manual** (agar tidak terjadi kelebihan centang atau salah pencet). Setiap kali agen menyimpan **1x transaksi** untuk nasabah tersebut, sistem otomatis menandai dan mengunci **1 kotak checklist** secara berurutan (1 transaksi = 1 kotak, 2 transaksi = 2 kotak, dst. hingga 30 transaksi).
  - Setelah penuh 30/30 transaksi, tombol **Reset siklus baru** akan muncul pada kartu bila agen ingin memulai putaran checklist baru.
- **Catat Transaksi**: Masuk ke bagian **Transaksi** (nasabah aktif langsung terpilih beserta kartu & checklist-nya), pilih jenis transaksi, masukkan nominal transaksi, periksa komisi (otomatis terisi dari tarif komisi), lalu klik **Simpan transaksi**.
- **Cari Kartu & Mode Tampilan**: Gunakan kolom pencarian di **Kartu tersimpan** untuk mencari berdasarkan nama atau nomor HP (progres tanda setiap nasabah tampil langsung di daftar), gunakan tab navigasi di atas untuk fokus ke bagian tertentu, dan centang **Cetak hemat / ringkas** bila ingin menghemat kertas saat cetak.
- **Lihat Laporan, Cetak / PDF & Ekspor Excel**: Buka bagian **Laporan**, pilih periode (**Harian**, **Mingguan**, atau **Bulanan**) serta tanggal acuan, lalu gunakan tombol **Cetak / PDF Laporan** atau **Ekspor Excel**.
- **Backup & Restore Data**: Gunakan tombol **Backup JSON** secara berkala untuk menyimpan cadangan data ke file perangkat, dan **Restore JSON** bila ingin memulihkan data dari file backup tersebut.

## Catatan Penting
- Data tersimpan secara lokal di perangkat masing-masing pengguna; harap simpan file **Backup JSON** secara rutin sebagai cadangan tambahan.
- Aplikasi ini bukan aplikasi resmi bank dan tidak meminta PIN, OTP, atau kata sandi perbankan.
