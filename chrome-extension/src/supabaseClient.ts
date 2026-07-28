import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

// Session storage in chrome.storage.local (MV3 compliant)
const SESSION_KEY = 'synccanvas_session';

let _client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (_client) return _client;
  _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: {
        getItem: async (key: string): Promise<string | null> => {
          return new Promise((resolve) => {
            chrome.storage.local.get(key, (result) => {
              resolve(result[key] ?? null);
            });
          });
        },
        setItem: async (key: string, value: string): Promise<void> => {
          return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: value }, resolve);
          });
        },
        removeItem: async (key: string): Promise<void> => {
          return new Promise((resolve) => {
            chrome.storage.local.remove(key, resolve);
          });
        },
      },
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return _client;
}
