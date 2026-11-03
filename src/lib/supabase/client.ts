/**
 * Supabase browser client — for client components that need to call
 * supabase.auth.signInWithOAuth(), supabase.auth.signInWithOtp(), etc.
 * Anon key only; never the service role.
 */

import { createBrowserClient } from "@supabase/ssr";

const FALLBACK_SUPABASE_URL = "https://hxxeelmxthcxbbgcspny.supabase.co";
const FALLBACK_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4eGVlbG14dGhjeGJiZ2NzcG55Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIxMjUwMjUsImV4cCI6MjEwNzcwMTAyNX0.ROcMb8h9VE_OABUg_aYQlbnCPzBi3vcbeiF6jvP87q0";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || FALLBACK_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;
  return createBrowserClient(url, key);
}
