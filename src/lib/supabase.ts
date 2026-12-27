import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const apiKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(url && apiKey);
export const supabase = isSupabaseConfigured
  ? createClient(url, apiKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

export const setupMessage = "Add VITE_SUPABASE_URL and either VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY to the project-root .env file. The server also needs SUPABASE_URL and the matching SUPABASE_PUBLISHABLE_KEY or SUPABASE_ANON_KEY.";
