import { useState, useEffect, useCallback } from 'react';
import type { Card, Deck } from '../../types/schema';
import storage from '../../storage';
import { rateCard, FsrsRating } from '../cards/fsrsScheduler';
import ConfusablePairStudy from './ConfusablePairStudy';
import SequenceStudy from './SequenceStudy';

interface StudySessionProps {
  deckId: string;
  onExit: () => void;
}

type SessionPhase = 'loading' | 'front' | 'revealed' | 'done' | 'empty';

const RATING_BUTTONS: { label: string; rating: FsrsRating }[] = [
  { label: 'Again', rating: FsrsRating.Again },
  { label: 'Hard', rating: FsrsRating.Hard },
  { label: 'Good', rating: FsrsRating.Good },
  { label: 'Easy', rating: FsrsRating.Easy },
];

function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m`;
  return 'less than a minute';
}

export default function StudySession({ deckId, onExit }: StudySessionProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [queue, setQueue] = useState<Card[]>([]);
  const [phase, setPhase] = useState<SessionPhase>('loading');
  const [reviewed, setReviewed] = useState(0);
  const [nextDueAt, setNextDueAt] = useState<string | null>(null);

  const loadDue = useCallback(async () => {
    const [d, due] = await Promise.all([
      storage.getDeck(deckId),
      storage.getDueCards(deckId),
    ]);
    if (d) setDeck(d);

    if (due.length === 0) {
      const allCards = await storage.getCardsByDeck(deckId);
      if (allCards.length > 0) {
        const sorted = allCards.sort(
          (a, b) => new Date(a.fsrs.due).getTime() - new Date(b.fsrs.due).getTime(),
        );
        setNextDueAt(sorted[0].fsrs.due);
      }
      setPhase('empty');
    } else {
      setQueue(due);
      setPhase('front');
    }
  }, [deckId]);

  useEffect(() => {
    loadDue();
  }, [loadDue]);

  const current = queue[0] ?? null;

  const handleReveal = () => {
    setPhase('revealed');
  };

  const handleCheckedDone = () => {
    setReviewed((n) => n + 1);
    const remaining = queue.slice(1);
    if (remaining.length === 0) {
      setPhase('done');
    } else {
      setQueue(remaining);
      setPhase('front');
    }
  };

  const handleRate = async (rating: FsrsRating) => {
    if (!current) return;
    await rateCard(current, rating, storage);
    setReviewed((n) => n + 1);

    const remaining = queue.slice(1);
    if (remaining.length === 0) {
      setPhase('done');
    } else {
      setQueue(remaining);
      setPhase('front');
    }
  };

  if (phase === 'loading') {
    return (
      <div className="max-w-xl mx-auto p-6">
        <p className="text-sm text-gray-500">Loading study session…</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{deck?.name ?? 'Study'}</h1>
        <button
          onClick={onExit}
          className="px-4 py-2 text-sm rounded border border-gray-300 hover:bg-gray-50"
        >
          Exit study
        </button>
      </div>

      {phase === 'empty' && <EmptyState nextDueAt={nextDueAt} onExit={onExit} />}
      {phase === 'done' && <DoneSummary reviewed={reviewed} onExit={onExit} />}

      {(phase === 'front' || phase === 'revealed') && current && (
        <>
          <p className="text-xs text-gray-400 mb-4">
            {queue.length} card{queue.length !== 1 ? 's' : ''} remaining
          </p>
          {current.type === 'confusable_pair' ? (
            <ConfusablePairStudy
              card={current}
              storage={storage}
              onDone={handleCheckedDone}
            />
          ) : current.type === 'sequence' ? (
            <SequenceStudy
              card={current}
              storage={storage}
              onDone={handleCheckedDone}
            />
          ) : (
            <CardStudyView
              card={current}
              revealed={phase === 'revealed'}
              onReveal={handleReveal}
              onRate={handleRate}
            />
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({
  nextDueAt,
  onExit,
}: {
  nextDueAt: string | null;
  onExit: () => void;
}) {
  const timeUntil = nextDueAt
    ? formatDuration(new Date(nextDueAt).getTime() - Date.now())
    : null;

  return (
    <div className="text-center py-12">
      <p className="text-lg font-medium mb-2">Nothing due right now</p>
      {timeUntil && (
        <p className="text-sm text-gray-500">Next review in {timeUntil}</p>
      )}
      <button
        onClick={onExit}
        className="mt-6 px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
      >
        Back to deck
      </button>
    </div>
  );
}

function DoneSummary({
  reviewed,
  onExit,
}: {
  reviewed: number;
  onExit: () => void;
}) {
  return (
    <div className="text-center py-12">
      <p className="text-lg font-medium mb-2">Session complete</p>
      <p className="text-sm text-gray-500">
        You reviewed {reviewed} card{reviewed !== 1 ? 's' : ''}.
      </p>
      <button
        onClick={onExit}
        className="mt-6 px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
      >
        Back to deck
      </button>
    </div>
  );
}

function CardStudyView({
  card,
  revealed,
  onReveal,
  onRate,
}: {
  card: Card;
  revealed: boolean;
  onReveal: () => void;
  onRate: (rating: FsrsRating) => void;
}) {
  const isFactStat = card.type === 'fact_stat';

  return (
    <div>
      <div className="border border-gray-200 rounded p-6 mb-6">
        {isFactStat ? (
          <FactStatFront card={card} revealed={revealed} />
        ) : (
          <FlipFront card={card} revealed={revealed} />
        )}
      </div>

      {!revealed ? (
        <button
          onClick={onReveal}
          className="w-full py-3 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          {isFactStat ? 'Reveal' : 'Show answer'}
        </button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATING_BUTTONS.map(({ label, rating }) => (
            <button
              key={label}
              onClick={() => onRate(rating)}
              className="py-3 text-sm rounded border border-gray-300 hover:bg-gray-50"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FlipFront({ card, revealed }: { card: Card; revealed: boolean }) {
  if (card.type === 'confusable_pair' || card.type === 'fact_stat' || card.type === 'sequence') return null;
  return (
    <>
      <p className="text-base">{card.front}</p>
      {revealed && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-base">{card.back}</p>
        </div>
      )}
    </>
  );
}

function FactStatFront({ card, revealed }: { card: Card; revealed: boolean }) {
  if (card.type !== 'fact_stat') return null;
  return (
    <>
      <p className="text-base">
        {card.front}: <span className="font-mono">{revealed ? card.value : '____'}</span>
      </p>
      {revealed && card.note && (
        <p className="mt-2 text-sm text-gray-500">{card.note}</p>
      )}
    </>
  );
}
