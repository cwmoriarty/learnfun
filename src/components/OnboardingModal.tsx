import { useMemo, useState } from 'react';
import type { AvatarJacketId, ChildProfile, ThemeId } from '../types/models';
import {
  AVATAR_JACKET_OPTIONS,
  AVATAR_OPTIONS,
  PASSCODE_CATEGORIES,
  PASSWORD_LENGTH,
  encodePasscodeNumber,
  generateRandomSequence,
  getBlockedFinalChoices,
  getPasscodeItemLabel,
  validateNewSequence,
} from '../engine/pictureAuth';
import { ModalDialog } from './ModalDialog';
import { UiIcon } from './Icons';
import { PasscodeTileArt } from './PasscodeArt';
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
    jacketId: AvatarJacketId;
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
  const [jacketId, setJacketId] = useState<AvatarJacketId>('red');
  const [age, setAge] = useState<number>(6);
  const [sequence, setSequence] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const [saving, setSaving] = useState(false);
  const [copiedNum, setCopiedNum] = useState(false);

  const passcodeNumber = useMemo(() => encodePasscodeNumber(sequence), [sequence]);

  const blockedFinal = useMemo(
    () => getBlockedFinalChoices(sequence, existingProfiles, familySalt),
    [sequence, existingProfiles, familySalt]
  );

  const resetAll = () => {
    setStep('details');
    setName('');
    setAvatarId('raccoon');
    setJacketId('red');
    setAge(6);
    setSequence([]);
    setHint('');
    setSaving(false);
    setCopiedNum(false);
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const activeCategoryIndex = Math.min(sequence.length, PASSWORD_LENGTH - 1);
  const activeCategory = PASSCODE_CATEGORIES[activeCategoryIndex];

  const handlePickPicture = (picId: string) => {
    if (saving || sequence.length >= PASSWORD_LENGTH) return;
    if (sequence.length === PASSWORD_LENGTH - 1 && blockedFinal.has(picId)) {
      soundEngine.playNeutralTryAgain();
      setHint('Another sibling already uses that key. Pick a different clothing item.');
      return;
    }
    soundEngine.playStep(sequence.length);
    setSequence((prev) => [...prev, picId]);
    setHint('');
  };

  const handleConfirm = async () => {
    if (saving) return;
    const check = validateNewSequence(sequence, existingProfiles, familySalt);
    if (!check.valid) {
      soundEngine.playNeutralTryAgain();
      setHint(
        check.reason === 'collision'
          ? 'Another profile already uses that sequence. Swap one picture.'
          : 'Pick one picture from each of the 5 categories.'
      );
      return;
    }
    setSaving(true);
    setHint('');
    const result = await onCreate({
      name: name.trim(),
      avatarId,
      jacketId,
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
      ? `All set! ${sequence.map(getPasscodeItemLabel).join(' · ')}`
      : `Step ${activeCategoryIndex + 1} of ${PASSWORD_LENGTH}: ${activeCategory.prompt}!`;

  return (
    <ModalDialog
      open={open}
      title={step === 'details' ? 'New player' : `${name.trim() || 'Pick'} · 5 pictures`}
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
              Choose 5 pictures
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {isKawaii && (
            <KawaiiGuideBubble
              theme={theme}
              character="tama"
              mood={name.trim() ? 'happy' : 'guide'}
              align="start"
              compact
              message={
                name.trim()
                  ? `Hi ${name.trim()}! Pick your age, character, and jacket.`
                  : 'What is your name? Pick an age, a character, and a jacket!'
              }
            />
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'end' }}>
            <div className="field-group" style={{ flex: '1 1 200px', minWidth: 0 }}>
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="group" aria-label="Age">
                {[4, 5, 6, 7, 8, 9, 10].map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={age === a}
                    className={age === a ? 'btn-primary' : ''}
                    style={{ minInlineSize: 40, minBlockSize: 42, paddingInline: 8, fontSize: '0.96rem', fontWeight: 500 }}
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
          </div>

          <div className="field-group">
            <span style={{ fontWeight: 500 }}>Avatar</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))',
                gap: 6,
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
                  style={{ minBlockSize: 74, padding: '4px 2px', gap: 2 }}
                  onClick={() => {
                    soundEngine.playTap();
                    setAvatarId(av.id);
                  }}
                >
                  <AvatarCharacter id={av.id} jacketId={jacketId} theme={theme} size={50} />
                  <span className="picture-tile-label" style={{ fontSize: '0.76rem' }}>{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span style={{ fontWeight: 500 }}>Jacket</span>
            <div
              style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}
              role="group"
              aria-label="Choose jacket"
            >
              {AVATAR_JACKET_OPTIONS.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  aria-pressed={jacketId === j.id}
                  className={jacketId === j.id ? 'btn-primary' : 'btn-soft'}
                  style={{ minHeight: 36, paddingInline: 10, gap: 6, fontSize: '0.84rem' }}
                  onClick={() => {
                    soundEngine.playTap();
                    setJacketId(j.id);
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background:
                        j.id === 'stripe'
                          ? 'repeating-linear-gradient(0deg, #4977a8 0 3px, #fff8ec 3px 6px)'
                          : j.swatch,
                      border: '1.5px solid rgba(42, 35, 28, 0.35)',
                      flexShrink: 0,
                    }}
                  />
                  <span>{j.label}</span>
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
            <p style={{ fontSize: '0.94rem', color: 'var(--ink-secondary)', textAlign: 'center', fontWeight: 500 }}>
              {sequence.length === PASSWORD_LENGTH
                ? `Ready: ${sequence.map(getPasscodeItemLabel).join(' · ')}`
                : `Step ${activeCategoryIndex + 1} of ${PASSWORD_LENGTH} · ${activeCategory.prompt}`}
            </p>
          )}

          {/* 5 category-labeled slots — tap any filled slot to change from that step */}
          <div className="lock-slots" aria-label="Selected 5-picture sequence">
            {PASSCODE_CATEGORIES.map((cat, idx) => {
              const picId = sequence[idx];
              const isActive = idx === sequence.length;
              return (
                <div key={cat.id} className="lock-slot-wrap">
                  <button
                    type="button"
                    className={`lock-slot ${picId ? 'filled' : ''} ${isActive ? 'active' : ''}`}
                    disabled={!picId || saving}
                    onClick={() => {
                      soundEngine.playTap();
                      setSequence((prev) => prev.slice(0, idx));
                      setHint('');
                    }}
                    aria-label={picId ? `Change ${cat.label} (${getPasscodeItemLabel(picId)})` : `${cat.label} slot`}
                    style={{ padding: 0 }}
                  >
                    {picId ? (
                      <PasscodeTileArt id={picId} theme={theme} size={46} />
                    ) : (
                      <span className="tabular" style={{ color: isActive ? 'var(--accent)' : 'var(--ink-muted)', fontSize: '1rem', fontWeight: 600 }}>
                        {idx + 1}
                      </span>
                    )}
                  </button>
                  <span className={`lock-slot-cat ${isActive ? 'active' : ''}`}>{cat.label}</span>
                </div>
              );
            })}
          </div>

          {passcodeNumber && (
            <div className="passcode-number-box">
              <div className="passcode-number-header">
                <span className="passcode-number-label">Passcode number</span>
                <button
                  type="button"
                  className="btn-quiet"
                  style={{ minBlockSize: 34, paddingInline: 10, fontSize: '0.86rem' }}
                  onClick={() => {
                    void navigator.clipboard?.writeText(passcodeNumber);
                    soundEngine.playTap();
                    setCopiedNum(true);
                    window.setTimeout(() => setCopiedNum(false), 1800);
                  }}
                >
                  <UiIcon name={copiedNum ? 'check' : 'copy'} size={15} />
                  <span>{copiedNum ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="passcode-number-value tabular">{passcodeNumber}</div>
              <p className="passcode-number-note">
                Write this number down to sign in as student or parent on any device.
              </p>
            </div>
          )}

          {!isKawaii && hint && (
            <p role="status" style={{ fontSize: '0.88rem', color: 'var(--warn)', textAlign: 'center' }}>
              {hint}
            </p>
          )}

          {sequence.length < PASSWORD_LENGTH && (
            <div className="picture-grid" role="group" aria-label={`${activeCategory.label} choices`}>
              {activeCategory.items.map((pic) => {
                const isBlocked =
                  sequence.length === PASSWORD_LENGTH - 1 && blockedFinal.has(pic.id);
                return (
                  <button
                    key={pic.id}
                    type="button"
                    className="picture-tile"
                    disabled={saving || isBlocked}
                    onClick={() => handlePickPicture(pic.id)}
                    aria-label={pic.label}
                  >
                    <PasscodeTileArt id={pic.id} theme={theme} size={50} />
                    <span className="picture-tile-label">{pic.label}</span>
                  </button>
                );
              })}
            </div>
          )}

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
              Suggest 5 pictures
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
                Start over
              </button>
            )}
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
