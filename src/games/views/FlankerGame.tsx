import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32 } from '../generators/rng';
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
  highlightCenter,
}: {
  dir: Direction;
  useFish: boolean;
  isCenter: boolean;
  highlightCenter: boolean;
}) {
  const flip = dir === 'left' ? 'scale(-1, 1)' : undefined;
  const fill = isCenter ? 'var(--accent)' : 'var(--piece-blue)';

  return (
    <svg
      width="62"
      height="54"
      viewBox="0 0 64 54"
      aria-hidden="true"
      style={{
        outline: isCenter && highlightCenter ? '2px dashed var(--accent)' : 'none',
        outlineOffset: 4,
        borderRadius: 8,
      }}
    >
      <g transform={flip} style={{ transformOrigin: '32px 27px' }}>
        {useFish ? (
          <>
            <polygon points="10,27 2,16 2,38" fill={fill} stroke="var(--ink)" strokeWidth="1.7" />
            <ellipse cx="34" cy="27" rx="22" ry="13" fill={fill} stroke="var(--ink)" strokeWidth="1.8" />
            <circle cx="46" cy="24" r="2.6" fill="#fffdf6" />
          </>
        ) : (
          <path
            d="M10 27 H48 M36 14 L52 27 L36 40"
            fill="none"
            stroke={isCenter ? 'var(--accent)' : 'var(--ink)'}
            strokeWidth={isCenter ? 5 : 4}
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
 * Uses calm swimming fish for younger tiers (1–4) and geometric arrows for older tiers (5–10).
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
    const incongRatio = difficulty <= 2 ? 0.35 : difficulty <= 5 ? 0.5 : 0.65;
    const list: FlankerTrial[] = [];
    for (let i = 0; i < totalItems; i++) {
      const center: Direction = rng() < 0.5 ? 'left' : 'right';
      const congruent = rng() > incongRatio;
      const flankers: Direction = congruent ? center : center === 'left' ? 'right' : 'left';
      list.push({ center, flankers, congruent });
    }
    return list;
  }, [difficulty, puzzleSeed]);

  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const itemStartRef = useRef(performance.now());
  const blockStartRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const resultsRef = useRef<{ congruent: boolean; correct: boolean; rt: number }[]>([]);

  useEffect(() => {
    setIdx(0);
    setDone(false);
    resultsRef.current = [];
    const now = performance.now();
    itemStartRef.current = now;
    blockStartRef.current = now;
    firstMoveRef.current = null;
  }, [puzzleSeed, difficulty]);

  const current = items[Math.min(idx, items.length - 1)];

  const respond = (dir: Direction) => {
    if (done) return;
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
      setDone(true);
      const all = resultsRef.current;
      const correctCount = all.filter((r) => r.correct).length;
      const incongWrong = all.filter((r) => !r.congruent && !r.correct).length;
      const congRts = all.filter((r) => r.congruent && r.correct).map((r) => r.rt);
      const incongRts = all.filter((r) => !r.congruent && r.correct).map((r) => r.rt);
      const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
      const interferenceCostMs = Math.round(avg(incongRts) - avg(congRts));

      setTimeout(() => {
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
    } else {
      setIdx((i) => i + 1);
      itemStartRef.current = performance.now();
    }
  };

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
          gap: difficulty >= 7 ? 4 : 10,
          padding: 'var(--space-5) var(--space-4)',
          width: '100%',
          maxWidth: 460,
        }}
        role="img"
        aria-label={`Row of five ${useFish ? 'fish' : 'arrows'}. Center points ${current.center}.`}
      >
        {[0, 1, 2, 3, 4].map((slot) => (
          <FishOrArrow
            key={slot}
            dir={slot === 2 ? current.center : current.flankers}
            useFish={useFish}
            isCenter={slot === 2}
            highlightCenter={hintLevel >= 1 || difficulty <= 2}
          />
        ))}
      </div>

      <div className="choice-row">
        <button
          type="button"
          style={{ minWidth: 140, minHeight: 62, fontSize: '1rem' }}
          disabled={done}
          onClick={() => respond('left')}
        >
          ← Left
        </button>
        <button
          type="button"
          style={{ minWidth: 140, minHeight: 62, fontSize: '1rem' }}
          disabled={done}
          onClick={() => respond('right')}
        >
          Right →
        </button>
      </div>
    </div>
  );
}
