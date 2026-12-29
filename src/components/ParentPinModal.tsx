import { useEffect, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { verifyParentPin } from '../engine/storage';

interface ParentPinModalProps {
  open: boolean;
  childName: string;
  expectedHash: string | undefined;
  familySalt: string;
  onUnlock: () => void;
  onForgotPin: () => void;
  onCancel: () => void;
}

export function ParentPinModal({
  open,
  childName,
  expectedHash,
  familySalt,
  onUnlock,
  onForgotPin,
  onCancel,
}: ParentPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyParentPin(pin, expectedHash, familySalt)) {
      setPin('');
      setError('');
      onUnlock();
    } else {
      setError('Wrong PIN. Try again.');
      setPin('');
    }
  };

  return (
    <ModalDialog open={open} title="Parent PIN" onClose={onCancel}>
      <p style={{ color: 'var(--ink-secondary)' }}>
        Enter your 4-digit PIN to open Parent Mode for {childName}.
      </p>
      <form onSubmit={handleSubmit} className="field-group" style={{ gap: 'var(--space-3)' }}>
        <label htmlFor="parent-pin-unlock" style={{ fontWeight: 500 }}>
          4-digit PIN
        </label>
        <input
          id="parent-pin-unlock"
          type="password"
          autoComplete="current-password"
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
            setError('');
          }}
          placeholder="••••"
          data-autofocus=""
          required
        />
        {error && (
          <p role="alert" style={{ color: 'var(--alert)', fontSize: '0.88rem' }}>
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
          }}
        >
          <button type="button" className="btn-quiet" onClick={onForgotPin}>
            Use grown-up check
          </button>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button type="button" className="btn-quiet" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={pin.length !== 4}>
              Unlock
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
