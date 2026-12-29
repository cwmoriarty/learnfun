import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { generateTrailsPuzzle } from '../generators/trailsGen';
import { soundEngine } from '../../engine/audio';

export function TrailsGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateTrailsPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);

  const [nextIndex, setNextIndex] = useState(0);
  const [errors, setErrors] = useState(0);
  const [whisper, setWhisper] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setNextIndex(0);
    setErrors(0);
    setWhisper('');
    setDone(false);
  }, [puzzle]);

  const handleTapNode = (nodeIdx: number) => {
    if (done) return;
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }

    if (nodeIdx === nextIndex) {
      const updated = nextIndex + 1;
      setNextIndex(updated);
      setWhisper('');
      soundEngine.playStep(nodeIdx);

      if (updated >= puzzle.nodes.length) {
        soundEngine.playSuccess();
        setDone(true);
        setTimeout(() => {
          onComplete({
            correct: errors <= 2,
            rtMs: Math.round(now - startRef.current),
            firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
            attempts: updated + errors,
            hintsUsed: hintLevel,
            errorType: errors > 2 ? 'order_error' : 'none',
            meta: {
              mode: puzzle.mode,
              nodeCount: puzzle.nodes.length,
              errors,
            },
          });
        }, 420);
      }
    } else if (nodeIdx > nextIndex) {
      setErrors((e) => e + 1);
      const target = puzzle.nodes[nextIndex];
      setWhisper(`Next is ${target.stream === 'b' ? 'Square' : 'Circle'} ${target.label}`);
      soundEngine.playNeutralTryAgain();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div className={`feedback-banner ${whisper ? 'warn' : 'neutral'}`} role="status">
        {whisper || puzzle.prompt}
      </div>

      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 560,
          height: 330,
          background: 'var(--surface-raised)',
          border: 'var(--border-width) solid var(--border-strong)',
          borderRadius: 'var(--radius-card)',
        }}
        role="group"
        aria-label="Trail making board"
      >
        {/* Connecting trail line — non-scaling-stroke keeps thickness crisp */}
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 1 }}
        >
          {puzzle.nodes.slice(0, Math.max(0, nextIndex - 1)).map((node, i) => {
            const nxt = puzzle.nodes[i + 1];
            return (
              <line
                key={i}
                x1={node.xPct}
                y1={node.yPct}
                x2={nxt.xPct}
                y2={nxt.yPct}
                stroke="var(--accent)"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.72"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {puzzle.nodes.map((node) => {
          const isVisited = node.index < nextIndex;
          const isNext = node.index === nextIndex;
          const highlightHint = isNext && (hintLevel >= 1 || node.index === 0);
          const isSquare = node.stream === 'b';

          return (
            <button
              key={node.index}
              type="button"
              disabled={isVisited || done}
              onClick={() => handleTapNode(node.index)}
              aria-label={`${isSquare ? 'Square' : 'Circle'} ${node.label}`}
              style={{
                position: 'absolute',
                zIndex: 2,
                left: `${node.xPct}%`,
                top: `${node.yPct}%`,
                transform: 'translate(-50%, -50%)',
                width: 54,
                height: 54,
                minBlockSize: 54,
                minInlineSize: 54,
                padding: 0,
                borderRadius: isSquare ? '10px' : '50%',
                background: isVisited
                  ? 'var(--accent)'
                  : isSquare
                    ? 'var(--surface-tray)'
                    : 'var(--surface-raised)',
                color: isVisited ? 'var(--on-accent)' : 'var(--ink)',
                borderWidth: highlightHint ? 3 : 2,
                borderColor:
                  highlightHint || isVisited
                    ? 'var(--accent)'
                    : isSquare
                      ? 'var(--piece-blue)'
                      : 'var(--ink)',
                fontWeight: 600,
                fontSize: '1rem',
                boxShadow: highlightHint ? '0 0 0 4px var(--accent-tint)' : 'var(--shadow-sm)',
                opacity: isVisited ? 0.94 : 1,
              }}
            >
              {node.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
