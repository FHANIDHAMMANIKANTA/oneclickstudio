import React, { useState } from 'react';
import {
  TrendingUp,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Play,
  Heart,
  Zap,
  BarChart3,
  Activity,
  Flame,
  Grid,
  Video,
  KeyRound,
  AlertCircle,
  MessageCircle,
} from 'lucide-react';
import { apiClient, ConnectedAccountData } from '../../utils/apiClient';

export type AnalyzerPlatform =
  | 'instagram'
  | 'youtube'
  | 'facebook'
  | 'twitter'
  | 'threads'
  | 'tiktok'
  | 'linkedin'
  | 'pinterest';

interface PlatformMeta {
  id: AnalyzerPlatform;
  name: string;
  shortName: string;
  brandColor: string;
  badgeBg: string;
  stat1Label: string;
  stat2Label: string;
  stat3Label: string;
  urlPrefix: string;
}

const PLATFORMS: Record<AnalyzerPlatform, PlatformMeta> = {
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    shortName: 'Insta',
    brandColor: '#E1306C',
    badgeBg: 'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600',
    stat1Label: 'FOLLOWERS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'POSTS',
    urlPrefix: 'https://instagram.com/',
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    brandColor: '#FF0000',
    badgeBg: 'bg-[#FF0000]',
    stat1Label: 'SUBSCRIBERS',
    stat2Label: 'VIEWS / METRIC',
    stat3Label: 'VIDEOS',
    urlPrefix: 'https://youtube.com/@',
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    shortName: 'Facebook',
    brandColor: '#1877F2',
    badgeBg: 'bg-[#1877F2]',
    stat1Label: 'FOLLOWERS / LIKES',
    stat2Label: 'FOLLOWING',
    stat3Label: 'POSTS',
    urlPrefix: 'https://facebook.com/',
  },
  twitter: {
    id: 'twitter',
    name: 'Twitter / X',
    shortName: 'Twitter (X)',
    brandColor: '#0A0A0A',
    badgeBg: 'bg-[#0A0A0A]',
    stat1Label: 'FOLLOWERS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'POSTS & TWEETS',
    urlPrefix: 'https://x.com/',
  },
  threads: {
    id: 'threads',
    name: 'Threads',
    shortName: 'Threads',
    brandColor: '#111111',
    badgeBg: 'bg-neutral-900',
    stat1Label: 'FOLLOWERS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'THREADS',
    urlPrefix: 'https://threads.net/@',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    shortName: 'TikTok',
    brandColor: '#00F2FE',
    badgeBg: 'bg-[#000000]',
    stat1Label: 'FOLLOWERS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'VIDEOS',
    urlPrefix: 'https://tiktok.com/@',
  },
  linkedin: {
    id: 'linkedin',
    name: 'LinkedIn',
    shortName: 'LinkedIn',
    brandColor: '#0A66C2',
    badgeBg: 'bg-[#0A66C2]',
    stat1Label: 'CONNECTIONS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'POSTS',
    urlPrefix: 'https://linkedin.com/in/',
  },
  pinterest: {
    id: 'pinterest',
    name: 'Pinterest',
    shortName: 'Pinterest',
    brandColor: '#BD081C',
    badgeBg: 'bg-[#BD081C]',
    stat1Label: 'FOLLOWERS',
    stat2Label: 'FOLLOWING',
    stat3Label: 'PINS',
    urlPrefix: 'https://pinterest.com/',
  },
};

