import { useEffect, useRef, useState } from 'react';
import type {
  ChildProfile,
  GameComponentProps,
  GameId,
  GameTrialResult,
  TrialRecord,
} from '../types/models';
import {
  classifyResponseEffort,
  ratingToDifficulty,
  type FlowWaveStep,
} from '../engine/adaptive';
import { GAME_BY_ID } from '../games/registry';
import { soundEngine } from '../engine/audio';
import { pickOffScreenQuest, resolveActiveWorld } from '../engine/worlds';
import { UiIcon } from './Icons';
import { WorldBackdrop, WorldEmblem } from './WorldArt';
import { ErrorBoundary } from './ErrorBoundary';
import { GameHowToPlayModal } from './GameHowToPlayModal';
import { CalmCornerModal } from './CalmCornerModal';
import { KawaiiGuideBubble, type KawaiiMood } from './KawaiiGuide';

import { MatricesGame } from '../games/views/MatricesGame';
import { BalanceGame } from '../games/views/BalanceGame';
import { TowerGame } from '../games/views/TowerGame';
import { CardSortGame } from '../games/views/CardSortGame';
import { CorsiGame } from '../games/views/CorsiGame';
import { FlankerGame } from '../games/views/FlankerGame';
import { InhibitionGame } from '../games/views/InhibitionGame';
import { BlockDesignGame } from '../games/views/BlockDesignGame';
import { SlidingGame } from '../games/views/SlidingGame';
import { MastermindGame } from '../games/views/MastermindGame';
import { SudokuGame } from '../games/views/SudokuGame';
import { TrailsGame } from '../games/views/TrailsGame';
import { FeelingsGame } from '../games/views/FeelingsGame';
import { PerspectiveGame } from '../games/views/PerspectiveGame';

const GAME_COMPONENTS: Record<GameId, React.ComponentType<GameComponentProps>> = {
  matrices: MatricesGame,
  balance: BalanceGame,
  tower: TowerGame,
  cardsort: CardSortGame,
  corsi: CorsiGame,
  flanker: FlankerGame,
  inhibition: InhibitionGame,
  blocks: BlockDesignGame,
  sliding: SlidingGame,
  mastermind: MastermindGame,
  sudoku: SudokuGame,
  trails: TrailsGame,
  feelings: FeelingsGame,
  perspective: PerspectiveGame,
};

function getMaxHintsForGame(gameId: GameId, difficulty: number): number {
  // Hide Hint in fast-response inhibitory tasks where hints are irrelevant; allow 1 replay hint in Corsi
  if (gameId === 'inhibition' || gameId === 'flanker') return 0;
  if (gameId === 'cardsort' && difficulty <= 4) return 0; // Rule already shown explicitly
  if (
    gameId === 'matrices' ||
    gameId === 'tower' ||
    gameId === 'mastermind' ||
    gameId === 'blocks' ||
    gameId === 'sliding'
  ) {
    return 2;
  }
  return 1;
}

const METACOGNITIVE_STRATEGIES = [
  { id: 'looked_closely', label: 'Looked closely' },
  { id: 'small_step', label: 'One small step' },
  { id: 'used_clue', label: 'Used a clue' },
  { id: 'took_breath', label: 'Took a breath' },
] as const;

function MiniMarbleJar({
  filled,
  threshold,
  pulse,
}: {
  filled: number;
  threshold: number;
  pulse: boolean;
}) {
  const count = Math.min(threshold, filled);
  const colors = [
    'var(--accent)',
    'var(--piece-yellow)',
    'var(--piece-blue)',
    'var(--piece-red)',
    'var(--piece-orange)',
    'var(--piece-purple)',
  ];
  const slots = [
    [13, 30],
    [21, 30],
    [29, 30],
    [17, 23],
    [25, 23],
    [13, 16],
    [21, 16],
    [29, 16],
  ];

  return (
    <div
      className={`mini-jar-pill ${pulse ? 'pulse' : ''}`}
      title={`${count} of ${threshold} marbles to a new toy`}
      aria-label={`${count} of ${threshold} marbles to a new toy`}
    >
      <svg width="32" height="38" viewBox="0 0 42 44" aria-hidden="true">
        <rect
          x="11"
          y="2"
          width="20"
          height="5"
          rx="2"
          fill="var(--surface-tray-edge)"
          stroke="var(--ink)"
          strokeWidth="1.4"
        />
        <path
          d="M8 8 H34 V34 A6 6 0 0 1 28 40 H14 A6 6 0 0 1 8 34 Z"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        {Array.from({ length: count }).map((_, idx) => {
          const [cx, cy] = slots[idx % slots.length];
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="4.2"
              fill={colors[idx % colors.length]}
              stroke="var(--ink)"
              strokeWidth="1"
            />
          );
        })}
      </svg>
      <span className="tabular" style={{ fontSize: '0.98rem', fontWeight: 600 }}>
        {count}/{threshold}
      </span>
    </div>
  );
}

