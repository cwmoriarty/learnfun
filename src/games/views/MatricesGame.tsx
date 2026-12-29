import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import {
  generateMatrixPuzzle,
  type MatrixCellSpec,
  type MatrixColor,
} from '../generators/matricesGen';
import { soundEngine } from '../../engine/audio';

const COLOR_VAR: Record<MatrixColor, string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
};

function MatrixGlyph({ spec, idPrefix }: { spec: MatrixCellSpec; idPrefix: string }) {
  const color = COLOR_VAR[spec.color];
  const patId = `stripe-${idPrefix}-${spec.color}`;

  const renderSingle = (cx: number, cy: number, r: number, key: number) => {
    const fillAttr =
      spec.fill === 'solid'
        ? color
        : spec.fill === 'striped'
          ? `url(#${patId})`
          : 'none';
    const strokeW = spec.fill === 'outline' ? 3 : 1.75;

    return (
      <g key={key} transform={`rotate(${spec.rotation} ${cx} ${cy})`}>
        {spec.shape === 'circle' && (
          <circle cx={cx} cy={cy} r={r} fill={fillAttr} stroke={color} strokeWidth={strokeW} />
        )}
        {spec.shape === 'square' && (
          <rect
            x={cx - r}
            y={cy - r}
            width={r * 2}
            height={r * 2}
            rx={3}
            fill={fillAttr}
            stroke={color}
            strokeWidth={strokeW}
          />
        )}
        {spec.shape === 'triangle' && (
          <polygon
            points={`${cx},${cy - r * 1.1} ${cx + r * 1.05},${cy + r * 0.9} ${cx - r * 1.05},${cy + r * 0.9}`}
            fill={fillAttr}
            stroke={color}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
        )}
        {spec.shape === 'diamond' && (
          <polygon
            points={`${cx},${cy - r * 1.15} ${cx + r * 1.1},${cy} ${cx},${cy + r * 1.15} ${cx - r * 1.1},${cy}`}
            fill={fillAttr}
            stroke={color}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
        )}
      </g>
    );
  };

  const positions: [number, number, number][] =
    spec.count === 1
      ? [[40, 40, 21]]
      : spec.count === 2
        ? [
            [25, 40, 13],
            [55, 40, 13],
          ]
        : [
            [40, 22, 11],
            [24, 54, 11],
            [56, 54, 11],
          ];

  return (
    <svg width="72" height="72" viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <pattern id={patId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--surface)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="3.2" />
        </pattern>
      </defs>
      {positions.map(([x, y, r], i) => renderSingle(x, y, r, i))}
    </svg>
  );
}

export function MatricesGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onRapidGuessWarning,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateMatrixPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [wrongChoices, setWrongChoices] = useState<Set<number>>(new Set());
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setAttempts(0);
    setWrongChoices(new Set());
    setSolved(false);
  }, [puzzleSeed, difficulty]);

  const minScanMs = 950 + difficulty * 90;

  const handlePick = (idx: number) => {
    if (solved || wrongChoices.has(idx)) return;
    const now = performance.now();
    const elapsed = now - startRef.current;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = elapsed;
      onFirstInteract?.();
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (idx === puzzle.answerIndex) {
      soundEngine.playSuccess();
      setSolved(true);
      setTimeout(() => {
        onComplete({
          correct: nextAttempts === 1,
          rtMs: Math.round(elapsed),
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: nextAttempts === 1 ? 'none' : 'distractor_perceptual',
          forcedRapidFlag: elapsed < minScanMs * 0.55,
          meta: { matrixSize: puzzle.size },
        });
      }, 420);
    } else {
      const rapid = elapsed < minScanMs && nextAttempts === 1;
      if (rapid) {
        onRapidGuessWarning?.();
        onComplete({
          correct: false,
          rtMs: Math.round(elapsed),
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: 'distractor_perceptual',
          forcedRapidFlag: true,
          meta: { matrixSize: puzzle.size },
        });
        return;
      }
      soundEngine.playNeutralTryAgain();
      const nextWrong = new Set(wrongChoices);
      nextWrong.add(idx);
      setWrongChoices(nextWrong);

      if (nextAttempts >= 2) {
        onComplete({
          correct: false,
          rtMs: Math.round(elapsed),
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: nextAttempts,
          hintsUsed: hintLevel,
          errorType: 'distractor_perceptual',
          meta: { matrixSize: puzzle.size },
        });
      }
    }
  };

  // At hintLevel >= 2, gently narrow down 2 distractors
  const dimmedByHint = useMemo(() => {
    if (hintLevel < 2) return new Set<number>();
    const s = new Set<number>();
    for (let i = 0; i < puzzle.choices.length; i++) {
      if (i !== puzzle.answerIndex && s.size < 2) s.add(i);
    }
    return s;
  }, [hintLevel, puzzle]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-5)', width: '100%' }}>
      <div
        className="matrix-grid"
        style={{ gridTemplateColumns: `repeat(${puzzle.size}, auto)` }}
        role="group"
        aria-label={`${puzzle.size} by ${puzzle.size} pattern matrix`}
      >
        {puzzle.cells.map((cell, idx) => (
          <div
            key={idx}
            className={`matrix-cell ${cell === null ? 'missing' : ''}`}
          >
            {cell ? (
              <MatrixGlyph spec={cell} idPrefix={`g${puzzleSeed}-${idx}`} />
            ) : solved ? (
              <MatrixGlyph spec={puzzle.choices[puzzle.answerIndex]} idPrefix={`ans-${puzzleSeed}`} />
            ) : (
              <span style={{ fontSize: '1.5rem', color: 'var(--accent)', fontWeight: 500 }}>?</span>
            )}
          </div>
        ))}
      </div>

      {hintLevel >= 1 && (
        <div className="feedback-banner neutral" role="status">
          {puzzle.ruleSummary}
        </div>
      )}

      <div className="choice-row" role="group" aria-label="Pattern choices">
        {puzzle.choices.map((choice, idx) => {
          const isDisabled = wrongChoices.has(idx) || dimmedByHint.has(idx) || solved;
          return (
            <button
              key={idx}
              type="button"
              className={`choice-card ${solved && idx === puzzle.answerIndex ? 'hint-highlight' : ''}`}
              disabled={isDisabled}
              onClick={() => handlePick(idx)}
              aria-label={`Option ${idx + 1}: ${choice.count} ${choice.color} ${choice.fill} ${choice.shape}`}
              style={{ opacity: dimmedByHint.has(idx) ? 0.25 : undefined }}
            >
              <MatrixGlyph spec={choice} idPrefix={`c${puzzleSeed}-${idx}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
