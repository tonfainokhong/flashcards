import { useState } from 'react';
import DeckList from './features/decks/DeckList';
import CardList from './features/cards/CardList';

export default function App() {
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {selectedDeckId ? (
        <CardList deckId={selectedDeckId} onBack={() => setSelectedDeckId(null)} />
      ) : (
        <DeckList onSelectDeck={setSelectedDeckId} />
      )}
    </div>
  );
}
