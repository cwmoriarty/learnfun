import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import {
  BLOCK_FACE_ORDER,
  generateBlockDesignPuzzle,
  type BlockFace,
} from '../generators/blockDesignGen';
import { soundEngine } from '../../engine/audio';

function KohsTileSvg({ face, size = 64 }: { face: BlockFace; size?: number }) {
  const clipId = useId();
  const primary = 'var(--piece-red)';
  const cream = 'var(--surface)';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <clipPath id={clipId}>
          <rect x="2" y="2" width="60" height="60" rx="3" />
        </clipPath>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="4" fill={face === 'a' ? primary : cream} stroke="var(--ink)" strokeWidth="2" />
      <g clipPath={`url(#${clipId})`}>
        {face === 'nw' && <polygon points="1,1 63,1 1,63" fill={primary} />}
        {face === 'ne' && <polygon points="1,1 63,1 63,63" fill={primary} />}
        {face === 'se' && <polygon points="63,1 63,63 1,63" fill={primary} />}
        {face === 'sw' && <polygon points="1,1 1,63 63,63" fill={primary} />}
        {(face === 'nw' || face === 'se') && (
          <line x1="2" y1="62" x2="62" y2="2" stroke="var(--ink)" strokeWidth="1.5" opacity="0.35" />
        )}
        {(face === 'ne' || face === 'sw') && (
          <line x1="2" y1="2" x2="62" y2="62" stroke="var(--ink)" strokeWidth="1.5" opacity="0.35" />
        )}
      </g>
    </svg>
  );
}

/**
 * Classical Kohs / WISC-V Block Design visuospatial construction task.
 * Supports direct tile cycling OR palette tap-to-place for dyspraxia ergonomics.
 */
export function BlockDesignGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateBlockDesignPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const availableFaces: BlockFace[] = puzzle.allowDiagonals
    ? BLOCK_FACE_ORDER
    : ['a', 'b'];

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const [board, setBoard] = useState<BlockFace[]>(() =>
    Array(puzzle.size * puzzle.size).fill('b')
  );
  const [activeBrush, setActiveBrush] = useState<BlockFace | 'cycle'>('cycle');
  const [taps, setTaps] = useState(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = null;
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setBoard(Array(puzzle.size * puzzle.size).fill('b'));
    setActiveBrush('cycle');
    setTaps(0);
    setSolved(false);
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, [puzzle]);

  const firstMismatchIdx = useMemo(
    () => board.findIndex((f, i) => f !== puzzle.target[i]),
    [board, puzzle.target]
  );

  const handleTapCell = (idx: number) => {
    if (solved) return;
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }

    const next = [...board];
    if (activeBrush === 'cycle') {
      const curIdx = availableFaces.indexOf(next[idx]);
      next[idx] = availableFaces[(curIdx + 1) % availableFaces.length];
    } else {
      next[idx] = activeBrush;
    }

    const nextTaps = taps + 1;
    setBoard(next);
    setTaps(nextTaps);
    soundEngine.playTap();

    const matched = next.every((f, i) => f === puzzle.target[i]);
    if (matched) {
      soundEngine.playSuccess();
      setSolved(true);
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: nextTaps,
          hintsUsed: hintLevel,
          errorType: 'none',
          meta: { gridSize: puzzle.size, allowDiagonals: puzzle.allowDiagonals },
        });
      }, 420);
    }
  };

  const tileSize = puzzle.size === 2 ? 96 : 74;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 'var(--space-6)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
            Match this
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${puzzle.size}, auto)`,
              gap: 4,
              padding: 8,
              background: 'var(--surface-raised)',
              borderRadius: 'var(--radius-card)',
              border: 'var(--border-width) solid var(--border-strong)',
            }}
            role="img"
            aria-label={`Target ${puzzle.size} by ${puzzle.size} block pattern`}
          >
            {puzzle.target.map((face, i) => (
              <KohsTileSvg key={i} face={face} size={tileSize - 8} />
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
            Your tray
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${puzzle.size}, auto)`,
              gap: 2,
              padding: 8,
              background: 'var(--surface-tray)',
              borderRadius: 'var(--radius-card)',
              border: 'var(--border-width) solid var(--surface-tray-edge)',
            }}
            role="group"
            aria-label="Interactive mosaic tiles"
          >
            {board.map((face, i) => {
              const isHintCell = hintLevel >= 1 && !solved && i === firstMismatchIdx;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={solved}
                  onClick={() => handleTapCell(i)}
                  aria-label={`Tile row ${Math.floor(i / puzzle.size) + 1} column ${(i % puzzle.size) + 1}, currently ${face}`}
                  style={{
                    padding: 2,
                    minBlockSize: tileSize + 4,
                    minInlineSize: tileSize + 4,
                    borderColor: isHintCell ? 'var(--accent)' : 'transparent',
                    borderWidth: 2,
                    background: 'transparent',
                    boxShadow: isHintCell ? '0 0 0 3px var(--accent-tint)' : 'none',
                  }}
                >
                  <KohsTileSvg face={face} size={tileSize} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tap-to-place tile picker bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
        role="group"
        aria-label="Tile picker"
      >
        <button
          type="button"
          className={activeBrush === 'cycle' ? 'btn-primary' : ''}
          onClick={() => setActiveBrush('cycle')}
        >
          Tap to turn
        </button>
        {availableFaces.map((face) => (
          <button
            key={face}
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setActiveBrush(face);
            }}
            aria-label={`Select tile style ${face}`}
            aria-pressed={activeBrush === face}
            style={{
              padding: 4,
              borderColor:
                activeBrush === face ||
                (hintLevel >= 2 && firstMismatchIdx !== -1 && puzzle.target[firstMismatchIdx] === face)
                  ? 'var(--accent)'
                  : 'var(--border)',
              background: activeBrush === face ? 'var(--accent-tint)' : 'var(--surface-raised)',
              boxShadow:
                hintLevel >= 2 && firstMismatchIdx !== -1 && puzzle.target[firstMismatchIdx] === face
                  ? '0 0 0 3px var(--accent-tint)'
                  : undefined,
            }}
          >
            <KohsTileSvg face={face} size={48} />
          </button>
        ))}
      </div>

      {hintLevel >= 1 && !solved && firstMismatchIdx !== -1 && (
        <div className="feedback-banner neutral" role="status">
          {hintLevel >= 2
            ? 'Tap the outlined tile style below, then tap the highlighted square.'
            : 'Look closely at the highlighted square in your tray.'}
        </div>
      )}
    </div>
  );
}
