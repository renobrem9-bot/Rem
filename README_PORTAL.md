# Portal Siswa SDN 022 Tenggarong

## Halaman
- `index.html`: website publik.
- `student.html`: login email + password dan portal siswa.
- `admin.html`: halaman admin terpisah, tidak ditautkan dari navigasi publik.

## Setup database
1. Supabase > SQL Editor > New query.
2. Jalankan seluruh `portal-setup.sql`.
3. Buat akun admin di Authentication > Users, lalu masukkan UUID admin ke `public.admin_users` melalui SQL Editor:
   `insert into public.admin_users(user_id) values ('UUID-ADMIN');`
4. Buat akun siswa di Authentication > Users (email + password), lalu daftarkan profilnya:
   `insert into public.student_profiles(user_id, full_name, class_name, nisn) values ('UUID-SISWA','Nama Siswa','6A','NISN');`
5. Ulangi untuk setiap siswa. Jangan berikan hak admin kepada akun siswa.

## Alamat setelah deploy
- Portal siswa: `/student.html`
- Admin: `/admin.html` (jangan ditautkan di menu siswa/publik)

## Keamanan dan batasan versi ini
- URL dan publishable key berada di browser; jangan pernah masukkan Secret Key/service_role atau database password ke file frontend.
- RLS wajib aktif. Siswa hanya membaca profilnya sendiri; siswa dapat membaca pengumuman, jadwal, dan berita yang diterbitkan.
- Hak admin diperiksa melalui `admin_users` dan RLS, bukan karena URL dirahasiakan.
- Buat akun siswa/admin melalui Supabase Auth. Jangan pernah membuat pendaftaran publik yang otomatis memberi peran admin.
- Dashboard admin kini dapat menambah, mengedit, dan menghapus berita, pengumuman, serta jadwal pelajaran. Semua operasi dibatasi oleh autentikasi Supabase dan kebijakan RLS.
- Nilai, absensi, dan data pribadi sensitif tidak termasuk fitur versi ini.
