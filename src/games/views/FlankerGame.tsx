import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32, shuffleSeeded } from '../generators/rng';
import { soundEngine } from '../../engine/audio';

type Direction = 'left' | 'right';

interface FlankerTrial {
  center: Direction;
  flankers: Direction;
  congruent: boolean;
}

function FishOrArrow({
  dir,
  useFish,
  isCenter,
  tintCenter,
  highlightCenter,
}: {
  dir: Direction;
  useFish: boolean;
  isCenter: boolean;
  tintCenter: boolean;
  highlightCenter: boolean;
}) {
  const flip = dir === 'left' ? 'scale(-1, 1)' : undefined;
  const fishFill = isCenter && tintCenter ? 'var(--accent)' : 'var(--piece-blue)';
  const arrowStroke = isCenter && tintCenter ? 'var(--accent)' : 'var(--ink)';

  return (
    <svg
      viewBox="0 0 64 60"
      aria-hidden="true"
      style={{
        width: '100%',
        maxWidth: 88,
        height: 'auto',
        aspectRatio: '64 / 60',
        flex: '1 1 0',
        minWidth: 0,
        outline: isCenter && highlightCenter ? '2.5px dashed var(--accent)' : 'none',
        outlineOffset: 4,
        borderRadius: 10,
      }}
    >
      {isCenter && <circle cx="32" cy="6" r="3" fill="var(--accent)" opacity="0.7" />}
      <g transform={flip} style={{ transformOrigin: '32px 34px' }}>
        {useFish ? (
          <>
            <polygon points="10,34 2,23 2,45" fill={fishFill} stroke="var(--ink)" strokeWidth="1.7" />
            <ellipse cx="34" cy="34" rx="22" ry="13" fill={fishFill} stroke="var(--ink)" strokeWidth="1.8" />
            <circle cx="46" cy="31" r="2.6" fill="#fffdf6" />
          </>
        ) : (
          <path
            d="M10 34 H48 M36 21 L52 34 L36 47"
            fill="none"
            stroke={arrowStroke}
            strokeWidth={4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>
    </svg>
  );
}

/**
 * NIH Toolbox–aligned Flanker Inhibitory Control & Selective Attention mini-block (6 items).
 * Guarantees balanced congruent & incongruent trials for valid interference-cost measurement,
 * uses a 220ms inter-stimulus fixation beat, and scales cleanly down to 375px iPhones.
 */
export function FlankerGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const useFish = difficulty <= 4;
  const totalItems = 6;

  const items = useMemo<FlankerTrial[]>(() => {
    const rng = mulberry32(puzzleSeed * 3947 + difficulty * 17);
    // Guarantee >=2 congruent and >=2 incongruent trials so interferenceCostMs is always valid
    const incongCount = difficulty <= 2 ? 2 : difficulty <= 5 ? 3 : 4;
    const congruencies = shuffleSeeded(
      rng,
      Array.from({ length: totalItems }, (_, i) => i >= incongCount)
    );
    return congruencies.map((congruent) => {
      const center: Direction = rng() < 0.5 ? 'left' : 'right';
      const flankers: Direction = congruent ? center : center === 'left' ? 'right' : 'left';
      return { center, flankers, congruent };
    });
  }, [difficulty, puzzleSeed]);

  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'fixation' | 'stimulus' | 'done'>('stimulus');
  const itemStartRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const resultsRef = useRef<{ congruent: boolean; correct: boolean; rt: number }[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setIdx(0);
    setPhase('stimulus');
    resultsRef.current = [];
    itemStartRef.current = performance.now();
    firstMoveRef.current = null;
    return clearTimers;
  }, [puzzleSeed, difficulty]);

  const current = items[Math.min(idx, items.length - 1)];

  const respond = (dir: Direction) => {
    if (phase !== 'stimulus') return;
    const now = performance.now();
    const itemRt = now - itemStartRef.current;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = itemRt;
      onFirstInteract?.();
    }

    const correct = dir === current.center;
    if (correct) soundEngine.playStep(idx);
    else soundEngine.playNeutralTryAgain();

    resultsRef.current.push({ congruent: current.congruent, correct, rt: itemRt });

    if (idx + 1 >= totalItems) {
      setPhase('done');
      const all = resultsRef.current;
      const correctCount = all.filter((r) => r.correct).length;
      const incongWrong = all.filter((r) => !r.congruent && !r.correct).length;
      const congRts = all.filter((r) => r.congruent && r.correct).map((r) => r.rt);
      const incongRts = all.filter((r) => !r.congruent && r.correct).map((r) => r.rt);
      const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
      const interferenceCostMs =
        congRts.length > 0 && incongRts.length > 0
          ? Math.round(avg(incongRts) - avg(congRts))
          : 0;

      const t = window.setTimeout(() => {
        onComplete({
          correct: correctCount >= 5,
          rtMs: Math.round(avg(all.map((r) => r.rt))),
          firstMoveMs: Math.round(firstMoveRef.current ?? itemRt),
          attempts: totalItems,
          hintsUsed: hintLevel,
          errorType:
            incongWrong >= 2
              ? 'incongruent_interference'
              : correctCount >= 5
                ? 'none'
                : 'commission',
          meta: {
            correctCount,
            totalItems,
            interferenceCostMs,
            incongWrong,
          },
        });
      }, 300);
      timersRef.current.push(t);
    } else {
      setPhase('fixation');
      const t = window.setTimeout(() => {
        setIdx((i) => i + 1);
        setPhase('stimulus');
        itemStartRef.current = performance.now();
      }, 220);
      timersRef.current.push(t);
    }
  };

  useEffect(() => {
    if (phase !== 'stimulus') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        respond('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        respond('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, idx, current]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-5)', width: '100%' }}>
      <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }} className="tabular">
        Middle {useFish ? 'fish' : 'arrow'} · {Math.min(idx + 1, totalItems)} / {totalItems}
      </div>

      <div
        className="card-raised"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: difficulty >= 7 ? 6 : 12,
          padding: 'var(--space-5) var(--space-4)',
          width: '100%',
          maxWidth: 560,
          minBlockSize: 132,
        }}
        role="img"
        aria-label={
          phase === 'fixation'
            ? 'Ready for next row'
            : `Row of five ${useFish ? 'fish' : 'arrows'}. Center points ${current.center}.`
        }
      >
        {phase === 'fixation' ? (
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'var(--accent)',
              opacity: 0.65,
            }}
          />
        ) : (
          [0, 1, 2, 3, 4].map((slot) => (
            <FishOrArrow
              key={slot}
              dir={slot === 2 ? current.center : current.flankers}
              useFish={useFish}
              isCenter={slot === 2}
              tintCenter={difficulty <= 2}
              highlightCenter={hintLevel >= 1 || difficulty <= 2}
            />
          ))
        )}
      </div>

      <div className="choice-row">
        <button
          type="button"
          style={{ minWidth: 164, minHeight: 72, fontSize: '1.14rem', fontWeight: 500 }}
          disabled={phase !== 'stimulus'}
          onClick={() => respond('left')}
        >
          ← Left
        </button>
        <button
          type="button"
          style={{ minWidth: 164, minHeight: 72, fontSize: '1.14rem', fontWeight: 500 }}
          disabled={phase !== 'stimulus'}
          onClick={() => respond('right')}
        >
          Right →
        </button>
      </div>
    </div>
  );
}
