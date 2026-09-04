'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  /** @deprecated Session is now established via OAuth redirect — this is kept for API compat */
  onSuccess?: (email: string) => void;
  /** Pass '?error=domain_restricted' or '?error=unauthorized_domain' from URL to show the domain rejection banner */
  domainError?: boolean;
  /** Pass '?error=oauth_failed' from URL to show the authentication failure banner */
  oauthError?: boolean;
  /** Optional error message detail from OAuth callback */
  oauthErrorMsg?: string;
};

export function AuthModal({ isOpen, onClose, domainError = false, oauthError = false, oauthErrorMsg = '' }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);

    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(oauthError.message || 'Sign-in failed. Please try again.');
        console.error('[AuthModal] OAuth error:', oauthError.message);
        setLoading(false);
        return;
      }

      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.';
      console.error('[AuthModal] Unexpected OAuth error:', err);
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" />

      <div className="relative bg-[#151f2d] border border-[var(--color-border)] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">

        {/* Decorative top bar */}
        <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />

        <div className="p-8">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-[var(--color-muted)] hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* UMT Badge */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-emerald-900/30 rounded-2xl border-2 border-emerald-700/30 flex items-center justify-center">
              <span className="text-3xl font-black text-[var(--color-primary)]">U</span>
            </div>
          </div>

          <h2 id="auth-modal-title" className="text-2xl font-bold text-white text-center mb-1">
            Sign In to UMT Rate
          </h2>
          <p className="text-[var(--color-muted)] text-sm text-center mb-8">
            Use your UMT Google account to anonymously rate and review professors.
          </p>

          {/* Domain rejection alert */}
          {domainError && (
            <div className="mb-5 flex items-start gap-3 bg-red-950/40 border border-red-700/40 rounded-xl px-4 py-3">
              <svg className="h-4 w-4 text-red-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-red-300">
                Access is strictly restricted to official UMT accounts (<strong className="text-white">*.umt.edu.pk</strong>). Personal or non-UMT accounts are not permitted.
              </p>
            </div>
          )}

          {/* OAuth callback error */}
          {oauthError && !error && (
            <div className="mb-5 flex items-center gap-2 bg-red-950/40 border border-red-700/40 rounded-xl px-4 py-3">
              <svg className="h-4 w-4 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-red-300">
                {oauthErrorMsg || 'Authentication failed or was cancelled. Please try again.'}
              </p>
            </div>
          )}

          {/* Client OAuth error */}
          {error && (
            <div className="mb-5 flex items-center gap-2 bg-red-950/40 border border-red-700/40 rounded-xl px-4 py-3">
              <svg className="h-4 w-4 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          {/* Google Sign-In button */}
          <button
            id="google-signin-btn"
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 disabled:opacity-60 text-gray-900 font-semibold py-3.5 rounded-xl transition-all shadow-lg hover:shadow-xl active:scale-[0.98]"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-gray-500" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span>Redirecting to Google…</span>
              </>
            ) : (
              <>
                {/* Official Google "G" icon */}
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Sign in with UMT Google Account</span>
              </>
            )}
          </button>

          {/* Security note */}
          <div className="mt-6 flex items-start gap-3 bg-gray-900/50 rounded-xl px-4 py-3">
            <svg className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <p className="text-xs text-[var(--color-muted)]">
              Access restricted to official UMT accounts (<strong className="text-gray-300">*.umt.edu.pk</strong>). All reviews are posted completely anonymously.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
