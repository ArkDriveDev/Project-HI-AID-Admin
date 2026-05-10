// src/utils/supabase.ts (or wherever you have it)
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

console.log('[Supabase] Initializing with:', {
  url: supabaseUrl,
  key: supabaseKey?.slice(0, 5) + '...'
});

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});