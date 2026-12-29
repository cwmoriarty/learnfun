import { useEffect, useState } from 'react';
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
import { UiIcon } from './Icons';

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
};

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
  const [breathPause, setBreathPause] = useState(false);
  const [betweenState, setBetweenState] = useState<{
    message: string;
    tone: 'good' | 'neutral' | 'warn';
    finishedFlow?: boolean;
  } | null>(null);
  const [sunsetReached, setSunsetReached] = useState(false);

  const activeStep: FlowWaveStep =
    mode.kind === 'flow'
      ? mode.steps[Math.min(stepIdx, mode.steps.length - 1)]
      : {
          gameId: mode.gameId,
          domain: GAME_BY_ID[mode.gameId].domain,
          difficulty: ratingToDifficulty(profile.domainSkills[GAME_BY_ID[mode.gameId].domain].rating),
          waveSlot: 'stretch',
          label: 'Practice',
        };

  const meta = GAME_BY_ID[activeStep.gameId];
  const ActiveGame = GAME_COMPONENTS[activeStep.gameId];

  useEffect(() => {
    soundEngine.speak(meta.shortCue);
  }, [meta.shortCue, puzzleSeed]);

  const handleRapidWarning = () => {
    soundEngine.playBreathPause();
    setBreathPause(true);
    window.setTimeout(() => setBreathPause(false), 1650);
  };

  const handleTrialComplete = (result: GameTrialResult) => {
    const minPlausibleMs = meta.baseMinPlausibleMs + activeStep.difficulty * 70;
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

    // Check Digital Sunset gentle wind-down off-ramp
    if (
      profile.settings.sunsetMinutes > 0 &&
      elapsedMin >= profile.settings.sunsetMinutes
    ) {
      setSunsetReached(true);
    }

    if (guessClass === 'rapid_guess') {
      setBetweenState({
        message: 'Too fast. Look closely, then pick.',
        tone: 'warn',
      });
      return;
    }

    const isLastFlowStep = mode.kind === 'flow' && stepIdx + 1 >= mode.steps.length;
    if (isLastFlowStep) {
      setBetweenState({
        message: result.correct
          ? 'All 6 done. Nice thinking.'
          : 'All 6 done. Good try.',
        tone: 'good',
        finishedFlow: true,
      });
    } else if (result.correct) {
      setBetweenState({
        message:
          guessClass === 'lucky_fast'
            ? 'Fast one. Let us try another.'
            : 'Nice thinking. +1 marble in your jar.',
        tone: 'good',
      });
    } else {
      setBetweenState({
        message: 'Good try. Ready for the next one.',
        tone: 'neutral',
      });
    }
  };

  const handleNext = () => {
    soundEngine.playTap();
    setBetweenState(null);
    setHintLevel(0);
    if (mode.kind === 'flow') {
      if (stepIdx + 1 >= mode.steps.length) {
        onExit();
        return;
      }
      setStepIdx((i) => i + 1);
    }
    setPuzzleSeed((s) => s + 137);
  };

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
          <p style={{ color: 'var(--ink-secondary)', maxWidth: 420 }}>
            Your marbles and toys are saved for next time.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn-primary" onClick={onExit}>
              Done for now
            </button>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => setSunsetReached(false)}
            >
              One more
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stage-shell">
      <div className="stage-header">
        <button type="button" className="btn-quiet" onClick={onExit}>
          <UiIcon name="back" />
          <span>Back</span>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <h1 style={{ fontSize: '1.25rem' }}>{meta.title}</h1>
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
            <span className="tabular" style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Level {activeStep.difficulty}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn-soft"
            disabled={hintLevel >= 2 || betweenState !== null}
            onClick={() => {
              soundEngine.playTap();
              setHintLevel((h) => Math.min(2, h + 1));
            }}
            aria-label="Hint"
          >
            <UiIcon name="hint" />
            <span>Hint</span>
          </button>
        </div>
      </div>

      <p style={{ textAlign: 'center', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
        {meta.shortCue}
      </p>

      <div className="tray stage-board">
        {breathPause && (
          <div className="breath-overlay" role="status" aria-live="polite">
            <div className="breath-ring" />
            <h2>Hold on, look closely</h2>
            <p style={{ color: 'var(--ink-secondary)' }}>
              Take a slow breath. Guessing fast skips the marble.
            </p>
          </div>
        )}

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

        {betweenState && (
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--space-3)',
              paddingTop: 'var(--space-3)',
              borderTop: 'var(--border-width) solid var(--border)',
            }}
          >
            <div className={`feedback-banner ${betweenState.tone}`} role="status">
              {betweenState.message}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
              {betweenState.finishedFlow ? (
                <>
                  <button type="button" className="btn-primary" onClick={onExit}>
                    Back
                  </button>
                  <button type="button" className="btn-soft" onClick={onOpenFreePlay}>
                    Free play
                  </button>
                </>
              ) : (
                <button type="button" className="btn-primary" onClick={handleNext}>
                  Next puzzle
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
