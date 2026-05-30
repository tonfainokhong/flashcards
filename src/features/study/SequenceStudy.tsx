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
      <div className="border border-gray-200 rounded p-6 mb-6">
        <p className="text-base font-medium mb-4">{card.title}</p>
        <p className="text-xs text-gray-400 mb-3">
          {submitted ? 'Results' : 'Arrange in correct order'}
        </p>

        <div className="space-y-2">
          {order.map((step, i) => {
            let style = 'flex items-center gap-2 px-4 py-3 text-sm rounded border ';
            if (!submitted) {
              style += 'border-gray-300';
            } else if (positionResults[i]) {
              style += 'border-green-500 bg-green-50';
            } else {
              style += 'border-red-500 bg-red-50';
            }

            return (
              <div key={`${step.label}-${i}`} className={style}>
                <span className="text-xs text-gray-400 w-5 text-right shrink-0">
                  {i + 1}
                </span>
                <span className="flex-1">{step.label}</span>
                {submitted && (
                  <span className="text-xs text-gray-500 shrink-0">
                    {card.steps[i].range ?? ''}
                  </span>
                )}
                {!submitted && (
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveStep(i, -1)}
                      disabled={i === 0}
                      className="px-1.5 py-0.5 text-xs border border-gray-300 rounded disabled:opacity-30"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === order.length - 1}
                      className="px-1.5 py-0.5 text-xs border border-gray-300 rounded disabled:opacity-30"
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
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm font-medium">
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
          className="w-full py-3 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Submit
        </button>
      ) : (
        <button
          onClick={onDone}
          className="w-full py-3 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Next
        </button>
      )}
    </div>
  );
}
