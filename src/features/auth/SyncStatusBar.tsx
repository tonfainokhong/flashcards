import { useState, useEffect } from 'react';
import storage from '../../storage';
import type { AuthState, SyncStatus } from '../../storage';

export default function SyncStatusBar() {
  const [auth, setAuth] = useState<AuthState>({ signedIn: false });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(storage.getSyncStatus());

  useEffect(() => {
    storage.getAuthState().then(setAuth);
    const unsubAuth = storage.onAuthChange(setAuth);
    const unsubSync = storage.onSyncStatusChange(setSyncStatus);
    return () => { unsubAuth(); unsubSync(); };
  }, []);

  const handleSignOut = async () => {
    await storage.signOut();
  };

  const handleRetrySync = () => {
    storage.syncNow().catch(() => {});
  };

  if (!auth.signedIn) return null;

  const statusText: Record<SyncStatus, string> = {
    idle: 'Synced',
    syncing: 'Syncing…',
    pending: 'Changes pending',
    error: 'Backup not synced',
    offline: 'Offline — changes saved locally',
  };

  const statusColor: Record<SyncStatus, string> = {
    idle: 'text-success',
    syncing: 'text-primary',
    pending: 'text-warn',
    error: 'text-danger',
    offline: 'text-ink-faint',
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-line-soft bg-cream-deep text-caption">
      <div className="flex items-center gap-3">
        <span className="text-ink-soft">{auth.email}</span>
        <span className={statusColor[syncStatus]}>{statusText[syncStatus]}</span>
        {(syncStatus === 'error' || syncStatus === 'pending') && (
          <button
            onClick={handleRetrySync}
            className="text-primary hover:text-primary-hover transition-colors"
          >
            Retry
          </button>
        )}
      </div>
      <button
        onClick={handleSignOut}
        className="text-ink-faint hover:text-ink-soft transition-colors"
      >
        Sign out
      </button>
    </div>
  );
}
