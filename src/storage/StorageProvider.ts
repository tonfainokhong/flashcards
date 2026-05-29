import type { Deck, Card, ReviewLog, SyncMeta, AppData } from '../types/schema';

class NotImplemented extends Error {
  constructor(method: string) {
    super(`${method} is not implemented yet (scheduled for a later milestone).`);
    this.name = 'NotImplemented';
  }
}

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

  // --- Export/Import (M5) ---
  exportAll(): Promise<AppData>;
  importAll(data: AppData): Promise<void>;
}

export { NotImplemented };
