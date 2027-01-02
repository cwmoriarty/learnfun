import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChildProfile, FamilySpace, ThemeId } from '../types/models';
import {
  PASSCODE_CATEGORIES,
  PASSWORD_LENGTH,
  authenticatePictureSequence,
  getShuffledCategoryItems,
} from '../engine/pictureAuth';
import { loginWithPasscodeInCloud } from '../engine/cloudSync';
import { UiIcon } from './Icons';
import { PasscodeTileArt } from './PasscodeArt';
import { AvatarCharacter } from './AvatarArt';
import { KawaiiGuideBubble, type KawaiiMood } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

interface PictureLockScreenProps {
  profiles: ChildProfile[];
  familySalt: string;
  isFamilyClaimed: boolean;
  theme: ThemeId;
  shuffleGrid: boolean;
  onLoginChild: (profile: ChildProfile) => void;
  onCloudChildLogin: (result: {
    profileId: string;
    family: FamilySpace;
  }) => void;
  onOpenOnboarding: () => void;
  onOpenGrownUpSignIn: () => void;
  onOpenGrownUpClaim: () => void;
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
      <g transform="translate(54 32)">
        <path
          d="M16 38 H72 C80 38 85 33 84 26 C83 20 78 16 71 17 C69 8 60 3 50 5 C43 6 38 11 36 17 C28 16 21 20 20 27 C13 28 10 34 16 38 Z"
          fill="#fffdf7"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>
      <g transform="translate(888 26)">
        <path
          d="M14 36 H68 C75 36 80 31 79 25 C78 19 73 16 67 16 C65 8 56 4 47 5 C40 6 35 11 34 16 C26 15 19 19 19 25 C12 26 9 32 14 36 Z"
          fill="#fffdf7"
          stroke={ink}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </g>
      <path d="M192 52 L195 60 L203 63 L195 66 L192 74 L189 66 L181 63 L189 60 Z" fill="#f5c754" />
      <path d="M846 60 L848.5 67 L855.5 69.5 L848.5 72 L846 79 L843.5 72 L836.5 69.5 L843.5 67 Z" fill="#f59aa0" />
      <path d="M44 334 L46.5 341 L53.5 343.5 L46.5 346 L44 353 L41.5 346 L34.5 343.5 L41.5 341 Z" fill="#82c49e" />
      <path d="M994 330 L997 338 L1005 341 L997 344 L994 352 L991 344 L983 341 L991 338 Z" fill="#f5c754" />
      <circle cx="96" cy="240" r="4.5" fill="#f59aa0" opacity="0.7" />
      <circle cx="944" cy="236" r="4.5" fill="#82c49e" opacity="0.7" />
      <circle cx="222" cy="182" r="3.5" fill="#66a5cc" opacity="0.6" />
      <circle cx="820" cy="186" r="3.5" fill="#f5c754" opacity="0.75" />
      <path d="M36 226 Q104 206 174 226" fill="none" stroke="#82c49e" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
      <path d="M866 228 Q934 208 1004 228" fill="none" stroke="#82c49e" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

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
  isFamilyClaimed,
  theme,
  shuffleGrid,
  onLoginChild,
  onCloudChildLogin,
  onOpenOnboarding,
  onOpenGrownUpSignIn,
  onOpenGrownUpClaim,
}: PictureLockScreenProps) {
  const [entered, setEntered] = useState<string[]>([]);
  const [showPicturePadOnEmpty, setShowPicturePadOnEmpty] = useState(false);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const [status, setStatus] = useState<{ tone: 'neutral' | 'warn' | 'good'; text: string }>({
    tone: 'neutral',
    text: '',
  });
  const [gridSeed, setGridSeed] = useState(1);
  const timerRef = useRef<number | null>(null);
  const activeLookupRef = useRef(0);

  const showingPad = profiles.length > 0 || showPicturePadOnEmpty;
  const activeStepIndex = Math.min(entered.length, PASSWORD_LENGTH - 1);
  const activeCategory = PASSCODE_CATEGORIES[activeStepIndex];

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const currentItems = useMemo(() => {
    return shuffleGrid
      ? getShuffledCategoryItems(activeStepIndex, gridSeed)
      : PASSCODE_CATEGORIES[activeStepIndex].items;
  }, [shuffleGrid, gridSeed, activeStepIndex]);

  const submitKidSequence = async (seq: string[]) => {
    // 1. Instant local offline check (kid forward sequence only)
    if (profiles.length > 0) {
      const match = authenticatePictureSequence(seq, profiles, familySalt);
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
    }

    // 2. Central Cloudflare D1 lookup so a child's 5 pictures work on any device
    const lookupToken = ++activeLookupRef.current;
    setCheckingCloud(true);
    setStatus({ tone: 'neutral', text: 'Checking your 5 pictures…' });

    const remote = await loginWithPasscodeInCloud(seq);
    if (lookupToken !== activeLookupRef.current) return;
    setCheckingCloud(false);

    if (remote.ok && remote.mode === 'child') {
      soundEngine.playSuccess();
      const matchedName =
        remote.family.profiles.find((p) => p.id === remote.profileId)?.name ?? 'friend';
      setStatus({ tone: 'good', text: `Hi, ${matchedName}` });
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setEntered([]);
        onCloudChildLogin({
          profileId: remote.profileId,
          family: remote.family,
        });
      }, 280);
      return;
    }

    soundEngine.playNeutralTryAgain();
    setStatus({
      tone: 'warn',
      text: !remote.ok && remote.rateLimited
        ? remote.error
        : !remote.ok && remote.offline
          ? 'Offline — connect to sign in on a new device'
          : 'Pictures not found. Try again.',
    });
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setEntered([]);
      if (shuffleGrid) setGridSeed((s) => s + 1);
    }, 900);
  };

  const handleTapPicture = async (picId: string, label: string) => {
    if (checkingCloud || entered.length >= PASSWORD_LENGTH) return;
    clearPendingTimer();
    soundEngine.playStep(entered.length);
    soundEngine.speak(label);

    const next = [...entered, picId];
    setEntered(next);
    setStatus({ tone: 'neutral', text: '' });

    if (next.length < PASSWORD_LENGTH) return;
    await submitKidSequence(next);
  };

  const isKawaii = theme === 'kawaii70s';
  const isBauhaus = theme === 'bauhaus';
  const stepPrompt = `${activeStepIndex + 1} of ${PASSWORD_LENGTH} · ${activeCategory.prompt}`;
  const kawaiiLockMood: KawaiiMood =
    status.tone === 'good'
      ? 'happy'
      : status.tone === 'warn'
        ? 'calm'
        : checkingCloud || entered.length > 0
          ? 'curious'
          : 'guide';
  const kawaiiLockMessage = checkingCloud
    ? 'Looking up your 5 pictures…'
    : status.tone === 'good'
      ? status.text
      : status.tone === 'warn'
        ? status.text
        : `Step ${activeStepIndex + 1}: ${activeCategory.prompt}!`;

  // =========================================================================
  // Welcome Cover (fresh device — crystal-clear Kid lane & Grown-up lane)
  // =========================================================================
  if (!showingPad) {
    return (
      <div className="welcome-stage">
        <KawaiiSurroundAccents bauhaus={isBauhaus} />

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
            <div className="welcome-peeker welcome-peeker-top-left" aria-hidden="true">
              <AvatarCharacter id="fox" theme={theme} size={86} />
            </div>
            <div className="welcome-peeker welcome-peeker-top-right" aria-hidden="true">
              <AvatarCharacter id="dragon" theme={theme} size={86} />
            </div>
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
                  message="Ready to play? Make a player or tap your 5 pictures!"
                />
              ) : (
                <div className="welcome-card-copy">
                  <div className="welcome-mini-crest" aria-hidden="true">
                    <PasscodeTileArt id="an_fox" theme={theme} size={28} />
                    <PasscodeTileArt id="fd_pizza" theme={theme} size={28} />
                    <PasscodeTileArt id="vh_rocket" theme={theme} size={28} />
                    <PasscodeTileArt id="cl_crown" theme={theme} size={28} />
                  </div>
                  <p className="welcome-card-headline">Kids</p>
                  <p className="welcome-card-sub">
                    Pick a character and 5 pictures to start playing right away.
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
                  <span>New kid</span>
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
                  <span>Sign in with 5 pictures</span>
                </button>
              </div>

              <div className="welcome-grownup-strip" aria-label="Grown-ups">
                <span className="welcome-grownup-heading">Grown-ups</span>
                <div className="welcome-grownup-actions">
                  <button
                    type="button"
                    className="btn-quiet welcome-grownup-btn"
                    onClick={() => {
                      soundEngine.playTap();
                      onOpenGrownUpSignIn();
                    }}
                  >
                    <UiIcon name="lock" size={16} />
                    <span>Sign in with 7-digit code</span>
                  </button>
                  <button
                    type="button"
                    className="btn-quiet welcome-grownup-btn"
                    onClick={() => {
                      soundEngine.playTap();
                      onOpenGrownUpClaim();
                    }}
                  >
                    <UiIcon name="cloud" size={16} />
                    <span>Register a family</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // Pure 5-Picture Kid Sign-In Board (no reversed parent pass, no tab clutter)
  // =========================================================================
  return (
    <div className="lock-stage">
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
            <h1>Tap your 5 pictures</h1>
            {!isBauhaus && <KawaiiTitleSparkle color="#f59aa0" size={14} />}
          </div>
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
                !checkingCloud && status.tone === 'neutral'
                  ? 'Animal · Food · Vehicle · Letter · Clothing'
                  : undefined
              }
            />
          )}

          {/* 5 category-labeled slots */}
          <div className="lock-slots" aria-label="Entered picture sequence">
            {PASSCODE_CATEGORIES.map((cat, idx) => {
              const id = entered[idx];
              const isActive = !checkingCloud && idx === entered.length;
              return (
                <div key={cat.id} className="lock-slot-wrap">
                  <button
                    type="button"
                    className={`lock-slot ${id ? 'filled' : ''} ${isActive ? 'active' : ''} ${status.tone === 'warn' && id ? 'error' : ''}`}
                    disabled={!id || checkingCloud}
                    onClick={() => {
                      soundEngine.playTap();
                      setEntered((prev) => prev.slice(0, idx));
                      setStatus({ tone: 'neutral', text: '' });
                    }}
                    aria-label={id ? `Change ${cat.label} slot` : `${cat.label} slot`}
                    style={{ padding: 0 }}
                  >
                    {id ? (
                      <PasscodeTileArt id={id} theme={theme} size={40} />
                    ) : (
                      <span
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: isActive ? 'var(--accent)' : 'var(--border-strong)',
                        }}
                      />
                    )}
                  </button>
                  <span className={`lock-slot-cat ${isActive ? 'active' : ''}`}>{cat.label}</span>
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
              {status.text || stepPrompt}
            </div>
          )}

          <div className="picture-grid" role="group" aria-label={`${activeCategory.label} choices`}>
            {currentItems.map((pic) => (
              <button
                key={pic.id}
                type="button"
                className="picture-tile"
                disabled={checkingCloud}
                onClick={() => void handleTapPicture(pic.id, pic.label)}
                aria-label={pic.label}
              >
                <PasscodeTileArt id={pic.id} theme={theme} size={46} />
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
              {entered.length > 0 && (
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={checkingCloud}
                  onClick={() => {
                    clearPendingTimer();
                    activeLookupRef.current++;
                    soundEngine.playTap();
                    setEntered([]);
                    setStatus({ tone: 'neutral', text: '' });
                  }}
                >
                  Clear
                </button>
              )}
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
                <span>New kid</span>
              </button>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
              {!isFamilyClaimed && profiles.length > 0 && (
                <button
                  type="button"
                  className="btn-soft"
                  style={{ minBlockSize: 40, paddingInline: 14, fontSize: '0.88rem' }}
                  disabled={checkingCloud}
                  onClick={() => {
                    clearPendingTimer();
                    soundEngine.playTap();
                    onOpenGrownUpClaim();
                  }}
                >
                  <UiIcon name="key" size={16} />
                  <span>Claim family account</span>
                </button>
              )}
              <button
                type="button"
                className="btn-quiet"
                disabled={checkingCloud}
                onClick={() => {
                  clearPendingTimer();
                  soundEngine.playTap();
                  onOpenGrownUpSignIn();
                }}
              >
                <UiIcon name="lock" size={16} />
                <span>Grown-up sign in</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
