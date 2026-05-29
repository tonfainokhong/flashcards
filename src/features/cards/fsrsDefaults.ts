import { createEmptyCard } from 'ts-fsrs';
import type { FsrsState } from '../../types/schema';

export function newFsrsState(): FsrsState {
  const card = createEmptyCard();
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: null,
  };
}
