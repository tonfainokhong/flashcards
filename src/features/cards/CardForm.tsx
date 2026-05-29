import { useState } from 'react';
import type { Card, CardType } from '../../types/schema';
import { newFsrsState } from './fsrsDefaults';

interface CardFormProps {
  deckId: string;
  existingCard?: Card;
  onSave: (card: Card) => void;
  onCancel: () => void;
}

const TYPE_LABELS: Record<CardType, string> = {
  definition: 'Definition',
  scenario: 'Scenario',
  theory_map: 'Theory Map',
  confusable_pair: 'Confusable Pair',
};

export default function CardForm({ deckId, existingCard, onSave, onCancel }: CardFormProps) {
  const isEdit = !!existingCard;

  const [type, setType] = useState<CardType>(existingCard?.type ?? 'definition');
  const [front, setFront] = useState(existingCard?.front ?? '');
  const [back, setBack] = useState(
    existingCard && existingCard.type !== 'confusable_pair' ? existingCard.back : '',
  );
  const [conceptA, setConceptA] = useState(
    existingCard?.type === 'confusable_pair' ? existingCard.conceptA : '',
  );
  const [conceptB, setConceptB] = useState(
    existingCard?.type === 'confusable_pair' ? existingCard.conceptB : '',
  );
  const [correct, setCorrect] = useState<'A' | 'B' | ''>(
    existingCard?.type === 'confusable_pair' ? existingCard.correct : '',
  );
  const [explanation, setExplanation] = useState(
    existingCard?.type === 'confusable_pair' ? existingCard.explanation : '',
  );
  const [correctError, setCorrectError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const now = new Date().toISOString();
    const base = {
      id: existingCard?.id ?? crypto.randomUUID(),
      deckId,
      createdAt: existingCard?.createdAt ?? now,
      updatedAt: now,
      fsrs: existingCard?.fsrs ?? newFsrsState(),
    };

    if (type === 'confusable_pair') {
      if (correct !== 'A' && correct !== 'B') {
        setCorrectError('Select which option (A or B) is correct.');
        return;
      }
      setCorrectError('');
      onSave({
        ...base,
        type: 'confusable_pair',
        front,
        conceptA,
        conceptB,
        correct,
        explanation,
      });
    } else {
      onSave({
        ...base,
        type,
        front,
        back,
      } as Card);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Type</label>
        {isEdit ? (
          <span className="text-sm">{TYPE_LABELS[type]}</span>
        ) : (
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CardType)}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          >
            {(Object.keys(TYPE_LABELS) as CardType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          {type === 'definition' && 'Front (term / prompt)'}
          {type === 'scenario' && 'Front (vignette)'}
          {type === 'theory_map' && 'Front (theorist or school)'}
          {type === 'confusable_pair' && 'Front (prompt / scenario)'}
        </label>
        <textarea
          value={front}
          onChange={(e) => setFront(e.target.value)}
          required
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
        />
      </div>

      {type !== 'confusable_pair' && (
        <div>
          <label className="block text-sm font-medium mb-1">
            {type === 'definition' && 'Back (definition / answer)'}
            {type === 'scenario' && 'Back (concept + why)'}
            {type === 'theory_map' && 'Back (concepts / contributions)'}
          </label>
          <textarea
            value={back}
            onChange={(e) => setBack(e.target.value)}
            required
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
          />
        </div>
      )}

      {type === 'confusable_pair' && (
        <>
          <div>
            <label className="block text-sm font-medium mb-1">Concept A</label>
            <input
              type="text"
              value={conceptA}
              onChange={(e) => setConceptA(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Concept B</label>
            <input
              type="text"
              value={conceptB}
              onChange={(e) => setConceptB(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
            />
          </div>
          <fieldset>
            <legend className="text-sm font-medium mb-1">Correct answer</legend>
            <div className="flex gap-4">
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="radio"
                  name="correct"
                  value="A"
                  checked={correct === 'A'}
                  onChange={() => { setCorrect('A'); setCorrectError(''); }}
                />
                A
              </label>
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="radio"
                  name="correct"
                  value="B"
                  checked={correct === 'B'}
                  onChange={() => { setCorrect('B'); setCorrectError(''); }}
                />
                B
              </label>
            </div>
            {correctError && (
              <p className="text-sm text-red-600 mt-1">{correctError}</p>
            )}
          </fieldset>
          <div>
            <label className="block text-sm font-medium mb-1">Explanation</label>
            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              required
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
            />
          </div>
        </>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm rounded border border-gray-300 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          {isEdit ? 'Save changes' : 'Add card'}
        </button>
      </div>
    </form>
  );
}
