import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

const STORAGE_KEY = 'hiveposters_supabase_config';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.url && parsed?.anonKey) {
          return { url: String(parsed.url).trim(), anonKey: String(parsed.anonKey).trim() };
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  return { url: '', anonKey: '' };
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function isSupabaseConfigured(): boolean {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.anonKey && cfg.url.startsWith('http'));
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
    );
  }
  cachedClient = null;
  cachedSignature = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey || !cfg.url.startsWith('http')) {
    return null;
  }
  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
    cachedSignature = sig;
  }
  return cachedClient;
}

export function mapSupabaseUser(user: User | null) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  return {
    id: user.id,
    name: String(meta.full_name || meta.name || user.email?.split('@')[0] || 'Creator'),
    email: user.email || '',
    avatarUrl: String(meta.avatar_url || meta.picture || ''),
    provider: String(user.app_metadata?.provider || 'email'),
  };
}

export function getAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:5173/';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return url.toString();
}
