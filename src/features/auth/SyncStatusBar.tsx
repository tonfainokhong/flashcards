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
    idle: 'text-green-600',
    syncing: 'text-blue-600',
    pending: 'text-amber-600',
    error: 'text-red-600',
    offline: 'text-gray-500',
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 text-xs">
      <div className="flex items-center gap-3">
        <span className="text-gray-500">{auth.email}</span>
        <span className={statusColor[syncStatus]}>{statusText[syncStatus]}</span>
        {(syncStatus === 'error' || syncStatus === 'pending') && (
          <button
            onClick={handleRetrySync}
            className="text-blue-600 hover:underline"
          >
            Retry
          </button>
        )}
      </div>
      <button
        onClick={handleSignOut}
        className="text-gray-400 hover:text-gray-600"
      >
        Sign out
      </button>
    </div>
  );
}