export const PlatformIcon: React.FC<{ platform: AnalyzerPlatform; className?: string }> = ({
  platform,
  className = 'w-4 h-4',
}) => {
  switch (platform) {
    case 'instagram':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'youtube':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'threads':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.186 24C5.508 24 0 18.528 0 12.186 0 5.844 5.508.372 12.186.372c6.678 0 12.186 5.472 12.186 11.814 0 1.25-.198 2.457-.568 3.588-.344 1.05-1.488 1.62-2.538 1.276-1.05-.344-1.62-1.488-1.276-2.538.254-.775.39-1.597.39-2.326 0-4.508-3.666-8.174-8.194-8.174-4.528 0-8.194 3.666-8.194 8.174 0 4.508 3.666 8.174 8.194 8.174 2.11 0 4.093-.807 5.586-2.274 1.218-1.196 3.12-1.127 4.254.154 1.134 1.282 1.065 3.185-.218 4.318C19.14 22.84 15.82 24 12.186 24z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.02 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.27 1.76-.23.99-.02 2.05.6 2.85.6.79 1.57 1.26 2.56 1.25.96.03 1.91-.4 2.47-1.18.39-.55.57-1.24.57-1.92V.02z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0a12 12 0 0 0-4.37 23.18c-.07-.95-.13-2.42.03-3.46.14-.95.95-3.99.95-3.99s-.24-.49-.24-1.21c0-1.14.66-1.99 1.48-1.99.7 0 1.04.52 1.04 1.15 0 .7-.45 1.75-.68 2.72-.19.82.41 1.49 1.22 1.49 1.47 0 2.6-1.55 2.6-3.79 0-1.98-1.42-3.36-3.46-3.36-2.36 0-3.74 1.77-3.74 3.59 0 .71.27 1.48.61 1.9.07.08.08.15.06.23-.06.27-.21.86-.24.98-.04.16-.13.19-.3.12-1.12-.52-1.82-2.15-1.82-3.46 0-2.82 2.05-5.41 5.91-5.41 3.1 0 5.51 2.21 5.51 5.16 0 3.08-1.94 5.56-4.64 5.56-.91 0-1.76-.47-2.05-1.03l-.56 2.13c-.2 1.78-.75 2.5-1.12 3.06A11.99 11.99 0 0 0 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0z" />
        </svg>
      );
  }
};

export interface SocialAccountAnalyzerProps {
  activePlatform?: AnalyzerPlatform;
  onPlatformChange?: (platform: AnalyzerPlatform) => void;
  connectedAccounts?: ConnectedAccountData[];
  onConnectPlatform?: (platform: AnalyzerPlatform) => void;
  onAccountUpdated?: (account: ConnectedAccountData) => void;
}

