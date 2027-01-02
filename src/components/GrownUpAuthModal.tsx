import { useId, useMemo, useRef, useState } from 'react';
import type { FamilySpace, ThemeId } from '../types/models';
import {
  formatFamilyPasscode,
  isLegacyChildNumberRange,
  isValidFamilyPasscodeFormat,
} from '../engine/familyPasscode';
import { claimCloudFamily, loginCloudFamily } from '../engine/cloudSync';
import { hashParentPin } from '../engine/storage';
import { ModalDialog } from './ModalDialog';
import { AvatarCharacter } from './AvatarArt';
import { UiIcon } from './Icons';
import { soundEngine } from '../engine/audio';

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

interface GrownUpAuthModalProps {
  open: boolean;
  initialMode: 'signin' | 'claim';
  family: FamilySpace;
  theme: ThemeId;
  onSignedIn: (family: FamilySpace, pin: string) => void;
  onClaimed: (
    family: FamilySpace,
    pin: string,
    nextAction: 'parent' | 'add_child' | 'done'
  ) => void;
  onOfflinePinFallback: (pin: string) => void;
  onUseLocalParentMode?: () => void;
  onClose: () => void;
}

/**
 * Unified Grown-up Sign-In (7-digit Family Passcode + 4-digit PIN) and
 * Claim / Register Family flow (adult math check + 4-digit PIN -> issues 7-digit Family Passcode).
 */
export function GrownUpAuthModal({
  open,
  initialMode,
  family,
  theme,
  onSignedIn,
  onClaimed,
  onOfflinePinFallback,
  onUseLocalParentMode,
  onClose,
}: GrownUpAuthModalProps) {
  const [titleOverride, setTitleOverride] = useState<string | null>(null);
  const defaultTitle =
    initialMode === 'signin'
      ? 'Grown-up sign in'
      : family.profiles.length > 0
        ? 'Claim family account'
        : 'Register family account';

  const handleClose = () => {
    setTitleOverride(null);
    onClose();
  };

  return (
    <ModalDialog open={open} title={titleOverride ?? defaultTitle} onClose={handleClose}>
      {open ? (
        <GrownUpAuthBody
          initialMode={initialMode}
          family={family}
          theme={theme}
          onTitleChange={setTitleOverride}
          onSignedIn={onSignedIn}
          onClaimed={onClaimed}
          onOfflinePinFallback={onOfflinePinFallback}
          onUseLocalParentMode={onUseLocalParentMode}
          onClose={handleClose}
        />
      ) : null}
    </ModalDialog>
  );
}

