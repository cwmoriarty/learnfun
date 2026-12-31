import { useEffect, useMemo, useState } from 'react';
import type { ChildProfile, ThemeId } from '../types/models';
import {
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
import { PasscodeTileArt } from './PasscodeArt';
import { AvatarCharacter } from './AvatarArt';
import { soundEngine } from '../engine/audio';

interface EditProfileModalProps {
  open: boolean;
  profile: ChildProfile | null;
  allProfiles: ChildProfile[];
  familySalt: string;
  theme: ThemeId;
  onSave: (updates: {
    name: string;
    avatarId: string;
    age: number;
    pictureSequence?: string[];
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  onClose: () => void;
}

export function EditProfileModal({
  open,
  profile,
  allProfiles,
  familySalt,
  theme,
  onSave,
  onClose,
}: EditProfileModalProps) {
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState('fox');
  const [age, setAge] = useState(6);
  const [changingKey, setChangingKey] = useState(false);
  const [sequence, setSequence] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && profile) {
      setName(profile.name);
      setAvatarId(profile.avatarId);
      setAge(profile.age);
      setChangingKey(false);
      setSequence([]);
      setHint('');
      setSaving(false);
    }
  }, [open, profile]);

  const blockedFinal = useMemo(
    () =>
      profile
        ? getBlockedFinalChoices(sequence, allProfiles, familySalt, profile.id)
        : new Set<string>(),
    [sequence, allProfiles, familySalt, profile]
  );

  const keyValidation = useMemo(() => {
    if (!changingKey || !profile) return { valid: true as const };
    return validateNewSequence(sequence, allProfiles, familySalt, profile.id);
  }, [changingKey, sequence, allProfiles, familySalt, profile]);

  const newPasscodeNumber = useMemo(() => encodePasscodeNumber(sequence), [sequence]);

  if (!profile) return null;

  const canSave = name.trim().length > 0 && (!changingKey || keyValidation.valid);

  const handlePickPicture = (picId: string) => {
    if (sequence.length >= PASSWORD_LENGTH) return;
    if (sequence.length === PASSWORD_LENGTH - 1 && blockedFinal.has(picId)) {
      soundEngine.playNeutralTryAgain();
      setHint('Pick a different ending picture so backwards opens Parent Mode without matching.');
      return;
    }
    soundEngine.playStep(sequence.length);
    setSequence((prev) => [...prev, picId]);
    setHint('');
  };

  return (
    <ModalDialog
      open={open}
      title={`Edit ${profile.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-quiet" disabled={saving} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={!canSave || saving}
            onClick={async () => {
              if (saving) return;
              setSaving(true);
              setHint('');
              const res = await onSave({
                name: name.trim(),
                avatarId,
                age,
                pictureSequence: changingKey ? sequence : undefined,
              });
              setSaving(false);
              if (!res.ok) {
                soundEngine.playNeutralTryAgain();
                setHint(res.error);
                return;
              }
              soundEngine.playSuccess();
              onClose();
            }}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <div className="field-group">
          <label htmlFor="edit-child-name" style={{ fontWeight: 500 }}>
            Name
          </label>
          <input
            id="edit-child-name"
            type="text"
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-autofocus=""
          />
        </div>

        <div className="field-group">
          <span style={{ fontWeight: 500 }}>Age</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }} role="group" aria-label="Child age">
            {[4, 5, 6, 7, 8, 9, 10].map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={age === a}
                className={age === a ? 'btn-primary' : ''}
                style={{ minInlineSize: 48 }}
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
                <AvatarCharacter id={av.id} theme={theme} size={64} />
                <span className="picture-tile-label">{av.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ borderTop: 'var(--border-width) solid var(--border)', paddingTop: 'var(--space-3)' }}>
          {!changingKey ? (
            <button
              type="button"
              className="btn-soft"
              onClick={() => {
                soundEngine.playTap();
                setChangingKey(true);
                setSequence([]);
                setHint('');
              }}
            >
              Reset picture key
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.92rem' }}>
                  {sequence.length < PASSWORD_LENGTH
                    ? `Step ${sequence.length + 1} of ${PASSWORD_LENGTH} · ${PASSCODE_CATEGORIES[sequence.length].prompt}`
                    : `Ready: ${sequence.map(getPasscodeItemLabel).join(' · ')}`}
                </strong>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button
                    type="button"
                    className="btn-soft"
                    disabled={saving}
                    onClick={() => {
                      soundEngine.playTap();
                      setSequence(generateRandomSequence(allProfiles, familySalt, profile.id));
                      setHint('');
                    }}
                  >
                    Suggest
                  </button>
                  <button
                    type="button"
                    className="btn-quiet"
                    disabled={saving}
                    onClick={() => {
                      setChangingKey(false);
                      setSequence([]);
                      setHint('');
                    }}
                  >
                    Keep current
                  </button>
                </div>
              </div>

              <div className="lock-slots" aria-label="New 5-picture sequence">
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
                          setSequence((prev) => prev.slice(0, idx));
                          setHint('');
                        }}
                        aria-label={picId ? `Change ${cat.label}` : `${cat.label} slot`}
                        style={{ padding: 0 }}
                      >
                        {picId ? (
                          <PasscodeTileArt id={picId} theme={theme} size={44} />
                        ) : (
                          <span className="tabular" style={{ color: isActive ? 'var(--accent)' : 'var(--ink-muted)' }}>
                            {idx + 1}
                          </span>
                        )}
                      </button>
                      <span className={`lock-slot-cat ${isActive ? 'active' : ''}`}>{cat.label}</span>
                    </div>
                  );
                })}
              </div>

              {newPasscodeNumber && (
                <div className="passcode-number-box">
                  <span className="passcode-number-label">New passcode number</span>
                  <div className="passcode-number-value tabular">{newPasscodeNumber}</div>
                </div>
              )}

              {hint && (
                <p role="status" style={{ fontSize: '0.86rem', color: 'var(--warn)', textAlign: 'center' }}>
                  {hint}
                </p>
              )}

              {sequence.length < PASSWORD_LENGTH && (
                <div className="picture-grid" role="group" aria-label={`${PASSCODE_CATEGORIES[sequence.length].label} choices`}>
                  {PASSCODE_CATEGORIES[sequence.length].items.map((pic) => {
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
                        <PasscodeTileArt id={pic.id} theme={theme} size={46} />
                        <span className="picture-tile-label">{pic.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
