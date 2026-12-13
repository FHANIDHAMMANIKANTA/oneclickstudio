import { getSupabaseClient, getSupabaseConfig, mapSupabaseUser } from './supabaseClient';

export interface AuthUser {
  id: string | number;
  name: string;
  email: string;
  avatarUrl?: string;
  provider?: string;
  createdAt?: string;
}

export interface RecentPostItem {
  id: string;
  title: string;
  mediaType?: string;
  thumbnailUrl?: string;
  permalink?: string;
  likes?: number;
  comments?: number;
  views?: string;
  timestamp?: string;
}

export interface ConnectedAccountData {
  platform: 'instagram' | 'youtube' | 'facebook' | 'twitter' | 'threads' | 'tiktok' | 'linkedin' | 'pinterest';
  handle: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  followers: string;
  following: string;
  postsCount: string;
  viewsCount?: string;
  engagementRate: string;
  accountType: string;
  accountUrl: string;
  verified: boolean;
  sourceType: 'oauth' | 'token' | 'public_api';
  recentPosts: RecentPostItem[];
  updatedAt?: string;
}

export interface ProviderStatusInfo {
  id: string;
  label: string;
  oauthConfigured: boolean;
  publicLookupSupported?: boolean;
  envKeys: string[];
  redirectUri: string;
  docsHint: string;
}

function formatCount(n: number | string | undefined | null): string {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num)) return String(n ?? '0');
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const sb = getSupabaseClient();
  const extraHeaders: Record<string, string> = {};
  if (sb) {
    const { data } = await sb.auth.getSession();
    const cfg = getSupabaseConfig();
    if (data.session?.access_token && cfg.url && cfg.anonKey) {
      extraHeaders.Authorization = `Bearer ${data.session.access_token}`;
      extraHeaders['X-Supabase-Url'] = cfg.url;
      extraHeaders['X-Supabase-Anon-Key'] = cfg.anonKey;
    }
  }
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
      ...(options?.headers || {}),
    },
    ...options,
  });
  const text = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(text);
  } catch {
    const err = new Error('Backend API unavailable on static host.') as Error & {
      isStaticHost?: boolean;
      status?: number;
    };
    err.isStaticHost = true;
    err.status = res.status;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      requiresOAuth?: boolean;
      status?: number;
    };
    err.requiresOAuth = Boolean(data.requiresOAuth);
    err.status = res.status;
    throw err;
  }
  return data as T;
}

