import { fsrs, Rating as FsrsRating } from 'ts-fsrs';
import type { Card, FsrsState, ReviewLog } from '../../types/schema';
import type { StorageProvider } from '../../storage/StorageProvider';

export { FsrsRating };

const scheduler = fsrs();

function toFsrsCard(state: FsrsState) {
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsed_days,
    scheduled_days: state.scheduled_days,
    reps: state.reps,
    lapses: state.lapses,
    state: state.state,
    last_review: state.last_review ? new Date(state.last_review) : undefined,
  };
}

function toFsrsState(card: ReturnType<typeof toFsrsCard>): FsrsState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

export async function rateCard(
  card: Card,
  rating: FsrsRating,
  storage: StorageProvider,
): Promise<Card> {
  const now = new Date();
  const fsrsCard = toFsrsCard(card.fsrs);
  const result = scheduler.repeat(fsrsCard, now);
  const scheduled = result[rating];

  const updatedFsrs = toFsrsState(scheduled.card);
  const updatedCard: Card = {
    ...card,
    fsrs: updatedFsrs,
    updatedAt: now.toISOString(),
  };

  const log: ReviewLog = {
    id: crypto.randomUUID(),
    cardId: card.id,
    rating,
    reviewedAt: now.toISOString(),
  };

  await storage.updateCard(updatedCard);
  await storage.createReviewLog(log);

  return updatedCard;
}
