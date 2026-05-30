import type { Deck, Card, ReviewLog, SyncMeta, AppData } from '../types/schema';

export type AuthState = {
  signedIn: false;
} | {
  signedIn: true;
  userId: string;
  email: string | null;
};

export type SyncStatus = 'idle' | 'syncing' | 'pending' | 'error' | 'offline';

export interface StorageProvider {
  // --- Deck CRUD (M1) ---
  getDecks(): Promise<Deck[]>;
  getDeck(id: string): Promise<Deck | undefined>;
  createDeck(deck: Deck): Promise<void>;
  updateDeck(deck: Deck): Promise<void>;
  deleteDeck(id: string): Promise<void>;

  // --- Card CRUD (M2) ---
  getCardsByDeck(deckId: string): Promise<Card[]>;
  getCard(id: string): Promise<Card | undefined>;
  createCard(card: Card): Promise<void>;
  updateCard(card: Card): Promise<void>;
  deleteCard(id: string): Promise<void>;
  deleteCardsByDeck(deckId: string): Promise<void>;

  // --- Review logs (M3) ---
  createReviewLog(log: ReviewLog): Promise<void>;
  getReviewLogsByCard(cardId: string): Promise<ReviewLog[]>;

  // --- Due cards for study (M3) ---
  getDueCards(deckId: string): Promise<Card[]>;

  // --- Sync meta (M5) ---
  getSyncMeta(): Promise<SyncMeta>;
  setSyncMeta(meta: SyncMeta): Promise<void>;

  // --- Export/Import ---
  exportAll(): Promise<AppData>;
  importAll(data: AppData): Promise<void>;

  // --- Auth (M5) ---
  signInWithGoogle(): Promise<void>;
  signInWithMagicLink(email: string): Promise<void>;
  signOut(): Promise<void>;
  getAuthState(): Promise<AuthState>;
  onAuthChange(cb: (state: AuthState) => void): () => void;

  // --- Sync (M5) ---
  syncNow(): Promise<void>;
  getSyncStatus(): SyncStatus;
  onSyncStatusChange(cb: (status: SyncStatus) => void): () => void;
}
