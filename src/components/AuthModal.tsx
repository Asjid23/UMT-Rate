'use client';
import { useState } from 'react';

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (email: string) => void;
};

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const isValid = email.endsWith('@umt.edu.pk') || email.endsWith('@my.umt.edu.pk');
    if (!isValid) {
      setError('Only UMT email addresses are allowed. Please use @umt.edu.pk or @my.umt.edu.pk.');
      return;
    }

    setLoading(true);
    // Simulate auth (replace with real Supabase auth when OTP/OAuth is configured)
    await new Promise(r => setTimeout(r, 800));
    setLoading(false);
    onSuccess(email);
    setEmail('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm"></div>

      <div className="relative bg-[#151f2d] border border-[var(--color-border)] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        
        {/* Decorative top bar */}
        <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500"></div>

        <div className="p-8">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-[var(--color-muted)] hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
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

          <h2 id="auth-modal-title" className="text-2xl font-bold text-white text-center mb-1">Sign In to UMT RateProf</h2>
          <p className="text-[var(--color-muted)] text-sm text-center mb-8">
            Verified UMT students can anonymously rate and review professors.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="umt-email" className="block text-sm font-medium text-gray-300 mb-1.5">UMT Email Address</label>
              <input
                type="email"
                id="umt-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@my.umt.edu.pk"
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all placeholder-gray-500"
                required
                autoComplete="email"
              />
              {error && (
                <p className="text-red-400 text-xs mt-2 flex items-center gap-1">
                  <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 text-gray-900 font-bold py-3 rounded-xl transition-all glow-primary hover:glow-primary-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Verifying...
                </span>
              ) : 'Continue with UMT Email →'}
            </button>
          </form>

          <div className="mt-8 flex items-start gap-3 bg-gray-900/50 rounded-xl px-4 py-3">
            <svg className="h-4 w-4 text-[var(--color-primary)] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <p className="text-xs text-[var(--color-muted)]">
              Access is restricted to <strong className="text-gray-300">@umt.edu.pk</strong> and <strong className="text-gray-300">@my.umt.edu.pk</strong> addresses. All reviews are posted completely anonymously.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
