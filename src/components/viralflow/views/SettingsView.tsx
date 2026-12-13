import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  X,
  ArrowRight,
  BarChart3,
  KeyRound,
  AlertCircle,
  Trash2,
  LogOut,
  Sparkles,
} from 'lucide-react';
import {
  apiClient,
  AuthUser,
  ConnectedAccountData,
  ProviderStatusInfo,
} from '../../../utils/apiClient';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const PinterestIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
  </svg>
);

const PlatformIcon: React.FC<{ platformId: string; className?: string }> = ({ platformId, className = 'w-4 h-4' }) => {
  switch (platformId) {
    case 'pinterest':
      return <PinterestIcon className={`${className} text-[#E60023]`} />;
    case 'twitter':
      return (
        <svg className={`${className} fill-current`} viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg className={`${className} fill-current text-[#FF0000]`} viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className={`${className} fill-current text-[#1877F2]`} viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case 'linkedin':
      return <span className="font-mono font-black text-xs text-[#0A66C2]">in</span>;
    case 'tiktok':
      return (
        <svg className={`${className} fill-current`} viewBox="0 0 24 24">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.97v7.68c-.01 2.39-1.07 4.74-2.9 6.27-1.83 1.53-4.35 2.12-6.69 1.57-2.34-.55-4.32-2.17-5.26-4.34-.94-2.17-.79-4.74.4-6.79 1.19-2.05 3.39-3.37 5.76-3.46.36-.01.72 0 1.07.05v4.12c-.34-.1-.7-.14-1.06-.11-1.1.08-2.12.72-2.66 1.68-.54.96-.51 2.17.08 3.1.59.93 1.67 1.48 2.77 1.42 1.1-.06 2.09-.72 2.53-1.73.19-.45.28-.93.28-1.42V.02z" />
        </svg>
      );
    case 'threads':
      return (
        <svg className={`${className} fill-current`} viewBox="0 0 24 24">
          <path d="M12.186 24C5.467 24 .012 18.571 0 11.905.012 5.239 5.467-.19 12.186-.19c3.708 0 7.02 1.545 9.336 4.093l-2.457 2.383c-1.748-1.928-4.223-3.08-6.879-3.08-5.008 0-9.083 4.04-9.092 9.022.009 4.981 4.084 9.022 9.092 9.022 4.12 0 7.23-2.613 7.822-6.577H12.186v-3.388h11.233c.092.656.138 1.341.138 2.053C23.557 18.558 18.47 24 12.186 24z" />
        </svg>
      );
    default:
      return <InstagramIcon className={`${className} text-[#FF5B37]`} />;
  }
};

const PLATFORM_META = [
  { id: 'instagram', name: 'Instagram', badge: 'bg-[#FF5B37] text-white', tokenHint: 'Meta Graph / Instagram Login Access Token' },
  { id: 'youtube', name: 'YouTube', badge: 'bg-red-600 text-white', tokenHint: 'Google OAuth Access Token (or use Public Channel @handle)' },
  { id: 'facebook', name: 'Facebook', badge: 'bg-[#1877F2] text-white', tokenHint: 'Meta Graph User / Page Access Token' },
  { id: 'twitter', name: 'Twitter / X', badge: 'bg-[#0A0A0A] text-white', tokenHint: 'X API v2 OAuth 2.0 User Access Token' },
  { id: 'threads', name: 'Threads', badge: 'bg-neutral-800 text-white', tokenHint: 'Threads Graph API Access Token' },
  { id: 'tiktok', name: 'TikTok', badge: 'bg-[#00f2fe] text-black', tokenHint: 'TikTok Login Kit OAuth Access Token' },
  { id: 'linkedin', name: 'LinkedIn', badge: 'bg-[#0A66C2] text-white', tokenHint: 'LinkedIn OAuth 2.0 Access Token' },
  { id: 'pinterest', name: 'Pinterest', badge: 'bg-[#E60023] text-white', tokenHint: 'Pinterest API v5 OAuth Access Token' },
] as const;

export interface SettingsViewProps {
  currentUser: AuthUser | null;
  connectedAccounts: ConnectedAccountData[];
  onAuthChange: (user: AuthUser | null, accounts: ConnectedAccountData[]) => void;
  onAccountConnectedAndAnalyze: (platform: string) => void;
  onGoToDashboard: () => void;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  connectedAccounts,
  onAuthChange,
  onAccountConnectedAndAnalyze,
  onGoToDashboard,
  onOpenAuth,
}) => {
  const [providers, setProviders] = useState<Record<string, ProviderStatusInfo>>({});
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [oauthBannerError, setOauthBannerError] = useState<string>('');

  // Modal state for connecting one of the 8 real social accounts
  const [connectModalPlatform, setConnectModalPlatform] = useState<string | null>(null);
  const [connectMethod, setConnectMethod] = useState<'oauth' | 'token' | 'public'>('oauth');
  const [tokenInput, setTokenInput] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState('');
  const [oauthLaunchLoading, setOauthLaunchLoading] = useState(false);
  const [showAppSetup, setShowAppSetup] = useState(false);
  const [appIdInput, setAppIdInput] = useState('');
  const [appSecretInput, setAppSecretInput] = useState('');
  const [appSaveLoading, setAppSaveLoading] = useState(false);
  const [appSaveMsg, setAppSaveMsg] = useState('');
  const [refreshingPlatform, setRefreshingPlatform] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .getProvidersStatus()
      .then((r) => {
        setProviders(r.providers);
        setBackendOnline(Boolean(r.providers && Object.keys(r.providers).length > 0));
      })
      .catch(() => {
        setBackendOnline(false);
      });
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const err = params.get('oauth_error');
      if (err) {
        setOauthBannerError(err);
      }
    }
  }, []);

  const handleLogout = async () => {
    await apiClient.logout().catch(() => {});
    onAuthChange(null, []);
  };

  const openConnectModal = (platformId: string) => {
    setConnectModalPlatform(platformId);
    setConnectError('');
    setTokenInput('');
    setHandleInput('');
    setShowAppSetup(false);
    setAppIdInput('');
    setAppSecretInput('');
    setAppSaveMsg('');
    setOauthLaunchLoading(false);
    setConnectMethod('oauth');
    apiClient
      .getProvidersStatus()
      .then((r) => {
        if (r.providers && Object.keys(r.providers).length > 0) {
          setProviders(r.providers);
          setBackendOnline(true);
        }
      })
      .catch(() => {});
  };

  const handleAgreeAndContinue = async () => {
    if (!connectModalPlatform) return;
    setConnectError('');
    const prov = providers[connectModalPlatform];
    if (!prov?.oauthConfigured) {
      setShowAppSetup(true);
      setConnectError(
        `To show the official ${PLATFORM_META.find((p) => p.id === connectModalPlatform)?.name || connectModalPlatform} login & "Allow Hiveposters" permission screen (Steps 2 & 3), enter your App Client ID & Secret below once—or switch to the Official Access Token / Live @handle tab above.`
      );
      return;
    }
    setOauthLaunchLoading(true);
    try {
      await apiClient.syncSupabaseSessionCookie();
    } catch {
      // continue to OAuth start
    }
    window.location.href = `/api/oauth/${connectModalPlatform}/start`;
  };

  const handleSaveOAuthApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectModalPlatform) return;
    setConnectError('');
    setAppSaveMsg('');
    setAppSaveLoading(true);
    try {
      const res = await apiClient.configureOAuthProvider(
        connectModalPlatform,
        appIdInput,
        appSecretInput
      );
      setProviders(res.providers);
      setShowAppSetup(false);
      setAppSaveMsg('OAuth app keys saved! Click "Agree and continue" to log in.');
    } catch (err: any) {
      setConnectError(err?.message || 'Could not save OAuth app credentials.');
    } finally {
      setAppSaveLoading(false);
    }
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connectModalPlatform) return;
    setConnectError('');
    setConnectLoading(true);

    try {
      let account: ConnectedAccountData;
      if (connectMethod === 'public') {
        const res = await apiClient.connectPublicChannel(
          connectModalPlatform,
          handleInput,
          currentUser?.id,
          connectedAccounts
        );
        account = res.account;
      } else {
        const res = await apiClient.connectWithToken(
          connectModalPlatform,
          tokenInput,
          currentUser?.id,
          connectedAccounts
        );
        account = res.account;
      }

      const nextAccounts = [
        account,
        ...connectedAccounts.filter((a) => a.platform !== account.platform),
      ];
      onAuthChange(currentUser, nextAccounts);
      setConnectModalPlatform(null);
      onAccountConnectedAndAnalyze(account.platform);
    } catch (err: any) {
      setConnectError(err?.message || 'Could not verify social account.');
    } finally {
      setConnectLoading(false);
    }
  };

  const handleRefresh = async (platformId: string) => {
    setRefreshingPlatform(platformId);
    try {
      const res = await apiClient.refreshAccount(platformId);
      const next = [
        res.account,
        ...connectedAccounts.filter((a) => a.platform !== platformId),
      ];
      onAuthChange(currentUser, next);
    } catch (err: any) {
      setOauthBannerError(err?.message || 'Refresh failed.');
    } finally {
      setRefreshingPlatform(null);
    }
  };

  const handleDisconnect = async (platformId: string) => {
    try {
      const res = await apiClient.disconnectAccount(platformId, currentUser?.id, connectedAccounts);
      onAuthChange(currentUser, res.accounts);
    } catch {}
  };

  const activeMeta = PLATFORM_META.find((p) => p.id === connectModalPlatform);
  const activeProvider = connectModalPlatform ? providers[connectModalPlatform] : undefined;

  return (
    <div className="space-y-8 text-left">
      {/* Header */}
      <div className="pb-4 border-b-2 border-[#0A0A0A] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-[#FF5B37] text-white border border-[#0A0A0A] text-[10px] font-mono font-black uppercase">
              REAL ACCOUNT AUTH &amp; LIVE API ANALYZER
            </span>
            <span className="text-xs font-mono font-bold text-neutral-500">
              {connectedAccounts.length} / 8 Connected
            </span>
          </div>
          <h2 className="font-display text-3xl font-black tracking-tight text-[#0A0A0A] mt-1">
            {currentUser ? 'Connect Your 8 Social Accounts' : 'Sign Up or Log In to Hiveposters'}
          </h2>
          <p className="text-xs text-neutral-600 font-medium">
            {currentUser
              ? `Signed in as ${currentUser.name} (${currentUser.email}). Connect your real Instagram, YouTube, Facebook, X, Threads, TikTok, LinkedIn, or Pinterest account — no mock or demo numbers.`
              : 'Create your real Hiveposters account first, then connect your social media accounts to analyze your real followers, posts, and engagement.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser && connectedAccounts.length > 0 && (
            <button
              onClick={onGoToDashboard}
              className="px-5 py-2.5 bg-[#B8FF5C] hover:bg-[#a6f543] text-[#0A0A0A] font-display font-black text-xs uppercase border-2 border-[#0A0A0A] shadow-brutal flex items-center gap-2 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              <span>View Real Analytics on Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {currentUser && (
            <button
              onClick={handleLogout}
              className="px-3 py-2.5 bg-white hover:bg-red-50 text-red-600 font-mono font-bold text-xs border-2 border-[#0A0A0A] flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          )}
        </div>
      </div>

      {oauthBannerError && (
        <div className="p-4 bg-amber-50 border-2 border-[#0A0A0A] flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2 text-amber-950 font-medium">
            <AlertCircle className="w-4 h-4 text-[#FF5B37] shrink-0 mt-0.5" />
            <span>{oauthBannerError}</span>
          </div>
          <button onClick={() => setOauthBannerError('')} className="p-0.5 hover:bg-amber-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Supabase Sign-In Banner if not logged in, otherwise directly show 8 social cards */}
      {!currentUser ? (
        <div className="card-brutal p-6 bg-white border-2 border-[#0A0A0A] shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-400 text-[10px] font-mono font-bold text-emerald-800 uppercase">
              <Sparkles className="w-3 h-3" />
              <span>Supabase Auth Ready</span>
            </div>
            <h3 className="font-display text-xl font-black text-[#0A0A0A]">
              Sign up or log in with Google or Email
            </h3>
            <p className="text-xs text-neutral-600">
              Sign in via Supabase so your 8 connected social media accounts sync safely to your profile.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth?.('login')}
              className="px-4 py-2.5 bg-white hover:bg-neutral-50 border-2 border-[#0A0A0A] text-xs font-display font-bold cursor-pointer"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth?.('signup')}
              className="px-5 py-2.5 bg-[#FF5B37] hover:bg-[#ff4921] text-white border-2 border-[#0A0A0A] shadow-brutal text-xs font-display font-black cursor-pointer flex items-center gap-1.5"
            >
              <span>Start Free / Sign Up</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Truthful Banner */}
          <div className="card-brutal p-4 bg-[#B8FF5C] border-2 border-[#0A0A0A] shadow-brutal flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 font-bold text-[#0A0A0A]">
              <ShieldCheck className="w-5 h-5 text-[#0A0A0A] shrink-0" />
              <span>
                100% Authentic Data Only · Connects via Official OAuth 2.0, Verified API Access Tokens, or Live YouTube Channel API (No Fake/Hash Numbers).
              </span>
            </div>
            <span className="font-mono font-bold text-[11px] bg-white px-2.5 py-0.5 border border-[#0A0A0A] shadow-brutal-sm shrink-0">
              Supabase + Live API
            </span>
          </div>

          {/* 8 REAL SOCIAL PLATFORM CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLATFORM_META.map((meta) => {
              const connected = connectedAccounts.find((a) => a.platform === meta.id);
              const prov = providers[meta.id];

              return (
                <div
                  key={meta.id}
                  className={`card-brutal p-5 bg-white flex flex-col justify-between space-y-4 border-2 border-[#0A0A0A] shadow-brutal ${
                    connected ? 'ring-2 ring-[#B8FF5C] ring-offset-2' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 border border-[#0A0A0A] text-xs font-black font-display uppercase ${meta.badge}`}>
                        {meta.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase border border-[#0A0A0A] ${
                          connected ? 'bg-[#B8FF5C] text-[#0A0A0A]' : 'bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        {connected ? 'LIVE SYNCED' : 'NOT CONNECTED'}
                      </span>
                    </div>

                    {connected ? (
                      <div className="p-3 bg-[#FFFDF8] border-2 border-[#0A0A0A] space-y-2.5">
                        <div className="flex items-center gap-2">
                          {connected.avatarUrl ? (
                            <img
                              src={connected.avatarUrl}
                              alt={connected.handle}
                              className="w-8 h-8 rounded-full border border-[#0A0A0A] object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full border border-[#0A0A0A] bg-white flex items-center justify-center shrink-0">
                              <PlatformIcon platformId={meta.id} className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-black text-xs text-[#0A0A0A] truncate flex items-center gap-1">
                              <span>@{connected.handle}</span>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2F80ED] shrink-0" />
                            </div>
                            <div className="text-[10px] font-mono text-neutral-500 truncate">
                              {connected.displayName}
                            </div>
                          </div>
                        </div>

                        <div className="p-2 bg-white border border-[#0A0A0A] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold text-neutral-500 uppercase">
                              {meta.id === 'youtube' ? 'Subscribers:' : 'Followers:'}
                            </span>
                            <span className="font-display font-black text-xs text-[#0A0A0A] bg-[#B8FF5C] px-1.5 border border-[#0A0A0A]">
                              {connected.followers}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-neutral-600">
                            <span>{connected.postsCount} Posts</span>
                            <span>•</span>
                            <span>{connected.recentPosts?.length || 0} Fetched</span>
                          </div>
                        </div>

                        <button
                          onClick={() => onAccountConnectedAndAnalyze(meta.id)}
                          className="w-full py-1.5 px-2 bg-[#B8FF5C] hover:bg-[#a6f543] border-2 border-[#0A0A0A] text-[11px] font-display font-black text-[#0A0A0A] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span>Analyze on Dashboard →</span>
                        </button>

                        {connected.accountUrl && (
                          <a
                            href={connected.accountUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full py-1.5 px-2 bg-white hover:bg-neutral-100 border-2 border-[#0A0A0A] text-[11px] font-display font-bold text-[#0A0A0A] flex items-center justify-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#1877F2]" />
                            <span>Open Real Profile ↗</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 bg-[#FFFDF8] border-2 border-dashed border-neutral-300 space-y-2.5 text-center">
                        <div className="w-10 h-10 mx-auto bg-white border-2 border-[#0A0A0A] flex items-center justify-center shadow-brutal-xs">
                          <PlatformIcon platformId={meta.id} className="w-5 h-5" />
                        </div>
                        <div className="text-[10px] font-mono text-neutral-600">
                          {prov?.oauthConfigured
                            ? 'OAuth 2.0 Ready'
                            : prov?.publicLookupSupported
                            ? 'Live Public Channel + OAuth Ready'
                            : `Requires OAuth Token or ${prov?.envKeys?.join(' + ') || 'App Keys'}`}
                        </div>
                        <button
                          onClick={() => openConnectModal(meta.id)}
                          className="w-full py-2 px-3 bg-[#FF5B37] hover:bg-[#ff4921] text-white border-2 border-[#0A0A0A] text-xs font-display font-black uppercase shadow-brutal-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Connect Real {meta.name}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {connected && (
                    <div className="pt-3 border-t-2 border-[#0A0A0A]/10 flex items-center justify-between gap-2">
                      <button
                        onClick={() => handleRefresh(meta.id)}
                        disabled={refreshingPlatform === meta.id}
                        className="px-2.5 py-1 text-xs font-mono font-bold border border-[#0A0A0A] bg-white hover:bg-neutral-100 text-[#0A0A0A] flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${refreshingPlatform === meta.id ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>

                      <button
                        onClick={() => handleDisconnect(meta.id)}
                        className="px-2.5 py-1 text-xs font-mono font-bold border border-[#0A0A0A] bg-neutral-100 hover:bg-red-50 hover:text-red-600 text-neutral-700 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Disconnect</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Developer .env OAuth Readiness Matrix */}
          <div className="card-brutal p-6 bg-white border-2 border-[#0A0A0A] shadow-brutal space-y-4">
            <div className="pb-3 border-b-2 border-[#0A0A0A]">
              <span className="px-2 py-0.5 bg-[#0A0A0A] text-white text-[10px] font-mono font-black uppercase">
                DEVELOPER SETUP · REAL OAUTH CALLBACKS &amp; .ENV KEYS
              </span>
              <h3 className="font-display text-lg font-black text-[#0A0A0A] mt-1.5">
                How Official Login Works for Every Network
              </h3>
              <p className="text-xs text-neutral-600">
                Add your developer App ID &amp; Secret keys inside your local <code>.env</code> file to enable 1-click OAuth login for your clients, or connect immediately using an official Graph/OAuth Access Token.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
              {PLATFORM_META.map((m) => {
                const p = providers[m.id];
                return (
                  <div key={m.id} className="p-3 bg-[#FFFDF8] border border-[#0A0A0A] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0A0A0A] flex items-center gap-1.5">
                        <PlatformIcon platformId={m.id} className="w-3.5 h-3.5" />
                        <span>{m.name}</span>
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-black border border-[#0A0A0A] ${
                          p?.oauthConfigured
                            ? 'bg-[#B8FF5C] text-[#0A0A0A]'
                            : p?.publicLookupSupported
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {p?.oauthConfigured
                          ? 'OAUTH CONFIGURED'
                          : p?.publicLookupSupported
                          ? 'PUBLIC + OAUTH'
                          : 'NEEDS .ENV KEYS'}
                      </span>
                    </div>
                    <div className="text-[10px] text-neutral-600">
                      Env: <code>{p?.envKeys?.join(', ') || '—'}</code>
                    </div>
                    <div className="text-[10px] text-neutral-500 break-all">
                      Redirect URI: <code>{p?.redirectUri || `http://localhost:5173/api/oauth/${m.id}/callback`}</code>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Connect Real Account Modal */}
      {connectModalPlatform && activeMeta && (
        <div className="fixed inset-0 z-50 bg-[#0A0A0A]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-brutal bg-white p-6 w-full max-w-lg border-2 border-[#0A0A0A] shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#0A0A0A]">
              <div className="flex items-center gap-2">
                <PlatformIcon platformId={activeMeta.id} className="w-5 h-5" />
                <h3 className="font-display font-bold text-lg text-[#0A0A0A]">
                  Connect Real {activeMeta.name} Account
                </h3>
              </div>
              <button
                onClick={() => setConnectModalPlatform(null)}
                className="p-1 hover:bg-neutral-100 border border-[#0A0A0A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Method selector: Primary OAuth Consent Flow + Advanced Alternatives */}
            <div className="flex flex-wrap gap-1.5 border-2 border-[#0A0A0A] bg-[#FFFDF8] p-1">
              <button
                type="button"
                onClick={() => {
                  setConnectMethod('oauth');
                  setConnectError('');
                }}
                className={`flex-1 py-1.5 px-2 text-xs font-display font-bold cursor-pointer ${
                  connectMethod === 'oauth' ? 'bg-[#0A0A0A] text-white' : 'text-neutral-700'
                }`}
              >
                Hiveposters OAuth 2.0
              </button>
              {activeMeta.id === 'youtube' && (
                <button
                  type="button"
                  onClick={() => {
                    setConnectMethod('public');
                    setConnectError('');
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-display font-bold cursor-pointer ${
                    connectMethod === 'public' ? 'bg-[#0A0A0A] text-white' : 'text-neutral-700'
                  }`}
                >
                  Live Channel @handle
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setConnectMethod('token');
                  setConnectError('');
                }}
                className={`flex-1 py-1.5 px-2 text-xs font-display font-bold cursor-pointer ${
                  connectMethod === 'token' ? 'bg-[#FF5B37] text-white' : 'text-neutral-700'
                }`}
              >
                Access Token (Advanced)
              </button>
            </div>

            {connectMethod === 'oauth' ? (
              <div className="space-y-4 text-left">
                {/* Image 1-style Consent Card */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-2xl font-black tracking-tight text-[#0A0A0A] leading-tight">
                        Allow Hiveposters access to your {activeMeta.name} account
                      </h4>
                      {activeProvider?.oauthConfigured ? (
                        <span className="shrink-0 px-2 py-0.5 bg-[#B8FF5C] border border-[#0A0A0A] text-[10px] font-mono font-bold uppercase">
                          OAuth Live
                        </span>
                      ) : (
                        <span className="shrink-0 px-2 py-0.5 bg-amber-100 border border-[#0A0A0A] text-[10px] font-mono font-bold uppercase">
                          Setup Needed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      To verify you own this {activeMeta.name} account and analyze your real followers &amp; posts, link it to your Hiveposters account.
                    </p>
                  </div>

                  <div className="border-t border-b border-neutral-200 py-3 space-y-2.5">
                    <div className="text-xs font-bold text-[#0A0A0A]">
                      Hiveposters may be able to
                    </div>
                    <div className="space-y-2 text-xs text-neutral-700">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>See your basic profile info (handle, avatar &amp; bio)</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>View real followers, subscribers &amp; audience stats</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Read recent posts, reels or videos &amp; engagement</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-neutral-600 space-y-1">
                    <div className="font-bold text-[#0A0A0A]">Where you can change this link</div>
                    <p>
                      To disconnect anytime, go to your Hiveposters Settings or your {activeMeta.name} Account Permissions. Hiveposters uses Official OAuth 2.0 and never stores your password.
                    </p>
                  </div>

                  {appSaveMsg && (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-500 text-xs font-semibold text-emerald-900">
                      {appSaveMsg}
                    </div>
                  )}

                  {connectError && (
                    <div className="p-3 bg-amber-50 border-2 border-[#0A0A0A] text-xs font-medium text-amber-950 break-words">
                      {connectError}
                    </div>
                  )}

                  {/* One-click App Credentials setup when OAuth keys are missing on local backend */}
                  {!backendOnline ? (
                    <div className="p-3.5 bg-amber-50 border-2 border-[#0A0A0A] space-y-2 text-xs text-amber-950">
                      <div className="font-display font-bold">
                        Open Local App for 1-Click {activeMeta.name} OAuth
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Because GitHub Pages only hosts static files (and cannot store Meta/Google App Secrets securely), start the local backend with <code>npm run dev</code> and open{' '}
                        <a href="http://localhost:5173/" className="underline font-bold">http://localhost:5173/</a>, or switch to the <strong>Access Token (Advanced)</strong> tab above.
                      </p>
                    </div>
                  ) : (showAppSetup || !activeProvider?.oauthConfigured) && (
                    <form onSubmit={handleSaveOAuthApp} className="p-3.5 bg-[#FFFDF8] border-2 border-[#0A0A0A] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-display font-bold uppercase text-[#0A0A0A]">
                          {activeMeta.name} OAuth App Setup ({activeProvider?.docsHint || 'Developer Portal'})
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-600 leading-relaxed">
                        Add this Authorized Redirect URI in your {activeMeta.name} Developer App, then save your App ID &amp; Secret once:
                      </p>
                      <div className="p-2 bg-white border border-neutral-300 font-mono text-[10px] break-all select-all">
                        {activeProvider?.redirectUri || `http://localhost:5173/api/oauth/${activeMeta.id}/callback`}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={appIdInput}
                          onChange={(e) => setAppIdInput(e.target.value)}
                          placeholder={`${activeProvider?.envKeys?.[0] || 'CLIENT_ID'}`}
                          className="w-full bg-white border border-[#0A0A0A] px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                        />
                        <input
                          type="password"
                          required
                          value={appSecretInput}
                          onChange={(e) => setAppSecretInput(e.target.value)}
                          placeholder={`${activeProvider?.envKeys?.[1] || 'CLIENT_SECRET'}`}
                          className="w-full bg-white border border-[#0A0A0A] px-2.5 py-1.5 text-xs font-mono focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={appSaveLoading}
                        className="px-3 py-1.5 bg-[#0A0A0A] text-white text-[11px] font-display font-bold cursor-pointer disabled:opacity-60"
                      >
                        {appSaveLoading ? 'Saving...' : `Save ${activeMeta.name} App Keys`}
                      </button>
                    </form>
                  )}

                  {/* Image 1 Bottom Buttons: Cancel | Agree and continue */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setConnectModalPlatform(null)}
                      className="w-full py-2.5 px-4 border-2 border-[#0A0A0A] rounded-full bg-white hover:bg-neutral-50 text-xs font-display font-bold text-blue-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAgreeAndContinue}
                      disabled={oauthLaunchLoading}
                      className="w-full py-2.5 px-4 border-2 border-[#0A0A0A] rounded-full bg-[#FF5B37] hover:bg-[#ff4921] text-white text-xs font-display font-bold shadow-brutal-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {oauthLaunchLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Opening {activeMeta.name}...</span>
                        </>
                      ) : (
                        <>
                          <span>Agree and continue</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConnectSubmit} className="space-y-4">
                {connectMethod === 'public' ? (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono font-bold uppercase text-neutral-700 block">
                      YouTube Channel Handle *
                    </label>
                    <div className="flex items-center">
                      <span className="px-3 py-2 bg-neutral-100 border-2 border-r-0 border-[#0A0A0A] text-xs font-mono font-bold">
                        @
                      </span>
                      <input
                        type="text"
                        required
                        value={handleInput}
                        onChange={(e) => setHandleInput(e.target.value)}
                        placeholder="e.g. mrbeast, GoogleDevelopers, yourchannel"
                        className="flex-1 bg-[#FFFDF8] border-2 border-[#0A0A0A] px-3 py-2 text-xs font-mono font-bold focus:outline-none"
                      />
                    </div>
                    <p className="text-[11px] text-neutral-600">
                      Fetches live subscriber count, video count, avatar, and latest uploads directly from YouTube.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono font-bold uppercase text-neutral-700 block">
                      {activeMeta.tokenHint} *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder={`Paste your real ${activeMeta.name} OAuth / Graph Access Token here...`}
                      className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] p-2.5 text-xs font-mono focus:outline-none"
                    />
                    <p className="text-[11px] text-neutral-600">
                      Our backend calls the official {activeMeta.name} API directly to verify this token and fetch your authentic followers, posts, and bio.
                    </p>
                  </div>
                )}

                {connectError && (
                  <div className="p-3 bg-red-50 border-2 border-red-600 text-xs font-mono font-bold text-red-700">
                    {connectError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setConnectModalPlatform(null)}
                    className="px-4 py-2 border-2 border-[#0A0A0A] bg-white text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={connectLoading}
                    className="px-5 py-2 border-2 border-[#0A0A0A] bg-[#FF5B37] text-white text-xs font-display font-bold shadow-brutal hover:bg-[#ff4921] cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {connectLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Fetching Real Data...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify, Analyze &amp; Open Dashboard</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
