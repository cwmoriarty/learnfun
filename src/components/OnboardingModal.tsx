import { useMemo, useState } from 'react';
import type { ChildProfile, ThemeId } from '../types/models';
import {
  AVATAR_OPTIONS,
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  generateRandomSequence,
  getBlockedFinalChoices,
  validateNewSequence,
} from '../engine/pictureAuth';
import { ModalDialog } from './ModalDialog';
import { PictureArt } from './Icons';
import { AvatarCharacter } from './AvatarArt';
import { KawaiiGuideBubble, type KawaiiMood, type KawaiiTone } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

interface OnboardingModalProps {
  open: boolean;
  theme: ThemeId;
  existingProfiles: ChildProfile[];
  familySalt: string;
  onCreate: (data: {
    name: string;
    avatarId: string;
    age: number;
    pictureSequence: string[];
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onClose: () => void;
}

export function OnboardingModal({
  open,
  theme,
  existingProfiles,
  familySalt,
  onCreate,
  onClose,
}: OnboardingModalProps) {
  const [step, setStep] = useState<'details' | 'password'>('details');
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<string>('raccoon');
  const [age, setAge] = useState<number>(6);
  const [sequence, setSequence] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const [saving, setSaving] = useState(false);

  const blockedFinal = useMemo(
    () => getBlockedFinalChoices(sequence, existingProfiles, familySalt),
    [sequence, existingProfiles, familySalt]
  );

  const resetAll = () => {
    setStep('details');
    setName('');
    setAvatarId('raccoon');
    setAge(6);
    setSequence([]);
    setHint('');
    setSaving(false);
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handlePickPicture = (picId: string) => {
    if (sequence.length >= PASSWORD_LENGTH) return;
    if (sequence.length === PASSWORD_LENGTH - 1 && blockedFinal.has(picId)) {
      soundEngine.playNeutralTryAgain();
      setHint('Pick a different ending picture so backwards opens Parent Mode without matching.');
      return;
    }
    soundEngine.playStep(sequence.length);
    const next = [...sequence, picId];
    setSequence(next);
    setHint('');
  };

  const handleConfirm = async () => {
    if (saving) return;
    const check = validateNewSequence(sequence, existingProfiles, familySalt);
    if (!check.valid) {
      soundEngine.playNeutralTryAgain();
      if (check.reason === 'palindrome') {
        setHint('Cannot read the same forwards and backwards. Change one picture.');
      } else if (check.reason === 'collision') {
        setHint('Another profile already uses that sequence or its reverse. Pick a different one.');
      }
      return;
    }
    setSaving(true);
    setHint('');
    const result = await onCreate({
      name: name.trim(),
      avatarId,
      age,
      pictureSequence: sequence,
    });
    setSaving(false);
    if (!result.ok) {
      soundEngine.playNeutralTryAgain();
      setHint(result.error);
      return;
    }
    soundEngine.playSuccess();
    resetAll();
  };

  const validation = validateNewSequence(sequence, existingProfiles, familySalt);
  const isKawaii = theme === 'kawaii70s';
  const remainingPics = PASSWORD_LENGTH - sequence.length;
  const passwordMood: KawaiiMood = hint
    ? 'calm'
    : sequence.length === PASSWORD_LENGTH && validation.valid
      ? 'happy'
      : sequence.length > 0
        ? 'curious'
        : 'guide';
  const passwordTone: KawaiiTone = hint
    ? 'warn'
    : sequence.length === PASSWORD_LENGTH && validation.valid
      ? 'good'
      : 'neutral';
  const passwordMessage = hint
    ? hint
    : sequence.length === PASSWORD_LENGTH && validation.valid
      ? `All set! Tap them backwards for Parent Mode.`
      : sequence.length > 0
        ? `Pick ${remainingPics} more ${remainingPics === 1 ? 'picture' : 'pictures'}!`
        : 'Pick 4 pictures! Backwards opens Parent Mode.';

  return (
    <ModalDialog
      open={open}
      title={step === 'details' ? 'New player' : `${name.trim() || 'Pick'} pictures`}
      onClose={handleClose}
      footer={
        step === 'details' ? (
          <>
            <button type="button" className="btn-quiet" onClick={handleClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={name.trim().length === 0}
              onClick={() => {
                soundEngine.playTap();
                setStep('password');
              }}
            >
              Choose picture key
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn-quiet"
              disabled={saving}
              onClick={() => {
                setSequence([]);
                setHint('');
                setStep('details');
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!validation.valid || saving}
              onClick={() => void handleConfirm()}
            >
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </>
        )
      }
    >
      {step === 'details' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {isKawaii && (
            <KawaiiGuideBubble
              theme={theme}
              character="tama"
              mood={name.trim() ? 'happy' : 'guide'}
              align="start"
              compact
              message={
                name.trim()
                  ? `Hi ${name.trim()}! Pick your age and favorite character.`
                  : 'What is your name? Pick an age and a character too!'
              }
            />
          )}
          <div className="field-group">
            <label htmlFor="child-name-input" style={{ fontWeight: 500 }}>
              Name or nickname
            </label>
            <input
              id="child-name-input"
              type="text"
              maxLength={32}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Milo"
              data-autofocus=""
              autoFocus
            />
          </div>

          <div className="field-group">
            <span style={{ fontWeight: 500 }}>Age</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }} role="group" aria-label="Age">
              {[4, 5, 6, 7, 8, 9, 10].map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={age === a}
                  className={age === a ? 'btn-primary' : ''}
                  style={{ minInlineSize: 56, minBlockSize: 52, fontSize: '1.08rem', fontWeight: 500 }}
                  onClick={() => {
                    soundEngine.playTap();
                    setAge(a);
                  }}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span style={{ fontWeight: 500 }}>Avatar</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: 'var(--space-2)',
              }}
              role="group"
              aria-label="Choose avatar"
            >
              {AVATAR_OPTIONS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  aria-pressed={avatarId === av.id}
                  className={avatarId === av.id ? 'picture-tile selected' : 'picture-tile'}
                  onClick={() => {
                    soundEngine.playTap();
                    setAvatarId(av.id);
                  }}
                >
                  <AvatarCharacter id={av.id} theme={theme} size={68} />
                  <span className="picture-tile-label">{av.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {isKawaii ? (
            <KawaiiGuideBubble
              theme={theme}
              character="tama"
              mood={passwordMood}
              tone={passwordTone}
              align="start"
              compact
              live="polite"
              message={passwordMessage}
            />
          ) : (
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
              Pick 4 pictures. Forwards to play. Backwards for grown-ups.
            </p>
          )}

          <div className="lock-slots" aria-label="Selected picture sequence">
            {Array.from({ length: PASSWORD_LENGTH }).map((_, idx) => {
              const picId = sequence[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  className={`lock-slot ${picId ? 'filled' : ''}`}
                  disabled={!picId}
                  onClick={() => {
                    soundEngine.playTap();
                    setSequence((prev) => prev.slice(0, idx));
                    setHint('');
                  }}
                  aria-label={picId ? `Clear slot ${idx + 1} (${picId})` : `Empty slot ${idx + 1}`}
                  style={{ padding: 0 }}
                >
                  {picId ? <PictureArt id={picId} theme={theme} size={52} /> : <span className="tabular" style={{ color: 'var(--ink-muted)', fontSize: '1.05rem' }}>{idx + 1}</span>}
                </button>
              );
            })}
          </div>

          {!isKawaii &&
            (hint ? (
              <p role="status" style={{ fontSize: '0.86rem', color: 'var(--warn)', textAlign: 'center' }}>
                {hint}
              </p>
            ) : sequence.length === PASSWORD_LENGTH && validation.valid ? (
              <p role="status" style={{ fontSize: '0.86rem', color: 'var(--good)', textAlign: 'center' }}>
                Ready. Reverse order will open Parent Mode for {name.trim()}.
              </p>
            ) : null)}

          <div className="picture-grid" role="group" aria-label="Picture password choices">
            {PASSWORD_PICTURES.map((pic) => {
              const isBlocked =
                sequence.length === PASSWORD_LENGTH - 1 && blockedFinal.has(pic.id);
              return (
                <button
                  key={pic.id}
                  type="button"
                  className="picture-tile"
                  disabled={sequence.length >= PASSWORD_LENGTH || isBlocked}
                  onClick={() => handlePickPicture(pic.id)}
                  aria-label={
                    isBlocked
                      ? `${pic.label} unavailable for final picture to keep forward and reverse distinct`
                      : pic.label
                  }
                >
                  <PictureArt id={pic.id} theme={theme} size={52} />
                  <span className="picture-tile-label">{pic.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-soft"
              disabled={saving}
              onClick={() => {
                soundEngine.playTap();
                setSequence(generateRandomSequence(existingProfiles, familySalt));
                setHint('');
              }}
            >
              Suggest 4 pictures
            </button>
            {sequence.length > 0 && (
              <button
                type="button"
                className="btn-quiet"
                disabled={saving}
                onClick={() => {
                  setSequence([]);
                  setHint('');
                }}
              >
                Clear sequence
              </button>
            )}
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
