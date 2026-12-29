import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { generateBalancePuzzle, type BalanceOutcome } from '../generators/balanceGen';
import { soundEngine } from '../../engine/audio';

export function BalanceGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onRapidGuessWarning,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateBalancePuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const [selected, setSelected] = useState<BalanceOutcome | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setSelected(null);
    setRevealed(false);
  }, [puzzleSeed, difficulty]);

  const minScanMs = 900 + difficulty * 80;

  const handleChoose = (choice: BalanceOutcome) => {
    if (revealed) return;
    const now = performance.now();
    const elapsed = now - startRef.current;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = elapsed;
      onFirstInteract?.();
    }

    const correct = choice === puzzle.expected;
    const rapid = !correct && elapsed < minScanMs;

    setSelected(choice);
    setRevealed(true);

    if (rapid) {
      onRapidGuessWarning?.();
    } else if (correct) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playNeutralTryAgain();
    }

    setTimeout(() => {
      onComplete({
        correct,
        rtMs: Math.round(elapsed),
        firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
        attempts: 1,
        hintsUsed: hintLevel,
        errorType: correct ? 'none' : 'incomplete',
        forcedRapidFlag: rapid || (correct && elapsed < minScanMs * 0.55),
        meta: {
          sieglerStage: puzzle.stage,
          leftTorque: puzzle.leftTorque,
          rightTorque: puzzle.rightTorque,
        },
      });
    }, 950);
  };

  const tiltDeg = !revealed
    ? 0
    : puzzle.expected === 'left'
      ? -11
      : puzzle.expected === 'right'
        ? 11
        : 0;

  const pegSpan = 210 / puzzle.pegCount;

  const renderWeights = (side: 'left' | 'right') => {
    const list = side === 'left' ? puzzle.left : puzzle.right;
    return list.map((peg) => {
      const cx = side === 'left' ? 250 - peg.distance * pegSpan : 250 + peg.distance * pegSpan;
      return (
        <g key={`${side}-${peg.distance}`}>
          {Array.from({ length: peg.count }).map((_, i) => (
            <rect
              key={i}
              x={cx - 14}
              y={104 - (i + 1) * 14}
              width="28"
              height="12"
              rx="3"
              fill={side === 'left' ? 'var(--piece-blue)' : 'var(--piece-orange)'}
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
          ))}
        </g>
      );
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <svg
        width="100%"
        viewBox="0 0 500 200"
        style={{ maxWidth: 520, overflow: 'visible' }}
        role="img"
        aria-label="Balance beam scale with stacked weights on pegs"
      >
        {/* Wooden Fulcrum */}
        <polygon
          points="250,118 224,182 276,182"
          fill="var(--surface-tray-edge)"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect
          x="194"
          y="182"
          width="112"
          height="10"
          rx="4"
          fill="var(--surface-tray)"
          stroke="var(--ink)"
          strokeWidth="1.8"
        />

        {/* Tilting Beam */}
        <g
          style={{
            transform: `rotate(${tiltDeg}deg)`,
            transformOrigin: '250px 116px',
            transition: 'transform 450ms var(--ease-standard)',
          }}
        >
          <rect
            x="24"
            y="108"
            width="452"
            height="14"
            rx="6"
            fill="var(--surface-raised)"
            stroke="var(--ink)"
            strokeWidth="2"
          />
          <circle cx="250" cy="115" r="5" fill="var(--accent)" />

          {/* Peg markers */}
          {Array.from({ length: puzzle.pegCount }).map((_, idx) => {
            const d = idx + 1;
            const lx = 250 - d * pegSpan;
            const rx = 250 + d * pegSpan;
            return (
              <g key={d}>
                <line x1={lx} y1="108" x2={lx} y2="42" stroke="var(--border-strong)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1={rx} y1="108" x2={rx} y2="42" stroke="var(--border-strong)" strokeWidth="2.5" strokeLinecap="round" />
                <text x={lx} y="138" textAnchor="middle" fontSize="13" fill="var(--ink-secondary)" className="tabular">
                  {d}
                </text>
                <text x={rx} y="138" textAnchor="middle" fontSize="13" fill="var(--ink-secondary)" className="tabular">
                  {d}
                </text>
              </g>
            );
          })}

          {renderWeights('left')}
          {renderWeights('right')}
        </g>
      </svg>

      {hintLevel >= 1 && !revealed && (
        <div className="feedback-banner neutral" role="status">
          {puzzle.stage === 'rule_1_weight'
            ? 'Count how many blocks sit on each side.'
            : puzzle.stage === 'rule_2_distance'
              ? 'Blocks farther from the middle pull harder.'
              : 'Multiply blocks × step number on each side to compare.'}
        </div>
      )}

      {revealed && (
        <div className={`feedback-banner ${selected === puzzle.expected ? 'good' : 'neutral'}`} role="status">
          {puzzle.explanation}
        </div>
      )}

      <div className="choice-row" role="group" aria-label="Predict balance outcome">
        <button
          type="button"
          className={selected === 'left' ? 'btn-primary' : ''}
          style={{ minWidth: 132, minHeight: 58 }}
          disabled={revealed}
          onClick={() => handleChoose('left')}
        >
          Left dips
        </button>
        <button
          type="button"
          className={selected === 'balance' ? 'btn-primary' : ''}
          style={{ minWidth: 132, minHeight: 58 }}
          disabled={revealed}
          onClick={() => handleChoose('balance')}
        >
          Stays level
        </button>
        <button
          type="button"
          className={selected === 'right' ? 'btn-primary' : ''}
          style={{ minWidth: 132, minHeight: 58 }}
          disabled={revealed}
          onClick={() => handleChoose('right')}
        >
          Right dips
        </button>
      </div>
    </div>
  );
}
