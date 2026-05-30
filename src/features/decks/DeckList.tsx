import { useState, useEffect, useCallback } from 'react';
import type { Deck } from '../../types/schema';
import storage from '../../storage';
import ConfirmDialog from '../../components/ConfirmDialog';

interface DeckListProps {
  onSelectDeck: (deckId: string) => void;
}

export default function DeckList({ onSelectDeck }: DeckListProps) {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [newDeckName, setNewDeckName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Deck | null>(null);

  const loadDecks = useCallback(async () => {
    const all = await storage.getDecks();
    all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    setDecks(all);
  }, []);

  useEffect(() => {
    loadDecks();
  }, [loadDecks]);

  const handleCreate = async () => {
    const name = newDeckName.trim();
    if (!name) return;
    const now = new Date().toISOString();
    const deck: Deck = {
      id: crypto.randomUUID(),
      name,
      createdAt: now,
      updatedAt: now,
    };
    await storage.createDeck(deck);
    setNewDeckName('');
    await loadDecks();
  };

  const handleRenameStart = (deck: Deck) => {
    setEditingId(deck.id);
    setEditingName(deck.name);
  };

  const handleRenameConfirm = async () => {
    if (!editingId) return;
    const name = editingName.trim();
    if (!name) return;
    const existing = await storage.getDeck(editingId);
    if (!existing) return;
    await storage.updateDeck({
      ...existing,
      name,
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
    setEditingName('');
    await loadDecks();
  };

  const handleRenameCancel = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await storage.deleteDeck(deleteTarget.id);
    setDeleteTarget(null);
    await loadDecks();
  };

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <h1 className="text-h1 font-heading font-semibold text-ink mb-8">Decks</h1>

      <div className="flex gap-2 mb-8">
        <input
          type="text"
          value={newDeckName}
          onChange={(e) => setNewDeckName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreate();
          }}
          placeholder="New deck name"
          className="flex-1 px-4 py-2 border border-line rounded-sm text-sm bg-white text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          onClick={handleCreate}
          disabled={!newDeckName.trim()}
          className="px-4 py-2 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          New deck
        </button>
      </div>

      {decks.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-ink-faint">No decks yet. Create one above.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {decks.map((deck) => (
            <li
              key={deck.id}
              className="flex items-center justify-between p-4 bg-oat border border-line-soft rounded-md shadow-sm hover:shadow-md transition-shadow"
            >
              {editingId === deck.id ? (
                <div className="flex gap-2 flex-1">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRenameConfirm();
                      if (e.key === 'Escape') handleRenameCancel();
                    }}
                    autoFocus
                    className="flex-1 px-3 py-1 border border-line rounded-sm text-sm bg-white text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    onClick={handleRenameConfirm}
                    disabled={!editingName.trim()}
                    className="px-3 py-1 text-xs rounded-sm bg-success text-white hover:bg-success/90 disabled:opacity-50 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleRenameCancel}
                    className="px-3 py-1 text-xs rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => onSelectDeck(deck.id)}
                    className="text-sm font-medium text-ink text-left hover:text-primary transition-colors"
                  >
                    {deck.name}
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRenameStart(deck)}
                      className="px-3 py-1 text-xs rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => setDeleteTarget(deck)}
                      className="px-3 py-1 text-xs rounded-sm border border-danger/40 text-danger hover:bg-danger-bg transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete deck"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All cards in this deck will also be deleted. This cannot be undone.`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
