# Checklist uji offline & sinkronisasi

## Uji lokal yang perlu dilakukan
- [ ] Jalankan melalui localhost/HTTPS dan buka aplikasi sekali saat online.
- [ ] Putuskan internet; refresh halaman. App shell harus tampil dari cache.
- [ ] Buat kartu dan simpan; tutup/buka browser; kartu harus tetap ada di perangkat/browser yang sama.
- [ ] Cetak kartu ke PDF saat offline.
- [ ] Pulihkan internet; pastikan antrean lokal tetap tersedia.

## Uji Supabase setelah autentikasi tersedia
- [ ] Login sebagai Agen A; sinkronkan kartu; verifikasi row di `customer_cards`.
- [ ] Ulangi sinkronisasi; pastikan tidak ada duplikasi (upsert berdasarkan UUID).
- [ ] Login sebagai Agen B; pastikan row Agen A tidak dapat dibaca/diubah.
- [ ] Putuskan internet saat sinkronisasi; pastikan item yang gagal tetap dalam antrean.

Status paket saat dibuat: kode offline dan antrean lokal diimplementasikan; pengujian perangkat nyata dan koneksi Supabase belum dijalankan. Jangan tandai checklist sebagai lulus sebelum pengujian dilakukan.
