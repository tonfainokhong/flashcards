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
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Decks</h1>

      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={newDeckName}
          onChange={(e) => setNewDeckName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreate();
          }}
          placeholder="New deck name"
          className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleCreate}
          disabled={!newDeckName.trim()}
          className="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          New deck
        </button>
      </div>

      {decks.length === 0 ? (
        <p className="text-sm text-gray-500">No decks yet. Create one above.</p>
      ) : (
        <ul className="space-y-2">
          {decks.map((deck) => (
            <li
              key={deck.id}
              className="flex items-center justify-between p-3 border border-gray-200 rounded"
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
                    className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleRenameConfirm}
                    disabled={!editingName.trim()}
                    className="px-3 py-1 text-xs rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleRenameCancel}
                    className="px-3 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => onSelectDeck(deck.id)}
                    className="text-sm font-medium text-left hover:underline"
                  >
                    {deck.name}
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRenameStart(deck)}
                      className="px-3 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => setDeleteTarget(deck)}
                      className="px-3 py-1 text-xs rounded border border-red-300 text-red-600 hover:bg-red-50"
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
