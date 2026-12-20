# ashidtxt

**ashidtxt** adalah ruang digital untuk membaca tulisan panjang, berbagi cerita singkat, dan membangun percakapan di sekitarnya. Platform ini menggabungkan dua bentuk tulisan dalam satu feed: **Deepshid** untuk artikel dan gagasan yang ingin dibahas lebih jauh, serta **Shidstory** untuk cerita pendek, pikiran spontan, dan momen kecil.

Tujuannya sederhana: membuat pengalaman menulis dan membaca terasa akrab, sambil tetap memberi ruang untuk interaksi komunitas. Pembaca bisa mengikuti tulisan, memberi respons, menyimpan bacaan, dan menemukan aktivitas penulis melalui profil.

## Fitur unggulan

- **Dua cara bercerita dalam satu ruang.** Deepshid menyediakan editor artikel dengan Markdown, pratinjau, ringkasan, topik, dan banner. Shidstory memberi format singkat untuk membagikan cerita atau pikiran dengan cepat.
- **Shidstory dengan soundtrack.** Penulis dapat menautkan lagu Spotify atau video YouTube ke story. Reader menampilkan player dari layanan tersebut, sedangkan Ashidtxt menyimpan judul dan URL saja—tanpa menyimpan file lagu. Browser atau layanan musik dapat meminta pembaca menekan tombol play.
- **Interaksi yang menyatu dengan bacaan.** Pengguna dapat menyukai, mengomentari, dan menyimpan tulisan. Aktivitas komentar dan koleksi bacaan juga dapat dilihat dari profil.
- **Profil dan peran komunitas.** Pembaca dapat mengajukan akses sebagai Author. Admin meninjau permintaan tersebut, sementara Author dan Admin dapat menulis serta mengelola post.
- **Feed dan penemuan tulisan.** Feed memisahkan Deepshid dan Shidstory, menyediakan urutan populer berdasarkan interaksi, serta memuat post bertahap.
- **Notifikasi ringkas.** Tombol notifikasi membuka popover kecil dari navbar; halaman notifikasi menampilkan detail dan tindakan pengelolaan.
- **Pengalaman baca yang bisa disesuaikan.** Tema terang/gelap tersimpan di browser, halaman artikel memiliki progres baca, dan tulisan bisa dibagikan lewat tautan.

Fitur-fitur ini menjadi ciri khas cara Ashidtxt menyatukan tulisan panjang, cerita singkat, dan musik dalam satu alur membaca. Klaim bahwa fitur tertentu tidak tersedia di semua platform lain memerlukan perbandingan produk yang terpisah.

## Teknologi

- Next.js App Router dan React
- Supabase untuk autentikasi, database, dan penyimpanan gambar
- Tailwind CSS

## Aplikasi Android

`android/` berisi aplikasi Android sederhana yang membuka `https://ashidtxt.my.id` dalam WebView. Aplikasi mendukung cookie/local storage untuk sesi login, unggah gambar melalui pemilih file Android, tombol kembali, dan membuka tautan luar di browser.

Workflow GitHub Actions membangun APK installable saat perubahan di `android/` masuk ke branch `main`. APK diunggah sebagai asset `ashidtxt.apk` pada GitHub Release bertanda `android-latest`; tombol **Unduh Android** di navbar desktop mengarah ke asset tersebut. Workflow dapat dijalankan manual dari tab Actions juga. Build ini ditandatangani debug untuk instalasi langsung dan tidak ditujukan untuk Google Play.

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
2. Jalankan berurutan migrasi `20261216000000_ashidtxt_access_and_storage.sql`, `20261217000000_ashidtxt_profiles_roles_notifications.sql`, `20261217120000_ashidtxt_user_role_enum.sql`, `20261220120000_ashidtxt_shidstory_music.sql`, dan `20261220200000_ashidtxt_query_indexes.sql` melalui Supabase Dashboard > SQL Editor. Migrasi pertama menyiapkan profil otomatis, policy dasar, bookmark, dan bucket publik `posted_image`; migrasi kedua menambahkan profil publik, tag, role Author, notifikasi, dan policy upload; migrasi ketiga mengubah `profiles.role` menjadi enum database yang hanya menerima `admin`, `author`, atau `reader`; migrasi keempat menambahkan metadata lagu Shidstory; migrasi kelima menambah index untuk feed, profil, komentar, like, dan bookmark. Nama bucket harus persis `posted_image`.
3. Pastikan provider Email aktif di Authentication > Sign In / Providers. Form aplikasi memakai email dan kata sandi; jika konfirmasi email aktif, pengguna menerima tautan verifikasi.
4. Di Supabase Authentication > URL Configuration, set Site URL ke `https://ashidtxt.my.id` dan tambahkan redirect URL `https://ashidtxt.my.id/auth/callback`. Aplikasi selalu mengirim tautan konfirmasi ke callback domain produksi.
5. Daftarkan akun pertama melalui menu **Daftar akun**. Setelah konfirmasi email (jika aktif), promosikan profil akun admin dari SQL Editor dengan email yang kamu kendalikan:

```sql
update public.profiles
set role = 'admin'
where id = (
	select id from auth.users where email = 'admin@example.com'
);
```

Ganti alamat contoh dengan email akunmu. Role `admin` dipakai untuk membuka `/write`, mengelola post, dan meninjau permintaan Author. Setelah migrasi kedua dijalankan, Reader dapat mengajukan akses Author dari profilnya; admin meninjau permintaan di menu **Notifikasi**.

## Nama pengirim email autentikasi

Untuk mengganti nama “Supabase Auth” menjadi `ashidtxt auth`, aktifkan custom SMTP di pengaturan Authentication / SMTP Supabase. Masukkan kredensial SMTP dari penyedia email dan gunakan `ashidtxt auth` sebagai sender name serta alamat `From` yang sudah diverifikasi penyedia tersebut. Jangan masukkan kredensial SMTP ke file `.env.local` aplikasi. Ikuti instruksi DNS penyedia (SPF/DKIM) agar email dari domainmu dapat terkirim dengan baik. Supabase mensyaratkan custom SMTP untuk mengirim email Auth ke pengguna umum dan mengatur nama pengirim sendiri.

## Memeriksa koneksi

Pastikan `.env.local` memuat URL proyek dan publishable key yang benar, lalu mulai ulang server development setelah mengubahnya. Beranda menampilkan status belum terhubung jika variabel belum diisi; jika variabel sudah ada tetapi tabel, view, atau policy belum siap, beranda menampilkan status gagal memuat. Upload gambar memakai folder akun masing-masing dan dibatasi 6 MB untuk JPG, PNG, WebP, atau AVIF. Feed dan komentar dimuat bertahap saat tombol “Muat lainnya” ditekan.

## Perintah

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

Share card artikel memakai judul, excerpt, dan URL banner dari post. Untuk URL produksi, set `NEXT_PUBLIC_SITE_URL=https://ashidtxt.my.id` pada environment deployment.
