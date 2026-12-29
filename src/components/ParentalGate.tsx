import { useEffect, useMemo, useState } from 'react';
import { ModalDialog } from './ModalDialog';

const TENS_AND_TEENS = [
  'thirteen',
  'fourteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty-three',
  'twenty-four',
];
const TENS_VALUES = [13, 14, 16, 17, 18, 19, 23, 24];

const SMALL_WORDS = ['four', 'six', 'seven', 'eight', 'nine'];
const SMALL_VALUES = [4, 6, 7, 8, 9];

interface ParentalGateProps {
  open: boolean;
  purpose: string;
  onPass: () => void;
  onCancel: () => void;
}

/**
 * Apple App Store Kids Category–compliant randomized parental gate.
 * Uses spelled-out multi-digit arithmetic suited to adult entry even with bright 7–10yo players.
 */
export function ParentalGate({ open, purpose, onPass, onCancel }: ParentalGateProps) {
  const [attemptSeed, setAttemptSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setAnswer('');
      setError('');
      setAttemptSeed((s) => s + 19);
    }
  }, [open]);

  const challenge = useMemo(() => {
    const aIdx = attemptSeed % TENS_VALUES.length;
    const bIdx = Math.floor(attemptSeed / TENS_VALUES.length) % SMALL_VALUES.length;
    const a = TENS_VALUES[aIdx];
    const b = SMALL_VALUES[bIdx];
    const expected = a * b;
    const prompt = `What is ${TENS_AND_TEENS[aIdx]} times ${SMALL_WORDS[bIdx]}?`;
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
          data-autofocus=""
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
