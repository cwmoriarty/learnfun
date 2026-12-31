import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChildProfile, FamilySpace, ThemeId } from '../types/models';
import {
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  authenticatePictureSequence,
  getShuffledPictures,
} from '../engine/pictureAuth';
import { loginWithPasscodeInCloud } from '../engine/cloudSync';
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
  onCloudLogin: (result: {
    mode: 'child' | 'parent';
    profileId: string;
    family: FamilySpace;
  }) => void;
  onOpenOnboarding: () => void;
  onOpenJoinSync: () => void;
  onRequestParentRecovery: () => void;
}

/** Delicate kawaii storybook surround motifs (soft clouds, pastel sparkles, tiny meadow wisps). */
function KawaiiSurroundAccents({ bauhaus }: { bauhaus: boolean }) {
  if (bauhaus) return null;
  const ink = '#44322b';
  return (
    <svg
      className="welcome-sky-accents"
      viewBox="0 0 1040 460"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {/* Left fluffy kawaii cloud */}
      <g transform="translate(54 32)">
        <path
          d="M16 38 H72 C80 38 85 33 84 26 C83 20 78 16 71 17 C69 8 60 3 50 5 C43 6 38 11 36 17 C28 16 21 20 20 27 C13 28 10 34 16 38 Z"
          fill="#fffdf7"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>
      {/* Right fluffy kawaii cloud */}
      <g transform="translate(888 26)">
        <path
          d="M14 36 H68 C75 36 80 31 79 25 C78 19 73 16 67 16 C65 8 56 4 47 5 C40 6 35 11 34 16 C26 15 19 19 19 25 C12 26 9 32 14 36 Z"
          fill="#fffdf7"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>
      {/* Soft pastel 4-point kawaii sparkles scattered in outer margins */}
      <path d="M192 52 L195 60 L203 63 L195 66 L192 74 L189 66 L181 63 L189 60 Z" fill="#f5c754" />
      <path d="M846 60 L848.5 67 L855.5 69.5 L848.5 72 L846 79 L843.5 72 L836.5 69.5 L843.5 67 Z" fill="#f59aa0" />
      <path d="M44 334 L46.5 341 L53.5 343.5 L46.5 346 L44 353 L41.5 346 L34.5 343.5 L41.5 341 Z" fill="#82c49e" />
      <path d="M994 330 L997 338 L1005 341 L997 344 L994 352 L991 344 L983 341 L991 338 Z" fill="#f5c754" />
      <circle cx="96" cy="240" r="4.5" fill="#f59aa0" opacity="0.7" />
      <circle cx="944" cy="236" r="4.5" fill="#82c49e" opacity="0.7" />
      <circle cx="222" cy="182" r="3.5" fill="#66a5cc" opacity="0.6" />
      <circle cx="820" cy="186" r="3.5" fill="#f5c754" opacity="0.75" />
      {/* Gentle curved meadow wisps beneath outer flanking buddies */}
      <path
        d="M36 226 Q104 206 174 226"
        fill="none"
        stroke="#82c49e"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M866 228 Q934 208 1004 228"
        fill="none"
        stroke="#82c49e"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

/** Tiny flanking kawaii sparkle beside the welcome title (omitted in Bauhaus). */
function KawaiiTitleSparkle({ color = '#f5c754', size = 18 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path
        d="M10 1.5 L12.1 7.6 L18.5 10 L12.1 12.4 L10 18.5 L7.9 12.4 L1.5 10 L7.9 7.6 Z"
        fill={color}
        stroke="#44322b"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PictureLockScreen({
  profiles,
  familySalt,
  theme,
  shuffleGrid,
  onLoginChild,
  onLoginParent,
  onCloudLogin,
  onOpenOnboarding,
  onOpenJoinSync,
  onRequestParentRecovery,
}: PictureLockScreenProps) {
  const [entered, setEntered] = useState<string[]>([]);
  const [showPicturePadOnEmpty, setShowPicturePadOnEmpty] = useState(false);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const [status, setStatus] = useState<{ tone: 'neutral' | 'warn' | 'good'; text: string }>({
    tone: 'neutral',
    text: 'Tap your 4 pictures in order',
  });
  const [gridSeed, setGridSeed] = useState(1);
  const timerRef = useRef<number | null>(null);
  const activeLookupRef = useRef(0);

  const showingPad = profiles.length > 0 || showPicturePadOnEmpty;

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
    setStatus({ tone: 'neutral', text: 'Tap your 4 pictures in order' });
  }, [profiles.length, showPicturePadOnEmpty]);

  const handleTapPicture = async (picId: string, label: string) => {
    if (checkingCloud || entered.length >= PASSWORD_LENGTH) return;
    clearPendingTimer();
    soundEngine.playStep(entered.length);
    soundEngine.speak(label);

    const next = [...entered, picId];
    setEntered(next);

    if (next.length < PASSWORD_LENGTH) return;

    // 1. Instant local offline check first
    if (profiles.length > 0) {
      const match = authenticatePictureSequence(next, profiles, familySalt);
      if (match.kind === 'child') {
        soundEngine.playSuccess();
        setStatus({ tone: 'good', text: `Hi, ${match.profile.name}` });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          onLoginChild(match.profile);
        }, 280);
        return;
      }
      if (match.kind === 'parent') {
        soundEngine.playSuccess();
        setStatus({ tone: 'good', text: `Opening Parent Mode for ${match.profile.name}` });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          onLoginParent(match.profile);
        }, 280);
        return;
      }
    }

    // 2. Central Cloudflare D1 lookup so passcodes work across any device
    const lookupToken = ++activeLookupRef.current;
    setCheckingCloud(true);
    setStatus({ tone: 'neutral', text: 'Checking your pictures…' });

    const remote = await loginWithPasscodeInCloud(next);
    if (lookupToken !== activeLookupRef.current) return;
    setCheckingCloud(false);

    if (remote.ok) {
      soundEngine.playSuccess();
      const matchedName =
        remote.family.profiles.find((p) => p.id === remote.profileId)?.name ?? 'friend';
      setStatus({
        tone: 'good',
        text:
          remote.mode === 'parent'
            ? `Opening Parent Mode for ${matchedName}`
            : `Hi, ${matchedName}`,
      });
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setEntered([]);
        onCloudLogin({
          mode: remote.mode,
          profileId: remote.profileId,
          family: remote.family,
        });
      }, 280);
      return;
    }

    soundEngine.playNeutralTryAgain();
    setStatus({
      tone: 'warn',
      text: remote.rateLimited
        ? remote.error
        : remote.offline
          ? 'Offline — connect to sign in on a new device'
          : 'Try again',
    });
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setEntered([]);
      if (shuffleGrid) setGridSeed((s) => s + 1);
    }, 900);
  };

  const isKawaii = theme === 'kawaii70s';
  const isBauhaus = theme === 'bauhaus';
  const remainingCount = PASSWORD_LENGTH - entered.length;
  const kawaiiLockMood: KawaiiMood =
    status.tone === 'good'
      ? 'happy'
      : status.tone === 'warn'
        ? 'calm'
        : checkingCloud || entered.length > 0
          ? 'curious'
          : 'guide';
  const kawaiiLockMessage = checkingCloud
    ? 'Looking up your 4 pictures…'
    : status.tone === 'good'
      ? status.text
      : status.tone === 'warn'
        ? status.text === 'Try again'
          ? 'Try again! Take your time.'
          : status.text
        : entered.length > 0 && remainingCount > 0
          ? `${remainingCount} more ${remainingCount === 1 ? 'picture' : 'pictures'}!`
          : 'Tap your 4 pictures in order!';

  // =========================================================================
  // Welcome Cover (no local players yet) — Kawaii surrounds, NOT a lineup
  // =========================================================================
  if (!showingPad) {
    return (
      <div className="welcome-stage">
        <KawaiiSurroundAccents bauhaus={isBauhaus} />

        {/* Outer left & right surround friends (visible in wide container surrounds) */}
        <div className="welcome-surround welcome-surround-left-top" aria-hidden="true">
          <AvatarCharacter id="raccoon" theme={theme} size={108} />
        </div>
        <div className="welcome-surround welcome-surround-left-bottom" aria-hidden="true">
          <AvatarCharacter id="rabbit" theme={theme} size={92} />
        </div>
        <div className="welcome-surround welcome-surround-right-top" aria-hidden="true">
          <AvatarCharacter id="penguin" theme={theme} size={110} />
        </div>
        <div className="welcome-surround welcome-surround-right-bottom" aria-hidden="true">
          <AvatarCharacter id="sparky" theme={theme} size={96} />
        </div>

        <div className="welcome-center">
          <div className="lock-header welcome-title-block">
            <div className="welcome-wordmark-row">
              {!isBauhaus && <KawaiiTitleSparkle color="#f5c754" size={18} />}
              <h1 className="welcome-wordmark">learnfun</h1>
              {!isBauhaus && <KawaiiTitleSparkle color="#f59aa0" size={15} />}
            </div>
            {!isKawaii && (
              <p className="welcome-lead">
                Calm puzzles and open play for ages 4 to 10.
              </p>
            )}
          </div>

          <div className="welcome-card-anchor">
            {/* Characters peeking playfully over the top edge of the card */}
            <div className="welcome-peeker welcome-peeker-top-left" aria-hidden="true">
              <AvatarCharacter id="fox" theme={theme} size={86} />
            </div>
            <div className="welcome-peeker welcome-peeker-top-right" aria-hidden="true">
              <AvatarCharacter id="dragon" theme={theme} size={86} />
            </div>

            {/* Compact-screen corner peekers along the bottom corners */}
            <div className="welcome-peeker welcome-peeker-bottom-left" aria-hidden="true">
              <AvatarCharacter id="raccoon" theme={theme} size={78} />
            </div>
            <div className="welcome-peeker welcome-peeker-bottom-right" aria-hidden="true">
              <AvatarCharacter id="penguin" theme={theme} size={78} />
            </div>

            <div className="card-raised welcome-card">
              {isKawaii ? (
                <KawaiiGuideBubble
                  theme={theme}
                  character="momo"
                  mood="guide"
                  message="Pick 4 secret pictures to play on any device!"
                  subtext="Tap them forwards to play, or backwards for grown-ups."
                />
              ) : (
                <div className="welcome-card-copy">
                  <div className="welcome-mini-crest" aria-hidden="true">
                    <PictureArt id="star" theme={theme} size={30} />
                    <PictureArt id="acorn" theme={theme} size={30} />
                    <PictureArt id="tulip" theme={theme} size={30} />
                  </div>
                  <p className="welcome-card-headline">
                    Pick 4 pictures as your key
                  </p>
                  <p className="welcome-card-sub">
                    Tap forwards to play on any device, or backwards for Parent Mode.
                  </p>
                </div>
              )}

              <div className="welcome-actions">
                <button
                  type="button"
                  className="btn-primary welcome-cta"
                  onClick={onOpenOnboarding}
                >
                  <UiIcon name="plus" size={20} />
                  <span>New player</span>
                </button>
                <button
                  type="button"
                  className="btn-soft welcome-cta"
                  onClick={() => {
                    soundEngine.playTap();
                    setShowPicturePadOnEmpty(true);
                  }}
                >
                  <UiIcon name="key" size={19} />
                  <span>Sign in with pictures</span>
                </button>
              </div>

              <button
                type="button"
                className="btn-quiet welcome-sync-link"
                onClick={onOpenJoinSync}
              >
                <UiIcon name="cloud" size={18} />
                <span>Link with a 16-letter family code</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4×4 Picture Password Board (works locally AND across devices via D1)
  // =========================================================================
  return (
    <div className="lock-stage">
      {/* Calm outer-margin storybook buddies on wide screens */}
      <div className="lock-surround lock-surround-left" aria-hidden="true">
        <AvatarCharacter id="mossy" theme={theme} size={94} />
      </div>
      <div className="lock-surround lock-surround-right" aria-hidden="true">
        <AvatarCharacter id="bubbles" theme={theme} size={94} />
      </div>

      <div className="lock-layout">
        <div className="lock-header">
          <div className="welcome-wordmark-row">
            {!isBauhaus && <KawaiiTitleSparkle color="#f5c754" size={16} />}
            <h1>Tap your pictures</h1>
            {!isBauhaus && <KawaiiTitleSparkle color="#f59aa0" size={14} />}
          </div>
          {!isKawaii && (
            <p style={{ color: 'var(--ink-secondary)', maxWidth: 460 }}>
              Forwards to play. Backwards for grown-ups.
            </p>
          )}
        </div>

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
                !checkingCloud && status.tone === 'neutral' && entered.length === 0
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
                disabled={checkingCloud}
                onClick={() => void handleTapPicture(pic.id, pic.label)}
                aria-label={pic.label}
              >
                <PictureArt id={pic.id} theme={theme} size={64} />
                <span className="picture-tile-label">{pic.label}</span>
              </button>
            ))}
          </div>

          <div className="lock-footer">
            <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
              {profiles.length === 0 && (
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={checkingCloud}
                  onClick={() => {
                    clearPendingTimer();
                    activeLookupRef.current++;
                    soundEngine.playTap();
                    setEntered([]);
                    setShowPicturePadOnEmpty(false);
                  }}
                >
                  <UiIcon name="back" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="button"
                className="btn-quiet"
                disabled={entered.length === 0 || checkingCloud}
                onClick={() => {
                  clearPendingTimer();
                  activeLookupRef.current++;
                  soundEngine.playTap();
                  setEntered([]);
                  setStatus({ tone: 'neutral', text: 'Tap your 4 pictures in order' });
                }}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-1)', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-quiet"
                disabled={checkingCloud}
                onClick={() => {
                  clearPendingTimer();
                  onOpenOnboarding();
                }}
              >
                <UiIcon name="plus" />
                <span>Add player</span>
              </button>
              {profiles.length > 0 ? (
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={checkingCloud}
                  onClick={() => {
                    clearPendingTimer();
                    onRequestParentRecovery();
                  }}
                >
                  <UiIcon name="lock" />
                  <span>Grown-ups</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={checkingCloud}
                  onClick={() => {
                    clearPendingTimer();
                    onOpenJoinSync();
                  }}
                >
                  <UiIcon name="cloud" />
                  <span>Family code</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