export const SocialAccountAnalyzer: React.FC<SocialAccountAnalyzerProps> = ({
  activePlatform,
  onPlatformChange,
  connectedAccounts = [],
  onConnectPlatform,
  onAccountUpdated,
}) => {
  const [internalPlatform, setInternalPlatform] = useState<AnalyzerPlatform>('instagram');
  const platform = activePlatform || internalPlatform;

  const [handleInput, setHandleInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'grid' | 'videos' | 'stats'>('grid');

  const connected = connectedAccounts.find((a) => a.platform === platform) || null;
  const meta = PLATFORMS[platform];
  const displayHandle = connected?.handle || handleInput.replace(/^@/, '').trim();
  const directUrl = connected?.accountUrl || (displayHandle ? `${meta.urlPrefix}${displayHandle}` : meta.urlPrefix);

  const handleSelectPlatform = (p: AnalyzerPlatform) => {
    setInternalPlatform(p);
    setErrorMsg('');
    onPlatformChange?.(p);
  };

  const handleAnalyzeLive = async () => {
    setErrorMsg('');
    if (connected && !handleInput.trim()) {
      setIsAnalyzing(true);
      try {
        const res = await apiClient.refreshAccount(platform);
        onAccountUpdated?.(res.account);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Could not refresh live metrics.');
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    const targetHandle = handleInput.trim() || connected?.handle || '';
    if (!targetHandle) {
      setErrorMsg('Enter a @handle (for YouTube) or connect your real account in Settings.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await apiClient.connectPublicChannel(platform, targetHandle);
      onAccountUpdated?.(res.account);
      setHandleInput('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not fetch live account metrics.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(directUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Top 3 Real Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-brutal p-5 bg-white border-2 border-[#0A0A0A] shadow-brutal border-l-6 border-l-[#FF5B37] flex flex-col justify-between min-h-[125px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black tracking-widest uppercase font-mono text-neutral-600 flex items-center gap-1.5">
              <PlatformIcon platform={platform} className="w-3.5 h-3.5 text-[#FF5B37]" />
              <span>{meta.stat1Label}</span>
            </span>
            <span className="px-2 py-0.5 bg-[#FF5B37] text-white border border-[#0A0A0A] text-[9px] font-mono font-black uppercase">
              {meta.name}
            </span>
          </div>

          <div className="my-1">
            <div className="text-3xl sm:text-4xl font-display font-black tracking-tight text-[#0A0A0A]">
              {connected ? connected.followers : '—'}
            </div>
            <div className="text-xs font-mono font-bold text-neutral-500">
              {connected ? `@${connected.handle} · ${connected.sourceType.toUpperCase()}` : 'Not connected'}
            </div>
          </div>

          <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{connected ? 'Verified Real Account Data' : 'Connect in Settings to sync'}</span>
          </div>
        </div>

        <div className="card-brutal p-5 bg-white border-2 border-[#0A0A0A] shadow-brutal border-l-6 border-l-[#4D9FFF] flex flex-col justify-between min-h-[125px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black tracking-widest uppercase font-mono text-neutral-600">
              {meta.stat2Label}
            </span>
            <span className="px-2 py-0.5 bg-[#4D9FFF] text-white border border-[#0A0A0A] text-[9px] font-mono font-black uppercase">
              AUDIENCE
            </span>
          </div>

          <div className="my-1">
            <div className="text-3xl sm:text-4xl font-display font-black tracking-tight text-[#0A0A0A]">
              {connected ? connected.following : '—'}
            </div>
            <div className="text-xs font-mono font-bold text-neutral-500">
              Engagement Rate: <strong className="text-[#0A0A0A]">{connected ? connected.engagementRate : '—'}</strong>
            </div>
          </div>

          <div className="text-xs font-bold text-neutral-600 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-[#4D9FFF]" />
            <span>{connected ? connected.accountType : 'Waiting for connection'}</span>
          </div>
        </div>

        <div className="card-brutal p-5 bg-white border-2 border-[#0A0A0A] shadow-brutal border-l-6 border-l-[#B8FF5C] flex flex-col justify-between min-h-[125px]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black tracking-widest uppercase font-mono text-neutral-600">
              {meta.stat3Label}
            </span>
            <span className="px-2 py-0.5 bg-[#B8FF5C] text-[#0A0A0A] border border-[#0A0A0A] text-[9px] font-mono font-black uppercase">
              CONTENT
            </span>
          </div>

          <div className="my-1">
            <div className="text-3xl sm:text-4xl font-display font-black tracking-tight text-[#0A0A0A]">
              {connected ? connected.postsCount : '—'}
            </div>
            <div className="text-xs font-mono font-bold text-neutral-500">
              {connected ? `${connected.recentPosts?.length || 0} recent posts fetched` : `No ${meta.name} posts synced`}
            </div>
          </div>

          <div className="text-xs font-bold text-neutral-700 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#FF5B37]" />
            <span>{connected ? 'Live from API' : 'Connect account first'}</span>
          </div>
        </div>
      </div>

      {/* Main Split Analyzer */}
      <div className="card-brutal p-6 bg-white border-2 border-[#0A0A0A] shadow-brutal space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b-2 border-[#0A0A0A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-[#FF5B37] text-white border border-[#0A0A0A] text-[10px] font-mono font-black uppercase">
                REAL ACCOUNT ENGINE
              </span>
              <span className="text-xs font-mono font-bold text-neutral-500">
                Live API &amp; OAuth Profile Inspector (Zero Fake Data)
              </span>
            </div>
            <h2 className="font-display text-2xl font-black text-[#0A0A0A] tracking-tight mt-1">
              Social Account &amp; Audience Analyzer
            </h2>
            <p className="text-xs text-neutral-600 font-medium">
              Inspect your real connected followers, posts, videos, and profile details across all 8 platforms.
            </p>
          </div>

          {connected ? (
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-[#0A0A0A] hover:bg-[#FF5B37] text-white font-display font-black text-xs border-2 border-[#0A0A0A] shadow-brutal flex items-center gap-2 transition-all shrink-0"
            >
              <span>Open @{connected.handle} on {meta.name}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <button
              onClick={() => onConnectPlatform?.(platform)}
              className="px-4 py-2.5 bg-[#FF5B37] hover:bg-[#ff4921] text-white font-display font-black text-xs border-2 border-[#0A0A0A] shadow-brutal flex items-center gap-2 cursor-pointer shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Connect Real {meta.name} Account</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT */}
          <div className="lg:col-span-7 space-y-5">
            {/* Handle lookup / refresh */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-neutral-800 uppercase font-mono flex items-center justify-between">
                <span>
                  {platform === 'youtube'
                    ? 'Enter YouTube Channel @handle (or refresh connected):'
                    : `Connected ${meta.name} Handle / Live Refresh:`}
                </span>
              </label>
              <div className="flex items-center">
                <span className="px-3.5 py-2.5 bg-neutral-100 border-2 border-r-0 border-[#0A0A0A] text-xs font-mono font-bold text-neutral-700">
                  @
                </span>
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value)}
                  placeholder={
                    connected
                      ? `Connected as @${connected.handle} (click Refresh or enter YouTube @handle)`
                      : platform === 'youtube'
                      ? 'e.g. mrbeast, GoogleDevelopers'
                      : `Connect ${meta.name} in Settings via OAuth or Token`
                  }
                  className="flex-1 bg-[#FFFDF8] border-2 border-[#0A0A0A] px-3.5 py-2.5 text-xs font-mono font-bold text-[#0A0A0A] focus:outline-none"
                />
                <button
                  onClick={handleAnalyzeLive}
                  disabled={isAnalyzing}
                  className="px-4 py-2.5 bg-[#FF5B37] hover:bg-[#ff4921] text-white font-display font-bold text-xs border-2 border-l-0 border-[#0A0A0A] transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Fetching...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>{connected && !handleInput.trim() ? 'Refresh Live' : 'Analyze Live'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-amber-50 border-2 border-[#0A0A0A] text-xs font-mono text-amber-950 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#FF5B37] shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  onClick={() => onConnectPlatform?.(platform)}
                  className="px-2.5 py-1 bg-[#0A0A0A] text-white font-bold text-[10px] shrink-0 cursor-pointer"
                >
                  Open Settings
                </button>
              </div>
            )}

            {/* Direct URL */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-neutral-800 uppercase font-mono block">
                Direct Account URL:
              </label>
              <div className="flex items-center">
                <input
                  type="text"
                  readOnly
                  value={directUrl}
                  className="flex-1 bg-neutral-100 border-2 border-[#0A0A0A] px-3.5 py-2 text-xs font-mono font-medium text-neutral-800 focus:outline-none"
                />
                <button
                  onClick={handleCopyUrl}
                  className="px-3 py-2 bg-white hover:bg-neutral-100 border-2 border-l-0 border-[#0A0A0A] text-xs font-mono font-bold text-[#0A0A0A] cursor-pointer flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* 8 Platform Selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-neutral-800 uppercase font-mono block">
                Select Platform to Analyze (8 Available Networks):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(PLATFORMS) as AnalyzerPlatform[]).map((pKey) => {
                  const p = PLATFORMS[pKey];
                  const isActive = platform === pKey;
                  const isConn = connectedAccounts.some((a) => a.platform === pKey);
                  return (
                    <button
                      key={pKey}
                      onClick={() => handleSelectPlatform(pKey)}
                      className={`p-2.5 border-2 border-[#0A0A0A] flex items-center gap-2 text-left transition-all cursor-pointer relative ${
                        isActive
                          ? 'bg-[#0A0A0A] text-white shadow-brutal translate-x-0.5 translate-y-0.5'
                          : 'bg-white hover:bg-neutral-50 text-[#0A0A0A] shadow-brutal-sm'
                      }`}
                    >
                      <PlatformIcon
                        platform={pKey}
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#B8FF5C]' : 'text-[#0A0A0A]'}`}
                      />
                      <span className="font-display font-bold text-xs truncate">{p.shortName}</span>
                      {isConn && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#B8FF5C] border border-[#0A0A0A] ml-auto shrink-0"
                          title="Real account connected"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: REAL MOBILE PROFILE VIEW */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[340px] flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-neutral-500 flex items-center gap-1.5">
                <PlatformIcon platform={platform} className="w-3.5 h-3.5 text-[#FF5B37]" />
                <span>{connected ? 'LIVE SYNCED PROFILE' : 'ACCOUNT NOT CONNECTED'}</span>
              </span>
              {connected && (
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-mono font-bold text-blue-600 hover:underline"
                >
                  Open Live ↗
                </a>
              )}
            </div>

            <div className="w-full max-w-[340px] bg-[#0A0A0A] p-3 rounded-[36px] border-4 border-[#0A0A0A] shadow-brutal-lg relative">
              <div className="bg-white rounded-[28px] overflow-hidden border-2 border-[#0A0A0A] flex flex-col min-h-[500px]">
                <div className="h-6 bg-white px-5 flex items-center justify-between text-[10px] font-mono font-bold text-[#0A0A0A] shrink-0">
                  <span>Live API</span>
                  <div className="w-16 h-3.5 bg-[#0A0A0A] rounded-full" />
                  <span>{connected ? 'SYNCED' : 'OFFLINE'}</span>
                </div>

                {connected ? (
                  <div className="p-4 flex-1 space-y-3 text-left overflow-y-auto">
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                      <div className="flex items-center gap-1.5 font-display font-black text-xs text-[#0A0A0A] truncate">
                        <PlatformIcon platform={platform} className="w-3.5 h-3.5 text-[#FF5B37] shrink-0" />
                        <span className="truncate">@{connected.handle}</span>
                        {connected.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#2F80ED] shrink-0" />
                        )}
                      </div>
                      <a
                        href={directUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 hover:bg-neutral-100 rounded text-neutral-600"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      {connected.avatarUrl ? (
                        <img
                          src={connected.avatarUrl}
                          alt={connected.handle}
                          className="w-14 h-14 rounded-full border-2 border-[#0A0A0A] object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full border-2 border-[#0A0A0A] bg-[#FFFDF8] flex items-center justify-center shrink-0">
                          <PlatformIcon platform={platform} className="w-6 h-6" />
                        </div>
                      )}

                      <div className="flex-1 grid grid-cols-3 text-center gap-1">
                        <div>
                          <div className="font-display font-black text-sm text-[#0A0A0A]">
                            {connected.postsCount}
                          </div>
                          <div className="text-[9px] font-mono text-neutral-500 uppercase">Posts</div>
                        </div>
                        <div>
                          <div className="font-display font-black text-sm text-[#0A0A0A]">
                            {connected.followers}
                          </div>
                          <div className="text-[9px] font-mono text-neutral-500 uppercase">
                            {platform === 'youtube' ? 'Subs' : 'Followers'}
                          </div>
                        </div>
                        <div>
                          <div className="font-display font-black text-sm text-[#0A0A0A]">
                            {connected.following}
                          </div>
                          <div className="text-[9px] font-mono text-neutral-500 uppercase">
                            {platform === 'youtube' ? 'Views' : 'Following'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="font-display font-black text-[#0A0A0A]">
                        {connected.displayName}
                      </div>
                      <div className="text-[10px] font-mono font-bold text-neutral-500">
                        {connected.accountType}
                      </div>
                      {connected.bio && (
                        <p className="text-[11px] text-neutral-700 leading-snug line-clamp-3">
                          {connected.bio}
                        </p>
                      )}
                    </div>

                    {/* Tabs */}
                    <div className="border-t border-neutral-200 pt-1 flex items-center justify-around text-xs">
                      <button
                        onClick={() => setActiveTab('grid')}
                        className={`p-2 border-b-2 flex items-center gap-1 cursor-pointer ${
                          activeTab === 'grid' ? 'border-[#0A0A0A] text-[#0A0A0A] font-bold' : 'border-transparent text-neutral-400'
                        }`}
                      >
                        <Grid className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Posts ({connected.recentPosts?.length || 0})</span>
                      </button>
                      <button
                        onClick={() => setActiveTab('videos')}
                        className={`p-2 border-b-2 flex items-center gap-1 cursor-pointer ${
                          activeTab === 'videos' ? 'border-[#0A0A0A] text-[#0A0A0A] font-bold' : 'border-transparent text-neutral-400'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Feed</span>
                      </button>
                      <button
                        onClick={() => setActiveTab('stats')}
                        className={`p-2 border-b-2 flex items-center gap-1 cursor-pointer ${
                          activeTab === 'stats' ? 'border-[#0A0A0A] text-[#0A0A0A] font-bold' : 'border-transparent text-neutral-400'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Source</span>
                      </button>
                    </div>

                    {activeTab === 'grid' && (
                      connected.recentPosts && connected.recentPosts.length > 0 ? (
                        <div className="grid grid-cols-3 gap-1">
                          {connected.recentPosts.slice(0, 9).map((post) => (
                            <a
                              key={post.id}
                              href={post.permalink || directUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="aspect-square bg-neutral-900 rounded relative overflow-hidden group block border border-neutral-200"
                              title={post.title}
                            >
                              {post.thumbnailUrl ? (
                                <img
                                  src={post.thumbnailUrl}
                                  alt={post.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center p-1 text-[9px] text-white text-center">
                                  {post.title.slice(0, 30)}
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[9px] font-mono text-white gap-1 px-1">
                                {post.likes !== undefined ? (
                                  <>
                                    <Heart className="w-2.5 h-2.5 fill-current" />
                                    <span>{post.likes}</span>
                                  </>
                                ) : (
                                  <span>{post.views || 'Open ↗'}</span>
                                )}
                              </div>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-[#FFFDF8] border border-neutral-200 text-center text-[11px] text-neutral-600 font-mono">
                          Profile synced ({connected.postsCount} total posts). Media thumbnails require media read scope on this token.
                        </div>
                      )
                    )}

                    {activeTab === 'videos' && (
                      connected.recentPosts && connected.recentPosts.length > 0 ? (
                        <div className="space-y-2">
                          {connected.recentPosts.slice(0, 5).map((post) => (
                            <a
                              key={post.id}
                              href={post.permalink || directUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 bg-neutral-50 border border-neutral-200 rounded flex items-center gap-2 hover:bg-neutral-100"
                            >
                              {post.thumbnailUrl ? (
                                <img src={post.thumbnailUrl} alt="" className="w-12 h-9 object-cover rounded shrink-0" />
                              ) : (
                                <div className="w-12 h-9 bg-neutral-800 rounded flex items-center justify-center text-white shrink-0">
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-[11px] truncate text-[#0A0A0A]">{post.title}</div>
                                <div className="text-[9px] font-mono text-neutral-500 flex items-center gap-2">
                                  {post.views && <span>{post.views}</span>}
                                  {post.likes !== undefined && (
                                    <span className="flex items-center gap-0.5">
                                      <Heart className="w-2.5 h-2.5" /> {post.likes}
                                    </span>
                                  )}
                                  {post.comments !== undefined && (
                                    <span className="flex items-center gap-0.5">
                                      <MessageCircle className="w-2.5 h-2.5" /> {post.comments}
                                    </span>
                                  )}
                                  {post.timestamp && <span>{post.timestamp}</span>}
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-[#FFFDF8] border border-neutral-200 text-center text-[11px] text-neutral-600 font-mono">
                          No individual post feed returned for this token.
                        </div>
                      )
                    )}

                    {activeTab === 'stats' && (
                      <div className="p-3 bg-[#FFFDF8] border border-neutral-200 rounded space-y-2 text-[11px] font-mono">
                        <div className="flex justify-between">
                          <span className="text-neutral-600">Data Source:</span>
                          <span className="font-bold text-emerald-700 uppercase">{connected.sourceType}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-600">Last Synced:</span>
                          <span className="font-bold text-[#0A0A0A]">{connected.updatedAt || 'Just now'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-600">Engagement:</span>
                          <span className="font-bold text-[#FF5B37]">{connected.engagementRate}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 flex-1 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-[#FFFDF8] border-2 border-[#0A0A0A] flex items-center justify-center shadow-brutal-sm">
                      <PlatformIcon platform={platform} className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <div className="font-display font-black text-base text-[#0A0A0A]">
                        Connect Real {meta.name}
                      </div>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        We never show fake or demo followers. Connect your real {meta.name} account in Settings to view your live followers, posts, and engagement.
                      </p>
                    </div>
                    <button
                      onClick={() => onConnectPlatform?.(platform)}
                      className="px-4 py-2.5 bg-[#FF5B37] hover:bg-[#ff4921] text-white font-display font-black text-xs border-2 border-[#0A0A0A] shadow-brutal cursor-pointer"
                    >
                      Connect {meta.name} in Settings →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
