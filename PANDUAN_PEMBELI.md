# Panduan Penggunaan BRILink Smart Agent (PWA)

Tautan Aplikasi: https://alimafudfe-ship-it.github.io/BRILINK_SMART_AGENT/

## 1. Cara Instal di HP (Google Chrome)
- Buka tautan aplikasi di atas menggunakan browser **Google Chrome** di HP.
- Ketuk ikon **titik tiga (⋮)** di pojok kanan atas.
- Pilih **Instal aplikasi** atau **Tambahkan ke Layar utama**, lalu konfirmasi.
- Setelah terpasang, ikon aplikasi akan muncul di layar HP dan dapat dibuka seperti aplikasi biasa (mendukung akses offline setelah dimuat).

## 2. Cara Pemakaian Fitur Utama
- **Kotak Checklist Bisa Disembunyikan / Ditampilkan**: Secara bawaan, kotak nomor 1–30 pada kartu disembunyikan agar kartu lebih ringkas dan progres transaksi (`0 / 30 Transaksi` / `0 dari 30 tanda`) tetap terlihat jelas. Klik tombol **Tampilkan kotak checklist** untuk membuka kotak nomor, dan klik **Sembunyikan kotak checklist** untuk menutupnya kembali. Saat **Cetak / PDF**, kotak checklist otomatis ikut ditampilkan.
- **Tampilan Responsif Otomatis (HP, Tablet & PC)**: Tata letak menyesuaikan ukuran layar perangkat secara otomatis—di layar HP seluruh kolom, label, teks penjelasan, tombol, dan kartu tersusun rapi 1 kolom penuh sehingga tidak ada tulisan yang terpotong ke samping, sedangkan di layar laptop/PC otomatis tampil berdampingan 2–3 kolom.
- **Pilihan Warna Halaman Kerja**: Gunakan tombol pilihan warna (**Biru**, **Mint**, **Krem**, **Ungu**, **Abu**) pada bilah navigasi untuk mengubah warna latar halaman, seluruh kotak panel kerja, kolom isian, kartu nasabah, dan header secara menyeluruh (tersimpan otomatis di perangkat).
- **Atur Tarif Komisi**: Buka bagian **Komisi**, isi nominal komisi per jenis transaksi (Transfer, Tarik tunai, Setor tunai, Pembayaran tagihan, Pembelian pulsa / token, Top up e-wallet, Lainnya), lalu klik **Simpan tarif komisi**.
- **Buat & Simpan Kartu Nasabah (Fokus Identitas & Kartu)**:
  - Form **Data kartu nasabah** berisi identitas agen & nasabah (*Nama toko*, *Nama agen*, *No. agen*, *Alamat toko*, *Nama nasabah*, *Nomor HP*) serta pengaturan kartu (*Jumlah kotak*, *Desain kartu*, *Target / reward*, *Slogan / catatan*) tanpa mencampur kolom transaksi tunggal.
  - **Pratinjau kartu** menampilkan *Nama nasabah*, *Nomor agen*, *Nomor HP*, dan *Progres transaksi* (`0 / 30 Transaksi`, dst.) beserta checklist transaksi nasabah.
- **Catat Transaksi Lengkap dengan Tujuan / Sumber & Keterangan Spesifik**:
  - **Transfer**: Pilihan **Bank tujuan** (*BRI, BCA, Mandiri, BNI, BSI, BTN, CIMB Niaga, SeaBank, Bank Jago, dll.*) dan **No. rekening tujuan**.
  - **Setor tunai**: Pilihan **Bank sumber / tujuan setor** dan **No. rekening setor**.
  - **Tarik tunai**: Pilihan **Bank / kartu sumber** dan **No. rekening / kartu (opsional)**.
  - **Pembayaran tagihan**: Pilihan **Jenis tagihan** (*Listrik PLN Pascabayar*, *PDAM / Air*, *BPJS Kesehatan*, *Cicilan / Multifinance*, *Internet / WiFi*, *Pajak / PBB / Samsat*, *Kartu Kredit*, *Lainnya*) dan **ID Pelanggan / No. Tagihan**.
  - **Pembelian pulsa / token**: Pilihan **Produk pulsa / token** (*Token Listrik PLN*, *Pulsa Telkomsel*, *Indosat*, *XL / Axis*, *Tri / Smartfren*, *Paket Data*) dan **Nomor HP / ID Meter PLN**.
  - **Top up e-wallet**: Pilihan **Nama e-wallet** (*DANA*, *OVO*, *GoPay*, *ShopeePay*, *LinkAja*, *BRIZZI*) dan **Nomor HP / ID E-Wallet**.
  - Seluruh keterangan tersebut otomatis tercatat pada tabel riwayat transaksi, laporan cetak/PDF, dan file **Ekspor Excel**.
- **Checklist Transaksi Nasabah (Otomatis 1x Transaksi = 1 Kotak & Terkunci hingga 30 Transaksi)**:
  - Kotak checklist tidak bisa diklik manual; setiap kali agen menyimpan **1x transaksi** untuk nasabah tersebut, sistem otomatis menandai dan mengunci **1 kotak checklist** secara berurutan (1 transaksi = 1 kotak, 2 transaksi = 2 kotak, dst. hingga penuh 30 transaksi).
  - Setelah penuh 30/30 transaksi, tombol **Reset siklus baru** akan muncul pada kartu bila agen ingin memulai putaran checklist baru.
- **Cari Kartu, Laporan & Backup**: Gunakan pencarian di **Kartu tersimpan**, ekspor laporan harian/mingguan/bulanan ke **PDF** atau **Excel**, dan lakukan **Backup JSON** secara berkala.

## Catatan Penting
- Data tersimpan secara lokal di perangkat masing-masing pengguna; harap simpan file **Backup JSON** secara rutin sebagai cadangan tambahan.
- Aplikasi ini bukan aplikasi resmi bank dan tidak meminta PIN, OTP, atau kata sandi perbankan.
