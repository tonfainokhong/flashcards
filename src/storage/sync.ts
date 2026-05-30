import type { Deck, Card, ReviewLog, SyncMeta, AppData } from '../types/schema';
import type { StorageProvider, AuthState, SyncStatus } from './StorageProvider';
import { IdbStorageProvider } from './local/idb';
import {
  isCloudConfigured,
  signInWithGoogle as cloudGoogleSignIn,
  signInWithMagicLink as cloudMagicLink,
  signOut as cloudSignOut,
  getSession,
  onAuthStateChange,
  pushDecks,
  pushCards,
  pushReviewLogs,
  pullDecks,
  pullCards,
  pullReviewLogs,
  deleteCloudDeck,
  deleteCloudCard,
} from './cloud/supabase';

type Listener<T> = (value: T) => void;

export class SyncStorageProvider implements StorageProvider {
  private local = new IdbStorageProvider();
  private syncStatus: SyncStatus = 'idle';
  private authState: AuthState = { signedIn: false };
  private authListeners = new Set<Listener<AuthState>>();
  private syncListeners = new Set<Listener<SyncStatus>>();
  private syncInProgress = false;
  private pendingDeletedDecks: string[] = [];
  private pendingDeletedCards: string[] = [];

  constructor() {
    if (isCloudConfigured()) {
      this.initAuth();
      window.addEventListener('online', () => this.onConnectivityChange());
    }
  }

