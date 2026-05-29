import { IdbStorageProvider } from './local/idb';
import type { StorageProvider } from './StorageProvider';

export type { StorageProvider };

const storage: StorageProvider = new IdbStorageProvider();
export default storage;