function GrownUpAuthBody({
  initialMode,
  family,
  theme,
  onTitleChange,
  onSignedIn,
  onClaimed,
  onOfflinePinFallback,
  onUseLocalParentMode,
  onClose,
}: Omit<GrownUpAuthModalProps, 'open'> & { onTitleChange: (title: string | null) => void }) {
  const [mode, setMode] = useState<'signin' | 'claim'>(initialMode);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [signinPin, setSigninPin] = useState('');
  const [showSigninPin, setShowSigninPin] = useState(false);

  const [attemptSeed, setAttemptSeed] = useState(() => Math.floor(Math.random() * 10000));
  const [mathAnswer, setMathAnswer] = useState('');
  const [familyLabel, setFamilyLabel] = useState(
    family.label && family.label !== 'Family Space' ? family.label : ''
  );
  const [claimPin, setClaimPin] = useState('');
  const [showClaimPin, setShowClaimPin] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [offlineFallbackPin, setOfflineFallbackPin] = useState<string | null>(null);
  const [claimedResult, setClaimedResult] = useState<{
    family: FamilySpace;
    familyPasscode: string;
    pin: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const passcodeRef = useRef<HTMLInputElement>(null);
  const signinPinRef = useRef<HTMLInputElement>(null);
  const mathRef = useRef<HTMLInputElement>(null);
  const claimPinRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const passcodeHintId = useId();

  const challenge = useMemo(() => {
    const aIdx = attemptSeed % TENS_VALUES.length;
    const bIdx = Math.floor(attemptSeed / TENS_VALUES.length) % SMALL_VALUES.length;
    return {
      prompt: `What is ${TENS_AND_TEENS[aIdx]} times ${SMALL_WORDS[bIdx]}?`,
      expected: TENS_VALUES[aIdx] * SMALL_VALUES[bIdx],
    };
  }, [attemptSeed]);

  const switchMode = (next: 'signin' | 'claim') => {
    soundEngine.playTap();
    setMode(next);
    setError('');
    setInvalidField(null);
    setOfflineFallbackPin(null);
    onTitleChange(
      next === 'signin'
        ? 'Grown-up sign in'
        : family.profiles.length > 0
          ? 'Claim family account'
          : 'Register family account'
    );
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    if (isLegacyChildNumberRange(passcodeInput)) {
      soundEngine.playNeutralTryAgain();
      setInvalidField('passcode');
      setError(
        "That looks like a child's picture number. Have them sign in with their 5 pictures, then tap Claim family account to get your 7-digit Family Passcode."
      );
      passcodeRef.current?.focus();
      return;
    }

    if (!isValidFamilyPasscodeFormat(passcodeInput)) {
      soundEngine.playNeutralTryAgain();
      setInvalidField('passcode');
      setError('Enter your 7-digit family passcode (example: 482-9104).');
      passcodeRef.current?.focus();
      return;
    }

    if (signinPin.length !== 4) {
      soundEngine.playNeutralTryAgain();
      setInvalidField('signinPin');
      setError('Enter your 4-digit Parent PIN.');
      signinPinRef.current?.focus();
      return;
    }

    setBusy(true);
    setError('');
    setInvalidField(null);
    const res = await loginCloudFamily(passcodeInput, signinPin);
    setBusy(false);

    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      setError(res.error);
      setInvalidField('signinPin');
      signinPinRef.current?.focus();
      return;
    }

    soundEngine.playSuccess();
    const pinHash = hashParentPin(signinPin, res.family.id);
    const withPin: FamilySpace = {
      ...res.family,
      profiles: res.family.profiles.map((p) => ({
        ...p,
        settings: { ...p.settings, parentPinHash: pinHash },
      })),
    };
    onSignedIn(withPin, signinPin);
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    const cleanMath = mathAnswer.replace(/\D/g, '');
    if (!cleanMath || Number(cleanMath) !== challenge.expected) {
      soundEngine.playNeutralTryAgain();
      setInvalidField('math');
      setError('Not quite on the math check. Try this fresh one.');
      setMathAnswer('');
      setAttemptSeed((s) => s + 17);
      mathRef.current?.focus();
      return;
    }

    if (claimPin.length !== 4) {
      soundEngine.playNeutralTryAgain();
      setInvalidField('claimPin');
      setError('Choose a 4-digit number PIN.');
      claimPinRef.current?.focus();
      return;
    }

    setBusy(true);
    setError('');
    setInvalidField(null);
    setOfflineFallbackPin(null);

    const localPinHash = hashParentPin(claimPin, family.id);
    const now = Date.now();
    const candidate: FamilySpace = {
      ...family,
      label: familyLabel.trim() || (family.label !== 'Family Space' ? family.label : 'My Family'),
      profiles: family.profiles.map((p) => ({
        ...p,
        settings: { ...p.settings, parentPinHash: localPinHash },
        updatedAt: now,
      })),
      updatedAt: now,
    };

    const res = await claimCloudFamily(candidate, claimPin, familyLabel.trim() || undefined);
    setBusy(false);

    if (!res.ok) {
      soundEngine.playNeutralTryAgain();
      if (res.offline) {
        setOfflineFallbackPin(claimPin);
        setError(
          'Offline — connect to the internet to get your 7-digit Family Passcode, or continue offline with your 4-digit PIN.'
        );
      } else {
        setError(res.error);
      }
      return;
    }

    soundEngine.playSuccess();
    const canonicalPinHash = hashParentPin(claimPin, res.family.id);
    const finalizedFamily: FamilySpace = {
      ...res.family,
      profiles: res.family.profiles.map((p) => ({
        ...p,
        settings: { ...p.settings, parentPinHash: canonicalPinHash },
      })),
    };

    onTitleChange('Family account ready');
    setClaimedResult({
      family: finalizedFamily,
      familyPasscode: res.familyPasscode,
      pin: claimPin,
    });
  };

  // =========================================================================
  // Step 2: Claim / Register Success — Present 7-Digit Family Passcode
  // =========================================================================
  if (claimedResult) {
    const hasKids = claimedResult.family.profiles.length > 0;
    return (
      <div className="field-group" style={{ gap: 'var(--space-4)' }}>
        <p style={{ color: 'var(--ink-secondary)' }}>
          Your family account is registered. Save this 7-digit passcode and your 4-digit PIN to
          sign in as a grown-up on any device.
        </p>

        <div className="family-passcode-hero">
          <div className="family-passcode-hero-header">
            <span className="family-passcode-hero-label">7-digit Family Passcode</span>
            <button
              type="button"
              className="btn-soft"
              style={{ minBlockSize: 36, paddingInline: 12, fontSize: '0.86rem' }}
              onClick={() => {
                void navigator.clipboard?.writeText(claimedResult.familyPasscode);
                soundEngine.playTap();
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
            >
              <UiIcon name={copied ? 'check' : 'copy'} size={15} />
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div className="family-passcode-hero-value tabular" data-testid="issued-family-passcode">
            {claimedResult.familyPasscode}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
          }}
        >
          {hasKids ? (
            <>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => onClaimed(claimedResult.family, claimedResult.pin, 'done')}
              >
                Done
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onClaimed(claimedResult.family, claimedResult.pin, 'parent')}
              >
                Open Parent Mode
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => onClaimed(claimedResult.family, claimedResult.pin, 'parent')}
              >
                Open Parent Mode
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onClaimed(claimedResult.family, claimedResult.pin, 'add_child')}
              >
                <UiIcon name="plus" size={18} />
                <span>Add your first kid</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="field-group" style={{ gap: 'var(--space-4)' }}>
      {/* Clear 2-tab mode switch */}
      <div className="segmented" role="group" aria-label="Grown-up account option" style={{ alignSelf: 'stretch' }}>
        <button
          type="button"
          style={{ flex: 1 }}
          aria-pressed={mode === 'signin'}
          disabled={busy}
          onClick={() => switchMode('signin')}
        >
          Sign in (7-digit code)
        </button>
        <button
          type="button"
          style={{ flex: 1 }}
          aria-pressed={mode === 'claim'}
          disabled={busy}
          onClick={() => switchMode('claim')}
        >
          {family.profiles.length > 0 ? 'Claim account' : 'Register family'}
        </button>
      </div>

      {mode === 'signin' ? (
        <form onSubmit={handleSignInSubmit} noValidate className="field-group" style={{ gap: 'var(--space-3)' }}>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Enter your 7-digit Family Passcode and 4-digit Parent PIN to open Parent Mode and sync
            your kids on this device.
          </p>

          <div className="field-group" style={{ gap: 6 }}>
            <label htmlFor="family-passcode-input" style={{ fontWeight: 600 }}>
              7-digit Family Passcode
            </label>
            <span id={passcodeHintId} className="field-hint">
              7 digits, e.g. 482-9104
            </span>
            <input
              ref={passcodeRef}
              id="family-passcode-input"
              name="username"
              type="text"
              inputMode="numeric"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              maxLength={8}
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(formatFamilyPasscode(e.target.value));
                if (error) {
                  setError('');
                  setInvalidField(null);
                }
              }}
              placeholder="482-9104"
              aria-invalid={invalidField === 'passcode' ? 'true' : 'false'}
              aria-describedby={invalidField === 'passcode' ? `${passcodeHintId} ${errorId}` : passcodeHintId}
              className="tabular"
              style={{ fontSize: '1.15rem', letterSpacing: '0.06em' }}
              data-autofocus=""
              autoFocus
              required
            />
          </div>

          <div className="field-group" style={{ gap: 6 }}>
            <div className="field-label-row">
              <label htmlFor="family-login-pin" style={{ fontWeight: 600 }}>
                4-digit Parent PIN
              </label>
              <button
                type="button"
                className="pin-toggle-btn"
                aria-pressed={showSigninPin}
                onClick={() => setShowSigninPin((s) => !s)}
              >
                {showSigninPin ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              ref={signinPinRef}
              id="family-login-pin"
              name="password"
              type={showSigninPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="current-password"
              pattern="[0-9]{4}"
              maxLength={4}
              enterKeyHint="done"
              value={signinPin}
              onChange={(e) => {
                setSigninPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (error) {
                  setError('');
                  setInvalidField(null);
                }
              }}
              placeholder="••••"
              aria-invalid={invalidField === 'signinPin' ? 'true' : 'false'}
              aria-describedby={invalidField === 'signinPin' ? errorId : undefined}
              required
            />
          </div>

          {error && (
            <p id={errorId} role="alert" style={{ color: 'var(--alert)', fontSize: '0.9rem' }}>
              {error}
            </p>
          )}

          {onUseLocalParentMode && family.claimedAt && (
            <button
              type="button"
              className="btn-quiet"
              style={{ alignSelf: 'flex-start', paddingInline: 4, fontSize: '0.88rem' }}
              onClick={onUseLocalParentMode}
            >
              Already signed in on this device? Unlock with math + PIN
            </button>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginTop: 4 }}>
            <button type="button" className="btn-quiet" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in to family'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleClaimSubmit} noValidate className="field-group" style={{ gap: 'var(--space-3)' }}>
          <p style={{ color: 'var(--ink-secondary)' }}>
            {family.profiles.length > 0
              ? 'Claim this family account to get a 7-digit Grown-up Passcode, view insights, and sync across devices.'
              : 'Register a family account to get your 7-digit Grown-up Passcode and add your kids.'}
          </p>

          {family.profiles.length > 0 && (
            <div className="claim-kids-strip" aria-label="Children on this device">
              <span className="claim-kids-label">Saving progress for:</span>
              <div className="claim-kids-chips">
                {family.profiles.map((p) => (
                  <span key={p.id} className="claim-kid-chip">
                    <AvatarCharacter
                      id={p.avatarId}
                      jacketId={p.jacketId}
                      theme={theme}
                      size={28}
                    />
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="field-group" style={{ gap: 6 }}>
            <label htmlFor="claim-math-input" style={{ fontWeight: 600 }}>
              {challenge.prompt}
            </label>
            <input
              ref={mathRef}
              id="claim-math-input"
              name="math-check"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="next"
              value={mathAnswer}
              onChange={(e) => {
                setMathAnswer(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (error) {
                  setError('');
                  setInvalidField(null);
                }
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
            <label htmlFor="claim-family-name" style={{ fontWeight: 600 }}>
              Family name <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>(optional)</span>
            </label>
            <input
              id="claim-family-name"
              name="organization"
              type="text"
              autoComplete="organization"
              maxLength={48}
              enterKeyHint="next"
              value={familyLabel}
              onChange={(e) => setFamilyLabel(e.target.value)}
              placeholder="e.g. Moriarty Family"
            />
          </div>

          <div className="field-group" style={{ gap: 6 }}>
            <div className="field-label-row">
              <label htmlFor="claim-pin-input" style={{ fontWeight: 600 }}>
                Choose 4-digit Parent PIN
              </label>
              <button
                type="button"
                className="pin-toggle-btn"
                aria-pressed={showClaimPin}
                onClick={() => setShowClaimPin((s) => !s)}
              >
                {showClaimPin ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              ref={claimPinRef}
              id="claim-pin-input"
              name="new-password"
              type={showClaimPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              pattern="[0-9]{4}"
              maxLength={4}
              enterKeyHint="done"
              value={claimPin}
              onChange={(e) => {
                setClaimPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                if (error) {
                  setError('');
                  setInvalidField(null);
                }
              }}
              placeholder="••••"
              aria-invalid={invalidField === 'claimPin' ? 'true' : 'false'}
              aria-describedby={invalidField === 'claimPin' ? errorId : undefined}
              required
            />
          </div>

          {error && (
            <p id={errorId} role="alert" style={{ color: 'var(--alert)', fontSize: '0.9rem' }}>
              {error}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 4 }}>
            <button type="button" className="btn-quiet" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            {offlineFallbackPin && (
              <button
                type="button"
                className="btn-soft"
                onClick={() => onOfflinePinFallback(offlineFallbackPin)}
              >
                Open offline with PIN
              </button>
            )}
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy
                ? 'Registering…'
                : family.profiles.length > 0
                  ? 'Claim & get 7-digit passcode'
                  : 'Register & get 7-digit passcode'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
