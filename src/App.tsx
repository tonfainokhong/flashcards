import { useState, useEffect } from 'react';
import storage from './storage';
import type { AuthState } from './storage';
import DeckList from './features/decks/DeckList';
import CardList from './features/cards/CardList';
import StudySession from './features/study/StudySession';
import SignIn from './features/auth/SignIn';
import SyncStatusBar from './features/auth/SyncStatusBar';

type View =
  | { kind: 'decks' }
  | { kind: 'cards'; deckId: string }
  | { kind: 'study'; deckId: string };

export default function App() {
  const [view, setView] = useState<View>({ kind: 'decks' });
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [skippedSignIn, setSkippedSignIn] = useState(false);

  useEffect(() => {
    storage.getAuthState().then(setAuth);
    const unsub = storage.onAuthChange(setAuth);
    return unsub;
  }, []);

  if (auth === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  if (!auth.signedIn && !skippedSignIn) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SignIn onSkip={() => setSkippedSignIn(true)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SyncStatusBar />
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
