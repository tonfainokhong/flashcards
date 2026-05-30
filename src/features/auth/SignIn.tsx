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
      <div className="max-w-sm mx-auto p-6 text-center">
        <h1 className="text-2xl font-bold mb-4">Check your email</h1>
        <p className="text-sm text-gray-600 mb-6">
          We sent a sign-in link to <strong>{email}</strong>. Click it to continue.
        </p>
        <button
          onClick={() => setMagicLinkSent(false)}
          className="text-sm text-blue-600 hover:underline"
        >
          Use a different method
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto p-6">
      <h1 className="text-2xl font-bold mb-2">Sign in</h1>
      <p className="text-sm text-gray-500 mb-6">
        Sign in to back up your data to the cloud.
      </p>

      <button
        onClick={handleGoogle}
        className="w-full py-3 text-sm rounded border border-gray-300 hover:bg-gray-50 mb-4"
      >
        Continue with Google
      </button>

      <div className="flex items-center gap-3 mb-4">
        <hr className="flex-1 border-gray-200" />
        <span className="text-xs text-gray-400">or</span>
        <hr className="flex-1 border-gray-200" />
      </div>

      <form onSubmit={handleMagicLink} className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          required
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="w-full py-3 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Send magic link
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600 mt-3">{error}</p>
      )}

      <button
        onClick={onSkip}
        className="w-full mt-6 text-sm text-gray-400 hover:text-gray-600"
      >
        Continue without signing in
      </button>
    </div>
  );
}
