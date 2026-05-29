import { openDB, type IDBPDatabase } from 'idb';
import type { Deck, Card, ReviewLog, SyncMeta, AppData } from '../../types/schema';
import { NotImplemented, type StorageProvider } from '../StorageProvider';

const DB_NAME = 'cachito-flashcards';
const DB_VERSION = 1;
const SCHEMA_VERSION = 2;

interface CachitoDB {
  decks: { key: string; value: Deck };
  cards: { key: string; value: Card; indexes: { byDeck: string } };
  reviewLogs: { key: string; value: ReviewLog; indexes: { byCard: string } };
  meta: { key: string; value: SyncMeta | { schemaVersion: number } };
}

async function getDb(): Promise<IDBPDatabase<CachitoDB>> {
  const db = await openDB<CachitoDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('decks', { keyPath: 'id' });

      const cardStore = db.createObjectStore('cards', { keyPath: 'id' });
      cardStore.createIndex('byDeck', 'deckId');

      const logStore = db.createObjectStore('reviewLogs', { keyPath: 'id' });
      logStore.createIndex('byCard', 'cardId');

      const metaStore = db.createObjectStore('meta');
      metaStore.put({ schemaVersion: SCHEMA_VERSION }, 'schemaVersion');
      metaStore.put(
        { ownerId: null, lastSyncedAt: null, pendingChanges: false } satisfies SyncMeta,
        'syncMeta',
      );
    },
  });

  const stored = await db.get('meta', 'schemaVersion') as { schemaVersion: number } | undefined;
  if (stored && stored.schemaVersion < SCHEMA_VERSION) {
    await db.put('meta', { schemaVersion: SCHEMA_VERSION }, 'schemaVersion');
  }

  return db;
}

export class IdbStorageProvider implements StorageProvider {
  // --- Deck CRUD (M1) ---

  async getDecks(): Promise<Deck[]> {
    const db = await getDb();
    return db.getAll('decks');
  }

  async getDeck(id: string): Promise<Deck | undefined> {
    const db = await getDb();
    return db.get('decks', id);
  }

  async createDeck(deck: Deck): Promise<void> {
    const db = await getDb();
    await db.add('decks', deck);
  }

  async updateDeck(deck: Deck): Promise<void> {
    const db = await getDb();
    await db.put('decks', deck);
  }

  async deleteDeck(id: string): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(['decks', 'cards'], 'readwrite');
    const cardIndex = tx.objectStore('cards').index('byDeck');
    let cursor = await cardIndex.openCursor(id);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
    await tx.objectStore('decks').delete(id);
    await tx.done;
  }

  // --- Card CRUD (M2, but deleteCardsByDeck wired in M1 for cascade) ---

  async getCardsByDeck(deckId: string): Promise<Card[]> {
    const db = await getDb();
    return db.getAllFromIndex('cards', 'byDeck', deckId);
  }

  async getCard(id: string): Promise<Card | undefined> {
    const db = await getDb();
    return db.get('cards', id);
  }

  async createCard(card: Card): Promise<void> {
    const db = await getDb();
    await db.add('cards', card);
  }

  async updateCard(card: Card): Promise<void> {
    const db = await getDb();
    await db.put('cards', card);
  }

  async deleteCard(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('cards', id);
  }

  async deleteCardsByDeck(deckId: string): Promise<void> {
    const db = await getDb();
    const tx = db.transaction('cards', 'readwrite');
    const index = tx.store.index('byDeck');
    let cursor = await index.openCursor(deckId);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
    await tx.done;
  }

  // --- Review logs (M3) ---

  async createReviewLog(log: ReviewLog): Promise<void> {
    const db = await getDb();
    await db.add('reviewLogs', log);
  }

  async getReviewLogsByCard(cardId: string): Promise<ReviewLog[]> {
    const db = await getDb();
    return db.getAllFromIndex('reviewLogs', 'byCard', cardId);
  }

  // --- Due cards (M3) ---

  async getDueCards(deckId: string): Promise<Card[]> {
    const db = await getDb();
    const cards = await db.getAllFromIndex('cards', 'byDeck', deckId);
    const now = new Date();
    return cards
      .filter((c) => new Date(c.fsrs.due) <= now)
      .sort((a, b) => new Date(a.fsrs.due).getTime() - new Date(b.fsrs.due).getTime());
  }

  // --- Sync meta (later milestone) ---

  async getSyncMeta(): Promise<SyncMeta> {
    throw new NotImplemented('getSyncMeta');
  }

  async setSyncMeta(_meta: SyncMeta): Promise<void> {
    throw new NotImplemented('setSyncMeta');
  }

  // --- Export/Import (later milestone) ---

  async exportAll(): Promise<AppData> {
    throw new NotImplemented('exportAll');
  }

  async importAll(_data: AppData): Promise<void> {
    throw new NotImplemented('importAll');
  }
}
