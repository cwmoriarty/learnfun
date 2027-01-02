import { useMemo, useState } from 'react';
import type { AvatarJacketId, ChildProfile, ThemeId } from '../types/models';
import {
  AVATAR_JACKET_OPTIONS,
  AVATAR_OPTIONS,
  PASSCODE_CATEGORIES,
  PASSWORD_LENGTH,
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
  isFamilyClaimed: boolean;
  familyLabel: string;
  onCreate: (data: {
    name: string;
    avatarId: string;
    jacketId: AvatarJacketId;
    age: number;
    pictureSequence: string[];
  }) => Promise<{ ok: true; profileId: string } | { ok: false; error: string }>;
  onStartPlaying: (profileId: string) => void;
  onClaimAccount: () => void;
  onClose: () => void;
}

export function OnboardingModal({
  open,
  theme,
  existingProfiles,
  familySalt,
  isFamilyClaimed,
  familyLabel,
  onCreate,
  onStartPlaying,
  onClaimAccount,
  onClose,
}: OnboardingModalProps) {
  const [title, setTitle] = useState('New kid');

  const handleClose = () => {
    setTitle('New kid');
    onClose();
  };

  return (
    <ModalDialog open={open} title={title} onClose={handleClose}>
      {open ? (
        <OnboardingBody
          theme={theme}
          existingProfiles={existingProfiles}
          familySalt={familySalt}
          isFamilyClaimed={isFamilyClaimed}
          familyLabel={familyLabel}
          onTitleChange={setTitle}
          onCreate={onCreate}
          onStartPlaying={onStartPlaying}
          onClaimAccount={onClaimAccount}
          onClose={handleClose}
        />
      ) : null}
    </ModalDialog>
  );
}

function OnboardingBody({
  theme,
  existingProfiles,
  familySalt,
  isFamilyClaimed,
  familyLabel,
  onTitleChange,
  onCreate,
  onStartPlaying,
  onClaimAccount,
  onClose,
}: Omit<OnboardingModalProps, 'open'> & { onTitleChange: (next: string) => void }) {
  const [step, setStep] = useState<'details' | 'password' | 'ready'>('details');
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<string>('raccoon');
  const [jacketId, setJacketId] = useState<AvatarJacketId>('red');
  const [age, setAge] = useState<number>(6);
  const [sequence, setSequence] = useState<string[]>([]);
  const [createdProfileId, setCreatedProfileId] = useState<string | null>(null);
  const [hint, setHint] = useState('');
  const [saving, setSaving] = useState(false);

  const blockedFinal = useMemo(
    () => getBlockedFinalChoices(sequence, existingProfiles, familySalt),
    [sequence, existingProfiles, familySalt]
  );

  const activeCategoryIndex = Math.min(sequence.length, PASSWORD_LENGTH - 1);
  const activeCategory = PASSCODE_CATEGORIES[activeCategoryIndex];

  const goStep = (next: 'details' | 'password' | 'ready', customName?: string) => {
    setStep(next);
    const displayName = (customName ?? name).trim();
    if (next === 'details') onTitleChange('New kid');
    else if (next === 'password') onTitleChange(`${displayName || 'Pick'} · 5 pictures`);
    else onTitleChange(`You're ready, ${displayName || 'friend'}!`);
  };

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
    setCreatedProfileId(result.profileId);
    goStep('ready');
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {/* Clean 3-step progress tracker */}
      <nav aria-label="Setup steps" className="onboarding-steps">
        <span className={`onboarding-step ${step === 'details' ? 'active' : 'done'}`} aria-current={step === 'details' ? 'step' : undefined}>
          1. Character
        </span>
        <span className="onboarding-step-sep" aria-hidden="true">→</span>
        <span className={`onboarding-step ${step === 'password' ? 'active' : step === 'ready' ? 'done' : ''}`} aria-current={step === 'password' ? 'step' : undefined}>
          2. 5 pictures
        </span>
        <span className="onboarding-step-sep" aria-hidden="true">→</span>
        <span className={`onboarding-step ${step === 'ready' ? 'active' : ''}`} aria-current={step === 'ready' ? 'step' : undefined}>
          3. Play
        </span>
      </nav>

      {step === 'details' && (
        <>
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
                name="child-name"
                type="text"
                maxLength={32}
                enterKeyHint="next"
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

          <div className="onboarding-actions">
            <button type="button" className="btn-quiet" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={name.trim().length === 0}
              onClick={() => {
                soundEngine.playTap();
                goStep('password');
              }}
            >
              Choose 5 pictures
            </button>
          </div>
        </>
      )}

      {step === 'password' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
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
                ? `Your 5 pictures: ${sequence.map(getPasscodeItemLabel).join(' · ')}`
                : `Step ${activeCategoryIndex + 1} of ${PASSWORD_LENGTH} · ${activeCategory.prompt}`}
            </p>
          )}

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
                    <PasscodeTileArt id={pic.id} theme={theme} size={48} />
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
              Pick 5 for me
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

          <div className="onboarding-actions">
            <button
              type="button"
              className="btn-quiet"
              disabled={saving}
              onClick={() => {
                setSequence([]);
                setHint('');
                goStep('details');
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
              {saving ? 'Saving…' : 'Save player'}
            </button>
          </div>
        </div>
      )}

      {step === 'ready' && createdProfileId && (
        <div className="onboarding-ready">
          <div className="onboarding-ready-avatar">
            <AvatarCharacter id={avatarId} jacketId={jacketId} theme={theme} size={86} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{name.trim()}</div>
              <div style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                Remember these 5 pictures to sign in anytime.
              </div>
            </div>
          </div>

          <div className="onboarding-ready-pics" aria-label="Your 5 secret pictures">
            {sequence.map((id, i) => (
              <div key={i} className="onboarding-ready-pic">
                <PasscodeTileArt id={id} theme={theme} size={42} />
                <span>{getPasscodeItemLabel(id)}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary welcome-cta"
            style={{ width: '100%' }}
            onClick={() => {
              soundEngine.playTap();
              onStartPlaying(createdProfileId);
            }}
          >
            Start playing
          </button>

          {!isFamilyClaimed ? (
            <div className="onboarding-claim-banner">
              <div>
                <strong>Grown-up?</strong> Claim this account to get your 7-digit Family Passcode
                and sync across devices.
              </div>
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  soundEngine.playTap();
                  onClaimAccount();
                }}
              >
                <UiIcon name="key" size={16} />
                <span>Claim & register family</span>
              </button>
            </div>
          ) : (
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', textAlign: 'center' }}>
              Saved to {familyLabel || 'your family account'}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
