import { useId, useMemo, useRef, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { verifyParentPin } from '../engine/storage';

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

interface ParentPinModalProps {
  open: boolean;
  expectedHash: string | undefined;
  familySalt: string;
  onUnlock: () => void;
  onSaveNewPin: (newPin: string) => void;
  onCancel: () => void;
}

/**
 * Combined randomized math problem + 4-digit Parent PIN gate shown every time
 * Parent Mode is opened on a claimed/signed-in device.
 * - Solves a fresh math problem + enters the 4-digit Parent PIN.
 * - Includes an inline "Reset PIN" path guarded by a fresh math check.
 */
export function ParentPinModal({
  open,
  expectedHash,
  familySalt,
  onUnlock,
  onSaveNewPin,
  onCancel,
}: ParentPinModalProps) {
  return (
    <ModalDialog open={open} title="Parent Mode" onClose={onCancel}>
      {open ? (
        <ParentPinForm
          expectedHash={expectedHash}
          familySalt={familySalt}
          onUnlock={onUnlock}
          onSaveNewPin={onSaveNewPin}
          onCancel={onCancel}
        />
      ) : null}
    </ModalDialog>
  );
}

function ParentPinForm({
  expectedHash,
  familySalt,
  onUnlock,
  onSaveNewPin,
  onCancel,
}: Omit<ParentPinModalProps, 'open'>) {
  const [attemptSeed, setAttemptSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [mathAnswer, setMathAnswer] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'math' | 'pin' | null>(null);

  const mathRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  const isCreatingPin = !expectedHash || resetMode;

  const challenge = useMemo(() => {
    const aIdx = attemptSeed % TENS_VALUES.length;
    const bIdx = Math.floor(attemptSeed / TENS_VALUES.length) % SMALL_VALUES.length;
    const a = TENS_VALUES[aIdx];
    const b = SMALL_VALUES[bIdx];
    return {
      prompt: `What is ${TENS_AND_TEENS[aIdx]} times ${SMALL_WORDS[bIdx]}?`,
      expected: a * b,
    };
  }, [attemptSeed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMath = mathAnswer.replace(/\D/g, '');
    if (!cleanMath || Number(cleanMath) !== challenge.expected) {
      setError('Not quite on the math problem. Try this fresh one.');
      setInvalidField('math');
      setMathAnswer('');
      setAttemptSeed((s) => s + 17);
      mathRef.current?.focus();
      return;
    }

    if (pin.length !== 4) {
      setError('Enter a 4-digit number PIN.');
      setInvalidField('pin');
      pinRef.current?.focus();
      return;
    }

    if (isCreatingPin) {
      onSaveNewPin(pin);
      return;
    }

    if (verifyParentPin(pin, expectedHash, familySalt)) {
      onUnlock();
    } else {
      setError('Wrong 4-digit PIN. Try again.');
      setInvalidField('pin');
      setPin('');
      setMathAnswer('');
      setAttemptSeed((s) => s + 23);
      mathRef.current?.focus();
    }
  };

  return (
    <>
      <p style={{ color: 'var(--ink-secondary)' }}>
        {resetMode
          ? 'Solve the math problem to set a new 4-digit PIN.'
          : isCreatingPin
            ? 'Solve the math problem and choose a 4-digit PIN.'
            : 'Solve the math problem and enter your 4-digit PIN.'}
      </p>

      <form onSubmit={handleSubmit} noValidate className="field-group" style={{ gap: 'var(--space-3)' }}>
        <div className="field-group" style={{ gap: 6 }}>
          <label htmlFor="parent-gate-math" style={{ fontWeight: 600 }}>
            {challenge.prompt}
          </label>
          <input
            ref={mathRef}
            id="parent-gate-math"
            name="math-check"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint="next"
            value={mathAnswer}
            onChange={(e) => {
              setMathAnswer(e.target.value.replace(/\D/g, '').slice(0, 4));
              setError('');
              setInvalidField(null);
            }}
            placeholder="Math answer"
            aria-invalid={invalidField === 'math' ? 'true' : 'false'}
            aria-describedby={invalidField === 'math' ? errorId : undefined}
            data-autofocus=""
            autoFocus
            required
          />
        </div>

        <div className="field-group" style={{ gap: 6 }}>
          <div className="field-label-row">
            <label htmlFor="parent-pin-unlock" style={{ fontWeight: 600 }}>
              {isCreatingPin ? 'Choose 4-digit PIN' : '4-digit PIN'}
            </label>
            <button
              type="button"
              className="pin-toggle-btn"
              aria-pressed={showPin}
              onClick={() => setShowPin((s) => !s)}
            >
              {showPin ? 'Hide' : 'Show'}
            </button>
          </div>
          <input
            ref={pinRef}
            id="parent-pin-unlock"
            name="parent-pin"
            type={showPin ? 'text' : 'password'}
            autoComplete={isCreatingPin ? 'new-password' : 'current-password'}
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            enterKeyHint="done"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              setError('');
              setInvalidField(null);
            }}
            placeholder="••••"
            aria-invalid={invalidField === 'pin' ? 'true' : 'false'}
            aria-describedby={invalidField === 'pin' ? errorId : undefined}
            required
          />
        </div>

        {error && (
          <p id={errorId} role="alert" style={{ color: 'var(--alert)', fontSize: '0.88rem' }}>
            {error}
          </p>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            marginTop: 4,
          }}
        >
          {expectedHash && !resetMode ? (
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                setResetMode(true);
                setPin('');
                setMathAnswer('');
                setError('');
                setInvalidField(null);
                setAttemptSeed((s) => s + 29);
              }}
            >
              Reset PIN
            </button>
          ) : resetMode ? (
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                setResetMode(false);
                setPin('');
                setError('');
                setInvalidField(null);
              }}
            >
              Back to PIN
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button type="button" className="btn-quiet" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {isCreatingPin ? 'Save PIN & Open' : 'Open Parent Mode'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
