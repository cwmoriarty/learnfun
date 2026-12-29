import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { generateSudokuPuzzle } from '../generators/sudokuGen';
import { PictureArt } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

const SUDOKU_PICTURES = ['sun', 'leaf', 'boat', 'star', 'acorn', 'whale'] as const;

export function SudokuGame({
  difficulty,
  theme,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateSudokuPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);

  const [grid, setGrid] = useState<number[]>(() => [...puzzle.given]);
  const [selectedCell, setSelectedCell] = useState<number | null>(() =>
    puzzle.given.findIndex((v) => v === 0)
  );
  const [moves, setMoves] = useState(0);
  const [conflictsCount, setConflictsCount] = useState(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setGrid([...puzzle.given]);
    setSelectedCell(puzzle.given.findIndex((v) => v === 0));
    setMoves(0);
    setConflictsCount(0);
    setSolved(false);
  }, [puzzle]);

  const hasConflict = (board: number[], idx: number): boolean => {
    const val = board[idx];
    if (val === 0) return false;
    const size = puzzle.size;
    const r = Math.floor(idx / size);
    const c = idx % size;
    for (let i = 0; i < size; i++) {
      if (i !== c && board[r * size + i] === val) return true;
      if (i !== r && board[i * size + c] === val) return true;
    }
    const br = Math.floor(r / puzzle.boxRows) * puzzle.boxRows;
    const bc = Math.floor(c / puzzle.boxCols) * puzzle.boxCols;
    for (let rr = 0; rr < puzzle.boxRows; rr++) {
      for (let cc = 0; cc < puzzle.boxCols; cc++) {
        const j = (br + rr) * size + (bc + cc);
        if (j !== idx && board[j] === val) return true;
      }
    }
    return false;
  };

  const placeSymbol = (val: number) => {
    if (solved || selectedCell === null || puzzle.given[selectedCell] !== 0) return;
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }

    const next = [...grid];
    next[selectedCell] = val;
    const nextMoves = moves + 1;
    setGrid(next);
    setMoves(nextMoves);

    if (val !== 0 && hasConflict(next, selectedCell)) {
      setConflictsCount((c) => c + 1);
      soundEngine.playNeutralTryAgain();
    } else {
      soundEngine.playTap();
    }

    // Check completion
    const allFilled = next.every((v) => v !== 0);
    if (allFilled && next.every((v, i) => v === puzzle.solution[i])) {
      soundEngine.playSuccess();
      setSolved(true);
      setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: nextMoves,
          hintsUsed: hintLevel,
          errorType: conflictsCount >= 4 ? 'constraint_conflict' : 'none',
          meta: { size: puzzle.size, conflictsCount },
        });
      }, 420);
      return;
    }

    // Move selection calmly to next empty cell
    const nextEmpty = next.findIndex((v, i) => v === 0 && i > selectedCell);
    const wrapEmpty = nextEmpty !== -1 ? nextEmpty : next.findIndex((v) => v === 0);
    if (wrapEmpty !== -1 && val !== 0 && !hasConflict(next, selectedCell)) {
      setSelectedCell(wrapEmpty);
    }
  };

  const applyHintCell = () => {
    if (solved) return;
    const target =
      selectedCell !== null && grid[selectedCell] !== puzzle.solution[selectedCell]
        ? selectedCell
        : grid.findIndex((v, i) => v !== puzzle.solution[i]);
    if (target === -1) return;
    setSelectedCell(target);
    const next = [...grid];
    next[target] = puzzle.solution[target];
    setGrid(next);
    soundEngine.playStep(1);
    if (next.every((v, i) => v === puzzle.solution[i])) {
      setSolved(true);
      soundEngine.playSuccess();
      const elapsed = Math.round(performance.now() - startRef.current);
      setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: elapsed,
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: moves + 1,
          hintsUsed: hintLevel + 1,
          errorType: 'none',
          meta: { size: puzzle.size, conflictsCount },
        });
      }, 420);
    }
  };

  const cellSize = puzzle.size === 4 ? 66 : 52;
  const activeSymbols = SUDOKU_PICTURES.slice(0, puzzle.size);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${puzzle.size}, ${cellSize}px)`,
          background: 'var(--surface-raised)',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-control)',
          overflow: 'hidden',
        }}
        role="grid"
        aria-label={`${puzzle.size} by ${puzzle.size} picture grid`}
      >
        {grid.map((val, idx) => {
          const r = Math.floor(idx / puzzle.size);
          const c = idx % puzzle.size;
          const isGiven = puzzle.given[idx] !== 0;
          const isSelected = selectedCell === idx;
          const conflict = !isGiven && hasConflict(grid, idx);

          const borderRight =
            (c + 1) % puzzle.boxCols === 0 && c < puzzle.size - 1
              ? '2px solid var(--ink)'
              : '1px solid var(--border)';
          const borderBottom =
            (r + 1) % puzzle.boxRows === 0 && r < puzzle.size - 1
              ? '2px solid var(--ink)'
              : '1px solid var(--border)';

          return (
            <button
              key={idx}
              type="button"
              disabled={isGiven || solved}
              onClick={() => {
                soundEngine.playTap();
                setSelectedCell(idx);
              }}
              aria-label={`Row ${r + 1} column ${c + 1}, ${val ? activeSymbols[val - 1] : 'empty'}`}
              style={{
                width: cellSize,
                height: cellSize,
                minBlockSize: cellSize,
                minInlineSize: cellSize,
                padding: 0,
                borderRadius: 0,
                borderTop: 'none',
                borderLeft: 'none',
                borderRight,
                borderBottom,
                background: conflict
                  ? 'var(--warn-tint)'
                  : isSelected
                    ? 'var(--accent-tint)'
                    : isGiven
                      ? 'var(--surface-subtle)'
                      : 'var(--surface-raised)',
                opacity: 1,
                boxShadow: isSelected ? 'inset 0 0 0 2.5px var(--accent)' : 'none',
              }}
            >
              {val > 0 ? (
                <PictureArt
                  id={activeSymbols[val - 1]}
                  theme={theme}
                  size={puzzle.size === 4 ? 40 : 32}
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Symbol Palette */}
      <div className="choice-row" role="group" aria-label="Place picture">
        {activeSymbols.map((picId, idx) => (
          <button
            key={picId}
            type="button"
            disabled={solved || selectedCell === null}
            onClick={() => placeSymbol(idx + 1)}
            aria-label={`Place ${picId}`}
            style={{ width: 60, height: 60, padding: 0 }}
          >
            <PictureArt id={picId} theme={theme} size={38} />
          </button>
        ))}
        <button
          type="button"
          className="btn-quiet"
          disabled={solved || selectedCell === null}
          onClick={() => placeSymbol(0)}
        >
          Clear
        </button>
        {hintLevel >= 1 && !solved && (
          <button type="button" className="btn-soft" onClick={applyHintCell}>
            Fill one cell
          </button>
        )}
      </div>
    </div>
  );
}