function getLocalAccounts(userId: string | number): ConnectedAccountData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`hp_accounts_${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function persistSupabaseAccounts(accounts: ConnectedAccountData[], userId?: string | number) {
  if (typeof window !== 'undefined' && userId !== undefined) {
    try {
      localStorage.setItem(`hp_accounts_${userId}`, JSON.stringify(accounts));
    } catch {
      // ignore storage errors
    }
  }
  const sb = getSupabaseClient();
  if (sb) {
    const { data } = await sb.auth.getSession();
    if (data.session) {
      await sb.auth.updateUser({
        data: { connected_accounts: accounts },
      }).catch(() => {});
    }
  }
}

async function verifyTokenDirectHttps(platform: string, token: string): Promise<ConnectedAccountData> {
  const t = token.trim();
  if (!t) throw new Error('Access token is required.');

  if (platform === 'instagram') {
    const pagesRes = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,follows_count,media_count,biography}&access_token=${encodeURIComponent(t)}`
    );
    const pagesData = await pagesRes.json();
    const igBiz = pagesData?.data?.find((p: any) => p.instagram_business_account)?.instagram_business_account;
    if (igBiz) {
      return {
        platform: 'instagram',
        handle: igBiz.username,
        displayName: igBiz.name || igBiz.username,
        avatarUrl: igBiz.profile_picture_url || '',
        bio: igBiz.biography || '',
        followers: formatCount(igBiz.followers_count ?? 0),
        following: formatCount(igBiz.follows_count ?? 0),
        postsCount: formatCount(igBiz.media_count ?? 0),
        engagementRate: '—',
        accountType: 'Instagram Business / Creator',
        accountUrl: `https://instagram.com/${igBiz.username}`,
        verified: true,
        sourceType: 'token',
        recentPosts: [],
      };
    }

    const igRes = await fetch(
      `https://graph.instagram.com/v21.0/me?fields=id,username,name,account_type,profile_picture_url,followers_count,follows_count,media_count,biography&access_token=${encodeURIComponent(t)}`
    );
    const igData = await igRes.json();
    if (!igRes.ok || igData.error) {
      throw new Error(igData.error?.message || pagesData?.error?.message || 'Instagram Graph API rejected the token.');
    }
    return {
      platform: 'instagram',
      handle: igData.username,
      displayName: igData.name || igData.username,
      avatarUrl: igData.profile_picture_url || '',
      bio: igData.biography || '',
      followers: formatCount(igData.followers_count ?? 0),
      following: formatCount(igData.follows_count ?? 0),
      postsCount: formatCount(igData.media_count ?? 0),
      engagementRate: '—',
      accountType: igData.account_type || 'Instagram Account',
      accountUrl: `https://instagram.com/${igData.username}`,
      verified: true,
      sourceType: 'token',
      recentPosts: [],
    };
  }

  if (platform === 'facebook') {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,username,about,followers_count,fan_count,picture{url}&access_token=${encodeURIComponent(t)}`
    );
    const data = await res.json();
    const page = data?.data?.[0];
    if (!res.ok || data.error || !page) {
      throw new Error(data.error?.message || 'No Facebook Page returned for this token.');
    }
    return {
      platform: 'facebook',
      handle: page.username || page.name,
      displayName: page.name,
      avatarUrl: page.picture?.data?.url || '',
      bio: page.about || '',
      followers: formatCount(page.followers_count ?? page.fan_count ?? 0),
      following: 'Page',
      postsCount: 'Live',
      engagementRate: '—',
      accountType: 'Facebook Page',
      accountUrl: `https://facebook.com/${page.id}`,
      verified: true,
      sourceType: 'token',
      recentPosts: [],
    };
  }

  if (platform === 'threads') {
    const res = await fetch(
      `https://graph.threads.net/v1.0/me?fields=id,username,name,threads_profile_picture_url,threads_biography&access_token=${encodeURIComponent(t)}`
    );
    const u = await res.json();
    if (!res.ok || u.error) throw new Error(u.error?.message || 'Threads API rejected the token.');
    return {
      platform: 'threads',
      handle: u.username,
      displayName: u.name || u.username,
      avatarUrl: u.threads_profile_picture_url || '',
      bio: u.threads_biography || '',
      followers: 'API Synced',
      following: '—',
      postsCount: 'Live',
      engagementRate: '—',
      accountType: 'Threads Profile',
      accountUrl: `https://threads.net/@${u.username}`,
      verified: true,
      sourceType: 'token',
      recentPosts: [],
    };
  }

  if (platform === 'youtube') {
    const chRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true',
      { headers: { Authorization: `Bearer ${t}` } }
    );
    const chJson = await chRes.json();
    const ch = chJson?.items?.[0];
    if (!chRes.ok || !ch) {
      throw new Error(chJson?.error?.message || 'YouTube API rejected the Google OAuth token.');
    }
    return {
      platform: 'youtube',
      handle: (ch.snippet?.customUrl || ch.snippet?.title || 'youtube').replace(/^@/, ''),
      displayName: ch.snippet?.title || 'YouTube Channel',
      avatarUrl: ch.snippet?.thumbnails?.high?.url || '',
      bio: ch.snippet?.description || '',
      followers: formatCount(ch.statistics?.subscriberCount ?? 0),
      following: formatCount(ch.statistics?.viewCount ?? 0),
      postsCount: formatCount(ch.statistics?.videoCount ?? 0),
      viewsCount: formatCount(ch.statistics?.viewCount ?? 0),
      engagementRate: '—',
      accountType: 'YouTube Channel',
      accountUrl: `https://youtube.com/channel/${ch.id}`,
      verified: true,
      sourceType: 'token',
      recentPosts: [],
    };
  }

  throw new Error(
    `Direct browser connection for ${platform} requires running the local Hiveposters backend server (npm run dev) so your OAuth requests are proxied securely.`
  );
}

