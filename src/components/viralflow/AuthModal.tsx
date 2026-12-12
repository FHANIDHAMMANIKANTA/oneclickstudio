import React, { useState } from 'react';
import { X, ArrowRight, Loader2, LogIn, UserPlus } from 'lucide-react';
import { HivepostlyLogo } from './HivepostlyLogo';
import { apiClient, AuthUser, ConnectedAccountData } from '../../utils/apiClient';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser, accounts: ConnectedAccountData[]) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = isSignUp
        ? await apiClient.signup({ name: name.trim() || email.split('@')[0], email, password })
        : await apiClient.login({ email, password });
      onLoginSuccess(res.user, res.accounts);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="card-brutal p-8 bg-white max-w-md w-full space-y-5 relative shadow-brutal-lg text-left">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 hover:bg-neutral-100 border border-[#0A0A0A] text-[#0A0A0A] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1">
          <HivepostlyLogo size="md" />
          <h3 className="font-display text-xl font-black tracking-tight text-[#0A0A0A] pt-2">
            {isSignUp ? 'Create your Hiveposters account' : 'Sign in to Hiveposters'}
          </h3>
          <p className="text-xs text-neutral-600 font-medium">
            {isSignUp
              ? 'Sign up to save and analyze your real connected social media accounts.'
              : 'Log in to access your real connected social media analytics & composer.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div className="space-y-1">
              <label className="text-xs font-black uppercase tracking-wider font-mono text-neutral-600">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] p-3 text-xs font-bold text-[#0A0A0A] focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-black uppercase tracking-wider font-mono text-neutral-600">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] p-3 text-xs font-bold text-[#0A0A0A] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-black uppercase tracking-wider font-mono text-neutral-600">
              Password {isSignUp && '(min 6 chars)'}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#FFFDF8] border-2 border-[#0A0A0A] p-3 text-xs font-bold text-[#0A0A0A] focus:outline-none"
            />
          </div>

          {error && (
            <div className="p-2.5 bg-red-50 border-2 border-red-600 text-xs font-mono font-bold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#FF5B37] hover:bg-[#ff4921] text-white font-display font-black text-sm tracking-tight border-2 border-[#0A0A0A] shadow-brutal flex items-center justify-center gap-2 transition-all hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isSignUp ? 'Creating Account...' : 'Signing In...'}</span>
              </>
            ) : (
              <>
                {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                <span>{isSignUp ? 'Create Real Account' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center text-xs font-bold text-neutral-600 pt-2 border-t border-neutral-100">
          {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
            }}
            className="text-[#FF5B37] underline hover:text-[#0A0A0A] cursor-pointer"
          >
            {isSignUp ? 'Sign In' : 'Sign Up Free'}
          </button>
        </div>
      </div>
    </div>
  );
};
