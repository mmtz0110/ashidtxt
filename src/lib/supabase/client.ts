"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnvironment } from "./env";
import { fetchWithTimeout } from "./fetch-with-timeout";

export function createClient() {
  const environment = getSupabaseEnvironment();
  return environment
    ? createBrowserClient(environment.url, environment.key, {
        global: { fetch: fetchWithTimeout },
      })
    : null;
}
