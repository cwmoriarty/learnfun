import { mulberry32, shuffleSeeded } from './rng';

export interface SudokuPuzzle {
  size: 4 | 6;
  boxRows: 2;
  boxCols: 2 | 3;
  given: number[]; // 0 = empty, 1..size = symbol index
  solution: number[];
}

function isValidPlacement(
  grid: number[],
  size: 4 | 6,
  boxRows: number,
  boxCols: number,
  idx: number,
  val: number
): boolean {
  const r = Math.floor(idx / size);
  const c = idx % size;
  for (let i = 0; i < size; i++) {
    if (grid[r * size + i] === val) return false;
    if (grid[i * size + c] === val) return false;
  }
  const br = Math.floor(r / boxRows) * boxRows;
  const bc = Math.floor(c / boxCols) * boxCols;
  for (let rr = 0; rr < boxRows; rr++) {
    for (let cc = 0; cc < boxCols; cc++) {
      if (grid[(br + rr) * size + (bc + cc)] === val) return false;
    }
  }
  return true;
}

export function countSudokuSolutions(
  grid: number[],
  size: 4 | 6,
  boxRows: number,
  boxCols: number,
  limit = 2
): number {
  const work = [...grid];
  let count = 0;

  function backtrack(): void {
    if (count >= limit) return;
    let emptyIdx = -1;
    let bestCandidates: number[] | null = null;

    for (let i = 0; i < work.length; i++) {
      if (work[i] !== 0) continue;
      const cands: number[] = [];
      for (let v = 1; v <= size; v++) {
        if (isValidPlacement(work, size, boxRows, boxCols, i, v)) cands.push(v);
      }
      if (cands.length === 0) return;
      if (!bestCandidates || cands.length < bestCandidates.length) {
        bestCandidates = cands;
        emptyIdx = i;
        if (cands.length === 1) break;
      }
    }

    if (emptyIdx === -1) {
      count++;
      return;
    }

    for (const v of bestCandidates!) {
      work[emptyIdx] = v;
      backtrack();
      work[emptyIdx] = 0;
      if (count >= limit) return;
    }
  }

  backtrack();
  return count;
}

function buildSolvedBoard(size: 4 | 6, boxRows: number, boxCols: number, rng: () => number): number[] {
  const grid = Array(size * size).fill(0);
  const vals = Array.from({ length: size }, (_, i) => i + 1);

  function fill(idx: number): boolean {
    if (idx === grid.length) return true;
    for (const v of shuffleSeeded(rng, vals)) {
      if (isValidPlacement(grid, size, boxRows, boxCols, idx, v)) {
        grid[idx] = v;
        if (fill(idx + 1)) return true;
        grid[idx] = 0;
      }
    }
    return false;
  }

  fill(0);
  return grid;
}

/**
 * Generates a guaranteed unique-solution 4x4 or 6x6 Picture Latin Square / Sudoku.
 */
export function generateSudokuPuzzle(difficulty: number, seed: number): SudokuPuzzle {
  const rng = mulberry32(seed * 5381 + difficulty * 67);
  const size: 4 | 6 = difficulty <= 5 ? 4 : 6;
  const boxRows = 2 as const;
  const boxCols: 2 | 3 = size === 4 ? 2 : 3;

  const solution = buildSolvedBoard(size, boxRows, boxCols, rng);
  const given = [...solution];

  const targetHoles =
    size === 4
      ? Math.min(10, 4 + difficulty) // 5..9 blanks on 4x4
      : Math.min(20, 8 + (difficulty - 5) * 2); // 10..18 blanks on 6x6

  const indices = shuffleSeeded(
    rng,
    Array.from({ length: size * size }, (_, i) => i)
  );

  let removed = 0;
  for (const idx of indices) {
    if (removed >= targetHoles) break;
    const saved = given[idx];
    given[idx] = 0;
    if (countSudokuSolutions(given, size, boxRows, boxCols, 2) === 1) {
      removed++;
    } else {
      given[idx] = saved;
    }
  }

  return {
    size,
    boxRows,
    boxCols,
    given,
    solution,
  };
}
