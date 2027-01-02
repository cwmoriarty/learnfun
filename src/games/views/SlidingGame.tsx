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
 * - Uses pointer capture for smooth touch dragging past block edges (zero dropped drags).
 * - Supports 1-tap open-lane gliding + directional buttons + keyboard arrows.
 * - Consecutive slides on the same block count as 1 logical move (fair for Tap-to-Place).
 * - Percentage-based square board scales smoothly on 375px iPhones through iPad Pro.
 */
export function SlidingGame({
  difficulty,
  tapToPlaceMode,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateSlidingPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const boardRef = useRef<HTMLDivElement>(null);
  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const lastMovedBlockRef = useRef<string | null>(null);
  const totalMovesRef = useRef(0);
  const dragRef = useRef<{ blockId: string; startX: number; startY: number; moved: boolean } | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const [blocks, setBlocks] = useState<SlidingBlock[]>(() => puzzle.blocks);
  const [selectedId, setSelectedId] = useState<string>('t');
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const [dragOffset, setDragOffset] = useState<{ blockId: string; dx: number; dy: number } | null>(null);

  useEffect(() => {
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = null;
    startRef.current = performance.now();
    firstMoveRef.current = null;
    lastMovedBlockRef.current = null;
    totalMovesRef.current = 0;
    setBlocks(puzzle.blocks);
    setSelectedId('t');
    setMoves(0);
    setSolved(false);
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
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
    const incremented = lastMovedBlockRef.current !== blockId;
    const nextMoves = incremented ? moves + 1 : Math.max(1, moves);
    if (incremented) totalMovesRef.current += 1;
    lastMovedBlockRef.current = blockId;

    setBlocks(nextBlocks);
    setSelectedId(blockId);
    setMoves(nextMoves);
    soundEngine.playStep(nextMoves);

    if (isSlidingSolved(puzzle.size, nextBlocks)) {
      soundEngine.playSuccess();
      setSolved(true);
      const honestTotal = Math.max(nextMoves, totalMovesRef.current);
      const excess = Math.max(0, honestTotal - puzzle.optimalMoves);
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: honestTotal,
          hintsUsed: hintLevel,
          errorType: excess > 6 ? 'excess_moves' : 'none',
          meta: {
            boardSize: puzzle.size,
            optimalMoves: puzzle.optimalMoves,
            movesMade: honestTotal,
          },
        });
      }, 450);
    }
  };

  const selectedBlock = blocks.find((b) => b.id === selectedId) ?? blocks[0];

  // Keyboard arrow support for selected block
  useEffect(() => {
    if (solved || !selectedBlock) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedBlock.orientation === 'h') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          tryMove(selectedBlock.id, -1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          tryMove(selectedBlock.id, 1);
        }
      } else {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          tryMove(selectedBlock.id, -1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          tryMove(selectedBlock.id, 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, selectedBlock, blocks]);

  // Open lane targets for the selected block so children can tap any open cell to glide there
  const laneTargets = useMemo(() => {
    if (!selectedBlock || solved || !tapToPlaceMode) return [];
    const targets: { row: number; col: number; delta: number }[] = [];
    for (const dir of [-1, 1]) {
      for (let dist = 1; dist < puzzle.size; dist++) {
        const delta = dir * dist;
        if (!canSlideBlock(puzzle.size, blocks, selectedBlock.id, delta)) break;
        const row =
          selectedBlock.orientation === 'v'
            ? dir > 0
              ? selectedBlock.row + selectedBlock.length - 1 + dist
              : selectedBlock.row - dist
            : selectedBlock.row;
        const col =
          selectedBlock.orientation === 'h'
            ? dir > 0
              ? selectedBlock.col + selectedBlock.length - 1 + dist
              : selectedBlock.col - dist
            : selectedBlock.col;
        targets.push({ row, col, delta });
      }
    }
    return targets;
  }, [selectedBlock, solved, tapToPlaceMode, puzzle.size, blocks]);

  // Compute exact hint destination cell for hintLevel >= 2
  const hintDestCell = useMemo(() => {
    if (hintLevel < 2 || !liveHint) return null;
    const b = blocks.find((x) => x.id === liveHint.blockId);
    if (!b) return null;
    const row =
      b.orientation === 'v'
        ? liveHint.delta > 0
          ? b.row + b.length - 1 + liveHint.delta
          : b.row + liveHint.delta
        : b.row;
    const col =
      b.orientation === 'h'
        ? liveHint.delta > 0
          ? b.col + b.length - 1 + liveHint.delta
          : b.col + liveHint.delta
        : b.col;
    return { row, col };
  }, [hintLevel, liveHint, blocks]);

  const cellPct = 100 / puzzle.size;
  const maxBoardPx = puzzle.size === 4 ? 364 : puzzle.size === 5 ? 388 : 408;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)' }} className="tabular">
        Move red out the side · {moves} moves (best {puzzle.optimalMoves})
      </div>

      <div
        style={{
          position: 'relative',
          width: `min(100%, ${maxBoardPx + 28}px)`,
          paddingRight: 16,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            padding: 8,
            background: 'var(--surface-tray)',
            border: '2px solid var(--surface-tray-edge)',
            borderRadius: 'var(--radius-card)',
            touchAction: 'none',
          }}
          role="group"
          aria-label="Sliding block board"
        >
          <div
            ref={boardRef}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              background: 'var(--surface)',
              borderRadius: 8,
              backgroundImage:
                'linear-gradient(90deg, var(--border) 1px, transparent 1px), linear-gradient(var(--border) 1px, transparent 1px)',
              backgroundSize: `${cellPct}% ${cellPct}%`,
            }}
          >
            {/* Pixel-aligned red exit notch centered on exitRow */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: -24,
                top: `${(puzzle.exitRow + 0.25) * cellPct}%`,
                width: 14,
                height: `${cellPct * 0.5}%`,
                borderRadius: '0 6px 6px 0',
                background: 'var(--piece-red)',
                opacity: 0.9,
                pointerEvents: 'none',
              }}
            />
            {/* Tap-to-glide open lane targets for selected block */}
            {laneTargets.map((t) => {
              const isExactHint =
                hintDestCell &&
                liveHint?.blockId === selectedBlock.id &&
                hintDestCell.row === t.row &&
                hintDestCell.col === t.col;
              return (
                <button
                  key={`lane-${t.row}-${t.col}`}
                  type="button"
                  onClick={() => tryMove(selectedBlock.id, t.delta)}
                  aria-label={`Glide ${selectedBlock.isTarget ? 'red' : selectedBlock.color} block to row ${t.row + 1} column ${t.col + 1}`}
                  style={{
                    position: 'absolute',
                    left: `calc(${t.col * cellPct}% + 3px)`,
                    top: `calc(${t.row * cellPct}% + 3px)`,
                    width: `calc(${cellPct}% - 6px)`,
                    height: `calc(${cellPct}% - 6px)`,
                    minBlockSize: 0,
                    minInlineSize: 0,
                    padding: 0,
                    borderRadius: 8,
                    background: isExactHint ? 'var(--good-tint)' : 'var(--accent-tint)',
                    border: isExactHint ? '2.5px solid var(--accent)' : '1.5px dashed var(--accent)',
                    boxShadow: 'none',
                    zIndex: 1,
                  }}
                />
              );
            })}

            {blocks.map((block) => {
              const isSelected = block.id === selectedId;
              const isHint = liveHint?.blockId === block.id;
              const wPct = (block.orientation === 'h' ? block.length : 1) * cellPct;
              const hPct = (block.orientation === 'v' ? block.length : 1) * cellPct;

              return (
                <button
                  key={block.id}
                  type="button"
                  disabled={solved}
                  onClick={() => {
                    if (dragRef.current?.moved) return;
                    soundEngine.playTap();
                    setSelectedId(block.id);
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0 || solved) return;
                    setSelectedId(block.id);
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragRef.current = {
                      blockId: block.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      moved: false,
                    };
                  }}
                  onPointerMove={(e) => {
                    const drag = dragRef.current;
                    if (!drag || drag.blockId !== block.id || !e.currentTarget.hasPointerCapture(e.pointerId)) {
                      return;
                    }
                    const boardWidth = boardRef.current?.getBoundingClientRect().width ?? 280;
                    const cellPx = boardWidth / puzzle.size;
                    // Clamp live translation to legal slide range along the block's axis
                    let maxNeg = 0;
                    while (canSlideBlock(puzzle.size, blocks, block.id, maxNeg - 1)) maxNeg--;
                    let maxPos = 0;
                    while (canSlideBlock(puzzle.size, blocks, block.id, maxPos + 1)) maxPos++;

                    const raw = block.orientation === 'h' ? e.clientX - drag.startX : e.clientY - drag.startY;
                    if (Math.abs(raw) > 4) drag.moved = true;
                    const clamped = Math.max(maxNeg * cellPx, Math.min(maxPos * cellPx, raw));
                    setDragOffset({
                      blockId: block.id,
                      dx: block.orientation === 'h' ? clamped : 0,
                      dy: block.orientation === 'v' ? clamped : 0,
                    });
                  }}
                  onPointerUp={(e) => {
                    const drag = dragRef.current;
                    setDragOffset(null);
                    if (!drag || drag.blockId !== block.id) {
                      dragRef.current = null;
                      return;
                    }
                    const boardWidth = boardRef.current?.getBoundingClientRect().width ?? 280;
                    const cellPx = boardWidth / puzzle.size;
                    const dx = e.clientX - drag.startX;
                    const dy = e.clientY - drag.startY;
                    const primary = block.orientation === 'h' ? dx : dy;
                    if (Math.abs(primary) >= cellPx * 0.35) {
                      drag.moved = true;
                      const steps = Math.max(1, Math.round(Math.abs(primary) / cellPx));
                      const dir = primary > 0 ? 1 : -1;
                      for (let s = steps; s >= 1; s--) {
                        if (canSlideBlock(puzzle.size, blocks, block.id, dir * s)) {
                          tryMove(block.id, dir * s);
                          break;
                        }
                      }
                    }
                    window.setTimeout(() => {
                      dragRef.current = null;
                    }, 0);
                  }}
                  onPointerCancel={() => {
                    dragRef.current = null;
                    setDragOffset(null);
                  }}
                  onLostPointerCapture={() => {
                    setDragOffset(null);
                  }}
                  aria-label={`${block.isTarget ? 'Target red' : block.color} ${block.orientation === 'h' ? 'horizontal' : 'vertical'} block at row ${block.row + 1} column ${block.col + 1}`}
                  style={{
                    position: 'absolute',
                    zIndex: dragOffset?.blockId === block.id ? 4 : 2,
                    left: `calc(${block.col * cellPct}% + 2.5px)`,
                    top: `calc(${block.row * cellPct}% + 2.5px)`,
                    width: `calc(${wPct}% - 5px)`,
                    height: `calc(${hPct}% - 5px)`,
                    minBlockSize: 0,
                    minInlineSize: 0,
                    padding: 0,
                    borderRadius: 9,
                    background: BLOCK_COLOR[block.color],
                    border: isSelected || isHint ? '3px solid var(--ink)' : '1.5px solid rgba(0,0,0,0.28)',
                    boxShadow: isHint ? '0 0 0 3px var(--accent-tint)' : 'var(--shadow-sm)',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '1.35rem',
                    cursor: dragOffset?.blockId === block.id ? 'grabbing' : 'grab',
                    touchAction: 'none',
                    WebkitUserSelect: 'none',
                    userSelect: 'none',
                    transform:
                      dragOffset?.blockId === block.id
                        ? `translate3d(${dragOffset.dx}px, ${dragOffset.dy}px, 0)`
                        : undefined,
                    transition:
                      dragOffset?.blockId === block.id
                        ? 'none'
                        : 'left 150ms var(--ease-standard), top 150ms var(--ease-standard)',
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
            lastMovedBlockRef.current = null;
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
