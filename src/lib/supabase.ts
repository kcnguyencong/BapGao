import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

let cachedClient: SupabaseClient | null = null;

export function isCloudSyncConfigured(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  if (
    SUPABASE_URL.includes("your-project-id") ||
    SUPABASE_ANON_KEY.includes("your-anon-public-key")
  ) {
    return false;
  }
  return SUPABASE_URL.startsWith("https://") || SUPABASE_URL.startsWith("http://");
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isCloudSyncConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 4,
        },
      },
    });
  }
  return cachedClient;
}
