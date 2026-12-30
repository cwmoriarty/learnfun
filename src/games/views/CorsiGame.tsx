import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32, shuffleSeeded } from '../generators/rng';
import { soundEngine } from '../../engine/audio';

/** Classic irregular 9-block Corsi board coordinates (% x, % y) */
const CORSI_BLOCKS = [
  { id: 0, x: 16, y: 18 },
  { id: 1, x: 52, y: 14 },
  { id: 2, x: 84, y: 20 },
  { id: 3, x: 26, y: 46 },
  { id: 4, x: 64, y: 42 },
  { id: 5, x: 14, y: 78 },
  { id: 6, x: 46, y: 74 },
  { id: 7, x: 76, y: 68 },
  { id: 8, x: 86, y: 44 },
];

export function CorsiGame({
  difficulty,
  voiceNarration,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  // Backward Corsi starts at tier 5 (classic central-executive working memory probe)
  const backward = difficulty >= 5 && puzzleSeed % 2 === 1;
  const span = Math.max(
    2,
    Math.min(
      backward ? 5 : 7,
      backward ? 2 + Math.floor((difficulty - 4) / 2) : 2 + Math.floor(difficulty / 2)
    )
  );

  const sequence = useMemo(() => {
    const rng = mulberry32(puzzleSeed * 8111 + difficulty * 23);
    const ids = CORSI_BLOCKS.map((b) => b.id);
    return shuffleSeeded(rng, ids).slice(0, span);
  }, [difficulty, puzzleSeed, span]);

  const expected = useMemo(
    () => (backward ? [...sequence].reverse() : sequence),
    [backward, sequence]
  );

  const [phase, setPhase] = useState<'showing' | 'input' | 'done'>('showing');
  const [litBlock, setLitBlock] = useState<number | null>(null);
  const [entered, setEntered] = useState<number[]>([]);
  const [replays, setReplays] = useState(0);

  const inputStartRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    let cancelled = false;
    setPhase('showing');
    setEntered([]);
    setLitBlock(null);
    firstMoveRef.current = null;

    const timers: number[] = [];
    const stepMs = 760;

    sequence.forEach((blockId, idx) => {
      const t1 = window.setTimeout(() => {
        if (cancelled) return;
        setLitBlock(blockId);
        soundEngine.playStep(idx);
      }, 450 + idx * stepMs);

      const t2 = window.setTimeout(() => {
        if (cancelled) return;
        setLitBlock(null);
      }, 450 + idx * stepMs + 500);

      timers.push(t1, t2);
    });

    const tEnd = window.setTimeout(() => {
      if (cancelled) return;
      setPhase('input');
      inputStartRef.current = performance.now();
      if (voiceNarration) {
        soundEngine.speak(backward ? 'Now tap them backwards, last to first.' : 'Your turn. Tap in order.');
      }
    }, 450 + sequence.length * stepMs + 150);
    timers.push(tEnd);

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [sequence, replays, backward, voiceNarration]);

  const handleTapBlock = (blockId: number) => {
    if (phase !== 'input') return;
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - inputStartRef.current;
      onFirstInteract?.();
    }

    const nextIdx = entered.length;
    const nextEntered = [...entered, blockId];
    setEntered(nextEntered);
    soundEngine.playStep(nextIdx);

    if (blockId !== expected[nextIdx]) {
      soundEngine.playNeutralTryAgain();
      setPhase('done');
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: false,
          rtMs: Math.round(now - inputStartRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - inputStartRef.current),
          attempts: nextEntered.length,
          hintsUsed: hintLevel + replays,
          errorType: 'order_error',
          meta: {
            span,
            backward,
            matchedBeforeError: nextIdx,
          },
        });
      }, 450);
      return;
    }

    if (nextEntered.length === expected.length) {
      soundEngine.playSuccess();
      setPhase('done');
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: Math.round(now - inputStartRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - inputStartRef.current),
          attempts: nextEntered.length,
          hintsUsed: hintLevel + replays,
          errorType: 'none',
          meta: {
            span,
            backward,
            achievedForwardSpan: backward ? 0 : span,
            achievedBackwardSpan: backward ? span : 0,
          },
        });
      }, 420);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      {/* Visual direction ribbon for pre-readers */}
      <div
        className={`feedback-banner ${backward ? 'warn' : 'good'}`}
        role="status"
        style={{ fontWeight: 500 }}
      >
        <span aria-hidden="true" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
          {backward ? '←' : '→'}
        </span>
        <span>
          {phase === 'showing'
            ? backward
              ? `Backwards (${span}) · Watch first, then last to first`
              : `Forward (${span}) · Watch closely`
            : phase === 'input'
              ? backward
                ? `Tap backwards (${entered.length}/${span})`
                : `Tap same order (${entered.length}/${span})`
              : 'Done'}
        </span>
      </div>

      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 560,
          height: 368,
          borderRadius: 'var(--radius-card)',
          background: 'var(--surface-raised)',
          border: 'var(--border-width) solid var(--border-strong)',
        }}
        role="group"
        aria-label="Corsi spatial memory blocks"
      >
        {CORSI_BLOCKS.map((block) => {
          const isLit = litBlock === block.id;
          const tappedOrder = entered.indexOf(block.id);
          const showHintFirst =
            hintLevel >= 1 && phase === 'input' && entered.length === 0 && expected[0] === block.id;

          return (
            <button
              key={block.id}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handleTapBlock(block.id)}
              aria-label={`Memory block ${block.id + 1}`}
              style={{
                position: 'absolute',
                left: `${block.x}%`,
                top: `${block.y}%`,
                transform: 'translate(-50%, -50%)',
                width: 'clamp(56px, 14vw, 72px)',
                height: 'clamp(56px, 14vw, 72px)',
                borderRadius: 'var(--radius-tile)',
                background: isLit
                  ? 'var(--accent)'
                  : tappedOrder !== -1
                    ? 'var(--accent-tint)'
                    : 'var(--surface-tray)',
                borderWidth: showHintFirst || isLit ? 3 : 2,
                borderColor:
                  showHintFirst || isLit || tappedOrder !== -1 ? 'var(--accent)' : 'var(--border-strong)',
                color: isLit ? 'var(--on-accent)' : 'var(--ink)',
                fontWeight: 600,
                fontSize: '1.2rem',
              }}
            >
              {tappedOrder !== -1 ? tappedOrder + 1 : ''}
            </button>
          );
        })}
      </div>

      {hintLevel >= 1 && phase === 'input' && replays < 1 && (
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setReplays((r) => r + 1)}
        >
          Replay pattern once
        </button>
      )}
    </div>
  );
}
