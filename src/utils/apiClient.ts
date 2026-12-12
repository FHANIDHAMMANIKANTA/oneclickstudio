export interface AuthUser {
  id: number;
  name: string;
  email: string;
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

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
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

export const apiClient = {
  getMe: () => requestJson<{ user: AuthUser | null; accounts: ConnectedAccountData[] }>('/api/auth/me'),

  signup: (payload: { name: string; email: string; password: string }) =>
    requestJson<{ user: AuthUser; accounts: ConnectedAccountData[] }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    requestJson<{ user: AuthUser; accounts: ConnectedAccountData[] }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getProvidersStatus: () =>
    requestJson<{ providers: Record<string, ProviderStatusInfo> }>('/api/providers/status'),

  connectWithToken: (platform: string, accessToken: string) =>
    requestJson<{ account: ConnectedAccountData }>('/api/accounts/connect-token', {
      method: 'POST',
      body: JSON.stringify({ platform, accessToken }),
    }),

  connectPublicChannel: (platform: string, handle: string) =>
    requestJson<{ account: ConnectedAccountData }>('/api/accounts/connect-public', {
      method: 'POST',
      body: JSON.stringify({ platform, handle }),
    }),

  refreshAccount: (platform: string) =>
    requestJson<{ account: ConnectedAccountData }>(`/api/accounts/${encodeURIComponent(platform)}/refresh`, {
      method: 'POST',
    }),

  disconnectAccount: (platform: string) =>
    requestJson<{ ok: boolean; accounts: ConnectedAccountData[] }>(
      `/api/accounts/${encodeURIComponent(platform)}`,
      { method: 'DELETE' }
    ),
};
