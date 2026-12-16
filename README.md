# ashidtxt

Ruang baca dan menulis berbasis Next.js App Router, Supabase, dan Tailwind CSS.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi `.env.local` dengan URL proyek dan publishable key Supabase. `NEXT_PUBLIC_SUPABASE_ANON_KEY` juga diterima untuk proyek yang masih memakai nama key lama. Jangan pernah menaruh service-role key di variabel `NEXT_PUBLIC_*`.

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Jika env Supabase belum tersedia, halaman publik menampilkan status belum terhubung, bukan konten contoh.

## Menyiapkan Supabase

1. Pastikan tabel dan policy dasar dari `structure_base.txt` sudah diterapkan.
2. Jalankan `supabase/migrations/20261216000000_ashidtxt_access_and_storage.sql` satu kali melalui Supabase Dashboard > SQL Editor. Migrasi ini menambahkan profil otomatis untuk akun Auth, policy admin untuk post, aggregate jumlah like/komentar, tabel bookmark, dan bucket publik `posted_image` dengan upload admin saja.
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

## Perintah

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

Share card artikel memakai judul, excerpt, dan URL banner dari post. Untuk URL produksi, set `NEXT_PUBLIC_SITE_URL=https://ashidtxt.my.id` pada environment deployment.
