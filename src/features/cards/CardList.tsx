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
    <div className="max-w-xl mx-auto px-6 py-8">
      <button
        onClick={onBack}
        className="text-sm text-primary hover:text-primary-hover transition-colors mb-4 inline-block"
      >
        &larr; Back to decks
      </button>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-h1 font-heading font-semibold text-ink">{deck?.name ?? 'Loading…'}</h1>
        {!showForm && (
          <div className="flex gap-2">
            <button
              onClick={onStudy}
              className="px-4 py-2 text-sm rounded-sm border border-primary text-primary hover:bg-blush transition-colors"
            >
              Study
            </button>
            <button
              onClick={() => { setEditingCard(undefined); setShowForm(true); }}
              className="px-4 py-2 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active transition-colors"
            >
              Add card
            </button>
          </div>
        )}
      </div>

      {showForm && (
        <div className="mb-6 p-6 bg-white border border-line-soft rounded-md shadow-sm">
          <h2 className="text-h3 font-heading font-semibold text-ink mb-4">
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
        <div className="text-center py-12">
          <p className="text-sm text-ink-faint">No cards yet. Add one above.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {cards.map((card) => (
            <li
              key={card.id}
              className="flex items-center justify-between p-4 bg-white border border-line-soft rounded-md shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="min-w-0 flex-1 mr-3">
                <span className="inline-block text-caption text-accent font-medium uppercase tracking-wide mb-0.5">
                  {TYPE_LABELS[card.type]}
                </span>
                <p className="text-sm text-ink truncate">{cardPreview(card)}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleEdit(card)}
                  className="px-3 py-1 text-xs rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(card)}
                  className="px-3 py-1 text-xs rounded-sm border border-danger/40 text-danger hover:bg-danger-bg transition-colors"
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
