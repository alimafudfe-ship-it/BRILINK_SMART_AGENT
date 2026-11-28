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
- **Catat Transaksi Lengkap dengan Tujuan / Sumber & Keterangan Spesifik**:
  - **Transfer**: Otomatis memunculkan pilihan **Bank tujuan** (BRI, BCA, Mandiri, BNI, BSI, BTN, CIMB Niaga, SeaBank, Bank Jago, dll.) dan kolom **No. rekening tujuan**.
  - **Setor tunai**: Otomatis memunculkan pilihan **Bank sumber / tujuan setor** dan kolom **No. rekening setor**.
  - **Tarik tunai**: Otomatis memunculkan pilihan **Bank / kartu sumber** dan **No. rekening / kartu (opsional)**.
  - **Pembayaran tagihan**: Otomatis memunculkan pilihan **Jenis tagihan** (*Listrik PLN Pascabayar*, *PDAM / Air*, *BPJS Kesehatan*, *Cicilan / Multifinance*, *Internet / WiFi*, *Pajak / PBB / Samsat*, *Kartu Kredit*, *Lainnya*) dan kolom **ID Pelanggan / No. Tagihan**.
  - **Pembelian pulsa / token**: Otomatis memunculkan pilihan **Produk pulsa / token** (*Token Listrik PLN*, *Pulsa Telkomsel*, *Indosat*, *XL / Axis*, *Tri / Smartfren*, *Paket Data*) dan **Nomor HP / ID Meter PLN**.
  - **Top up e-wallet**: Otomatis memunculkan pilihan **Nama e-wallet** (*DANA*, *OVO*, *GoPay*, *ShopeePay*, *LinkAja*, *BRIZZI*) dan **Nomor HP / ID E-Wallet**.
  - Seluruh keterangan tersebut otomatis tercatat pada tabel riwayat transaksi, laporan cetak/PDF, dan file **Ekspor Excel**.
- **Checklist Transaksi Nasabah (Otomatis 1x Transaksi = 1 Kotak & Terkunci hingga 30 Transaksi)**:
  - Kotak checklist tidak bisa diklik manual; setiap kali agen menyimpan **1x transaksi** untuk nasabah tersebut, sistem otomatis menandai dan mengunci **1 kotak checklist** secara berurutan (1 transaksi = 1 kotak, 2 transaksi = 2 kotak, dst. hingga penuh 30 transaksi).
  - Setelah penuh 30/30 transaksi, tombol **Reset siklus baru** akan muncul pada kartu bila agen ingin memulai putaran checklist baru.
- **Cari Kartu, Laporan & Backup**: Gunakan pencarian di **Kartu tersimpan**, ekspor laporan harian/mingguan/bulanan ke **PDF** atau **Excel**, dan lakukan **Backup JSON** secara berkala.

## Catatan Penting
- Data tersimpan secara lokal di perangkat masing-masing pengguna; harap simpan file **Backup JSON** secara rutin sebagai cadangan tambahan.
- Aplikasi ini bukan aplikasi resmi bank dan tidak meminta PIN, OTP, atau kata sandi perbankan.
