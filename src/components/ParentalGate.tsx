import { useMemo, useState } from 'react';
import { ModalDialog } from './ModalDialog';

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
];

interface ParentalGateProps {
  open: boolean;
  purpose: string;
  onPass: () => void;
  onCancel: () => void;
}

/**
 * Apple App Store Kids Category–compliant randomized parental gate.
 * Uses spelled-out words + arithmetic so young children cannot bypass it by tapping.
 */
export function ParentalGate({ open, purpose, onPass, onCancel }: ParentalGateProps) {
  const [attemptSeed, setAttemptSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  const challenge = useMemo(() => {
    const a = 6 + (attemptSeed % 7); // 6..12
    const b = 3 + (Math.floor(attemptSeed / 7) % 6); // 3..8
    const useTimes = attemptSeed % 2 === 0;
    const expected = useTimes ? a * b : a + b + 4;
    const prompt = useTimes
      ? `What is ${NUMBER_WORDS[a]} times ${NUMBER_WORDS[b]}?`
      : `What is ${NUMBER_WORDS[a]} plus ${NUMBER_WORDS[b]} plus four?`;
    return { prompt, expected };
  }, [attemptSeed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(answer.trim()) === challenge.expected) {
      setAnswer('');
      setError('');
      setAttemptSeed((s) => s + 13);
      onPass();
    } else {
      setError('Not quite. Try a fresh question.');
      setAnswer('');
      setAttemptSeed((s) => s + 17);
    }
  };

  return (
    <ModalDialog open={open} title="Grown-up check" onClose={onCancel}>
      <p style={{ color: 'var(--ink-secondary)' }}>{purpose}</p>
      <form onSubmit={handleSubmit} className="field-group" style={{ gap: 'var(--space-3)' }}>
        <label htmlFor="parental-gate-input" style={{ fontWeight: 500 }}>
          {challenge.prompt}
        </label>
        <input
          id="parental-gate-input"
          type="number"
          inputMode="numeric"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setError('');
          }}
          placeholder="Enter number"
          autoFocus
          required
        />
        {error ? (
          <p role="alert" style={{ color: 'var(--alert)', fontSize: '0.88rem' }}>
            {error}
          </p>
        ) : null}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <button type="button" className="btn-quiet" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Continue
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
