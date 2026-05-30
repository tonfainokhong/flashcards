import { useState } from 'react';
import type { ConfusablePairCard } from '../../types/schema';
import { rateCard, FsrsRating } from '../cards/fsrsScheduler';
import type { StorageProvider } from '../../storage/StorageProvider';

interface ConfusablePairStudyProps {
  card: ConfusablePairCard;
  storage: StorageProvider;
  onDone: () => void;
}

export default function ConfusablePairStudy({
  card,
  storage,
  onDone,
}: ConfusablePairStudyProps) {
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);

  const handleChoice = async (choice: 'A' | 'B') => {
    setChosen(choice);
    const rating = choice === card.correct ? FsrsRating.Good : FsrsRating.Again;
    await rateCard(card, rating, storage);
  };

  const isCorrect = chosen === card.correct;

  return (
    <div>
      <div className="bg-white border border-line-soft rounded-md shadow-md p-8 mb-6">
        <p className="text-base text-ink mb-6">{card.front}</p>

        <div className="space-y-2">
          {(['A', 'B'] as const).map((option) => {
            const label = option === 'A' ? card.conceptA : card.conceptB;
            const isThisChosen = chosen === option;
            const isThisCorrect = option === card.correct;

            let style = 'w-full text-left px-4 py-3 text-sm rounded-sm border transition-colors ';
            if (chosen === null) {
              style += 'border-line bg-white text-ink hover:bg-blush cursor-pointer';
            } else if (isThisCorrect) {
              style += 'border-success bg-success-bg text-ink';
            } else if (isThisChosen) {
              style += 'border-danger bg-danger-bg text-ink';
            } else {
              style += 'border-line-soft text-ink-faint opacity-60';
            }

            return (
              <button
                key={option}
                onClick={() => chosen === null && handleChoice(option)}
                disabled={chosen !== null}
                className={style}
              >
                <span className="font-medium text-accent mr-2">{option}.</span>
                {label}
              </button>
            );
          })}
        </div>

        {chosen !== null && (
          <div className="mt-6 pt-6 border-t border-line-soft">
            <p className={`text-sm font-medium mb-1 ${isCorrect ? 'text-success' : 'text-danger'}`}>
              {isCorrect ? 'Correct' : 'Incorrect'}
            </p>
            <p className="text-sm text-ink-soft">{card.explanation}</p>
          </div>
        )}
      </div>

      {chosen !== null && (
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
