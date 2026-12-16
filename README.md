# ashidtxt

Ruang digital personal untuk menampung tulisan panjang, esai reflektif, dan catatan singkat dalam satu tempat yang tenang.

**Kunjungi Situs:** [ashidtxt.my.id](https://ashidtxt.my.id)

---

## Tentang Website Ini

Sebagian besar platform blog sering kali terasa terlalu kaku jika hanya ingin menulis satu paragraf pemikiran spontan. Sebaliknya, media sosial terasa terlalu bising dan cepat tenggelam untuk menampung esai panjang.

**ashidtxt** lahir untuk menjembatani keduanya. Website ini menggabungkan kemudahan menjelajah lini masa ala **Threads/X** di halaman beranda dengan kenyamanan ruang baca minimalis ala **Hashnode** saat membuka tulisan penuh.

Di dalamnya, konten dibagi menjadi dua ritme utama:
* **Deepshid:** Esai atau tulisan panjang yang dilengkapi judul, ringkasan, *banner* horizontal, serta estimasi waktu baca.
* **Shidstory:** Catatan singkat tanpa beban judul maupun gambar wajib—langsung terbaca utuh di beranda untuk pemikiran atau cerita yang muncul seketika.

Pengunjung bisa langsung membaca seluruh tulisan dan membagikan tautannya secara bebas tanpa perlu membuat akun. Login hanya diperlukan jika ingin ikut berinteraksi melalui *like*, komentar, atau menyimpan bacaan.

---

## Teknologi yang Digunakan

Website ini dibangun di atas arsitektur web modern agar ringan diakses, cepat saat berpindah halaman, dan mendukung pratinjau tautan (*link preview*) otomatis saat dibagikan ke media sosial:

* **Framework:** [Next.js](https://nextjs.org/) (App Router, Server & Client Components)
* **Styling & Komponen UI:** [Tailwind CSS](https://tailwindcss.com/), `@tailwindcss/typography`, & [shadcn/ui](https://ui.shadcn.com/)
* **Database, Auth & Storage:** [Supabase](https://supabase.com/) (PostgreSQL, Row Level Security, Google OAuth, & Storage Bucket)
* **Hosting & Deployment:** [Vercel](https://vercel.com/)

---

## Status Pengembangan & Fokus Pembaruan

Website ini sudah dapat digunakan dan diakses secara publik, namun **masih dalam tahap pengembangan aktif dan akan terus mendapatkan pembaruan secara berkala**.

Fokus pengembangan saat ini diarahkan sepenuhnya pada **peningkatan antarmuka (UI/UX) untuk kenyamanan membaca maksimal**:

* **Kalibrasi Tipografi & Ritme Baca (Deepshid):** Penyesuaian ukuran huruf, kontras warna teks terhadap latar belakang (*soft dark/light contrast*), jarak antarbaris (*line-height*), dan lebar kolom baca ideal (`60ch–65ch`) agar mata tidak cepat lelah pada esai panjang.
* **Hierarki Visual Beranda:** Mempertegas perbedaan porsi visual antara kartu **Deepshid** dan **Shidstory** di lini masa sehingga pemindaian judul terasa lebih ringan dan tidak melelahkan saat digulir.
* **Transisi & Ruang Baca Bebas Gangguan:** Menyempurnakan tampilan halaman baca penuh dengan indikator progres guliran (*reading progress bar*), tombol *auto-hide* pada navigasi saat pembaca sedang menggulir ke bawah, serta penataan ulang area komentar agar tidak mengganggu fokus teks utama.
* **Responsivitas Layar Seluler:** Optimalisasi *padding*, ukuran sentuh tombol interaksi, serta tampilan gambar *banner* agar tetap proporsional di berbagai ukuran layar ponsel.

---

Dibuat dan dikelola oleh **Agnaya Mumtazul Wafir** (`@mmtz0110`).
