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
  const doneTimerRef = useRef<number | null>(null);

  const [grid, setGrid] = useState<number[]>(() => [...puzzle.given]);
  const [selectedCell, setSelectedCell] = useState<number | null>(() =>
    puzzle.given.findIndex((v) => v === 0)
  );
  const [moves, setMoves] = useState(0);
  const [conflictsCount, setConflictsCount] = useState(0);
  const [usedHintFill, setUsedHintFill] = useState(false);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = null;
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setGrid([...puzzle.given]);
    setSelectedCell(puzzle.given.findIndex((v) => v === 0));
    setMoves(0);
    setConflictsCount(0);
    setUsedHintFill(false);
    setSolved(false);
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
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

  const finishIfSolved = (next: number[], nextMoves: number, nextConflicts: number, usedFill: boolean) => {
    const allFilled = next.every((v) => v !== 0);
    if (allFilled && next.every((v, i) => v === puzzle.solution[i])) {
      soundEngine.playSuccess();
      setSolved(true);
      const elapsed = Math.round(performance.now() - startRef.current);
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: true,
          rtMs: elapsed,
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: nextMoves,
          hintsUsed: Math.max(hintLevel, usedFill ? 1 : 0),
          errorType: nextConflicts >= 4 ? 'constraint_conflict' : 'none',
          meta: { size: puzzle.size, conflictsCount: nextConflicts },
        });
      }, 420);
      return true;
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

    let nextConflicts = conflictsCount;
    if (val !== 0 && hasConflict(next, selectedCell)) {
      nextConflicts += 1;
      setConflictsCount(nextConflicts);
      soundEngine.playNeutralTryAgain();
    } else {
      soundEngine.playTap();
    }

    if (finishIfSolved(next, nextMoves, nextConflicts, usedHintFill)) return;

    const nextEmpty = next.findIndex((v, i) => v === 0 && i > selectedCell);
    const wrapEmpty = nextEmpty !== -1 ? nextEmpty : next.findIndex((v) => v === 0);
    if (wrapEmpty !== -1 && val !== 0 && !hasConflict(next, selectedCell)) {
      setSelectedCell(wrapEmpty);
    }
  };

  // Limit "Fill one cell" to AT MOST ONE cell per puzzle so hint cannot auto-solve the whole board
  const applyHintCell = () => {
    if (solved || usedHintFill) return;
    const target =
      selectedCell !== null &&
      puzzle.given[selectedCell] === 0 &&
      grid[selectedCell] !== puzzle.solution[selectedCell]
        ? selectedCell
        : grid.findIndex((v, i) => puzzle.given[i] === 0 && v !== puzzle.solution[i]);
    if (target === -1) return;

    setUsedHintFill(true);
    setSelectedCell(target);
    const next = [...grid];
    next[target] = puzzle.solution[target];
    const nextMoves = moves + 1;
    setGrid(next);
    setMoves(nextMoves);
    soundEngine.playStep(1);
    finishIfSolved(next, nextMoves, conflictsCount, true);
  };

  // Keyboard support: Arrow keys move selection, 1..size places picture, Backspace clears
  useEffect(() => {
    if (solved) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const size = puzzle.size;
      if (e.key >= '1' && e.key <= String(size)) {
        e.preventDefault();
        placeSymbol(Number(e.key));
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        placeSymbol(0);
        return;
      }
      if (selectedCell === null) return;
      let r = Math.floor(selectedCell / size);
      let c = selectedCell % size;
      if (e.key === 'ArrowRight') c = (c + 1) % size;
      else if (e.key === 'ArrowLeft') c = (c + size - 1) % size;
      else if (e.key === 'ArrowDown') r = (r + 1) % size;
      else if (e.key === 'ArrowUp') r = (r + size - 1) % size;
      else return;
      e.preventDefault();
      setSelectedCell(r * size + c);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, selectedCell, grid, puzzle]);

  const activeSymbols = SUDOKU_PICTURES.slice(0, puzzle.size);
  const selR = selectedCell !== null ? Math.floor(selectedCell / puzzle.size) : -1;
  const selC = selectedCell !== null ? selectedCell % puzzle.size : -1;
  const selBoxR = selR >= 0 ? Math.floor(selR / puzzle.boxRows) : -1;
  const selBoxC = selC >= 0 ? Math.floor(selC / puzzle.boxCols) : -1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
          width: `min(100%, ${puzzle.size === 4 ? 276 : 312}px)`,
          background: 'var(--surface-raised)',
          border: '2px solid var(--ink)',
          borderRadius: 'var(--radius-control)',
          overflow: 'hidden',
        }}
        role="group"
        aria-label={`${puzzle.size} by ${puzzle.size} picture sudoku grid`}
      >
        {grid.map((val, idx) => {
          const r = Math.floor(idx / puzzle.size);
          const c = idx % puzzle.size;
          const isGiven = puzzle.given[idx] !== 0;
          const isSelected = selectedCell === idx;
          const conflict = !isGiven && hasConflict(grid, idx);
          const inPeerGroup =
            selectedCell !== null &&
            !isSelected &&
            (r === selR ||
              c === selC ||
              (Math.floor(r / puzzle.boxRows) === selBoxR &&
                Math.floor(c / puzzle.boxCols) === selBoxC));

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
              aria-label={`Row ${r + 1} column ${c + 1}, ${val ? activeSymbols[val - 1] : 'empty'}${isGiven ? ' (fixed)' : ''}`}
              style={{
                width: '100%',
                aspectRatio: '1 / 1',
                minBlockSize: 0,
                minInlineSize: 0,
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
                      : inPeerGroup
                        ? 'rgba(45, 106, 79, 0.05)'
                        : 'var(--surface-raised)',
                opacity: 1,
                boxShadow: isSelected ? 'inset 0 0 0 2.5px var(--accent)' : 'none',
              }}
            >
              {val > 0 ? (
                <PictureArt
                  id={activeSymbols[val - 1]}
                  theme={theme}
                  size={puzzle.size === 4 ? 38 : 28}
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
            disabled={solved || selectedCell === null || puzzle.given[selectedCell] !== 0}
            onClick={() => placeSymbol(idx + 1)}
            aria-label={`Place ${picId}`}
            style={{ width: 56, height: 56, padding: 0 }}
          >
            <PictureArt id={picId} theme={theme} size={34} />
          </button>
        ))}
        <button
          type="button"
          className="btn-quiet"
          disabled={solved || selectedCell === null || puzzle.given[selectedCell] !== 0}
          onClick={() => placeSymbol(0)}
        >
          Clear
        </button>
        {hintLevel >= 1 && !solved && !usedHintFill && (
          <button type="button" className="btn-soft" onClick={applyHintCell}>
            Fill 1 cell
          </button>
        )}
      </div>
    </div>
  );
}
