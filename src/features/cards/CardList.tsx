import { useState, useEffect, useCallback } from 'react';
import type { Card, Deck } from '../../types/schema';
import storage from '../../storage';
import ConfirmDialog from '../../components/ConfirmDialog';
import CardForm from './CardForm';

interface CardListProps {
  deckId: string;
  onBack: () => void;
  onStudy: () => void;
}

const TYPE_LABELS: Record<Card['type'], string> = {
  definition: 'Definition',
  scenario: 'Scenario',
  theory_map: 'Theory Map',
  confusable_pair: 'Confusable Pair',
  fact_stat: 'Fact / Stat',
  sequence: 'Sequence',
};

function cardPreview(card: Card): string {
  const text = card.type === 'sequence' ? card.title : card.front;
  return text.length > 80 ? text.slice(0, 80) + '…' : text;
}

export default function CardList({ deckId, onBack, onStudy }: CardListProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Card | null>(null);

  const load = useCallback(async () => {
    const [d, c] = await Promise.all([
      storage.getDeck(deckId),
      storage.getCardsByDeck(deckId),
    ]);
    if (d) setDeck(d);
    c.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    setCards(c);
  }, [deckId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (card: Card) => {
    if (editingCard) {
      await storage.updateCard(card);
    } else {
      await storage.createCard(card);
    }
    setShowForm(false);
    setEditingCard(undefined);
    await load();
  };

  const handleEdit = (card: Card) => {
    setEditingCard(card);
    setShowForm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    await storage.deleteCard(deleteTarget.id);
    setDeleteTarget(null);
    await load();
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCard(undefined);
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <button
        onClick={onBack}
        className="text-sm text-blue-600 hover:underline mb-4 inline-block"
      >
        &larr; Back to decks
      </button>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{deck?.name ?? 'Loading…'}</h1>
        {!showForm && (
          <div className="flex gap-2">
            <button
              onClick={onStudy}
              className="px-4 py-2 text-sm rounded border border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              Study
            </button>
            <button
              onClick={() => { setEditingCard(undefined); setShowForm(true); }}
              className="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
            >
              Add card
            </button>
          </div>
        )}
      </div>

      {showForm && (
        <div className="mb-6 p-4 border border-gray-200 rounded">
          <h2 className="text-lg font-semibold mb-4">
            {editingCard ? 'Edit card' : 'New card'}
          </h2>
          <CardForm
            deckId={deckId}
            existingCard={editingCard}
            onSave={handleSave}
            onCancel={handleCancel}
          />
        </div>
      )}

      {cards.length === 0 && !showForm ? (
        <p className="text-sm text-gray-500">No cards yet. Add one above.</p>
      ) : (
        <ul className="space-y-2">
          {cards.map((card) => (
            <li
              key={card.id}
              className="flex items-center justify-between p-3 border border-gray-200 rounded"
            >
              <div className="min-w-0 flex-1 mr-3">
                <span className="text-xs text-gray-400 uppercase tracking-wide">
                  {TYPE_LABELS[card.type]}
                </span>
                <p className="text-sm truncate">{cardPreview(card)}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleEdit(card)}
                  className="px-3 py-1 text-xs rounded border border-gray-300 hover:bg-gray-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(card)}
                  className="px-3 py-1 text-xs rounded border border-red-300 text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete card"
        message="Are you sure you want to delete this card? This cannot be undone."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
