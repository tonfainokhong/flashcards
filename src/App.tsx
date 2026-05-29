import { useState } from 'react';
import DeckList from './features/decks/DeckList';
import CardList from './features/cards/CardList';
import StudySession from './features/study/StudySession';

type View =
  | { kind: 'decks' }
  | { kind: 'cards'; deckId: string }
  | { kind: 'study'; deckId: string };

export default function App() {
  const [view, setView] = useState<View>({ kind: 'decks' });

  return (
    <div className="min-h-screen bg-gray-50">
      {view.kind === 'decks' && (
        <DeckList onSelectDeck={(id) => setView({ kind: 'cards', deckId: id })} />
      )}
      {view.kind === 'cards' && (
        <CardList
          deckId={view.deckId}
          onBack={() => setView({ kind: 'decks' })}
          onStudy={() => setView({ kind: 'study', deckId: view.deckId })}
        />
      )}
      {view.kind === 'study' && (
        <StudySession
          deckId={view.deckId}
          onExit={() => setView({ kind: 'cards', deckId: view.deckId })}
        />
      )}
    </div>
  );
}
