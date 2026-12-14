import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

// Null when not configured — the app then runs in clearly-labelled Demo mode
// on the bundled catalogue (src/data/demo.js) + localStorage.
export const supabase = url && anon ? createClient(url, anon) : null
export const isSupabaseConfigured = Boolean(supabase)
export const isDemoMode = !isSupabaseConfigured && !import.meta.env.VITE_API_URL
