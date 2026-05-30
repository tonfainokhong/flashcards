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

const RATING_BUTTONS: { label: string; rating: FsrsRating; colorClass: string }[] = [
  { label: 'Again', rating: FsrsRating.Again, colorClass: 'bg-rating-again hover:bg-rating-again/90' },
  { label: 'Hard', rating: FsrsRating.Hard, colorClass: 'bg-rating-hard hover:bg-rating-hard/90' },
  { label: 'Good', rating: FsrsRating.Good, colorClass: 'bg-rating-good hover:bg-rating-good/90' },
  { label: 'Easy', rating: FsrsRating.Easy, colorClass: 'bg-rating-easy hover:bg-rating-easy/90' },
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
      <div className="max-w-xl mx-auto px-6 py-8">
        <p className="text-sm text-ink-faint">Loading study session…</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-h1 font-heading font-semibold text-ink">{deck?.name ?? 'Study'}</h1>
        <button
          onClick={onExit}
          className="px-4 py-2 text-sm rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
        >
          Exit study
        </button>
      </div>

      {phase === 'empty' && <EmptyState nextDueAt={nextDueAt} onExit={onExit} />}
      {phase === 'done' && <DoneSummary reviewed={reviewed} onExit={onExit} />}

      {(phase === 'front' || phase === 'revealed') && current && (
        <>
          <p className="text-caption text-ink-faint mb-4">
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
    <div className="text-center py-16">
      <p className="text-h3 font-heading font-semibold text-ink mb-2">Nothing due right now</p>
      {timeUntil && (
        <p className="text-sm text-ink-soft">Next review in {timeUntil}</p>
      )}
      <button
        onClick={onExit}
        className="mt-8 px-6 py-2 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover transition-colors"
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
    <div className="text-center py-16">
      <p className="text-h3 font-heading font-semibold text-ink mb-2">Session complete</p>
      <p className="text-sm text-ink-soft">
        You reviewed {reviewed} card{reviewed !== 1 ? 's' : ''}.
      </p>
      <button
        onClick={onExit}
        className="mt-8 px-6 py-2 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover transition-colors"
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
      <div className="bg-white border border-line-soft rounded-md shadow-md p-8 mb-6">
        {isFactStat ? (
          <FactStatFront card={card} revealed={revealed} />
        ) : (
          <FlipFront card={card} revealed={revealed} />
        )}
      </div>

      {!revealed ? (
        <button
          onClick={onReveal}
          className="w-full py-3 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active transition-colors"
        >
          {isFactStat ? 'Reveal' : 'Show answer'}
        </button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATING_BUTTONS.map(({ label, rating, colorClass }) => (
            <button
              key={label}
              onClick={() => onRate(rating)}
              className={`py-3 text-sm rounded-sm text-white transition-colors ${colorClass}`}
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
      <p className="text-base text-ink leading-normal">{card.front}</p>
      {revealed && (
        <div className="mt-6 pt-6 border-t border-line-soft">
          <p className="text-base text-ink leading-normal">{card.back}</p>
        </div>
      )}
    </>
  );
}

function FactStatFront({ card, revealed }: { card: Card; revealed: boolean }) {
  if (card.type !== 'fact_stat') return null;
  return (
    <>
      <p className="text-base text-ink leading-normal">
        {card.front}:{' '}
        <span className={`font-mono ${revealed ? 'text-primary font-semibold' : 'bg-blush px-2 py-0.5 rounded-sm'}`}>
          {revealed ? card.value : '____'}
        </span>
      </p>
      {revealed && card.note && (
        <p className="mt-3 text-sm text-ink-soft">{card.note}</p>
      )}
    </>
  );
}
