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
      <div className="border border-gray-200 rounded p-6 mb-6">
        <p className="text-base mb-6">{card.front}</p>

        <div className="space-y-2">
          {(['A', 'B'] as const).map((option) => {
            const label = option === 'A' ? card.conceptA : card.conceptB;
            const isThisChosen = chosen === option;
            const isThisCorrect = option === card.correct;

            let style = 'w-full text-left px-4 py-3 text-sm rounded border ';
            if (chosen === null) {
              style += 'border-gray-300 hover:bg-gray-50 cursor-pointer';
            } else if (isThisCorrect) {
              style += 'border-green-500 bg-green-50';
            } else if (isThisChosen) {
              style += 'border-red-500 bg-red-50';
            } else {
              style += 'border-gray-200 opacity-60';
            }

            return (
              <button
                key={option}
                onClick={() => chosen === null && handleChoice(option)}
                disabled={chosen !== null}
                className={style}
              >
                <span className="font-medium mr-2">{option}.</span>
                {label}
              </button>
            );
          })}
        </div>

        {chosen !== null && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm font-medium mb-1">
              {isCorrect ? 'Correct' : 'Incorrect'}
            </p>
            <p className="text-sm">{card.explanation}</p>
          </div>
        )}
      </div>

      {chosen !== null && (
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
