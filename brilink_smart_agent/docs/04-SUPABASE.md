# Pengaturan Supabase
1. Buat project di Supabase.
2. Buka SQL Editor dan jalankan isi `supabase/schema.sql`.
3. Pastikan Authentication menyediakan metode login yang akan dipakai agen.
4. Salin Project URL dan anon/publishable key dari Project Settings → API.
5. Di aplikasi buka **Pengaturan Supabase**, isi URL dan anon/publishable key.
6. Aktifkan RLS. Jangan menonaktifkan RLS dan jangan gunakan service_role key di browser.

## Batas versi ini
Tabel dan RLS disediakan, tetapi layar login belum termasuk. Sinkronisasi membutuhkan access token user yang sah; starter ini tidak membuat token sendiri. Jangan menaruh token tetap di source code/localStorage secara manual untuk penggunaan produksi. Tahap berikutnya adalah menambahkan UI login Supabase (PKCE) dan menyimpan sesi secara aman.
