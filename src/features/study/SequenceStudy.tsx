import { useState, useMemo } from 'react';
import type { SequenceCard, SequenceStep } from '../../types/schema';
import { rateCard, FsrsRating } from '../cards/fsrsScheduler';
import type { StorageProvider } from '../../storage/StorageProvider';

interface SequenceStudyProps {
  card: SequenceCard;
  storage: StorageProvider;
  onDone: () => void;
}

function scramble(steps: SequenceStep[]): SequenceStep[] {
  const arr = [...steps];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isCorrectOrder(attempt: SequenceStep[], correct: SequenceStep[]): boolean {
  return attempt.every((s, i) => s.label === correct[i].label);
}

function safeScramble(steps: SequenceStep[]): SequenceStep[] {
  let result = scramble(steps);
  let attempts = 0;
  while (isCorrectOrder(result, steps) && attempts < 20) {
    result = scramble(steps);
    attempts++;
  }
  return result;
}

export default function SequenceStudy({
  card,
  storage,
  onDone,
}: SequenceStudyProps) {
  const initialOrder = useMemo(() => safeScramble(card.steps), [card.id]);
  const [order, setOrder] = useState<SequenceStep[]>(initialOrder);
  const [submitted, setSubmitted] = useState(false);
  const [positionResults, setPositionResults] = useState<boolean[]>([]);

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    setOrder((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSubmit = async () => {
    const results = order.map((s, i) => s.label === card.steps[i].label);
    setPositionResults(results);
    setSubmitted(true);

    const allCorrect = results.every(Boolean);
    const rating = allCorrect ? FsrsRating.Good : FsrsRating.Again;
    await rateCard(card, rating, storage);
  };

  return (
    <div>
      <div className="bg-white border border-line-soft rounded-md shadow-md p-8 mb-6">
        <p className="text-base font-heading font-semibold text-ink mb-4">{card.title}</p>
        <p className="text-caption text-ink-faint mb-3">
          {submitted ? 'Results' : 'Arrange in correct order'}
        </p>

        <div className="space-y-2">
          {order.map((step, i) => {
            let style = 'flex items-center gap-3 px-4 py-3 text-sm rounded-sm border transition-colors ';
            if (!submitted) {
              style += 'border-line bg-white text-ink';
            } else if (positionResults[i]) {
              style += 'border-success bg-success-bg text-ink';
            } else {
              style += 'border-danger bg-danger-bg text-ink';
            }

            return (
              <div key={`${step.label}-${i}`} className={style}>
                <span className="text-caption text-ink-faint w-5 text-right shrink-0">
                  {i + 1}
                </span>
                <span className="flex-1">{step.label}</span>
                {submitted && (
                  <span className="text-caption text-ink-soft shrink-0">
                    {card.steps[i].range ?? ''}
                  </span>
                )}
                {!submitted && (
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      className="px-1.5 py-0.5 text-caption border border-line rounded-sm text-ink-soft disabled:opacity-30 hover:bg-cream-deep transition-colors"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === order.length - 1}
                      className="px-1.5 py-0.5 text-caption border border-line rounded-sm text-ink-soft disabled:opacity-30 hover:bg-cream-deep transition-colors"
                    >
                      &darr;
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {submitted && (
          <div className="mt-6 pt-6 border-t border-line-soft">
            <p className={`text-sm font-medium ${positionResults.every(Boolean) ? 'text-success' : 'text-danger'}`}>
              {positionResults.every(Boolean)
                ? 'All correct'
                : `${positionResults.filter(Boolean).length} of ${positionResults.length} correct`}
            </p>
          </div>
        )}
      </div>

      {!submitted ? (
        <button
          onClick={handleSubmit}
          className="w-full py-3 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active transition-colors"
        >
          Submit
        </button>
      ) : (
        <button
          onClick={onDone}
          className="w-full py-3 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover transition-colors"
        >
          Next
        </button>
      )}
    </div>
  );
}
