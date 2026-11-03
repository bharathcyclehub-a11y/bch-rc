/**
 * Supabase server client — for Next.js App Router server components,
 * route handlers, and server actions. Reads/writes auth cookies through
 * Next's cookies() so sessions survive across requests.
 */

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const FALLBACK_SUPABASE_URL = "https://hxxeelmxthcxbbgcspny.supabase.co";
const FALLBACK_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4eGVlbG14dGhjeGJiZ2NzcG55Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIxMjUwMjUsImV4cCI6MjEwNzcwMTAyNX0.ROcMb8h9VE_OABUg_aYQlbnCPzBi3vcbeiF6jvP87q0";
const FALLBACK_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4eGVlbG14dGhjeGJiZ2NzcG55Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjEyNTAyNSwiZXhwIjoyMTA3NzAxMDI1fQ.KeLHXGharuxh-yjmdNhHOQKyGg1iNtku_3hagiSEioU";

export async function createClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component (read-only). Refreshing the
          // session is delegated to middleware; safe to swallow here.
        }
      },
    },
  });
}

/**
 * Admin client using the service_role key — BYPASSES Row Level Security.
 * Use only in trusted server contexts (admin routes, webhook handlers).
 * Never expose this client to the browser or to user-input flows.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || FALLBACK_SERVICE_ROLE_KEY;

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
