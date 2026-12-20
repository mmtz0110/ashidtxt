"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";
import { getPostedImagePath } from "@/lib/supabase/storage-path";
import { convertImageToWebp } from "@/lib/images";
import type { Profile } from "@/lib/types";

const imageMimeTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export function ProfileEditorDialog({
  open,
  profile,
  onClose,
}: {
  open: boolean;
  profile: Profile;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [website, setWebsite] = useState(profile.website_url ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function chooseAvatar(file?: File) {
    if (!file) return;
    if (!imageMimeTypes[file.type] || file.size > 5 * 1024 * 1024) {
      toast.error("Pilih JPG, PNG, WebP, atau AVIF berukuran maksimal 5 MB.");
      return;
    }
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      toast.error("Username harus 3–24 karakter: huruf kecil, angka, atau garis bawah.");
      return;
    }

    let cleanWebsite = website.trim();
    if (cleanWebsite && !/^https?:\/\//i.test(cleanWebsite)) {
      cleanWebsite = `https://${cleanWebsite}`;
    }
    if (cleanWebsite) {
      try {
        const parsed = new URL(cleanWebsite);
        if (parsed.protocol !== "https:") throw new Error("https required");
      } catch {
        toast.error("Tautan profil harus berupa URL HTTPS yang valid.");
        return;
      }
    }

    const supabase = createClient();
    if (!supabase) {
      toast.error("Supabase belum terhubung.");
      return;
    }

    setSaving(true);
    let avatarUrl = profile.avatar_url;
    let uploadedPath: string | null = null;
    if (avatarFile) {
      let webpAvatar: File;
      try {
        webpAvatar = await convertImageToWebp(avatarFile);
      } catch {
        setSaving(false);
        toast.error("Foto profil tidak bisa dikonversi ke WebP.");
        return;
      }
      uploadedPath = `${profile.id}/avatar-${crypto.randomUUID()}.webp`;
      const { data, error } = await supabase.storage
        .from("posted_image")
        .upload(uploadedPath, webpAvatar, { contentType: "image/webp" });
      if (error) {
        setSaving(false);
        toast.error("Foto profil belum bisa diunggah. Periksa policy Storage.");
        return;
      }
      avatarUrl = supabase.storage.from("posted_image").getPublicUrl(data.path).data.publicUrl;
    }

    const { error } = await supabase.rpc("update_own_profile", {
      p_full_name: fullName.trim(),
      p_username: cleanUsername,
      p_bio: bio.trim(),
      p_website_url: cleanWebsite,
      p_avatar_url: avatarUrl,
    });
    setSaving(false);

    if (error) {
      if (uploadedPath) await supabase.storage.from("posted_image").remove([uploadedPath]);
      const message = error.message.includes("unique")
        ? "Username itu sudah digunakan. Coba username lain."
        : error.message.includes("bio")
          ? "Bio maksimal 160 karakter."
          : "Profil belum bisa disimpan. Periksa isian dan konfigurasi Supabase.";
      toast.error(message);
      return;
    }

    const oldAvatarPath = getPostedImagePath(profile.avatar_url);
    if (oldAvatarPath && oldAvatarPath !== uploadedPath) {
      await supabase.storage.from("posted_image").remove([oldAvatarPath]);
    }
    toast.success("Profil diperbarui.");
    onClose();
    router.refresh();
  }

  return (
    <dialog
      aria-labelledby="profile-editor-title"
      className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-xl backdrop:bg-black/50"
      onClose={onClose}
      ref={dialogRef}
    >
      <form className="space-y-4 p-5 sm:p-6" onSubmit={saveProfile}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold" id="profile-editor-title">Edit profil</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Atur identitas yang tampil di tulisanmu.</p>
          </div>
          <button className="min-h-11 rounded-full px-3 text-sm text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/10" onClick={onClose} type="button">Tutup</button>
        </div>

        <div className="flex items-center gap-4">
          <Avatar imageUrl={previewUrl ?? profile.avatar_url} name={fullName || username} size={64} />
          <div>
            <input
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              onChange={(event) => {
                chooseAvatar(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
              ref={fileRef}
              type="file"
            />
            <button className="min-h-11 rounded-full border border-[var(--line)] px-4 text-sm font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.05]" onClick={() => fileRef.current?.click()} type="button">
              Ganti foto
            </button>
            <p className="mt-1 text-xs text-[var(--muted)]">Maksimal 5 MB.</p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-full-name">Nama tampilan</label>
          <input className="min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-3 text-sm" id="profile-full-name" maxLength={80} onChange={(event) => setFullName(event.target.value)} value={fullName} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-username">Username</label>
          <div className="flex min-h-11 items-center rounded-xl border border-[var(--line)] bg-[var(--page)] px-3">
            <span className="text-sm text-[var(--muted)]">@</span>
            <input className="h-10 min-w-0 flex-1 border-0 bg-transparent px-1 text-sm focus:outline-none" id="profile-username" maxLength={24} onChange={(event) => setUsername(event.target.value.replace(/^@/, ""))} required value={username} />
          </div>
          <p className="mt-1 text-xs text-[var(--muted)]">3–24 karakter, huruf kecil, angka, dan garis bawah.</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-bio">Bio</label>
          <textarea className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--page)] p-3 text-sm leading-6" id="profile-bio" maxLength={160} onChange={(event) => setBio(event.target.value)} rows={3} value={bio} />
          <p className="mt-1 text-right text-xs text-[var(--muted)]">{bio.length}/160</p>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-website">Tautan eksternal</label>
          <input className="min-h-11 w-full rounded-xl border border-[var(--line)] bg-[var(--page)] px-3 text-sm" id="profile-website" maxLength={2048} onChange={(event) => setWebsite(event.target.value)} placeholder="github.com/username" type="url" value={website} />
        </div>
        <button className="min-h-11 w-full rounded-full bg-[var(--ink)] px-5 text-sm font-semibold text-[var(--page)] disabled:opacity-60" disabled={saving} type="submit">
          {saving ? "Menyimpan..." : "Simpan profil"}
        </button>
      </form>
    </dialog>
  );
}
