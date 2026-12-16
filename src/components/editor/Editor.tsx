"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { MarkdownRenderer } from "@/components/post/MarkdownRenderer";
import { getExcerpt, getReadingTimeMinutes, slugify } from "@/lib/posts";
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

export function Editor({
  post,
  viewer,
}: {
  post: Post | null;
  viewer: Viewer;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<PostType>(post?.type ?? "article");
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [postId, setPostId] = useState(post?.id ?? "");
  const [bannerUrl, setBannerUrl] = useState(post?.banner_url ?? null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeBanner, setRemoveBanner] = useState(false);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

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
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    chooseBanner(event.dataTransfer.files[0]);
  }

  function handleFileChange(input: HTMLInputElement) {
    chooseBanner(input.files?.[0]);
    input.value = "";
  }

  async function savePost(status: "draft" | "published") {
    const body = content.trim();
    if (!body) {
      toast.error("Isi tulisan belum boleh kosong.");
      return;
    }
    if (type === "article" && !title.trim()) {
      toast.error("Tambahkan judul untuk Karya.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    setSaving(true);
    const id = postId || crypto.randomUUID();
    const previousBannerUrl = bannerUrl;
    let uploadedBannerPath: string | null = null;
    let savedBannerUrl = type === "article" && !removeBanner ? bannerUrl : null;

    if (type === "article" && bannerFile) {
      const extensionByType: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/avif": "avif",
      };
      const path = `${viewer.id}/${id}-${crypto.randomUUID()}.${extensionByType[bannerFile.type]}`;
      const { data: upload, error: uploadError } = await supabase.storage
        .from("posted_image")
        .upload(path, bannerFile, { contentType: bannerFile.type });

      if (uploadError) {
        setSaving(false);
        toast.error("Banner belum bisa diunggah. Cek bucket dan policy Storage.");
        return;
      }

      savedBannerUrl = supabase.storage
        .from("posted_image")
        .getPublicUrl(upload.path).data.publicUrl;
      uploadedBannerPath = upload.path;
    }

    const sourceForSlug = type === "article" ? title : body;
    const slugBase = slugify(sourceForSlug).slice(0, 72) || "catatan";
    const slug = `${slugBase}-${id.slice(0, 8)}`;
    const postValues = {
      author_id: post?.author_id ?? viewer.id,
      type,
      title: type === "article" ? title.trim() : null,
      slug,
      excerpt:
        type === "article"
          ? excerpt.trim() || getExcerpt(body)
          : null,
      content: body,
      banner_url: savedBannerUrl,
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

    if (status === "published") {
      router.push(`/post/${slug}`);
      router.refresh();
      return;
    }

    router.replace(`/write?edit=${id}`);
    toast.success("Draft tersimpan");
  }

  const displayedBanner = previewUrl ?? bannerUrl;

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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <Link
          className="min-h-11 rounded-full px-3 py-2 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
          href="/"
        >
          Batal
        </Link>
        <div aria-label="Tipe tulisan" className="flex rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.07]" role="group">
          <button
            aria-pressed={type === "article"}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${type === "article" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => setType("article")}
            type="button"
          >
            Karya
          </button>
          <button
            aria-pressed={type === "yapping"}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${type === "yapping" ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => setType("yapping")}
            type="button"
          >
            Yapping
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="min-h-11 rounded-full px-3 text-sm font-medium text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] disabled:opacity-50 dark:hover:bg-white/10"
            disabled={saving}
            onClick={() => void savePost("draft")}
            type="button"
          >
            Simpan Draft
          </button>
          <button
            className="min-h-11 rounded-full bg-[var(--ink)] px-4 text-sm font-semibold text-[var(--page)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
            disabled={saving}
            onClick={() => void savePost("published")}
            type="button"
          >
            {saving ? "Menyimpan..." : "Terbitkan"}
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
                  unoptimized
                />
                <button
                  aria-label="Hapus banner"
                  className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
                  onClick={() => {
                    setBannerFile(null);
                    setPreviewUrl(null);
                    setBannerUrl(null);
                    setRemoveBanner(true);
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
              onChange={(event) => setTitle(event.target.value)}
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
              onChange={(event) => setExcerpt(event.target.value)}
              placeholder="Ringkasan singkat 1-2 kalimat untuk tampilan feed. Jika kosong, diambil dari paragraf awal."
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
              onChange={(event) => setContent(event.target.value)}
              placeholder="Apa yang sedang kamu pikirkan?"
              value={content}
            />
            <p className="text-right text-xs text-[var(--muted)]">{content.length} karakter</p>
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
              <label className="sr-only" htmlFor="article-content">Isi tulisan dalam Markdown</label>
              <textarea
                className="min-h-[400px] w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 font-mono text-sm leading-7"
                id="article-content"
                onChange={(event) => setContent(event.target.value)}
                placeholder="Mulai menulis..."
                value={content}
              />
            </div>
          ) : (
            <MarkdownRenderer
              className="prose prose-neutral min-h-[400px] max-w-none rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 dark:prose-invert"
              content={content || "Pratinjau tulisan akan muncul di sini."}
            />
          )}
        </section>
      ) : null}
    </main>
  );
}