interface GameSessionShellProps {
  profile: ChildProfile;
  sessionId: string;
  sessionStartMs: number;
  mode: { kind: 'flow'; steps: FlowWaveStep[] } | { kind: 'single'; gameId: GameId };
  onRecordTrial: (trial: TrialRecord, earnedMarble: boolean, earnedHardSolve: boolean) => void;
  onExit: () => void;
  onOpenFreePlay: () => void;
}

export function GameSessionShell({
  profile,
  sessionId,
  sessionStartMs,
  mode,
  onRecordTrial,
  onExit,
  onOpenFreePlay,
}: GameSessionShellProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [puzzleSeed, setPuzzleSeed] = useState(() => Math.floor(Date.now() % 100000));
  const [hintLevel, setHintLevel] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [breathPause, setBreathPause] = useState(false);
  const [jarPulse, setJarPulse] = useState(false);
  const [betweenState, setBetweenState] = useState<{
    message: string;
    tone: 'good' | 'neutral' | 'warn';
    finishedFlow?: boolean;
    retrySameStep?: boolean;
    showReflection?: boolean;
  } | null>(null);
  const [pickedStrategy, setPickedStrategy] = useState<string | null>(null);
  const [pendingSunset, setPendingSunset] = useState(false);
  const [sunsetReached, setSunsetReached] = useState(false);
  const [calmOpen, setCalmOpen] = useState(false);

  const activeWorld = resolveActiveWorld(profile.activeWorldId, profile.totalDeliberateSolves);
  const offScreenQuest = pickOffScreenQuest(activeWorld, profile.totalDeliberateSolves + stepIdx);

  // Lock single-game difficulty for the active puzzle so rating changes after onComplete
  // NEVER remount a live puzzle underneath the open feedback banner.
  const [lockedSingleDifficulty, setLockedSingleDifficulty] = useState<number>(() =>
    mode.kind === 'single'
      ? ratingToDifficulty(profile.domainSkills[GAME_BY_ID[mode.gameId].domain].rating)
      : 1
  );

  const breathTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (breathTimerRef.current !== null) window.clearTimeout(breathTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      soundEngine.stopSpeaking();
    };
  }, []);

  const activeStep: FlowWaveStep =
    mode.kind === 'flow'
      ? mode.steps[Math.min(stepIdx, mode.steps.length - 1)]
      : {
          gameId: mode.gameId,
          domain: GAME_BY_ID[mode.gameId].domain,
          difficulty: lockedSingleDifficulty,
          waveSlot: 'stretch',
          label: 'Practice',
        };

  const meta = GAME_BY_ID[activeStep.gameId];
  const ActiveGame = GAME_COMPONENTS[activeStep.gameId];
  const maxHints = getMaxHintsForGame(activeStep.gameId, activeStep.difficulty);
  const isSelGame = activeStep.gameId === 'feelings' || activeStep.gameId === 'perspective';

  useEffect(() => {
    // SEL games own their full story + question read-aloud; avoid cancelling it from the shell
    if (!isSelGame) {
      soundEngine.speak(meta.shortCue);
    }
  }, [meta.shortCue, puzzleSeed, isSelGame]);

  const handleRapidWarning = () => {
    soundEngine.playBreathPause();
    setBreathPause(true);
    if (breathTimerRef.current !== null) window.clearTimeout(breathTimerRef.current);
    breathTimerRef.current = window.setTimeout(() => {
      breathTimerRef.current = null;
      setBreathPause(false);
    }, 1650);
  };

  const handleTrialComplete = (result: GameTrialResult) => {
    // Fast-response inhibition/flanker tasks keep a flat 280ms floor so healthy 500-800ms
    // pediatric RTs on higher tiers are never misclassified as rapid guesses.
    const isFastAttentionTask = activeStep.gameId === 'flanker' || activeStep.gameId === 'inhibition';
    const minPlausibleMs = isFastAttentionTask
      ? meta.baseMinPlausibleMs
      : meta.baseMinPlausibleMs + activeStep.difficulty * 70;

    const guessClass = classifyResponseEffort({
      rtMs: result.rtMs,
      firstMoveMs: result.firstMoveMs,
      correct: result.correct,
      attempts: result.attempts,
      minPlausibleMs,
      forcedRapidFlag: result.forcedRapidFlag,
    });

    const elapsedMin = Math.floor((Date.now() - sessionStartMs) / 60000);
    const trial: TrialRecord = {
      id: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      profileId: profile.id,
      sessionId,
      sessionMinute: elapsedMin,
      gameId: activeStep.gameId,
      domain: activeStep.domain,
      difficulty: activeStep.difficulty,
      waveSlot: mode.kind === 'flow' ? activeStep.waveSlot : 'free_pick',
      correct: result.correct,
      rtMs: result.rtMs,
      firstMoveMs: result.firstMoveMs,
      attempts: result.attempts,
      hintsUsed: result.hintsUsed,
      guessClass,
      errorType: result.errorType,
      meta: result.meta,
      timestamp: Date.now(),
    };

    const earnedMarble =
      result.correct && (guessClass === 'deliberate' || guessClass === 'uncertain');
    const earnedHardSolve =
      earnedMarble &&
      activeStep.difficulty >= ratingToDifficulty(profile.domainSkills[activeStep.domain].rating) &&
      result.hintsUsed === 0;

    onRecordTrial(trial, earnedMarble, earnedHardSolve);

    if (earnedMarble) {
      setJarPulse(true);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => {
        pulseTimerRef.current = null;
        setJarPulse(false);
      }, 650);
    }

    if (profile.settings.sunsetMinutes > 0 && elapsedMin >= profile.settings.sunsetMinutes) {
      setPendingSunset(true);
    }

    if (guessClass === 'rapid_guess') {
      setBetweenState({
        message: 'Too fast. Look closely, then try a fresh one.',
        tone: 'warn',
        retrySameStep: true,
      });
      return;
    }

    setPickedStrategy(null);
    const isLastFlowStep = mode.kind === 'flow' && stepIdx + 1 >= mode.steps.length;
    if (isLastFlowStep) {
      setBetweenState({
        message: result.correct
          ? 'All 6 solved! Your brain got a great workout.'
          : 'All 6 done! Nice persistence.',
        tone: 'good',
        finishedFlow: true,
        showReflection: true,
      });
    } else if (result.correct) {
      const stretchCheers = [
        'Tricky one — you cracked it! +1 marble.',
        'Great thinking on a tough puzzle! +1 marble.',
        'You figured it out! +1 marble.',
      ];
      const steadyCheers = [
        'Nice thinking! +1 marble.',
        'Smooth solve! +1 marble.',
        'Spot on! +1 marble.',
        'In the zone! +1 marble.',
      ];
      const pool = earnedHardSolve ? stretchCheers : steadyCheers;
      const cheer = pool[(puzzleSeed + stepIdx) % pool.length];
      setBetweenState({
        message:
          guessClass === 'lucky_fast'
            ? 'Super quick! Let us try a trickier one.'
            : cheer,
        tone: 'good',
        showReflection: earnedHardSolve,
      });
    } else {
      setBetweenState({
        message: 'Good try — every puzzle builds your brain.',
        tone: 'neutral',
      });
    }
  };

  const advanceToFreshPuzzle = (advanceFlowStep: boolean) => {
    setBetweenState(null);
    setHintLevel(0);
    if (mode.kind === 'flow') {
      if (advanceFlowStep) {
        if (stepIdx + 1 >= mode.steps.length) {
          onExit();
          return;
        }
        setStepIdx((i) => i + 1);
      }
    } else {
      setLockedSingleDifficulty(
        ratingToDifficulty(profile.domainSkills[GAME_BY_ID[mode.gameId].domain].rating)
      );
    }
    setPuzzleSeed((s) => s + 137);
  };

  const handleNext = () => {
    soundEngine.playTap();
    if (breathTimerRef.current !== null) {
      window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = null;
      setBreathPause(false);
    }
    if (pendingSunset) {
      setPendingSunset(false);
      setBetweenState(null);
      setSunsetReached(true);
      return;
    }
    const shouldAdvance = !betweenState?.retrySameStep;
    advanceToFreshPuzzle(shouldAdvance);
  };

  // Allow Enter key to advance calmly once feedback banner is visible
  useEffect(() => {
    if (!betweenState || helpOpen || sunsetReached) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.defaultPrevented) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') return;
        e.preventDefault();
        if (betweenState.finishedFlow) onExit();
        else handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [betweenState, helpOpen, sunsetReached, pendingSunset, stepIdx]);

  const isKawaii = profile.settings.theme === 'kawaii70s';

  if (sunsetReached) {
    return (
      <div className="stage-shell">
        <div
          className="card-raised"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 'var(--space-4)',
            padding: 'var(--space-8)',
          }}
        >
          <h1>Time for a break</h1>
          {isKawaii ? (
            <KawaiiGuideBubble
              theme={profile.settings.theme}
              character="poko"
              mood="calm"
              message="Great work today! Your marbles and toys are saved for next time."
            />
          ) : (
            <p style={{ color: 'var(--ink-secondary)', maxWidth: 420 }}>
              Your marbles and toys are saved for next time.
            </p>
          )}
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn-primary" onClick={onExit}>
              Done for now
            </button>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                setSunsetReached(false);
                advanceToFreshPuzzle(true);
              }}
            >
              One more
            </button>
          </div>
        </div>
      </div>
    );
  }

  const momoCueMood: KawaiiMood = betweenState
    ? betweenState.tone === 'good'
      ? 'happy'
      : betweenState.tone === 'warn'
        ? 'calm'
        : 'guide'
    : hintLevel > 0
      ? 'idea'
      : 'curious';

  const listenButton = (
    <button
      type="button"
      className="btn-quiet"
      onClick={() => soundEngine.speakNow(meta.shortCue)}
      aria-label="Read directions aloud"
      title="Read aloud"
      style={{ minBlockSize: 42, minInlineSize: 42, padding: '6px 14px', fontSize: '0.92rem' }}
    >
      <UiIcon name="sound_on" size={18} />
      <span>Listen</span>
    </button>
  );

  return (
    <div className="stage-shell">
      <div className="stage-header">
        <button
          type="button"
          className="home-icon-btn"
          onClick={onExit}
          aria-label="Playroom"
          title="Playroom"
        >
          <UiIcon name="home" size={22} />
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <h1 style={{ fontSize: 'clamp(1.35rem, 2.4vw, 1.7rem)' }}>{meta.title}</h1>
          {mode.kind === 'flow' ? (
            <div className="wave-dots" aria-label={`Puzzle ${stepIdx + 1} of ${mode.steps.length}`}>
              {mode.steps.map((s, i) => (
                <span
                  key={i}
                  className={`wave-dot ${i < stepIdx ? 'done' : i === stepIdx ? 'current' : ''}`}
                  title={s.label}
                />
              ))}
            </div>
          ) : (
            <span className="tabular" style={{ fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
              Level {activeStep.difficulty}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <MiniMarbleJar
            filled={profile.marblesTowardCapsule}
            threshold={profile.nextCapsuleThreshold}
            pulse={jarPulse}
          />
          <span
            className="world-pill-mini"
            style={{ background: activeWorld.tint, borderColor: activeWorld.border, color: activeWorld.accent }}
            title={`Adventure World: ${activeWorld.name}`}
          >
            <WorldEmblem id={activeWorld.id} size={20} />
            <span>{activeWorld.shortName}</span>
          </span>
          <button
            type="button"
            className="btn-soft"
            style={{ minHeight: 40, paddingInline: 12, fontSize: '0.86rem' }}
            onClick={() => {
              soundEngine.playBreathPause();
              setCalmOpen(true);
            }}
            aria-label="Open Calm Corner"
            title="Calm Corner breathing break"
          >
            <span>Calm</span>
          </button>
          <button
            type="button"
            className="btn-quiet"
            onClick={() => {
              soundEngine.playTap();
              setHelpOpen(true);
            }}
            aria-label="How to play"
            title="How to play"
          >
            <UiIcon name="help" size={22} />
          </button>
          {maxHints > 0 && (
            <button
              type="button"
              className="btn-soft"
              disabled={hintLevel >= maxHints || betweenState !== null}
              onClick={() => {
                soundEngine.playTap();
                setHintLevel((h) => Math.min(maxHints, h + 1));
              }}
              aria-label="Hint"
            >
              <UiIcon name="hint" size={20} />
              <span>Hint</span>
            </button>
          )}
        </div>
      </div>

      {!isSelGame && (
        isKawaii ? (
          <KawaiiGuideBubble
            theme={profile.settings.theme}
            character="momo"
            mood={momoCueMood}
            tone={hintLevel > 0 && !betweenState ? 'idea' : 'neutral'}
            compact
            message={hintLevel > 0 && !betweenState ? `Clue on! ${meta.shortCue}` : meta.shortCue}
            action={listenButton}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-2)',
              flexWrap: 'wrap',
            }}
          >
            <p style={{ textAlign: 'center', color: 'var(--ink-secondary)', fontSize: '1.02rem', fontWeight: 500 }}>
              {meta.shortCue}
            </p>
            {listenButton}
          </div>
        )
      )}

      <div className="tray stage-board stage-board--world">
        <WorldBackdrop id={activeWorld.id} className="stage-world-backdrop" intensity="soft" />

        {breathPause && (
          <div className="breath-overlay" role="status" aria-live="polite">
            {isKawaii ? (
              <KawaiiGuideBubble
                theme={profile.settings.theme}
                character="poko"
                mood="calm"
                tone="warn"
                message="Hold on, look closely!"
                subtext="Take a slow breath. Guessing fast skips the marble."
              />
            ) : (
              <>
                <div className="breath-ring" />
                <h2>Hold on, look closely</h2>
                <p style={{ color: 'var(--ink-secondary)' }}>
                  Take a slow breath. Guessing fast skips the marble.
                </p>
              </>
            )}
          </div>
        )}

        <div className="stage-board-inner">
          <ErrorBoundary onReset={onExit}>
            <ActiveGame
              key={`${activeStep.gameId}-${puzzleSeed}-${activeStep.difficulty}`}
              difficulty={activeStep.difficulty}
              age={profile.age}
              theme={profile.settings.theme}
              tapToPlaceMode={profile.settings.tapToPlaceMode}
              voiceNarration={profile.settings.voiceNarration}
              hintLevel={hintLevel}
              puzzleSeed={puzzleSeed}
              onRapidGuessWarning={handleRapidWarning}
              onComplete={handleTrialComplete}
            />
          </ErrorBoundary>
        </div>
      </div>

      {/* Docked Between-Puzzle Tray (never pushes active board controls off-screen) */}
      {betweenState && (
        <div className="stage-between-dock" role="region" aria-label="Puzzle feedback">
          <div className="stage-between-row">
            {isKawaii ? (
              <KawaiiGuideBubble
                theme={profile.settings.theme}
                character="tama"
                mood={
                  betweenState.tone === 'good'
                    ? 'happy'
                    : betweenState.tone === 'warn'
                      ? 'calm'
                      : 'guide'
                }
                tone={betweenState.tone}
                compact
                live="polite"
                message={betweenState.message}
              />
            ) : (
              <div className={`feedback-banner ${betweenState.tone}`} role="status">
                {betweenState.message}
              </div>
            )}

            {!betweenState.finishedFlow && (
              <button
                type="button"
                className="btn-primary"
                style={{ minHeight: 50, paddingInline: 26, fontSize: '1.02rem', flexShrink: 0 }}
                onClick={handleNext}
              >
                {betweenState.retrySameStep ? 'Try a fresh one' : 'Next puzzle'}
              </button>
            )}
          </div>

          {betweenState.showReflection && (
            <div className="metacog-strip" role="group" aria-label="What helped your brain">
              <span className="metacog-label">
                {pickedStrategy ? 'Great brain habit!' : 'What helped?'}
              </span>
              {METACOGNITIVE_STRATEGIES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`metacog-chip ${pickedStrategy === s.id ? 'active' : ''}`}
                  aria-pressed={pickedStrategy === s.id}
                  onClick={() => {
                    soundEngine.playStep(METACOGNITIVE_STRATEGIES.indexOf(s));
                    setPickedStrategy(s.id);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          {betweenState.finishedFlow && (
            <div className="stage-between-flow-end">
              <div
                className="card"
                style={{
                  padding: 'var(--space-2) var(--space-3)',
                  background: activeWorld.tint,
                  borderColor: activeWorld.border,
                  textAlign: 'left',
                  flex: 1,
                  minWidth: 240,
                }}
              >
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: activeWorld.accent }}>
                  OFF-SCREEN QUEST · {activeWorld.name.toUpperCase()}
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem', marginTop: 2 }}>{offScreenQuest.title}</div>
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                  {offScreenQuest.prompt}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" className="btn-primary" style={{ minHeight: 48, paddingInline: 24 }} onClick={onExit}>
                  Playroom
                </button>
                <button type="button" className="btn-soft" style={{ minHeight: 48, paddingInline: 20 }} onClick={onOpenFreePlay}>
                  Free play
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <GameHowToPlayModal
        open={helpOpen}
        gameId={activeStep.gameId}
        theme={profile.settings.theme}
        onClose={() => setHelpOpen(false)}
      />

      <CalmCornerModal open={calmOpen} onClose={() => setCalmOpen(false)} />
    </div>
  );
}