export const apiClient = {
  getMe: async (): Promise<{ user: AuthUser | null; accounts: ConnectedAccountData[] }> => {
    const sb = getSupabaseClient();
    let backendRes: { user: AuthUser | null; accounts: ConnectedAccountData[] } = { user: null, accounts: [] };
    try {
      backendRes = await requestJson<{ user: AuthUser | null; accounts: ConnectedAccountData[] }>('/api/auth/me');
    } catch {
      // backend not reachable (e.g., static GitHub Pages)
    }

    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data.session?.user) {
        const mapped = mapSupabaseUser(data.session.user)!;
        const metaAccounts = Array.isArray(data.session.user.user_metadata?.connected_accounts)
          ? (data.session.user.user_metadata.connected_accounts as ConnectedAccountData[])
          : getLocalAccounts(mapped.id);
        const byPlatform = new Map<string, ConnectedAccountData>();
        for (const a of metaAccounts) byPlatform.set(a.platform, a);
        for (const a of backendRes.accounts || []) byPlatform.set(a.platform, a);
        return { user: mapped, accounts: Array.from(byPlatform.values()) };
      }
    }

    return backendRes;
  },

  logout: async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    try {
      await requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore if static host
    }
    return { ok: true };
  },

  getProvidersStatus: async (): Promise<{ providers: Record<string, ProviderStatusInfo> }> => {
    try {
      return await requestJson<{ providers: Record<string, ProviderStatusInfo> }>('/api/providers/status');
    } catch {
      return { providers: {} };
    }
  },

  syncSupabaseSessionCookie: async (): Promise<void> => {
    try {
      await requestJson<{ ok: boolean }>('/api/auth/supabase-sync', { method: 'POST' });
    } catch {
      // ignore on static host
    }
  },

  configureOAuthProvider: async (
    platform: string,
    clientId: string,
    clientSecret: string
  ): Promise<{ providers: Record<string, ProviderStatusInfo> }> =>
    requestJson<{ providers: Record<string, ProviderStatusInfo> }>('/api/providers/configure', {
      method: 'POST',
      body: JSON.stringify({ platform, clientId, clientSecret }),
    }),

  connectWithToken: async (
    platform: string,
    accessToken: string,
    userId?: string | number,
    existingAccounts: ConnectedAccountData[] = []
  ): Promise<{ account: ConnectedAccountData }> => {
    let account: ConnectedAccountData;
    try {
      const res = await requestJson<{ account: ConnectedAccountData }>('/api/accounts/connect-token', {
        method: 'POST',
        body: JSON.stringify({ platform, accessToken }),
      });
      account = res.account;
    } catch (err: any) {
      if (!err?.isStaticHost && err?.status !== 401 && err?.status !== 404) {
        throw err;
      }
      account = await verifyTokenDirectHttps(platform, accessToken);
    }

    const updated = [account, ...existingAccounts.filter((a) => a.platform !== account.platform)];
    await persistSupabaseAccounts(updated, userId);
    return { account };
  },

  connectPublicChannel: async (
    platform: string,
    handle: string,
    userId?: string | number,
    existingAccounts: ConnectedAccountData[] = []
  ): Promise<{ account: ConnectedAccountData }> => {
    let account: ConnectedAccountData;
    try {
      const res = await requestJson<{ account: ConnectedAccountData }>('/api/accounts/connect-public', {
        method: 'POST',
        body: JSON.stringify({ platform, handle }),
      });
      account = res.account;
    } catch (err: any) {
      if (!err?.isStaticHost && err?.status !== 401 && err?.status !== 404) {
        throw err;
      }
      const ytKey = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim();
      if (platform === 'youtube' && ytKey) {
        const clean = handle.trim().replace(/^@/, '');
        const r = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(clean)}&key=${encodeURIComponent(ytKey)}`
        );
        const j = await r.json();
        const ch = j?.items?.[0];
        if (!r.ok || !ch) throw new Error(j?.error?.message || `YouTube channel @${clean} not found.`);
        account = {
          platform: 'youtube',
          handle: (ch.snippet?.customUrl || clean).replace(/^@/, ''),
          displayName: ch.snippet?.title || clean,
          avatarUrl: ch.snippet?.thumbnails?.high?.url || '',
          bio: ch.snippet?.description || '',
          followers: formatCount(ch.statistics?.subscriberCount ?? 0),
          following: formatCount(ch.statistics?.viewCount ?? 0),
          postsCount: formatCount(ch.statistics?.videoCount ?? 0),
          viewsCount: formatCount(ch.statistics?.viewCount ?? 0),
          engagementRate: '—',
          accountType: 'YouTube Channel',
          accountUrl: `https://youtube.com/@${clean}`,
          verified: true,
          sourceType: 'public_api',
          recentPosts: [],
        };
      } else {
        throw new Error(
          err?.status === 401
            ? 'Please use Official API Access Token or configure YOUTUBE_API_KEY.'
            : 'Public @handle scraping requires the local API server (`npm run dev`) or a YouTube Data API v3 key. You can connect immediately with an Official API Access Token.'
        );
      }
    }

    const updated = [account, ...existingAccounts.filter((a) => a.platform !== account.platform)];
    await persistSupabaseAccounts(updated, userId);
    return { account };
  },

  refreshAccount: async (platform: string) =>
    requestJson<{ account: ConnectedAccountData }>(`/api/accounts/${encodeURIComponent(platform)}/refresh`, {
      method: 'POST',
    }),

  disconnectAccount: async (
    platform: string,
    userId?: string | number,
    existingAccounts: ConnectedAccountData[] = []
  ): Promise<{ ok: boolean; accounts: ConnectedAccountData[] }> => {
    const nextAccounts = existingAccounts.filter((a) => a.platform !== platform);
    await persistSupabaseAccounts(nextAccounts, userId);
    try {
      await requestJson<{ ok: boolean; accounts: ConnectedAccountData[] }>(
        `/api/accounts/${encodeURIComponent(platform)}`,
        { method: 'DELETE' }
      );
    } catch {
      // ignore on static host
    }
    return { ok: true, accounts: nextAccounts };
  },
};
