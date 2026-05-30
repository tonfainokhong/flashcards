import { openDB, type IDBPDatabase } from 'idb';
import type { Deck, Card, ReviewLog, SyncMeta, AppData } from '../../types/schema';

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

export class IdbStorageProvider {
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

  // --- Sync meta (M5) ---

  async getSyncMeta(): Promise<SyncMeta> {
    const db = await getDb();
    const meta = await db.get('meta', 'syncMeta') as SyncMeta | undefined;
    return meta ?? { ownerId: null, lastSyncedAt: null, pendingChanges: false };
  }

  async setSyncMeta(meta: SyncMeta): Promise<void> {
    const db = await getDb();
    await db.put('meta', meta, 'syncMeta');
  }

  // --- Export/Import (M5) ---

  async exportAll(): Promise<AppData> {
    const db = await getDb();
    const [decks, cards, reviewLogs] = await Promise.all([
      db.getAll('decks'),
      db.getAll('cards'),
      db.getAll('reviewLogs'),
    ]);
    return { decks, cards, reviewLogs, schemaVersion: SCHEMA_VERSION };
  }

  async importAll(data: AppData): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(['decks', 'cards', 'reviewLogs', 'meta'], 'readwrite');
    const deckStore = tx.objectStore('decks');
    const cardStore = tx.objectStore('cards');
    const logStore = tx.objectStore('reviewLogs');

    await deckStore.clear();
    await cardStore.clear();
    await logStore.clear();

    for (const deck of data.decks) await deckStore.put(deck);
    for (const card of data.cards) await cardStore.put(card);
    for (const log of data.reviewLogs) await logStore.put(log);

    await tx.objectStore('meta').put({ schemaVersion: SCHEMA_VERSION }, 'schemaVersion');
    await tx.done;
  }

  // --- Bulk read for sync ---

  async getAllCards(): Promise<Card[]> {
    const db = await getDb();
    return db.getAll('cards');
  }

  async getAllReviewLogs(): Promise<ReviewLog[]> {
    const db = await getDb();
    return db.getAll('reviewLogs');
  }

  // --- Bulk put for sync reconciliation ---

  async putDeck(deck: Deck): Promise<void> {
    const db = await getDb();
    await db.put('decks', deck);
  }

  async putCard(card: Card): Promise<void> {
    const db = await getDb();
    await db.put('cards', card);
  }

  async putReviewLog(log: ReviewLog): Promise<void> {
    const db = await getDb();
    await db.put('reviewLogs', log);
  }
}
