import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import {
  applySlidingMove,
  canSlideBlock,
  generateSlidingPuzzle,
  isSlidingSolved,
  solveSlidingPuzzle,
  type SlidingBlock,
} from '../generators/slidingGen';
import { soundEngine } from '../../engine/audio';

const BLOCK_COLOR: Record<SlidingBlock['color'], string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
  purple: 'var(--piece-purple)',
  orange: 'var(--piece-orange)',
};

/**
 * Klotski / Rush Hour sliding-block planning puzzle.
 * Supports BOTH smooth drag-to-slide AND accessible 1-tap directional controls (for dyspraxia/keyboard).
 */
export function SlidingGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateSlidingPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const dragRef = useRef<{ blockId: string; startX: number; startY: number } | null>(null);

  const [blocks, setBlocks] = useState<SlidingBlock[]>(() => puzzle.blocks);
  const [selectedId, setSelectedId] = useState<string>('t');
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setBlocks(puzzle.blocks);
    setSelectedId('t');
    setMoves(0);
    setSolved(false);
  }, [puzzle]);

  const liveHint = useMemo(() => {
    if (hintLevel < 1 || solved) return null;
    return solveSlidingPuzzle(puzzle.size, blocks)?.firstMove ?? null;
  }, [hintLevel, solved, puzzle.size, blocks]);

  const tryMove = (blockId: string, delta: number) => {
    if (solved || !canSlideBlock(puzzle.size, blocks, blockId, delta)) {
      soundEngine.playNeutralTryAgain();
      return;
    }
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }

    const nextBlocks = applySlidingMove(blocks, blockId, delta);
    const nextMoves = moves + 1;
    setBlocks(nextBlocks);
    setSelectedId(blockId);
    setMoves(nextMoves);
    soundEngine.playStep(nextMoves);

    if (isSlidingSolved(puzzle.size, nextBlocks)) {
      soundEngine.playSuccess();
      setSolved(true);
      const excess = Math.max(0, nextMoves - puzzle.optimalMoves);
      setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: nextMoves,
          hintsUsed: hintLevel,
          errorType: excess > 6 ? 'excess_moves' : 'none',
          meta: {
            boardSize: puzzle.size,
            optimalMoves: puzzle.optimalMoves,
            movesMade: nextMoves,
          },
        });
      }, 450);
    }
  };

  const cellPx = puzzle.size === 4 ? 68 : puzzle.size === 5 ? 58 : 50;
  const boardPx = puzzle.size * cellPx;
  const selectedBlock = blocks.find((b) => b.id === selectedId) ?? blocks[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }} className="tabular">
        Move red out the side · {moves} moves (best {puzzle.optimalMoves})
      </div>

      <div style={{ position: 'relative', display: 'inline-block', paddingRight: 18 }}>
        {/* Exit notch marker */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: 0,
            top: 10 + puzzle.exitRow * cellPx + cellPx * 0.25,
            width: 18,
            height: cellPx * 0.5,
            borderRadius: '0 6px 6px 0',
            background: 'var(--piece-red)',
            opacity: 0.85,
          }}
        />

        <div
          style={{
            position: 'relative',
            width: boardPx + 20,
            height: boardPx + 20,
            padding: 10,
            background: 'var(--surface-tray)',
            border: '2px solid var(--surface-tray-edge)',
            borderRadius: 'var(--radius-card)',
            touchAction: 'none',
          }}
          role="group"
          aria-label="Sliding block board"
        >
          {/* Recessed grid guide */}
          <div
            style={{
              position: 'relative',
              width: boardPx,
              height: boardPx,
              background: 'var(--surface)',
              borderRadius: 8,
              backgroundImage:
                'linear-gradient(90deg, var(--border) 1px, transparent 1px), linear-gradient(var(--border) 1px, transparent 1px)',
              backgroundSize: `${cellPx}px ${cellPx}px`,
            }}
          >
            {blocks.map((block) => {
              const isSelected = block.id === selectedId;
              const isHint = liveHint?.blockId === block.id;
              const w = (block.orientation === 'h' ? block.length : 1) * cellPx - 6;
              const h = (block.orientation === 'v' ? block.length : 1) * cellPx - 6;
              const left = block.col * cellPx + 3;
              const top = block.row * cellPx + 3;

              return (
                <button
                  key={block.id}
                  type="button"
                  disabled={solved}
                  onClick={() => {
                    soundEngine.playTap();
                    setSelectedId(block.id);
                  }}
                  onPointerDown={(e) => {
                    setSelectedId(block.id);
                    dragRef.current = { blockId: block.id, startX: e.clientX, startY: e.clientY };
                  }}
                  onPointerUp={(e) => {
                    const drag = dragRef.current;
                    dragRef.current = null;
                    if (!drag || drag.blockId !== block.id) return;
                    const dx = e.clientX - drag.startX;
                    const dy = e.clientY - drag.startY;
                    const primary = block.orientation === 'h' ? dx : dy;
                    if (Math.abs(primary) >= cellPx * 0.4) {
                      const steps = Math.max(1, Math.round(Math.abs(primary) / cellPx));
                      const dir = primary > 0 ? 1 : -1;
                      for (let s = steps; s >= 1; s--) {
                        if (canSlideBlock(puzzle.size, blocks, block.id, dir * s)) {
                          tryMove(block.id, dir * s);
                          break;
                        }
                      }
                    }
                  }}
                  aria-label={`${block.isTarget ? 'Target red' : block.color} ${block.orientation === 'h' ? 'horizontal' : 'vertical'} block`}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: w,
                    height: h,
                    minBlockSize: 0,
                    minInlineSize: 0,
                    padding: 0,
                    borderRadius: 10,
                    background: BLOCK_COLOR[block.color],
                    border: isSelected || isHint ? '3px solid var(--ink)' : '1.5px solid rgba(0,0,0,0.28)',
                    boxShadow: isHint ? '0 0 0 3px var(--accent-tint)' : 'var(--shadow-sm)',
                    color: '#ffffff',
                    fontWeight: 600,
                    transition: 'left 150ms var(--ease-standard), top 150ms var(--ease-standard)',
                  }}
                >
                  {block.isTarget ? '→' : block.orientation === 'h' ? '↔' : '↕'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Accessible 1-tap slide controls for selected block */}
      <div className="choice-row">
        {selectedBlock?.orientation === 'h' ? (
          <>
            <button
              type="button"
              disabled={solved || !canSlideBlock(puzzle.size, blocks, selectedBlock.id, -1)}
              onClick={() => tryMove(selectedBlock.id, -1)}
            >
              ← Slide left
            </button>
            <button
              type="button"
              disabled={solved || !canSlideBlock(puzzle.size, blocks, selectedBlock.id, 1)}
              onClick={() => tryMove(selectedBlock.id, 1)}
            >
              Slide right →
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={solved || !canSlideBlock(puzzle.size, blocks, selectedBlock.id, -1)}
              onClick={() => tryMove(selectedBlock.id, -1)}
            >
              ↑ Slide up
            </button>
            <button
              type="button"
              disabled={solved || !canSlideBlock(puzzle.size, blocks, selectedBlock.id, 1)}
              onClick={() => tryMove(selectedBlock.id, 1)}
            >
              Slide down ↓
            </button>
          </>
        )}
        <button
          type="button"
          className="btn-quiet"
          disabled={solved || moves === 0}
          onClick={() => {
            soundEngine.playTap();
            setBlocks(puzzle.blocks);
            setMoves(0);
          }}
        >
          Reset
        </button>
      </div>

      {hintLevel >= 1 && liveHint && (
        <div className="feedback-banner neutral" role="status">
          Try sliding the outlined block {liveHint.delta > 0 ? 'forward' : 'back'} by {Math.abs(liveHint.delta)}.
        </div>
      )}
    </div>
  );
}