  private initAuth() {
    onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        this.authState = {
          signedIn: true,
          userId: session.user.id,
          email: session.user.email ?? null,
        };
        await this.local.setSyncMeta({
          ...(await this.local.getSyncMeta()),
          ownerId: session.user.id,
        });
        this.notifyAuth();
        this.backgroundSync();
      } else {
        this.authState = { signedIn: false };
        this.notifyAuth();
        this.setSyncStatus('idle');
      }
    });

    getSession().then(async (session) => {
      if (session?.user) {
        this.authState = {
          signedIn: true,
          userId: session.user.id,
          email: session.user.email ?? null,
        };
        await this.local.setSyncMeta({
          ...(await this.local.getSyncMeta()),
          ownerId: session.user.id,
        });
        this.notifyAuth();
        this.backgroundSync();
      }
    });
  }

  private notifyAuth() {
    for (const cb of this.authListeners) cb(this.authState);
  }

  private setSyncStatus(status: SyncStatus) {
    this.syncStatus = status;
    for (const cb of this.syncListeners) cb(status);
  }

  private async onConnectivityChange() {
    if (navigator.onLine && this.authState.signedIn) {
      const meta = await this.local.getSyncMeta();
      if (meta.pendingChanges) {
        this.backgroundSync();
      }
    }
  }

  private async markPending() {
    const meta = await this.local.getSyncMeta();
    if (!meta.pendingChanges) {
      await this.local.setSyncMeta({ ...meta, pendingChanges: true });
    }
    if (this.syncStatus !== 'syncing') {
      this.setSyncStatus('pending');
    }
  }

  private backgroundSync() {
    if (this.syncInProgress) return;
    this.syncNow().catch(() => {});
  }

  // --- StorageProvider: Deck CRUD ---

  async getDecks(): Promise<Deck[]> {
    return this.local.getDecks();
  }

  async getDeck(id: string): Promise<Deck | undefined> {
    return this.local.getDeck(id);
  }

  async createDeck(deck: Deck): Promise<void> {
    await this.local.createDeck(deck);
    await this.markPending();
    this.backgroundSync();
  }

  async updateDeck(deck: Deck): Promise<void> {
    await this.local.updateDeck(deck);
    await this.markPending();
    this.backgroundSync();
  }

  async deleteDeck(id: string): Promise<void> {
    await this.local.deleteDeck(id);
    this.pendingDeletedDecks.push(id);
    await this.markPending();
    this.backgroundSync();
  }

  // --- StorageProvider: Card CRUD ---

  async getCardsByDeck(deckId: string): Promise<Card[]> {
    return this.local.getCardsByDeck(deckId);
  }

  async getCard(id: string): Promise<Card | undefined> {
    return this.local.getCard(id);
  }

  async createCard(card: Card): Promise<void> {
    await this.local.createCard(card);
    await this.markPending();
    this.backgroundSync();
  }

  async updateCard(card: Card): Promise<void> {
    await this.local.updateCard(card);
    await this.markPending();
    this.backgroundSync();
  }

  async deleteCard(id: string): Promise<void> {
    await this.local.deleteCard(id);
    this.pendingDeletedCards.push(id);
    await this.markPending();
    this.backgroundSync();
  }

  async deleteCardsByDeck(deckId: string): Promise<void> {
    await this.local.deleteCardsByDeck(deckId);
    await this.markPending();
    this.backgroundSync();
  }

  // --- StorageProvider: Review logs ---

  async createReviewLog(log: ReviewLog): Promise<void> {
    await this.local.createReviewLog(log);
    await this.markPending();
    this.backgroundSync();
  }

  async getReviewLogsByCard(cardId: string): Promise<ReviewLog[]> {
    return this.local.getReviewLogsByCard(cardId);
  }

  // --- StorageProvider: Due cards ---

  async getDueCards(deckId: string): Promise<Card[]> {
    return this.local.getDueCards(deckId);
  }

  // --- StorageProvider: Sync meta ---

  async getSyncMeta(): Promise<SyncMeta> {
    return this.local.getSyncMeta();
  }

  async setSyncMeta(meta: SyncMeta): Promise<void> {
    return this.local.setSyncMeta(meta);
  }

  // --- StorageProvider: Export/Import ---

  async exportAll(): Promise<AppData> {
    return this.local.exportAll();
  }

  async importAll(data: AppData): Promise<void> {
    await this.local.importAll(data);
    await this.markPending();
    this.backgroundSync();
  }

  // --- StorageProvider: Auth ---

  async signInWithGoogle(): Promise<void> {
    await cloudGoogleSignIn();
  }

  async signInWithMagicLink(email: string): Promise<void> {
    await cloudMagicLink(email);
  }

  async signOut(): Promise<void> {
    await cloudSignOut();
    this.authState = { signedIn: false };
    const meta = await this.local.getSyncMeta();
    await this.local.setSyncMeta({ ...meta, ownerId: null });
    this.notifyAuth();
    this.setSyncStatus('idle');
  }

  async getAuthState(): Promise<AuthState> {
    if (!isCloudConfigured()) return { signedIn: false };
    const session = await getSession();
    if (session?.user) {
      this.authState = {
        signedIn: true,
        userId: session.user.id,
        email: session.user.email ?? null,
      };
    }
    return this.authState;
  }

  onAuthChange(cb: (state: AuthState) => void): () => void {
    this.authListeners.add(cb);
    return () => { this.authListeners.delete(cb); };
  }

  // --- StorageProvider: Sync ---

  getSyncStatus(): SyncStatus {
    return this.syncStatus;
  }

  onSyncStatusChange(cb: (status: SyncStatus) => void): () => void {
    this.syncListeners.add(cb);
    return () => { this.syncListeners.delete(cb); };
  }

  async syncNow(): Promise<void> {
    if (!this.authState.signedIn) return;
    if (!navigator.onLine) {
      this.setSyncStatus('offline');
      return;
    }
    if (this.syncInProgress) return;

    const ownerId = this.authState.userId;
    this.syncInProgress = true;
    this.setSyncStatus('syncing');

    try {
      // 1. Process pending deletes
      const deletedDecks = [...this.pendingDeletedDecks];
      const deletedCards = [...this.pendingDeletedCards];
      this.pendingDeletedDecks = [];
      this.pendingDeletedCards = [];

      for (const deckId of deletedDecks) {
        await deleteCloudDeck(ownerId, deckId);
      }
      for (const cardId of deletedCards) {
        await deleteCloudCard(ownerId, cardId);
      }

      // 2. Pull cloud data
      const [cloudDecks, cloudCards, cloudLogs] = await Promise.all([
        pullDecks(ownerId),
        pullCards(ownerId),
        pullReviewLogs(ownerId),
      ]);

      // 3. Read local data
      const [localDecks, localCards, localLogs] = await Promise.all([
        this.local.getDecks(),
        this.local.getAllCards(),
        this.local.getAllReviewLogs(),
      ]);

      // 4. LWW merge for decks
      const mergedDecks = lwwMerge(localDecks, cloudDecks, (d) => d.id, (d) => d.updatedAt);
      // 5. LWW merge for cards
      const mergedCards = lwwMerge(localCards, cloudCards, (c) => c.id, (c) => c.updatedAt);
      // 6. Review logs: union by id (append-only)
      const mergedLogs = unionById(localLogs, cloudLogs, (l) => l.id);

      // 7. Write merged data back to local
      for (const deck of mergedDecks) await this.local.putDeck(deck);
      for (const card of mergedCards) await this.local.putCard(card);
      for (const log of mergedLogs) await this.local.putReviewLog(log);

      // 8. Push all local data to cloud
      await pushDecks(ownerId, mergedDecks);
      await pushCards(ownerId, mergedCards);

      // Push logs in batches to avoid payload limits
      const LOG_BATCH = 500;
      for (let i = 0; i < mergedLogs.length; i += LOG_BATCH) {
        await pushReviewLogs(ownerId, mergedLogs.slice(i, i + LOG_BATCH));
      }

      // 9. Update sync meta
      const meta = await this.local.getSyncMeta();
      await this.local.setSyncMeta({
        ...meta,
        ownerId,
        lastSyncedAt: new Date().toISOString(),
        pendingChanges: false,
      });

      this.setSyncStatus('idle');
    } catch (e) {
      console.error('Sync failed:', e);
      this.setSyncStatus('error');
    } finally {
      this.syncInProgress = false;
    }
  }
}

function lwwMerge<T>(
  local: T[],
  cloud: T[],
  getId: (item: T) => string,
  getUpdatedAt: (item: T) => string,
): T[] {
  const map = new Map<string, T>();
  for (const item of cloud) {
    map.set(getId(item), item);
  }
  for (const item of local) {
    const id = getId(item);
    const existing = map.get(id);
    if (!existing || getUpdatedAt(item) >= getUpdatedAt(existing)) {
      map.set(id, item);
    }
  }
  return Array.from(map.values());
}

function unionById<T>(local: T[], cloud: T[], getId: (item: T) => string): T[] {
  const map = new Map<string, T>();
  for (const item of cloud) map.set(getId(item), item);
  for (const item of local) map.set(getId(item), item);
  return Array.from(map.values());
}
