export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** false mientras no se hayan cargado las variables de .env.local */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
