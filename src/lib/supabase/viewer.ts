import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import type { Profile, Viewer } from "@/lib/types";
import { createClient } from "./server";

function viewerFromUser(user: User, profile: Profile | null): Viewer {
  const metadataName = user.user_metadata?.full_name ?? user.user_metadata?.name;
  const fullName = profile?.full_name ?? metadataName ?? user.email ?? "Pembaca";

  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    username: profile?.username ?? null,
    avatarUrl: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
    role: profile?.role ?? null,
  };
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_url, role, created_at")
    .eq("id", userData.user.id)
    .maybeSingle();

  return viewerFromUser(userData.user, (profileData as Profile | null) ?? null);
});
