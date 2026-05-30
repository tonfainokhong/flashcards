import { SyncStorageProvider } from './sync';
import type { StorageProvider } from './StorageProvider';

export type { StorageProvider };
export type { AuthState, SyncStatus } from './StorageProvider';

const storage: StorageProvider = new SyncStorageProvider();
export default storage;
