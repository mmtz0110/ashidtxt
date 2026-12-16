# ashidtxt

Platform publikasi personal untuk menampung tulisan panjang, esai reflektif, dan catatan singkat (*yapping*) dalam satu ruang baca minimalis. Menggabungkan ritme eksplorasi cepat ala **Threads/X** di beranda dengan fokus tipografi ruang baca ala **Hashnode** pada halaman artikel.

**Live Site:** [ashidtxt.my.id](https://ashidtxt.my.id)

---

## Konsep & Filosofi Desain

Sebagian besar platform blog terlalu kaku untuk sekadar menulis satu paragraf pemikiran spontan, sementara media sosial terlalu bising untuk menampung esai panjang. **ashidtxt** memisahkan keduanya dalam satu alur lini masa (*Single Stream, Dual Format*):

* **Karya (`article`):** Tulisan panjang berstruktur dengan judul tegas, ringkasan (*excerpt*), banner horizontal (`2:1`), estimasi waktu baca otomatis, dan tipografi editorial yang nyaman untuk dibaca tuntas.
* **Yapping (`yapping`):** Catatan singkat tanpa beban judul maupun gambar wajib. Teks tampil utuh langsung di beranda agar ide spontan bisa langsung dibaca dan ditanggapi.
* **Akses Tanpa Hambatan (*Guest-First*):** Pengunjung dapat langsung menjelajahi *feed*, membaca seluruh tulisan, dan menyalin tautan (*share link*) tanpa dipaksa membuat akun. Autentikasi hanya diperlukan untuk interaksi yang membutuhkan identitas (menyukai tulisan, berkomentar, dan menyimpan bacaan).

---

## Fitur Utama (MVP Fase 1)

* **Public Feed & Dual-Format Filtering:** Lini masa satu kolom terpusat dengan filter tab (`Semua`, `Karya`, `Yapping`).
* **Distraction-Free Reader View:** Halaman baca penuh dilengkapi indikator progres guliran (*reading progress bar*), kalkulasi waktu baca otomatis, dan *rendering* Markdown bersih.
* **Dynamic Open Graph Metadata:** Pembuatan metadata otomatis di sisi server sehingga setiap tautan yang dibagikan ke WhatsApp, X, atau Discord menampilkan judul, cuplikan, dan *banner* artikel.
* **Social Interactions:** Sistem *like* dengan pembaruan antarmuka instan (*optimistic UI*), kolom komentar, penyalinan tautan langsung, serta mekanisme pelaporan konten (*report*).
* **Role-Based Access Control (RBAC):**
  * **Guest:** Membaca seluruh konten dan membagikan tautan.
  * **Reader (Login via Google OAuth):** Memberi *like*, berkomentar, dan mengelola daftar baca tersimpan (*bookmarks*).
  * **Admin / Author:** Akses ke dapur penulisan (`/write`) dengan mode ganda (*Karya* / *Yapping*), unggah *banner*, serta pratinjau Markdown langsung.

---

## Tech Stack

* **Framework:** [Next.js](https://nextjs.org/) (App Router, Server & Client Components)
* **Styling & UI:** [Tailwind CSS](https://tailwindcss.com/), `@tailwindcss/typography`, & [shadcn/ui](https://ui.shadcn.com/)
* **Backend & Database:** [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, Google OAuth, & Storage)
* **Deployment:** [Vercel](https://vercel.com/)

---

## Struktur Direktori

```text
src/
├── app/
│   ├── page.tsx                 # Beranda (Feed utama & tab filter)
│   ├── login/page.tsx           # Autentikasi Google OAuth
│   ├── write/page.tsx           # Editor tulisan (Proteksi role admin)
│   └── post/[slug]/page.tsx     # Halaman baca penuh & dynamic OG metadata
├── components/
│   ├── feed/                    # ArticleCard, YappingCard, FeedTabs, PostActionBar
│   ├── post/                    # MarkdownRenderer, CommentSection, ReadingProgress
│   └── ui/                      # Komponen dasar shadcn/ui
└── lib/
    ├── supabase/                # Konfigurasi client & server Supabase (@supabase/ssr)
    └── utils.ts                 # Kalkulator waktu baca, generator slug, format tanggal
