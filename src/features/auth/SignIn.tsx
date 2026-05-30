import { useState } from 'react';
import storage from '../../storage';

interface SignInProps {
  onSkip: () => void;
}

export default function SignIn({ onSkip }: SignInProps) {
  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [error, setError] = useState('');

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setError('');
    try {
      await storage.signInWithMagicLink(trimmed);
      setMagicLinkSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send magic link');
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      await storage.signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in with Google');
    }
  };

  if (magicLinkSent) {
    return (
      <div className="max-w-sm mx-auto px-6 py-16 text-center">
        <h1 className="text-h1 font-heading font-semibold text-ink mb-4">Check your email</h1>
        <p className="text-sm text-ink-soft mb-6">
          We sent a sign-in link to <strong className="text-ink">{email}</strong>. Click it to continue.
        </p>
        <button
          onClick={() => setMagicLinkSent(false)}
          className="text-sm text-primary hover:text-primary-hover transition-colors"
        >
          Use a different method
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto px-6 py-16">
      <h1 className="text-h1 font-heading font-semibold text-ink mb-2">Sign in</h1>
      <p className="text-sm text-ink-soft mb-8">
        Sign in to back up your data to the cloud.
      </p>

      <button
        onClick={handleGoogle}
        className="w-full py-3 text-sm rounded-sm border border-line bg-white text-ink hover:bg-cream-deep transition-colors mb-4"
      >
        Continue with Google
      </button>

      <div className="flex items-center gap-3 mb-4">
        <hr className="flex-1 border-line-soft" />
        <span className="text-caption text-ink-faint">or</span>
        <hr className="flex-1 border-line-soft" />
      </div>

      <form onSubmit={handleMagicLink} className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          required
          className="w-full px-4 py-2 border border-line rounded-sm text-sm bg-white text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          type="submit"
          className="w-full py-3 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active transition-colors"
        >
          Send magic link
        </button>
      </form>

      {error && (
        <p className="text-sm text-danger mt-3">{error}</p>
      )}

      <button
        onClick={onSkip}
        className="w-full mt-8 text-sm text-ink-faint hover:text-ink-soft transition-colors"
      >
        Continue without signing in
      </button>
    </div>
  );
}
