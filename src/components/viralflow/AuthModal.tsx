import React, { useState } from 'react';
import { X, ArrowRight, RefreshCw, ArrowLeft, Settings2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { HivepostlyLogo } from './HivepostlyLogo';
import { AuthUser } from '../../utils/apiClient';
import {
  getSupabaseClient,
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
  mapSupabaseUser,
  getAuthRedirectUrl,
} from '../../utils/supabaseClient';

interface AuthCardProps {
  initialMode?: 'login' | 'signup';
  onAuthSuccess: (user: AuthUser) => void;
  onBackHome?: () => void;
  onClose?: () => void;
}

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

const MicrosoftIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </svg>
);

const AuthCard: React.FC<AuthCardProps> = ({
  initialMode = 'signup',
  onAuthSuccess,
  onClose,
}) => {
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'azure' | null>(null);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const initialCfg = getSupabaseConfig();
  const [supabaseReady, setSupabaseReady] = useState(isSupabaseConfigured());
  const [showConfigPanel, setShowConfigPanel] = useState(!isSupabaseConfigured());
  const [sbUrl, setSbUrl] = useState(initialCfg.url);
  const [sbAnonKey, setSbAnonKey] = useState(initialCfg.anonKey);

  const handleSaveSupabaseSetup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!sbUrl.trim().startsWith('https://') || sbAnonKey.trim().length < 20) {
      setError('Enter a valid Supabase Project URL (https://xxx.supabase.co) and Anon Key.');
      return;
    }
    saveSupabaseConfig(sbUrl, sbAnonKey);
    setSupabaseReady(true);
    setShowConfigPanel(false);
    setInfoMessage('Supabase Auth connected! You can now sign up or log in via Email, Google, or Microsoft.');
  };

  const handleOAuth = async (provider: 'google' | 'azure') => {
    setError('');
    setInfoMessage('');
    const supabase = getSupabaseClient();
    const cfg = getSupabaseConfig();
    if (!supabase || !cfg.url || !cfg.anonKey) {
      setShowConfigPanel(true);
      setError('Connect your Supabase Project URL & Publishable Key below first.');
      return;
    }

    setOauthLoading(provider);
    try {
      const settingsRes = await fetch(`${cfg.url}/auth/v1/settings`, {
        headers: { apikey: cfg.anonKey },
      }).catch(() => null);
      if (settingsRes?.ok) {
        const settingsData = await settingsRes.json().catch(() => null);
        if (settingsData?.external && settingsData.external[provider] === false) {
          const label = provider === 'azure' ? 'Microsoft (Azure)' : 'Google';
          setError(
            `${label} sign-in is not yet enabled in your Supabase project. Turn on ${label} under Supabase Dashboard → Authentication → Sign In / Providers (Callback: ${cfg.url}/auth/v1/callback), or use Email Sign Up / Log In below.`
          );
          setOauthLoading(null);
          return;
        }
      }

      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: getAuthRedirectUrl(),
          scopes: provider === 'azure' ? 'email profile openid' : undefined,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setOauthLoading(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'OAuth sign-in failed.');
      setOauthLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const supabase = getSupabaseClient();
    if (!supabase) {
      setShowConfigPanel(true);
      setError('Connect your Supabase Project URL & Anon Key below first.');
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getAuthRedirectUrl(),
            data: {
              full_name: name.trim() || email.trim().split('@')[0],
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (data.session?.user) {
          const mapped = mapSupabaseUser(data.session.user);
          if (mapped) {
            onAuthSuccess(mapped);
            onClose?.();
          }
        } else if (data.user) {
          setInfoMessage(
            'Account created! Check your email inbox to confirm your address, then log in to connect your social accounts.'
          );
          setIsSignUp(false);
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        if (data.user) {
          const mapped = mapSupabaseUser(data.user);
          if (mapped) {
            onAuthSuccess(mapped);
            onClose?.();
          }
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border-2 border-[#0A0A0A] rounded-2xl p-7 sm:p-8 max-w-md w-full space-y-5 relative shadow-brutal-lg text-left">
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 hover:bg-neutral-100 border border-[#0A0A0A] rounded cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Header + Mode Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-full text-[11px] font-bold text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Supabase Auth Connected</span>
          </span>
          {!supabaseReady && (
            <button
              type="button"
              onClick={() => setShowConfigPanel((v) => !v)}
              className="text-[11px] font-mono font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
              title="Configure Supabase URL & Publishable Key"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Setup Supabase</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 border-2 border-[#0A0A0A] rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setError('');
              setInfoMessage('');
            }}
            className={`py-2.5 text-xs font-display font-bold cursor-pointer transition-colors ${
              isSignUp ? 'bg-[#0A0A0A] text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setError('');
              setInfoMessage('');
            }}
            className={`py-2.5 text-xs font-display font-bold cursor-pointer transition-colors border-l-2 border-[#0A0A0A] ${
              !isSignUp ? 'bg-[#0A0A0A] text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Log In
          </button>
        </div>

        <div>
          <h2 className="font-display text-2xl font-black tracking-tight text-[#0A0A0A]">
            {isSignUp ? 'Create your free account' : 'Log in to Hiveposters'}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {isSignUp
              ? 'Sign up via Google, Microsoft, or Email to connect your 8 social media accounts.'
              : 'Access your connected social media analyzer, studio, and scheduler.'}
          </p>
        </div>
      </div>

      {/* Social OAuth Buttons: Google & Microsoft */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => handleOAuth('google')}
          disabled={oauthLoading !== null}
          className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 text-[#0A0A0A] border-2 border-[#0A0A0A] rounded-lg font-display font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-brutal-sm cursor-pointer disabled:opacity-60"
        >
          {oauthLoading === 'google' ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => handleOAuth('azure')}
          disabled={oauthLoading !== null}
          className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 text-[#0A0A0A] border-2 border-[#0A0A0A] rounded-lg font-display font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-brutal-sm cursor-pointer disabled:opacity-60"
        >
          {oauthLoading === 'azure' ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <MicrosoftIcon />
          )}
          <span>Microsoft</span>
        </button>
      </div>

      <div className="relative flex items-center">
        <div className="flex-grow border-t border-slate-200" />
        <span className="shrink mx-3 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
          Or continue with email
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      {infoMessage && (
        <div className="p-3 bg-emerald-50 border-2 border-emerald-600 rounded-lg text-xs font-semibold text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{infoMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border-2 border-red-600 rounded-lg text-xs font-mono font-bold text-red-700 break-words [overflow-wrap:anywhere]">
          {error}
        </div>
      )}

      {/* Email / Password Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {isSignUp && (
          <div className="space-y-1">
            <label className="text-[11px] font-black uppercase tracking-wider font-mono text-slate-600 block">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name or studio"
              className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] rounded-lg p-2.5 text-xs font-bold text-[#0A0A0A] focus:outline-none"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[11px] font-black uppercase tracking-wider font-mono text-slate-600 block">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] rounded-lg p-2.5 text-xs font-bold text-[#0A0A0A] focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-black uppercase tracking-wider font-mono text-slate-600 block">
            Password (min 6 chars)
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] rounded-lg p-2.5 text-xs font-bold text-[#0A0A0A] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#FF5B37] hover:bg-[#ff4921] text-white font-display font-black text-sm tracking-tight border-2 border-[#0A0A0A] rounded-lg shadow-brutal flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{isSignUp ? 'Creating Account...' : 'Signing In...'}</span>
            </>
          ) : (
            <>
              <span>{isSignUp ? 'Sign Up & Connect Social Accounts' : 'Log In to Settings'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Supabase Project Setup Panel */}
      {showConfigPanel && (
        <form
          onSubmit={handleSaveSupabaseSetup}
          className="p-3.5 bg-slate-50 border-2 border-slate-300 rounded-xl space-y-2.5"
        >
          <div className="text-[11px] font-display font-bold text-slate-900">
            Connect Supabase Project
          </div>
          <p className="text-[10px] text-slate-600 leading-relaxed">
            Paste your Supabase Project URL and Publishable / Anon Key below and enable Email, Google, and Azure (Microsoft) under Authentication → Providers.
          </p>
          <input
            type="url"
            value={sbUrl}
            onChange={(e) => setSbUrl(e.target.value)}
            placeholder="https://your-project-ref.supabase.co"
            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-[11px] font-mono focus:outline-none"
          />
          <input
            type="text"
            value={sbAnonKey}
            onChange={(e) => setSbAnonKey(e.target.value)}
            placeholder="sb_publishable_... or eyJhbGciOi..."
            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-[11px] font-mono focus:outline-none"
          />
          <button
            type="submit"
            className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-display font-bold rounded cursor-pointer"
          >
            Save &amp; Connect Supabase Auth
          </button>
        </form>
      )}
    </div>
  );
};

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
  onAuthSuccess: (user: AuthUser) => void;
  onBackHome: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'signup',
  onAuthSuccess,
  onBackHome,
}) => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="w-full bg-white border-b border-slate-200 px-6 sm:px-12 h-20 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-blue-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
        <HivepostlyLogo size="md" />
        <div className="w-24" />
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <AuthCard initialMode={initialMode} onAuthSuccess={onAuthSuccess} onBackHome={onBackHome} />
      </main>
    </div>
  );
};

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'signup';
  onClose: () => void;
  onLoginSuccess: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onLoginSuccess,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <AuthCard
        initialMode={initialMode}
        onAuthSuccess={onLoginSuccess}
        onClose={onClose}
      />
    </div>
  );
};
