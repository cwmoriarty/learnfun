import { useEffect, useId, useRef, useState } from 'react';
import type { FamilySpace } from '../types/models';
import { formatSyncCode, isValidSyncCodeFormat } from '../engine/merge';
import { joinCloudFamily } from '../engine/cloudSync';
import { soundEngine } from '../engine/audio';
import { ModalDialog } from './ModalDialog';
import { UiIcon } from './Icons';

function legacyCopyText(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

let lastCopyAnnouncement = '';

/**
 * Accessible copy control for the Family Sync Code following modern-web-guidance `copy-button`:
 * - Uses Invoker Commands (`command="--copy"` + `commandfor`) with a single fallback click listener.
 * - Live confirmation bubble stays outside `<button>` and toggles visibility with `opacity`.
 * - Falls back to `execCommand('copy')` inside non-HTTPS WKWebView custom schemes (`learnfun://app`).
 */
export function CopySyncCodeControl({ syncCode }: { syncCode: string }) {
  const codeId = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [tipText, setTipText] = useState('');

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;

    const runCopy = async () => {
      const target = document.getElementById(codeId);
      const text = target ? target.innerText.trim() : syncCode;
      if (!text) return;

      let ok = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        } else {
          ok = legacyCopyText(text);
        }
      } catch {
        ok = legacyCopyText(text);
      }

      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (ok) soundEngine.playTap();

      let msg = ok ? 'Copied' : 'Copy failed';
      if (msg === lastCopyAnnouncement) msg += '\u00A0';
      lastCopyAnnouncement = msg;

      setState(ok ? 'copied' : 'failed');
      setTipText('');
      window.requestAnimationFrame(() => setTipText(msg));

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setState('idle');
        setTipText('');
      }, 2200);
    };

    const supportsCommand = typeof window !== 'undefined' && 'CommandEvent' in window;

    if (supportsCommand) {
      const onCommand = (event: Event) => {
        const cmdEvent = event as Event & { command?: string; source?: Element | null };
        if (cmdEvent.command === '--copy' && cmdEvent.source === btn) {
          void runCopy();
        }
      };
      document.addEventListener('command', onCommand, true);
      return () => {
        document.removeEventListener('command', onCommand, true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      void runCopy();
    };
    btn.addEventListener('click', onClick);
    return () => {
      btn.removeEventListener('click', onClick);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [codeId, syncCode]);

  return (
    <div className="sync-code-wrap">
      <code id={codeId} className="mono sync-code-chip">
        {syncCode}
      </code>
      <span className="copy-wrap">
        <button
          ref={btnRef}
          type="button"
          className="btn-soft copy-code-btn"
          data-copied={state === 'copied' ? '' : undefined}
          data-failed={state === 'failed' ? '' : undefined}
          aria-label="Copy Family Sync Code"
          {...({ command: '--copy', commandfor: codeId } as Record<string, string>)}
        >
          <UiIcon name={state === 'copied' ? 'check' : 'copy'} size={16} />
          <span>Copy</span>
        </button>
        <span className="copy-tip" role="status" data-visible={tipText ? '' : undefined}>
          {tipText}
        </span>
      </span>
    </div>
  );
}

interface JoinFamilyModalProps {
  open: boolean;
  localFamily: FamilySpace;
  onJoined: (merged: FamilySpace) => void;
  onClose: () => void;
}

export function JoinFamilyModal({
  open,
  localFamily,
  onJoined,
  onClose,
}: JoinFamilyModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    if (busy) return;
    setRawInput('');
    setError('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isValidSyncCodeFormat(rawInput)) {
      soundEngine.playNeutralTryAgain();
      setError('Enter the 16-character Family Sync Code.');
      return;
    }

    setBusy(true);
    setError('');
    const res = await joinCloudFamily(rawInput, localFamily);
    setBusy(false);

    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      setError(res.error);
      return;
    }

    soundEngine.playSuccess();
    setRawInput('');
    setError('');
    onJoined(res.family);
  };

  return (
    <ModalDialog open={open} title="Link synced family" onClose={handleClose}>
      <p style={{ color: 'var(--ink-secondary)' }}>
        Enter the Family Sync Code from Parent Mode on your other device.
      </p>
      <form className="field-group" style={{ gap: 'var(--space-3)' }} onSubmit={handleSubmit}>
        <label htmlFor="family-sync-code-input" style={{ fontWeight: 500 }}>
          Sync code
        </label>
        <input
          id="family-sync-code-input"
          type="text"
          className="mono"
          autoComplete="off"
          spellCheck={false}
          maxLength={19}
          value={rawInput}
          onChange={(e) => {
            setRawInput(formatSyncCode(e.target.value));
            if (error) setError('');
          }}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          data-autofocus=""
          required
        />
        {error ? (
          <p role="status" style={{ color: 'var(--warn)', fontSize: '0.88rem' }}>
            {error}
          </p>
        ) : null}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
          <button type="button" className="btn-quiet" disabled={busy} onClick={handleClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={busy || !isValidSyncCodeFormat(rawInput)}
          >
            {busy ? 'Linking…' : 'Link device'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
