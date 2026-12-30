import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChildProfile, ThemeId } from '../types/models';
import {
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  authenticatePictureSequence,
  getShuffledPictures,
} from '../engine/pictureAuth';
import { PictureArt, UiIcon } from './Icons';
import { AvatarCharacter } from './AvatarArt';
import { KawaiiGuideBubble, type KawaiiMood } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

interface PictureLockScreenProps {
  profiles: ChildProfile[];
  familySalt: string;
  theme: ThemeId;
  shuffleGrid: boolean;
  onLoginChild: (profile: ChildProfile) => void;
  onLoginParent: (profile: ChildProfile) => void;
  onOpenOnboarding: () => void;
  onOpenJoinSync: () => void;
  onRequestParentRecovery: () => void;
}

export function PictureLockScreen({
  profiles,
  familySalt,
  theme,
  shuffleGrid,
  onLoginChild,
  onLoginParent,
  onOpenOnboarding,
  onOpenJoinSync,
  onRequestParentRecovery,
}: PictureLockScreenProps) {
  const [entered, setEntered] = useState<string[]>([]);
  const [status, setStatus] = useState<{ tone: 'neutral' | 'warn' | 'good'; text: string }>({
    tone: 'neutral',
    text: profiles.length === 0 ? 'Add a player to pick 4 pictures' : 'Tap your 4 pictures in order',
  });
  const [gridSeed, setGridSeed] = useState(1);
  const timerRef = useRef<number | null>(null);

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const pictures = useMemo(
    () => (shuffleGrid ? getShuffledPictures(gridSeed) : PASSWORD_PICTURES),
    [shuffleGrid, gridSeed]
  );

  useEffect(() => {
    if (profiles.length === 0) {
      setStatus({ tone: 'neutral', text: 'Add a player to pick 4 pictures' });
    } else {
      setStatus({ tone: 'neutral', text: 'Tap your 4 pictures in order' });
    }
  }, [profiles.length]);

  const handleTapPicture = (picId: string, label: string) => {
    if (profiles.length === 0 || entered.length >= PASSWORD_LENGTH) return;
    clearPendingTimer();
    soundEngine.playStep(entered.length);
    soundEngine.speak(label);

    const next = [...entered, picId];
    setEntered(next);

    if (next.length === PASSWORD_LENGTH) {
      const match = authenticatePictureSequence(next, profiles, familySalt);
      if (match.kind === 'child') {
        soundEngine.playSuccess();
        setStatus({ tone: 'good', text: `Hi, ${match.profile.name}` });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          onLoginChild(match.profile);
        }, 280);
      } else if (match.kind === 'parent') {
        soundEngine.playSuccess();
        setStatus({ tone: 'good', text: `Opening Parent Mode for ${match.profile.name}` });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          onLoginParent(match.profile);
        }, 280);
      } else {
        soundEngine.playNeutralTryAgain();
        setStatus({ tone: 'warn', text: 'Try again' });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          if (shuffleGrid) setGridSeed((s) => s + 1);
        }, 720);
      }
    }
  };

  const isKawaii = theme === 'kawaii70s';
  const remainingCount = PASSWORD_LENGTH - entered.length;
  const kawaiiLockMood: KawaiiMood =
    status.tone === 'good'
      ? 'happy'
      : status.tone === 'warn'
        ? 'calm'
        : entered.length > 0
          ? 'curious'
          : 'guide';
  const kawaiiLockMessage =
    status.tone === 'good'
      ? status.text
      : status.tone === 'warn'
        ? 'Try again! Take your time.'
        : entered.length > 0 && remainingCount > 0
          ? `${remainingCount} more ${remainingCount === 1 ? 'picture' : 'pictures'}!`
          : 'Tap your 4 pictures in order!';

  return (
    <div className="lock-layout">
      <div className="lock-header">
        <h1>{profiles.length === 0 ? 'learnfun' : 'Tap your pictures'}</h1>
        {!isKawaii && (
          <p style={{ color: 'var(--ink-secondary)', maxWidth: 460 }}>
            {profiles.length === 0
              ? 'Make a player profile and pick 4 pictures. Tap them backwards for Parent Mode.'
              : 'Forwards to play. Backwards for grown-ups.'}
          </p>
        )}
      </div>

      {profiles.length === 0 ? (
        <div
          className="card-raised"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--space-4)',
            padding: 'var(--space-8)',
            textAlign: 'center',
          }}
        >
          {isKawaii ? (
            <KawaiiGuideBubble
              theme={theme}
              character="momo"
              mood="guide"
              message="Let's pick a character and 4 secret pictures!"
              subtext="Tap them forwards to play, or backwards for grown-ups."
            />
          ) : null}
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', justifyContent: 'center' }} aria-hidden="true">
            <AvatarCharacter id="raccoon" theme={theme} size={88} />
            <AvatarCharacter id="penguin" theme={theme} size={88} />
            <AvatarCharacter id="fox" theme={theme} size={88} />
            <AvatarCharacter id="dragon" theme={theme} size={88} />
            <AvatarCharacter id="sparky" theme={theme} size={88} />
          </div>
          {!isKawaii && (
            <p style={{ color: 'var(--ink-secondary)', maxWidth: 440, fontSize: '1.05rem' }}>
              Calm puzzles and open play for ages 4 to 10.
            </p>
          )}
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-primary"
              style={{ minHeight: 58, paddingInline: 26, fontSize: '1.06rem' }}
              onClick={onOpenOnboarding}
            >
              <UiIcon name="plus" size={20} />
              <span>Add first player</span>
            </button>
            <button
              type="button"
              className="btn-quiet"
              style={{ minHeight: 58, paddingInline: 20, fontSize: '1.02rem' }}
              onClick={onOpenJoinSync}
            >
              <UiIcon name="cloud" size={20} />
              <span>Sync family</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="tray" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {isKawaii && (
            <KawaiiGuideBubble
              theme={theme}
              character="momo"
              mood={kawaiiLockMood}
              tone={status.tone}
              compact
              live="polite"
              message={kawaiiLockMessage}
              subtext={
                status.tone === 'neutral' && entered.length === 0
                  ? 'Forwards to play. Backwards for grown-ups.'
                  : undefined
              }
            />
          )}

          <div className="lock-slots" aria-label="Entered picture sequence">
            {Array.from({ length: PASSWORD_LENGTH }).map((_, idx) => {
              const id = entered[idx];
              return (
                <div
                  key={idx}
                  className={`lock-slot ${id ? 'filled' : ''} ${status.tone === 'warn' && id ? 'error' : ''}`}
                >
                  {id ? (
                    <PictureArt id={id} theme={theme} size={56} />
                  ) : (
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        background: 'var(--border-strong)',
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {!isKawaii && (
            <div
              className={`lock-status ${status.tone !== 'neutral' ? status.tone : ''}`}
              role="status"
              aria-live="polite"
            >
              {status.text}
            </div>
          )}

          <div className="picture-grid" role="group" aria-label="Picture password board">
            {pictures.map((pic) => (
              <button
                key={pic.id}
                type="button"
                className="picture-tile"
                onClick={() => handleTapPicture(pic.id, pic.label)}
                aria-label={pic.label}
              >
                <PictureArt id={pic.id} theme={theme} size={64} />
                <span className="picture-tile-label">{pic.label}</span>
              </button>
            ))}
          </div>

          <div className="lock-footer">
            <button
              type="button"
              className="btn-quiet"
              disabled={entered.length === 0}
              onClick={() => {
                clearPendingTimer();
                soundEngine.playTap();
                setEntered([]);
                setStatus({ tone: 'neutral', text: 'Tap your 4 pictures in order' });
              }}
            >
              Clear
            </button>
            <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  clearPendingTimer();
                  onOpenOnboarding();
                }}
              >
                <UiIcon name="plus" />
                <span>Add player</span>
              </button>
              <button
                type="button"
                className="btn-quiet"
                onClick={() => {
                  clearPendingTimer();
                  onRequestParentRecovery();
                }}
              >
                <UiIcon name="lock" />
                <span>Grown-ups</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
