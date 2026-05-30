import { useState } from 'react';
import type { Card, CardType, SequenceStep } from '../../types/schema';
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
  fact_stat: 'Fact / Stat',
  sequence: 'Sequence',
};

const inputClass =
  'w-full px-4 py-2 border border-line rounded-sm text-sm bg-white text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary';
const labelClass = 'block text-sm font-medium text-ink mb-1';

export default function CardForm({ deckId, existingCard, onSave, onCancel }: CardFormProps) {
  const isEdit = !!existingCard;

  const [type, setType] = useState<CardType>(existingCard?.type ?? 'definition');
  const [front, setFront] = useState(
    existingCard && existingCard.type !== 'sequence' ? existingCard.front : '',
  );
  const [back, setBack] = useState(
    existingCard && existingCard.type !== 'confusable_pair' && existingCard.type !== 'fact_stat' && existingCard.type !== 'sequence'
      ? existingCard.back
      : '',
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

  const [value, setValue] = useState(
    existingCard?.type === 'fact_stat' ? existingCard.value : '',
  );
  const [note, setNote] = useState(
    existingCard?.type === 'fact_stat' ? (existingCard.note ?? '') : '',
  );
  const [inSet, setInSet] = useState(
    existingCard?.type === 'fact_stat' ? (existingCard.inSet ?? false) : false,
  );
  const [setLabel, setSetLabel] = useState(
    existingCard?.type === 'fact_stat' ? (existingCard.setLabel ?? '') : '',
  );
  const [siblingValuesStr, setSiblingValuesStr] = useState(
    existingCard?.type === 'fact_stat' && existingCard.siblingValues
      ? existingCard.siblingValues.join(', ')
      : '',
  );
  const [sumWarning, setSumWarning] = useState('');

  const [title, setTitle] = useState(
    existingCard?.type === 'sequence' ? existingCard.title : '',
  );
  const [steps, setSteps] = useState<SequenceStep[]>(
    existingCard?.type === 'sequence' ? existingCard.steps : [{ label: '' }, { label: '' }],
  );
  const [stepsError, setStepsError] = useState('');

  const updateStep = (index: number, field: 'label' | 'range', val: string) => {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: val || undefined } : s)));
  };

  const addStep = () => {
    setSteps((prev) => [...prev, { label: '' }]);
  };

  const removeStep = (index: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const parseSiblingValues = (str: string): number[] => {
    if (!str.trim()) return [];
    return str
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '')
      .map(Number)
      .filter((n) => !isNaN(n));
  };

  const checkSum = (cardValue: string, siblings: number[]): string => {
    const numericValue = parseFloat(cardValue);
    if (isNaN(numericValue)) return '';
    const total = numericValue + siblings.reduce((a, b) => a + b, 0);
    if (Math.abs(total - 100) > 1) {
      return `Sum is ${total.toFixed(1)}%, not ~100%. You can still save.`;
    }
    return '';
  };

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
    } else if (type === 'fact_stat') {
      const siblings = parseSiblingValues(siblingValuesStr);
      if (inSet) {
        const warning = checkSum(value, siblings);
        setSumWarning(warning);
      }
      onSave({
        ...base,
        type: 'fact_stat',
        front,
        value,
        ...(note ? { note } : {}),
        ...(inSet ? { inSet: true, setLabel, siblingValues: siblings } : {}),
      });
    } else if (type === 'sequence') {
      const validSteps = steps.filter((s) => s.label.trim() !== '');
      if (validSteps.length < 2) {
        setStepsError('A sequence needs at least 2 steps.');
        return;
      }
      setStepsError('');
      onSave({
        ...base,
        type: 'sequence',
        title,
        steps: validSteps.map((s) => (s.range ? { label: s.label, range: s.range } : { label: s.label })),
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

  const frontLabel = (() => {
    switch (type) {
      case 'definition': return 'Front (term / prompt)';
      case 'scenario': return 'Front (vignette)';
      case 'theory_map': return 'Front (theorist or school)';
      case 'confusable_pair': return 'Front (prompt / scenario)';
      case 'fact_stat': return 'Front (label / context)';
      default: return 'Front';
    }
  })();

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className={labelClass}>Type</label>
        {isEdit ? (
          <span className="inline-block text-sm text-accent font-medium bg-blush px-2 py-0.5 rounded-sm">
            {TYPE_LABELS[type]}
          </span>
        ) : (
          <select
            value={type}
            onChange={(e) => setType(e.target.value as CardType)}
            className={inputClass}
          >
            {(Object.keys(TYPE_LABELS) as CardType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        )}
      </div>

      {type !== 'sequence' && (
        <div>
          <label className={labelClass}>{frontLabel}</label>
          <textarea
            value={front}
            onChange={(e) => setFront(e.target.value)}
            required
            rows={3}
            className={inputClass}
          />
        </div>
      )}

      {(type === 'definition' || type === 'scenario' || type === 'theory_map') && (
        <div>
          <label className={labelClass}>
            {type === 'definition' && 'Back (definition / answer)'}
            {type === 'scenario' && 'Back (concept + why)'}
            {type === 'theory_map' && 'Back (concepts / contributions)'}
          </label>
          <textarea
            value={back}
            onChange={(e) => setBack(e.target.value)}
            required
            rows={3}
            className={inputClass}
          />
        </div>
      )}

      {type === 'confusable_pair' && (
        <>
          <div>
            <label className={labelClass}>Concept A</label>
            <input
              type="text"
              value={conceptA}
              onChange={(e) => setConceptA(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Concept B</label>
            <input
              type="text"
              value={conceptB}
              onChange={(e) => setConceptB(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <fieldset>
            <legend className="text-sm font-medium text-ink mb-1">Correct answer</legend>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                <input
                  type="radio"
                  name="correct"
                  value="A"
                  checked={correct === 'A'}
                  onChange={() => { setCorrect('A'); setCorrectError(''); }}
                  className="accent-primary"
                />
                A
              </label>
              <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                <input
                  type="radio"
                  name="correct"
                  value="B"
                  checked={correct === 'B'}
                  onChange={() => { setCorrect('B'); setCorrectError(''); }}
                  className="accent-primary"
                />
                B
              </label>
            </div>
            {correctError && (
              <p className="text-sm text-danger mt-1">{correctError}</p>
            )}
          </fieldset>
          <div>
            <label className={labelClass}>Explanation</label>
            <textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              required
              rows={3}
              className={inputClass}
            />
          </div>
        </>
      )}

      {type === 'fact_stat' && (
        <>
          <div>
            <label className={labelClass}>Value (the answer tested)</label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
              placeholder='e.g. "60%" or "0-6 weeks"'
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="One line of context shown on reveal"
              className={inputClass}
            />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={inSet}
                onChange={(e) => {
                  setInSet(e.target.checked);
                  if (!e.target.checked) setSumWarning('');
                }}
                className="accent-primary"
              />
              Part of a set (enable sum-check)
            </label>
          </div>
          {inSet && (
            <>
              <div>
                <label className={labelClass}>Set label</label>
                <input
                  type="text"
                  value={setLabel}
                  onChange={(e) => setSetLabel(e.target.value)}
                  placeholder='e.g. "Attachment classifications"'
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  Sibling values (other members' %, comma-separated)
                </label>
                <input
                  type="text"
                  value={siblingValuesStr}
                  onChange={(e) => setSiblingValuesStr(e.target.value)}
                  placeholder="e.g. 20, 15, 5"
                  className={inputClass}
                />
              </div>
            </>
          )}
          {sumWarning && (
            <p className="text-sm text-warn bg-warn-bg px-3 py-2 rounded-sm">{sumWarning}</p>
          )}
        </>
      )}

      {type === 'sequence' && (
        <>
          <div>
            <label className={labelClass}>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder={'e.g. "Bowlby\'s phases of attachment"'}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Steps (in correct order)</label>
            <div className="space-y-2">
              {steps.map((step, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-caption text-ink-faint pt-2.5 w-5 text-right shrink-0">{i + 1}</span>
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      value={step.label}
                      onChange={(e) => updateStep(i, 'label', e.target.value)}
                      placeholder="Step label"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={step.range ?? ''}
                      onChange={(e) => updateStep(i, 'range', e.target.value)}
                      placeholder="Range (optional, e.g. 0-6 weeks)"
                      className="w-full px-3 py-1.5 border border-line-soft rounded-sm text-caption text-ink-soft bg-white placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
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
                      disabled={i === steps.length - 1}
                      className="px-1.5 py-0.5 text-caption border border-line rounded-sm text-ink-soft disabled:opacity-30 hover:bg-cream-deep transition-colors"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(i)}
                      className="px-1.5 py-0.5 text-caption border border-danger/40 text-danger rounded-sm hover:bg-danger-bg transition-colors"
                    >
                      &times;
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addStep}
              className="mt-2 px-3 py-1 text-xs rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
            >
              + Add step
            </button>
            {stepsError && (
              <p className="text-sm text-danger mt-1">{stepsError}</p>
            )}
          </div>
        </>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm rounded-sm border border-line text-ink-soft hover:bg-cream-deep transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm rounded-sm bg-primary text-white hover:bg-primary-hover active:bg-primary-active transition-colors"
        >
          {isEdit ? 'Save changes' : 'Add card'}
        </button>
      </div>
    </form>
  );
}
