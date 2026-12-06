# Setup Supabase — SDN 022 Tenggarong

## File penting
- `index.html`: website publik.
- `admin.html`: halaman login dan dashboard admin.
- `supabase-config.js`: Project URL dan publishable key.
- `supabase-setup.sql`: tabel dan aturan keamanan (RLS).
- `admin.js`: login serta tambah/edit/hapus berita, pengumuman, dan jadwal pelajaran.
- `public-news.js`: menampilkan berita database di halaman utama.

## 1. Buat tabel dan aturan keamanan
1. Buka project Supabase.
2. Pilih **SQL Editor** → **New query**.
3. Buka file `supabase-setup.sql`, salin seluruh isinya, tempel di SQL Editor.
4. Tekan **Run**.

## 2. Buat akun admin pertama
1. Di Supabase, buka **Authentication** → **Users**.
2. Pilih **Add user** / **Create new user**.
3. Masukkan email admin yang dikelola sekolah dan password kuat. Jika tersedia, matikan email confirmation untuk akun awal yang dibuat manual, atau selesaikan verifikasi email.
4. Setelah user dibuat, salin **UUID** user tersebut.
5. Buka **SQL Editor** dan jalankan perintah berikut, ganti UUID contoh dengan UUID user admin tadi:

```sql
insert into public.admin_users (user_id)
values ('GANTI_DENGAN_UUID_USER_ADMIN');
```

Hanya user yang UUID-nya ada di `admin_users` yang dapat mengelola berita. Jangan membuat kebijakan yang mengizinkan pengunjung mendaftarkan dirinya sebagai admin.

## 3. Jalankan dan deploy
- Tes lokal: buka folder dengan server lokal (misalnya VS Code Live Server). Sebagian browser membatasi modul/CDN saat membuka `file://`.
- Vercel: unggah folder/repository ini. Framework preset: Other; Build Command kosong; Output Directory `.`.
- Halaman admin: `https://DOMAIN-WEBSITE/admin.html`.

## Catatan keamanan
- Project URL dan `sb_publishable_...` memang digunakan di browser.
- Jangan pernah menaruh `service_role` / Secret Key atau database password dalam file HTML/JS atau repository.
- RLS pada tabel `news` dan `admin_users` wajib tetap aktif.
- Jangan bagikan akun admin kepada publik.
- Berita yang ditambahkan lewat dashboard akan muncul di halaman utama. Pengunjung hanya dapat membaca berita dengan `published = true`. Pengumuman dan jadwal dikelola dari dashboard admin; siswa yang login dapat membacanya.
- Fitur upload file langsung belum dibuat pada versi ini; kolom foto menerima URL gambar. Storage upload bisa ditambahkan berikutnya.
- Versi ini menyediakan pengelolaan berita, pengumuman, dan jadwal. Dashboard guru, galeri, kegiatan, serta upload foto langsung belum dibuat.
