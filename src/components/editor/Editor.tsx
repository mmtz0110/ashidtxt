"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent, type FormEvent, type MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Bold, Code2, Heading2, ImagePlus, Italic, Link2, Quote, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { MarkdownRenderer } from "@/components/post/MarkdownRenderer";
import { getExcerpt, getReadingTimeMinutes, slugify } from "@/lib/posts";
import { convertImageToWebp } from "@/lib/images";
import { createClient } from "@/lib/supabase/client";
import { getPostedImagePath } from "@/lib/supabase/storage-path";
import type { Post, PostType, Viewer } from "@/lib/types";

const maxBannerBytes = 6 * 1024 * 1024;
const imageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
type SaveState = "clean" | "dirty" | "saving" | "saved" | "error";

export function Editor({
  post,
  viewer,
}: {
  post: Post | null;
  viewer: Viewer;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inlineImageRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const saveRef = useRef<(status: "draft" | "published", automatic?: boolean) => Promise<void>>(async () => {});
  const [type, setType] = useState<PostType>(post?.type ?? "article");
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(post));
  const [tagInput, setTagInput] = useState((post?.tags ?? []).join(", "));
  const [postId, setPostId] = useState(post?.id ?? "");
  const [bannerUrl, setBannerUrl] = useState(post?.banner_url ?? null);
  const [musicProvider, setMusicProvider] = useState<"spotify" | "youtube" | "">(post?.music_provider ?? "");
  const [musicUrl, setMusicUrl] = useState(post?.music_url ?? "");
  const [musicTitle, setMusicTitle] = useState(post?.music_title ?? "");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>(post ? "saved" : "clean");
  const [lastSavedStatus, setLastSavedStatus] = useState<"draft" | "published">(post?.status ?? "draft");
  const [publishSettingsOpen, setPublishSettingsOpen] = useState(false);

  function markDirty() {
    setSaveState("dirty");
  }

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (post || saveState !== "dirty") return;
    const hasDraftContent = Boolean(content.trim() || title.trim() || excerpt.trim() || bannerFile || postId);
    if (!hasDraftContent) return;
    const timer = window.setTimeout(() => {
      void saveRef.current("draft", true);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [saveState, content, title, excerpt, type, bannerFile, removeBanner, postId, post?.status, slug, tagInput, musicProvider, musicUrl, musicTitle]);

  useEffect(() => {
    saveRef.current = savePost;
  });

  function chooseBanner(file?: File) {
    if (!file) return;
    if (!imageTypes.has(file.type)) {
      toast.error("Gunakan gambar JPG, PNG, WebP, atau AVIF.");
      return;
    }
    if (file.size > maxBannerBytes) {
      toast.error("Ukuran banner maksimal 6 MB.");
      return;
    }

    setBannerFile(file);
    setBannerUrl(null);
    setRemoveBanner(false);
    setPreviewUrl(URL.createObjectURL(file));
    markDirty();
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    chooseBanner(event.dataTransfer.files[0]);
  }

  function handleFileChange(input: HTMLInputElement) {
    chooseBanner(input.files?.[0]);
    markDirty();
    input.value = "";
  }

  function insertMarkdown(prefix: string, suffix = prefix, placeholder = "teks") {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    setContent(next);
    markDirty();
    requestAnimationFrame(() => {
      textarea.focus();
      const selectionStart = start + prefix.length;
      textarea.setSelectionRange(selectionStart, selectionStart + selected.length);
    });
  }

  function insertText(text: string) {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    setContent(`${content.slice(0, start)}${text}${content.slice(end)}`);
    markDirty();
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + text.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  async function insertArticleImage(file?: File) {
    if (!file) return;
    if (!imageTypes.has(file.type) || file.size > maxBannerBytes) {
      toast.error("Pilih JPG, PNG, WebP, atau AVIF berukuran maksimal 6 MB.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }
    try {
      const webpFile = await convertImageToWebp(file);
      const path = `${viewer.id}/inline-${crypto.randomUUID()}.webp`;
      const { data, error } = await supabase.storage.from("posted_image").upload(path, webpFile, {
        contentType: "image/webp",
      });
      if (error) {
        toast.error("Gambar artikel belum bisa diunggah.");
        return;
      }
      const imageUrl = supabase.storage.from("posted_image").getPublicUrl(data.path).data.publicUrl;
      insertText(`![deskripsi gambar](${imageUrl})`);
    } catch {
      toast.error("Gambar artikel tidak bisa dikonversi ke WebP.");
    }
  }

  async function savePost(status: "draft" | "published", automatic = false) {
    const body = content.trim();
    if (status === "published" && !body) {
      toast.error("Isi tulisan belum boleh kosong.");
      setSaveState("error");
      return;
    }
    if (status === "published" && type === "article" && !title.trim()) {
      toast.error("Tambahkan judul untuk Deepshid.");
      setSaveState("error");
      return;
    }
    if (type === "yapping" && musicUrl.trim() && !isValidMusicUrl(musicProvider, musicUrl.trim())) {
      toast.error("Tautan lagu tidak cocok dengan layanan yang dipilih.");
      setSaveState("error");
      return;
    }
    if (saving) return;

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      setSaveState("error");
      return;
    }

    setSaving(true);
    setSaveState("saving");
    const id = postId || crypto.randomUUID();
    const previousBannerUrl = bannerUrl;
    let uploadedBannerPath: string | null = null;
    let savedBannerUrl = !removeBanner ? bannerUrl : null;

    if (bannerFile) {
      let webpBanner: File;
      try {
        webpBanner = await convertImageToWebp(bannerFile);
      } catch {
        setSaving(false);
        setSaveState("error");
        toast.error("Banner tidak bisa dikonversi ke WebP.");
        return;
      }
      const path = `${viewer.id}/${id}-${crypto.randomUUID()}.webp`;
      const { data: upload, error: uploadError } = await supabase.storage
        .from("posted_image")
        .upload(path, webpBanner, { contentType: "image/webp" });

      if (uploadError) {
        setSaving(false);
        setSaveState("error");
        toast.error("Banner belum bisa diunggah. Cek bucket dan policy Storage.");
        return;
      }

      savedBannerUrl = supabase.storage
        .from("posted_image")
        .getPublicUrl(upload.path).data.publicUrl;
      uploadedBannerPath = upload.path;
    }

    const sourceForSlug = type === "article" ? title : body;
    const slugBase = type === "article"
      ? slugify(slug || title).slice(0, 72) || "catatan"
      : `${slugify(sourceForSlug).slice(0, 63) || "catatan"}-${id.slice(0, 8)}`;
    const postSlug = status === "published"
      ? slugBase
      : postId
        ? post?.slug ?? `${slugify(sourceForSlug).slice(0, 72) || "catatan"}-${id.slice(0, 8)}`
        : `${slugify(sourceForSlug).slice(0, 72) || "catatan"}-${id.slice(0, 8)}`;

    if (status === "published") {
      const { data: collision, error: slugError } = await supabase
        .from("posts")
        .select("id")
        .eq("slug", postSlug)
        .neq("id", id)
        .maybeSingle();
      if (slugError || collision) {
        setSaving(false);
        setSaveState("error");
        toast.error("Slug sudah digunakan atau belum bisa diperiksa. Pilih slug lain.");
        return;
      }
    }

    const tags = type === "article"
      ? tagInput.split(",").map((tag) => tag.trim().replace(/^#/, "").toLowerCase()).filter(Boolean).slice(0, 3)
      : [];
    const postValues = {
      author_id: post?.author_id ?? viewer.id,
      type,
      title: type === "article" ? title.trim() : null,
      slug: postSlug,
      excerpt:
        type === "article"
          ? excerpt.trim() || getExcerpt(body, 160)
          : null,
      content: body,
      banner_url: savedBannerUrl,
      music_provider: type === "yapping" && musicUrl.trim() ? musicProvider || null : null,
      music_url: type === "yapping" && musicUrl.trim() ? musicUrl.trim() : null,
      music_title: type === "yapping" && musicUrl.trim() ? musicTitle.trim() || null : null,
      tags,
      reading_time_minutes: getReadingTimeMinutes(body),
      status,
      updated_at: new Date().toISOString(),
    };

    const result = postId
      ? await supabase.from("posts").update(postValues).eq("id", id)
      : await supabase.from("posts").insert({ id, ...postValues });

    setSaving(false);
    if (result.error) {
      if (uploadedBannerPath) {
        await supabase.storage.from("posted_image").remove([uploadedBannerPath]);
      }
      toast.error("Tulisan belum tersimpan. Periksa policy tabel posts.");
      setSaveState("error");
      return;
    }

    const previousBannerPath = getPostedImagePath(previousBannerUrl);
    const nextBannerPath = getPostedImagePath(savedBannerUrl);
    if (previousBannerPath && previousBannerPath !== nextBannerPath) {
      const { error: removeError } = await supabase.storage
        .from("posted_image")
        .remove([previousBannerPath]);
      if (removeError) {
        toast.error("Tulisan tersimpan, tetapi banner lama belum terhapus dari Storage.");
      }
    }

    setPostId(id);
    setBannerUrl(savedBannerUrl);
    setBannerFile(null);
    setRemoveBanner(false);
    setLastSavedStatus(status);
    setSaveState("saved");

    if (status === "published") {
      setPublishSettingsOpen(false);
      router.replace(`/post/${postSlug}`);
      router.refresh();
      return;
    }

    router.replace(`/write?edit=${id}`);
    if (!automatic) toast.success("Draft tersimpan");
  }

  function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void savePost("published");
  }

  function handleCancel(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (saveState === "dirty" || saveState === "saving" || saveState === "error") {
      if (!window.confirm("Ada perubahan yang belum tersimpan. Keluar dari editor?")) {
        event.preventDefault();
      }
    }
  }

  const displayedBanner = previewUrl ?? bannerUrl;

  function isValidMusicUrl(provider: "spotify" | "youtube" | "", value: string) {
    try {
      const url = new URL(value);
      if (provider === "spotify") return ["open.spotify.com", "spotify.com"].includes(url.hostname) && /^\/(track|album|playlist|episode|show)\/[a-zA-Z0-9]+\/?$/.test(url.pathname);
      if (provider === "youtube") {
        if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(url.hostname)) return false;
        const id = url.hostname === "youtu.be" ? url.pathname.split("/").filter(Boolean)[0] : url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
        return Boolean(id && /^[\w-]{11}$/.test(id));
      }
    } catch {
      return false;
    }
    return false;
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-[720px] px-4 py-6" id="main-content">
      <input
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        id="banner-upload"
        onChange={(event) => handleFileChange(event.currentTarget)}
        ref={fileInputRef}
        type="file"
      />
      <input
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={(event) => {
          void insertArticleImage(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
        ref={inlineImageRef}
        type="file"
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <Link
          className="min-h-11 rounded-full px-3 py-2 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
          onClick={handleCancel}
          href="/"
        >
          ← Kembali
        </Link>
        <div aria-label="Tipe tulisan" className="flex rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]" role="group">
          <button
            aria-pressed={type === "article"}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${type === "article" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => { setType("article"); markDirty(); }}
            type="button"
          >
            Deepshid
          </button>
          <button
            aria-pressed={type === "yapping"}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${type === "yapping" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => { setType("yapping"); markDirty(); }}
            type="button"
          >
            Shidstory
          </button>
        </div>
        <p aria-live="polite" className="min-h-5 basis-full text-right text-xs text-[var(--muted)] sm:order-2 sm:basis-auto">
          {saveState === "saving" ? "Menyimpan..." : saveState === "saved" ? lastSavedStatus === "draft" ? "Tersimpan di draft" : "Tersimpan" : saveState === "error" ? "Gagal menyimpan" : saveState === "dirty" ? post ? "Perubahan belum disimpan" : "Belum disimpan · tersimpan otomatis" : "Belum disimpan"}
        </p>
        <div className="flex items-center gap-2">
          <button
            className="min-h-11 rounded-full px-3 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] disabled:opacity-50 dark:hover:bg-white/10"
            disabled={saving}
            onClick={() => void savePost(post?.status ?? "draft")}
            type="button"
          >
            {post ? "Simpan Edit" : "Simpan Draft"}
          </button>
          <button
            className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
            disabled={saving}
            onClick={() => setPublishSettingsOpen(true)}
            type="button"
          >
          Terbitkan
          </button>
        </div>
      </div>

      {type === "article" ? (
        <div className="space-y-5">
          <div>
            {displayedBanner ? (
              <div className="relative aspect-[2/1] overflow-hidden rounded-xl border border-[var(--line)]">
                <Image
                  alt="Pratinjau banner tulisan"
                  className="object-cover"
                  fill
                  sizes="(max-width: 720px) 100vw, 720px"
                  src={displayedBanner}
                  unoptimized={Boolean(previewUrl)}
                />
                <button
                  aria-label="Hapus banner"
                  className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
                  onClick={() => {
                    setBannerFile(null);
                    setPreviewUrl(null);
                    setBannerUrl(null);
                    setRemoveBanner(true);
                    markDirty();
                  }}
                  type="button"
                >
                  <X aria-hidden="true" size={18} />
                </button>
                <button
                  className="absolute bottom-3 left-3 min-h-11 rounded-full bg-[var(--surface)]/95 px-4 text-sm font-semibold"
                  onClick={() => fileInputRef.current?.click()}
                  type="button"
                >
                  Ganti banner
                </button>
              </div>
            ) : (
              <div
                className="relative flex aspect-[2/1] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--line)] bg-[var(--surface)] px-4 text-center transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
              >
                <label
                  className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center px-4"
                  htmlFor="banner-upload"
                >
                  <ImagePlus aria-hidden="true" className="mb-3 text-[var(--muted)]" size={24} />
                  <span className="text-sm font-semibold">Klik atau seret gambar banner</span>
                  <span className="mt-1 text-xs text-[var(--muted)]">
                    Rasio 2:1 disarankan, maksimal 6 MB
                  </span>
                </label>
              </div>
            )}
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--muted)]" htmlFor="post-title">
              Judul
            </label>
            <input
              className="w-full border-0 bg-transparent font-serif text-3xl font-semibold leading-tight placeholder:text-[var(--muted)] focus-visible:rounded-sm"
              id="post-title"
              onChange={(event) => {
                const nextTitle = event.target.value;
                setTitle(nextTitle);
                if (!slugEdited) setSlug(slugify(nextTitle));
                markDirty();
              }}
              placeholder="Judul tulisan..."
              value={title}
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--muted)]" htmlFor="post-excerpt">
              Ringkasan <span className="font-normal">(opsional)</span>
            </label>
            <textarea
              className="w-full resize-y rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3 text-sm leading-6 placeholder:text-[var(--muted)]"
              id="post-excerpt"
              onChange={(event) => { setExcerpt(event.target.value); markDirty(); }}
              placeholder="Cuplikan singkat untuk tampilan beranda..."
              maxLength={160}
              rows={2}
              value={excerpt}
            />
          </div>
        </div>
      ) : (
        <div className="flex gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <Avatar imageUrl={viewer.avatarUrl} name={viewer.fullName} size={36} />
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor="yapping-content">
              Apa yang sedang kamu pikirkan?
            </label>
            <textarea
              autoFocus
              className="min-h-52 w-full resize-y border-0 bg-transparent text-base leading-7 placeholder:text-[var(--muted)] focus-visible:rounded-sm"
              id="yapping-content"
              maxLength={500}
              onChange={(event) => { setContent(event.target.value); markDirty(); }}
              placeholder="Apa yang sedang kamu pikirkan?"
              value={content}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
            <button className="grid size-10 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10" onClick={() => fileInputRef.current?.click()} type="button" aria-label="Lampirkan gambar ke Shidstory">
                <ImagePlus aria-hidden="true" size={18} />
              </button>
              <p className={`text-xs ${content.length >= 450 ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>{content.length}/500 karakter</p>
            </div>
            {displayedBanner ? (
              <div className="relative mt-3 max-w-sm overflow-hidden rounded-xl border border-[var(--line)]">
                <Image alt="Pratinjau lampiran Shidstory" className="max-h-64 w-full object-cover" height={320} src={displayedBanner} unoptimized={Boolean(previewUrl)} width={640} />
                <button aria-label="Hapus lampiran gambar" className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-black/70 text-white" onClick={() => { setBannerFile(null); setPreviewUrl(null); setBannerUrl(null); setRemoveBanner(true); markDirty(); }} type="button"><X aria-hidden="true" size={17} /></button>
              </div>
            ) : null}
            <section className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--page)] p-3">
              <p className="text-sm font-semibold">Lagu (opsional)</p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Cari judul di Spotify atau YouTube, pilih hasilnya, lalu tempel tautannya. Ashidtxt hanya menyimpan judul dan tautan, bukan file audio.</p>
              <label className="mt-3 block">
                <span className="sr-only">Cari atau tulis judul lagu</span>
                <input className="min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm" maxLength={120} onChange={(event) => { setMusicTitle(event.target.value); markDirty(); }} placeholder="Ketik judul lagu atau nama artis" value={musicTitle} />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <a className="inline-flex min-h-10 items-center rounded-full border border-[var(--line)] px-3 text-xs font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06]" href={`https://open.spotify.com/search/${encodeURIComponent(musicTitle)}`} onClick={() => { setMusicProvider("spotify"); markDirty(); }} rel="noreferrer" target="_blank">Cari di Spotify ↗</a>
                <a className="inline-flex min-h-10 items-center rounded-full border border-[var(--line)] px-3 text-xs font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06]" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(musicTitle)}`} onClick={() => { setMusicProvider("youtube"); markDirty(); }} rel="noreferrer" target="_blank">Cari di YouTube ↗</a>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[9rem_1fr]">
                <label className="sr-only" htmlFor="story-music-provider">Layanan lagu</label>
                <select className="min-h-11 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm" id="story-music-provider" onChange={(event) => { setMusicProvider(event.target.value as "spotify" | "youtube" | ""); markDirty(); }} value={musicProvider}>
                  <option value="">Pilih layanan</option>
                  <option value="spotify">Spotify</option>
                  <option value="youtube">YouTube</option>
                </select>
                <label className="sr-only" htmlFor="story-music-url">Tautan lagu</label>
                <input className="min-h-11 min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm" id="story-music-url" onChange={(event) => { setMusicUrl(event.target.value); markDirty(); }} placeholder={musicProvider === "spotify" ? "https://open.spotify.com/track/..." : "https://youtu.be/..."} type="url" value={musicUrl} />
              </div>
            </section>
          </div>
        </div>
      )}

      {type === "article" ? (
        <section className="mt-7">
          <div aria-label="Mode editor" className="mb-3 flex border-b border-[var(--line)]" role="tablist">
            <button
              aria-selected={editorTab === "write"}
              className={`min-h-11 border-b-2 px-4 text-sm font-semibold ${editorTab === "write" ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--muted)]"}`}
              onClick={() => setEditorTab("write")}
              role="tab"
              type="button"
            >
              Tulis
            </button>
            <button
              aria-selected={editorTab === "preview"}
              className={`min-h-11 border-b-2 px-4 text-sm font-semibold ${editorTab === "preview" ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--muted)]"}`}
              onClick={() => setEditorTab("preview")}
              role="tab"
              type="button"
            >
              Pratinjau
            </button>
          </div>
          {editorTab === "write" ? (
            <div>
              <div aria-label="Bantuan Markdown" className="mb-2 flex flex-wrap items-center gap-1 border-b border-[var(--line)] pb-2">
                <button aria-label="Tebalkan" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("**", "**")} title="Tebalkan" type="button"><Bold aria-hidden="true" size={17} /></button>
                <button aria-label="Miringkan" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("*", "*")} title="Miringkan" type="button"><Italic aria-hidden="true" size={17} /></button>
                <button aria-label="Heading" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("## ", "", "Judul bagian")} title="Heading" type="button"><Heading2 aria-hidden="true" size={17} /></button>
                <button aria-label="Quote" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("> ", "", "Kutipan")} title="Quote" type="button"><Quote aria-hidden="true" size={17} /></button>
                <button aria-label="Code block" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("```\n", "\n```", "kode")} title="Code block" type="button"><Code2 aria-hidden="true" size={17} /></button>
                <button aria-label="Sisipkan tautan" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => insertMarkdown("[", "](https://)", "teks tautan")} title="Sisipkan tautan" type="button"><Link2 aria-hidden="true" size={17} /></button>
                <button aria-label="Sisipkan gambar" className="grid size-10 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" onClick={() => inlineImageRef.current?.click()} title="Sisipkan gambar dari Supabase Storage" type="button"><ImagePlus aria-hidden="true" size={17} /></button>
              </div>
              <label className="sr-only" htmlFor="article-content">Isi tulisan dalam Markdown</label>
              <textarea
                className="min-h-[400px] w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 font-mono text-sm leading-7"
                id="article-content"
                onChange={(event) => { setContent(event.target.value); markDirty(); }}
                placeholder="Mulai menulis..."
                ref={contentRef}
                value={content}
              />
            </div>
          ) : (
            <MarkdownRenderer
              className="prose prose-neutral min-h-[400px] max-w-none rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 dark:prose-invert"
              content={content || "Pratinjau tulisan akan muncul di sini."}
            />
          )}
          <p className="mt-2 text-right text-xs text-[var(--muted)]">Est. {getReadingTimeMinutes(content)} menit baca</p>
        </section>
      ) : null}

      {publishSettingsOpen ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4" onClick={(event) => { if (event.target === event.currentTarget) setPublishSettingsOpen(false); }}>
          <section aria-labelledby="publish-settings-title" aria-modal="true" className="w-full max-w-lg rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 text-[var(--ink)] shadow-xl sm:p-6" role="dialog">
            <h2 className="font-serif text-2xl font-semibold" id="publish-settings-title">Pengaturan publikasi</h2>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">Periksa alamat dan topik sebelum tulisan tayang.</p>
            {type === "article" ? (
              <form className="mt-5 space-y-4" onSubmit={handlePublish}>
                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="post-slug">Custom URL slug</label>
                  <div className="flex min-h-11 items-center rounded-xl border border-[var(--line)] bg-[var(--page)] px-3 text-sm">
                    <span className="shrink-0 text-[var(--muted)]">/post/</span>
                    <input className="min-w-0 flex-1 border-0 bg-transparent px-1 focus:outline-none" id="post-slug" maxLength={72} onChange={(event) => { setSlug(slugify(event.target.value)); setSlugEdited(true); markDirty(); }} required value={slug || slugify(title)} />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor="post-tags">Tag / Topik <span className="text-[var(--muted)]">(maks. 3, pisahkan koma)</span></label>
                  <input className="min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-3 text-sm" id="post-tags" maxLength={100} onChange={(event) => { setTagInput(event.target.value); markDirty(); }} placeholder="esai, teknologi, catatan" value={tagInput} />
                  <p className="mt-1 text-xs text-[var(--muted)]">{tagInput.split(",").map((tag) => tag.trim()).filter(Boolean).length}/3 tag</p>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button className="min-h-11 rounded-full px-4 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setPublishSettingsOpen(false)} type="button">Kembali</button>
                  <button className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] disabled:opacity-60" disabled={saving || tagInput.split(",").map((tag) => tag.trim()).filter(Boolean).length > 3} type="submit">{saving ? "Menerbitkan..." : "Terbitkan sekarang"}</button>
                </div>
              </form>
            ) : (
              <div className="mt-5">
                <p className="rounded-xl bg-[var(--page)] p-4 text-sm leading-6">Shidstory akan terbit di alamat yang dibuat otomatis.</p>
                <div className="mt-4 flex justify-end gap-2">
                  <button className="min-h-11 rounded-full px-4 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10" onClick={() => setPublishSettingsOpen(false)} type="button">Kembali</button>
                  <button className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] disabled:opacity-60" disabled={saving} onClick={() => void savePost("published")} type="button">{saving ? "Menerbitkan..." : "Terbitkan sekarang"}</button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </main>
  );
}
