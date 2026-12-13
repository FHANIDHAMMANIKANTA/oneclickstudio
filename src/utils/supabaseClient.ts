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

// Eagerly initialize singleton outside React StrictMode double-mount
if (typeof window !== 'undefined' && isSupabaseConfigured()) {
  getSupabaseClient();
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
  if (!url.pathname.endsWith('/') && !url.pathname.endsWith('.html')) {
    url.pathname = `${url.pathname}/`;
  }
  return url.toString();
}

export interface ParsedOAuthUrlState {
  hasError: boolean;
  errorMessage: string;
  hasAuthCallback: boolean;
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
}

export function parseOAuthUrlState(): ParsedOAuthUrlState {
  if (typeof window === 'undefined') {
    return { hasError: false, errorMessage: '', hasAuthCallback: false, code: null, accessToken: null, refreshToken: null };
  }
  const searchParams = new URLSearchParams(window.location.search);
  const stateParam = searchParams.get('state') || '';
  if (stateParam.startsWith('hp_local|')) {
    return { hasError: false, errorMessage: '', hasAuthCallback: false, code: null, accessToken: null, refreshToken: null };
  }
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const err = searchParams.get('error_description') || hashParams.get('error_description') || searchParams.get('error') || hashParams.get('error');
  const code = searchParams.get('code');
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');

  if (err) {
    return {
      hasError: true,
      errorMessage: err.replace(/\+/g, ' '),
      hasAuthCallback: false,
      code: null,
      accessToken: null,
      refreshToken: null,
    };
  }

  return {
    hasError: false,
    errorMessage: '',
    hasAuthCallback: Boolean(code || accessToken),
    code,
    accessToken,
    refreshToken,
  };
}

export function clearAuthParamsFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  ['code', 'error', 'error_code', 'error_description', 'state'].forEach((k) => url.searchParams.delete(k));
  if (
    url.hash.includes('access_token=') ||
    url.hash.includes('error=') ||
    url.hash.includes('refresh_token=')
  ) {
    url.hash = '';
  }
  window.history.replaceState({}, '', url.pathname + url.search + url.hash);
}
