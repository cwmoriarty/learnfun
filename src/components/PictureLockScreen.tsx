import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChildProfile, FamilySpace, ThemeId } from '../types/models';
import {
  LEGACY_PASSWORD_LENGTH,
  PASSCODE_CATEGORIES,
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  authenticatePictureSequence,
  decodePasscodeNumber,
  formatPasscodeNumberInput,
  getShuffledCategoryItems,
  getShuffledPictures,
} from '../engine/pictureAuth';
import { loginWithPasscodeInCloud } from '../engine/cloudSync';
import { PictureArt, UiIcon } from './Icons';
import { PasscodeTileArt } from './PasscodeArt';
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
  theme,
  shuffleGrid,
  onLoginChild,
  onLoginParent,
  onCloudLogin,
  onOpenOnboarding,
  onOpenJoinSync,
  onRequestParentRecovery,
}: PictureLockScreenProps) {
  const hasLegacyProfile = profiles.some((p) => p.pictureSequence.length === LEGACY_PASSWORD_LENGTH);
  const allLegacyOnly = profiles.length > 0 && profiles.every((p) => p.pictureSequence.length === LEGACY_PASSWORD_LENGTH);

  const [entered, setEntered] = useState<string[]>([]);
  const [showPicturePadOnEmpty, setShowPicturePadOnEmpty] = useState(false);
  const [signInMode, setSignInMode] = useState<'kid' | 'parent' | 'number'>('kid');
  const [numberInput, setNumberInput] = useState('');
  const [legacyMode, setLegacyMode] = useState(allLegacyOnly);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const [status, setStatus] = useState<{ tone: 'neutral' | 'warn' | 'good'; text: string }>({
    tone: 'neutral',
    text: '',
  });
  const [gridSeed, setGridSeed] = useState(1);
  const timerRef = useRef<number | null>(null);
  const activeLookupRef = useRef(0);

  const reverseMode = signInMode === 'parent';
  const numberMode = signInMode === 'number' && !legacyMode;
  const showingPad = profiles.length > 0 || showPicturePadOnEmpty;
  const targetLength = legacyMode ? LEGACY_PASSWORD_LENGTH : PASSWORD_LENGTH;

  // Ordered categories for the 5-step ST Math passcode (reversed for Parent Mode)
  const orderedCategories = useMemo(
    () => (reverseMode ? [...PASSCODE_CATEGORIES].reverse() : [...PASSCODE_CATEGORIES]),
    [reverseMode]
  );

  const activeStepIndex = Math.min(entered.length, targetLength - 1);
  const activeCategory = orderedCategories[activeStepIndex];

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  useEffect(() => {
    if (allLegacyOnly) setLegacyMode(true);
  }, [allLegacyOnly]);

  const currentItems = useMemo(() => {
    if (legacyMode) {
      return shuffleGrid ? getShuffledPictures(gridSeed) : PASSWORD_PICTURES;
    }
    const catIdx = reverseMode ? PASSWORD_LENGTH - 1 - activeStepIndex : activeStepIndex;
    return shuffleGrid
      ? getShuffledCategoryItems(catIdx, gridSeed)
      : PASSCODE_CATEGORIES[catIdx].items;
  }, [legacyMode, shuffleGrid, gridSeed, reverseMode, activeStepIndex]);

  const submitSequence = async (seq: string[], clearAfterFail: boolean) => {
    // 1. Instant local offline check first
    if (profiles.length > 0) {
      const match = authenticatePictureSequence(seq, profiles, familySalt);
      if (match.kind === 'child') {
        soundEngine.playSuccess();
        setStatus({ tone: 'good', text: `Hi, ${match.profile.name}` });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setEntered([]);
          setNumberInput('');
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
          setNumberInput('');
          onLoginParent(match.profile);
        }, 280);
        return;
      }
    }

    // 2. Central Cloudflare D1 lookup so passcodes work across any device
    const lookupToken = ++activeLookupRef.current;
    setCheckingCloud(true);
    setStatus({ tone: 'neutral', text: 'Checking your passcode…' });

    const remote = await loginWithPasscodeInCloud(seq);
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
        setNumberInput('');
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
          : 'Passcode not found. Try again.',
    });
    if (clearAfterFail) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setEntered([]);
        if (shuffleGrid) setGridSeed((s) => s + 1);
      }, 900);
    }
  };

  const handleTapPicture = async (picId: string, label: string) => {
    if (checkingCloud || entered.length >= targetLength) return;
    clearPendingTimer();
    soundEngine.playStep(entered.length);
    soundEngine.speak(label);

    const next = [...entered, picId];
    setEntered(next);
    setStatus({ tone: 'neutral', text: '' });

    if (next.length < targetLength) return;
    await submitSequence(next, true);
  };

  const handleNumberSignIn = async (asParent: boolean) => {
    if (checkingCloud) return;
    clearPendingTimer();
    const decoded = decodePasscodeNumber(numberInput);
    if (!decoded) {
      soundEngine.playNeutralTryAgain();
      setStatus({ tone: 'warn', text: 'Enter a valid 7-digit passcode number.' });
      return;
    }
    const seq = asParent ? [...decoded].reverse() : decoded;
    await submitSequence(seq, false);
  };

  const isKawaii = theme === 'kawaii70s';
  const isBauhaus = theme === 'bauhaus';
  const stepPrompt = legacyMode
    ? 'Tap your 4 pictures in order'
    : `${activeStepIndex + 1} of ${PASSWORD_LENGTH} · ${activeCategory.prompt}`;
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
        ? status.text === 'Try again'
          ? 'Try again! Take your time.'
          : status.text
        : legacyMode
          ? 'Tap your 4 pictures in order!'
          : `Step ${activeStepIndex + 1}: ${activeCategory.prompt}!`;

  // =========================================================================
  // Welcome Cover (no local players yet) — Kawaii surrounds, NOT a lineup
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
                  message="Pick 5 secret pictures to play on any device!"
                  subtext="Animal, food, vehicle, letter, and clothing."
                />
              ) : (
                <div className="welcome-card-copy">
                  <div className="welcome-mini-crest" aria-hidden="true">
                    <PasscodeTileArt id="an_fox" theme={theme} size={28} />
                    <PasscodeTileArt id="fd_pizza" theme={theme} size={28} />
                    <PasscodeTileArt id="vh_rocket" theme={theme} size={28} />
                    <PasscodeTileArt id="cl_crown" theme={theme} size={28} />
                  </div>
                  <p className="welcome-card-headline">
                    Pick 5 pictures as your key
                  </p>
                  <p className="welcome-card-sub">
                    Animal, food, vehicle, letter, and clothing — works on any device.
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
  // 5-Step ST Math Picture Password Board (with Parent reverse & v1 fallback)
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
            <h1>
              {numberMode
                ? 'Passcode number'
                : reverseMode && !legacyMode
                  ? 'Parent Mode'
                  : 'Tap your pictures'}
            </h1>
            {!isBauhaus && <KawaiiTitleSparkle color="#f59aa0" size={14} />}
          </div>
          {!legacyMode && (
            <div className="segmented" role="group" aria-label="Sign-in method">
              <button
                type="button"
                aria-pressed={signInMode === 'kid'}
                disabled={checkingCloud}
                onClick={() => {
                  soundEngine.playTap();
                  setSignInMode('kid');
                  setEntered([]);
                  setStatus({ tone: 'neutral', text: '' });
                }}
              >
                Kid sign-in
              </button>
              <button
                type="button"
                aria-pressed={signInMode === 'parent'}
                disabled={checkingCloud}
                onClick={() => {
                  soundEngine.playTap();
                  setSignInMode('parent');
                  setEntered([]);
                  setStatus({ tone: 'neutral', text: '' });
                }}
              >
                Parent (reverse)
              </button>
              <button
                type="button"
                aria-pressed={signInMode === 'number'}
                disabled={checkingCloud}
                onClick={() => {
                  soundEngine.playTap();
                  setSignInMode('number');
                  setEntered([]);
                  setStatus({ tone: 'neutral', text: '' });
                }}
              >
                Number
              </button>
            </div>
          )}
        </div>

        <div className="tray" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {numberMode ? (
            <form
              className="number-signin-box"
              onSubmit={(e) => {
                e.preventDefault();
                void handleNumberSignIn(false);
              }}
            >
              <label htmlFor="passcode-number-input" style={{ fontWeight: 500, fontSize: '1rem' }}>
                Enter the 7-digit passcode number
              </label>
              <input
                id="passcode-number-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000-0000"
                maxLength={8}
                value={numberInput}
                disabled={checkingCloud}
                onChange={(e) => {
                  setNumberInput(formatPasscodeNumberInput(e.target.value));
                  setStatus({ tone: 'neutral', text: '' });
                }}
                className="number-signin-input tabular"
                autoFocus
              />
              {status.text && (
                <div
                  className={`lock-status ${status.tone !== 'neutral' ? status.tone : ''}`}
                  role="status"
                  aria-live="polite"
                >
                  {status.text}
                </div>
              )}
              <div className="welcome-actions">
                <button
                  type="submit"
                  className="btn-primary welcome-cta"
                  disabled={checkingCloud || decodePasscodeNumber(numberInput) === null}
                >
                  {checkingCloud ? 'Checking…' : 'Sign in as student'}
                </button>
                <button
                  type="button"
                  className="btn-soft welcome-cta"
                  disabled={checkingCloud || decodePasscodeNumber(numberInput) === null}
                  onClick={() => void handleNumberSignIn(true)}
                >
                  <UiIcon name="lock" size={18} />
                  <span>Sign in as parent</span>
                </button>
              </div>
            </form>
          ) : (
            <>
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
                    !checkingCloud && status.tone === 'neutral' && !legacyMode
                      ? reverseMode
                        ? 'Enter your child’s 5 pictures backwards.'
                        : 'Animal · Food · Vehicle · Letter · Clothing'
                      : undefined
                  }
                />
              )}

              {/* 5 category-labeled slots (or 4 slots in legacy mode) */}
              <div className="lock-slots" aria-label="Entered picture sequence">
                {Array.from({ length: targetLength }).map((_, idx) => {
                  const id = entered[idx];
                  const isActive = !checkingCloud && idx === entered.length;
                  const catLabel = legacyMode ? `${idx + 1}` : orderedCategories[idx].label;
                  return (
                    <div key={idx} className="lock-slot-wrap">
                      <button
                        type="button"
                        className={`lock-slot ${id ? 'filled' : ''} ${isActive ? 'active' : ''} ${status.tone === 'warn' && id ? 'error' : ''}`}
                        disabled={!id || checkingCloud}
                        onClick={() => {
                          soundEngine.playTap();
                          setEntered((prev) => prev.slice(0, idx));
                          setStatus({ tone: 'neutral', text: '' });
                        }}
                        aria-label={id ? `Change ${catLabel} slot` : `${catLabel} slot`}
                        style={{ padding: 0 }}
                      >
                        {id ? (
                          <PasscodeTileArt id={id} theme={theme} size={50} />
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
                      <span className={`lock-slot-cat ${isActive ? 'active' : ''}`}>{catLabel}</span>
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

              <div className="picture-grid" role="group" aria-label={legacyMode ? 'Picture password board' : `${activeCategory.label} choices`}>
                {currentItems.map((pic) => (
                  <button
                    key={pic.id}
                    type="button"
                    className="picture-tile"
                    disabled={checkingCloud}
                    onClick={() => void handleTapPicture(pic.id, pic.label)}
                    aria-label={pic.label}
                  >
                    {legacyMode ? (
                      <PictureArt id={pic.id} theme={theme} size={62} />
                    ) : (
                      <PasscodeTileArt id={pic.id} theme={theme} size={62} />
                    )}
                    <span className="picture-tile-label">{pic.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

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
                    setSignInMode('kid');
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
                  setStatus({ tone: 'neutral', text: '' });
                }}
              >
                Clear
              </button>
              {hasLegacyProfile && (
                <button
                  type="button"
                  className="btn-quiet"
                  disabled={checkingCloud}
                  onClick={() => {
                    soundEngine.playTap();
                    setLegacyMode((v) => !v);
                    setSignInMode('kid');
                    setEntered([]);
                    setStatus({ tone: 'neutral', text: '' });
                  }}
                >
                  {legacyMode ? 'Use 5-step key' : 'Use 4-picture key'}
                </button>
              )}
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
