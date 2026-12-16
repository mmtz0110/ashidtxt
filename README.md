# ashidtxt

Ruang baca dan menulis berbasis Next.js App Router, Supabase, dan Tailwind CSS.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sebelum menjalankan aplikasi, ganti placeholder di `.env.local` dengan URL proyek dan publishable key Supabase milikmu. Jangan kirim atau commit `.env.local`. `NEXT_PUBLIC_SUPABASE_ANON_KEY` juga diterima untuk proyek yang masih memakai nama key lama. Jangan pernah menaruh service-role key di variabel `NEXT_PUBLIC_*`.

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Jika env Supabase belum tersedia, halaman publik menampilkan status belum terhubung, bukan konten contoh.
Tema terang menjadi default; tombol tema menyimpan pilihan terang/gelap di browser.

## Menyiapkan Supabase

1. Pastikan tabel dan policy dasar dari `structure_base.txt` sudah diterapkan.
2. Jalankan `supabase/migrations/20261216000000_ashidtxt_access_and_storage.sql` satu kali melalui Supabase Dashboard > SQL Editor. Migrasi ini menambahkan profil otomatis untuk akun Auth, policy admin untuk post, aggregate jumlah like/komentar, tabel bookmark, dan bucket publik `posted_image` dengan upload admin saja. URL gambar yang disimpan aplikasi berasal dari bucket ini; nama bucket harus persis `posted_image`.
3. Aktifkan Google di Authentication > Sign In / Providers. Masukkan OAuth Client ID dan Secret dari Google Cloud.
4. Di Google Cloud, set Authorized redirect URI ke callback Supabase yang tampil di halaman provider Google, biasanya `https://<project-ref>.supabase.co/auth/v1/callback`.
5. Di Supabase Authentication > URL Configuration, set Site URL ke `https://ashidtxt.my.id` dan tambahkan redirect URL `http://localhost:3000/auth/callback` serta `https://ashidtxt.my.id/auth/callback`.
6. Setelah akun admin pertama berhasil masuk, promosikan profilnya dari SQL Editor dengan email yang kamu kendalikan:

```sql
update public.profiles
set role = 'admin'
where id = (
	select id from auth.users where email = 'admin@example.com'
);
```

Ganti alamat contoh dengan email akunmu. Role `admin` dipakai untuk membuka `/write`, mengelola post, dan mengunggah banner.

## Memeriksa koneksi

Pastikan `.env.local` memuat URL proyek dan publishable key yang benar, lalu mulai ulang server development setelah mengubahnya. Beranda menampilkan status belum terhubung jika variabel belum diisi; jika variabel sudah ada tetapi tabel, view, atau policy belum siap, beranda menampilkan status gagal memuat. Upload banner hanya dapat dilakukan oleh profil dengan role `admin` dan dibatasi 6 MB untuk JPG, PNG, WebP, atau AVIF. Feed dan komentar dimuat bertahap saat tombol “Muat lainnya” ditekan.

## Perintah

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

Share card artikel memakai judul, excerpt, dan URL banner dari post. Untuk URL produksi, set `NEXT_PUBLIC_SITE_URL=https://ashidtxt.my.id` pada environment deployment.
