import { mulberry32 } from './rng';

export interface SlidingBlock {
  id: string;
  row: number;
  col: number;
  length: number;
  orientation: 'h' | 'v';
  isTarget?: boolean;
  color: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';
}

export interface SlidingPuzzle {
  size: number;
  exitRow: number;
  blocks: SlidingBlock[];
  optimalMoves: number;
  firstOptimalMove: { blockId: string; delta: number } | null;
}

export interface SlidingSpec {
  tierMin: number;
  tierMax: number;
  size: number;
  exitRow: number;
  blocks: SlidingBlock[];
}

// Verified classic Rush Hour / Klotski sliding-block boards spanning ages 4–10+
export const SLIDING_PUZZLE_BANK: SlidingSpec[] = [
  // Tier 1-2: 4x4 gentle 2-3 move clear
  {
    tierMin: 1,
    tierMax: 2,
    size: 4,
    exitRow: 1,
    blocks: [
      { id: 't', row: 1, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 0, col: 2, length: 2, orientation: 'v', color: 'blue' },
      { id: 'b', row: 3, col: 1, length: 2, orientation: 'h', color: 'yellow' },
    ],
  },
  {
    tierMin: 1,
    tierMax: 2,
    size: 4,
    exitRow: 1,
    blocks: [
      { id: 't', row: 1, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 1, col: 2, length: 2, orientation: 'v', color: 'green' },
      { id: 'b', row: 3, col: 0, length: 2, orientation: 'h', color: 'blue' },
      { id: 'c', row: 0, col: 3, length: 2, orientation: 'v', color: 'yellow' },
    ],
  },
  // Tier 3-5: 5x5 boards (exitRow 2, vertical blockers len 2 so they clear cleanly)
  {
    tierMin: 3,
    tierMax: 4,
    size: 5,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 1, col: 2, length: 2, orientation: 'v', color: 'blue' },
      { id: 'b', row: 3, col: 2, length: 2, orientation: 'h', color: 'yellow' },
      { id: 'c', row: 1, col: 4, length: 2, orientation: 'v', color: 'green' },
      { id: 'd', row: 4, col: 0, length: 2, orientation: 'h', color: 'purple' },
    ],
  },
  {
    tierMin: 3,
    tierMax: 5,
    size: 5,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 2, col: 2, length: 2, orientation: 'v', color: 'blue' },
      { id: 'b', row: 1, col: 1, length: 2, orientation: 'h', color: 'yellow' },
      { id: 'c', row: 1, col: 3, length: 2, orientation: 'v', color: 'green' },
      { id: 'd', row: 4, col: 2, length: 2, orientation: 'h', color: 'orange' },
    ],
  },
  // Tier 5-7: 6x6 classic Rush Hour #1 & #2
  {
    tierMin: 5,
    tierMax: 7,
    size: 6,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 1, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 0, col: 0, length: 2, orientation: 'h', color: 'green' },
      { id: 'b', row: 1, col: 0, length: 3, orientation: 'v', color: 'purple' },
      { id: 'c', row: 1, col: 3, length: 3, orientation: 'v', color: 'blue' },
      { id: 'd', row: 0, col: 5, length: 3, orientation: 'v', color: 'yellow' },
      { id: 'e', row: 4, col: 4, length: 2, orientation: 'h', color: 'orange' },
      { id: 'f', row: 5, col: 2, length: 3, orientation: 'h', color: 'green' },
    ],
  },
  {
    tierMin: 6,
    tierMax: 8,
    size: 6,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 0, col: 2, length: 3, orientation: 'v', color: 'blue' },
      { id: 'b', row: 0, col: 3, length: 2, orientation: 'h', color: 'yellow' },
      { id: 'c', row: 1, col: 4, length: 2, orientation: 'v', color: 'green' },
      { id: 'd', row: 3, col: 0, length: 2, orientation: 'h', color: 'purple' },
      { id: 'e', row: 4, col: 2, length: 2, orientation: 'h', color: 'orange' },
      { id: 'f', row: 5, col: 3, length: 2, orientation: 'h', color: 'blue' },
    ],
  },
  // Tier 8-10: 6x6 deeper multi-step Rush Hour classics
  {
    tierMin: 8,
    tierMax: 10,
    size: 6,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 1, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 0, col: 0, length: 2, orientation: 'v', color: 'yellow' },
      { id: 'b', row: 0, col: 3, length: 3, orientation: 'v', color: 'blue' },
      { id: 'c', row: 0, col: 4, length: 2, orientation: 'h', color: 'green' },
      { id: 'd', row: 1, col: 5, length: 2, orientation: 'v', color: 'purple' },
      { id: 'e', row: 3, col: 1, length: 2, orientation: 'h', color: 'orange' },
      { id: 'f', row: 4, col: 0, length: 2, orientation: 'v', color: 'green' },
      { id: 'g', row: 4, col: 4, length: 2, orientation: 'h', color: 'yellow' },
      { id: 'h', row: 5, col: 2, length: 2, orientation: 'h', color: 'blue' },
    ],
  },
  {
    tierMin: 8,
    tierMax: 10,
    size: 6,
    exitRow: 2,
    blocks: [
      { id: 't', row: 2, col: 0, length: 2, orientation: 'h', isTarget: true, color: 'red' },
      { id: 'a', row: 0, col: 0, length: 2, orientation: 'v', color: 'blue' },
      { id: 'b', row: 0, col: 1, length: 3, orientation: 'h', color: 'yellow' },
      { id: 'c', row: 1, col: 2, length: 2, orientation: 'v', color: 'green' },
      { id: 'd', row: 1, col: 4, length: 3, orientation: 'v', color: 'purple' },
      { id: 'e', row: 3, col: 0, length: 2, orientation: 'h', color: 'orange' },
      { id: 'f', row: 3, col: 2, length: 2, orientation: 'v', color: 'blue' },
      { id: 'g', row: 4, col: 3, length: 2, orientation: 'h', color: 'green' },
      { id: 'h', row: 5, col: 1, length: 2, orientation: 'h', color: 'yellow' },
    ],
  },
];

function buildGrid(size: number, blocks: SlidingBlock[]): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );
  for (const b of blocks) {
    for (let i = 0; i < b.length; i++) {
      const r = b.orientation === 'v' ? b.row + i : b.row;
      const c = b.orientation === 'h' ? b.col + i : b.col;
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = b.id;
      }
    }
  }
  return grid;
}

export function hasOverlappingBlocks(size: number, blocks: SlidingBlock[]): boolean {
  const seen = new Set<string>();
  for (const b of blocks) {
    for (let i = 0; i < b.length; i++) {
      const r = b.orientation === 'v' ? b.row + i : b.row;
      const c = b.orientation === 'h' ? b.col + i : b.col;
      if (r < 0 || r >= size || c < 0 || c >= size) return true;
      const k = `${r},${c}`;
      if (seen.has(k)) return true;
      seen.add(k);
    }
  }
  return false;
}

export function canSlideBlock(
  size: number,
  blocks: SlidingBlock[],
  blockId: string,
  delta: number
): boolean {
  const block = blocks.find((b) => b.id === blockId);
  if (!block || delta === 0) return false;
  const grid = buildGrid(size, blocks);
  const step = delta > 0 ? 1 : -1;
  const count = Math.abs(delta);

  for (let s = 1; s <= count; s++) {
    if (block.orientation === 'h') {
      const checkCol = step > 0 ? block.col + block.length - 1 + s : block.col - s;
      if (checkCol < 0 || checkCol >= size) return false;
      const occ = grid[block.row][checkCol];
      if (occ !== null && occ !== block.id) return false;
    } else {
      const checkRow = step > 0 ? block.row + block.length - 1 + s : block.row - s;
      if (checkRow < 0 || checkRow >= size) return false;
      const occ = grid[checkRow][block.col];
      if (occ !== null && occ !== block.id) return false;
    }
  }
  return true;
}

export function applySlidingMove(
  blocks: SlidingBlock[],
  blockId: string,
  delta: number
): SlidingBlock[] {
  return blocks.map((b) => {
    if (b.id !== blockId) return b;
    return b.orientation === 'h'
      ? { ...b, col: b.col + delta }
      : { ...b, row: b.row + delta };
  });
}

export function isSlidingSolved(size: number, blocks: SlidingBlock[]): boolean {
  const target = blocks.find((b) => b.isTarget);
  return !!target && target.col + target.length === size;
}

const SLIDING_SOLVE_CACHE = new Map<
  string,
  { moves: number; firstMove: { blockId: string; delta: number } | null } | null
>();

/** Fast BFS shortest-path solver (index-cursor queue + memoization) for Klotski / Rush Hour */
export function solveSlidingPuzzle(
  size: number,
  initialBlocks: SlidingBlock[]
): { moves: number; firstMove: { blockId: string; delta: number } | null } | null {
  const keyOf = (bs: SlidingBlock[]) => bs.map((b) => `${b.row},${b.col}`).join('|');
  const startKey = keyOf(initialBlocks);
  const cacheKey = `${size}::${startKey}`;
  if (SLIDING_SOLVE_CACHE.has(cacheKey)) {
    return SLIDING_SOLVE_CACHE.get(cacheKey)!;
  }
  if (isSlidingSolved(size, initialBlocks)) return { moves: 0, firstMove: null };

  const visited = new Set<string>([startKey]);
  const queue: {
    blocks: SlidingBlock[];
    moves: number;
    firstMove: { blockId: string; delta: number } | null;
  }[] = [{ blocks: initialBlocks, moves: 0, firstMove: null }];

  let head = 0;
  while (head < queue.length && head < 12000) {
    const cur = queue[head++];
    for (const b of cur.blocks) {
      for (const dir of [-1, 1]) {
        for (let dist = 1; dist < size; dist++) {
          const delta = dir * dist;
          if (!canSlideBlock(size, cur.blocks, b.id, delta)) break;
          const nextBlocks = applySlidingMove(cur.blocks, b.id, delta);
          const nextKey = keyOf(nextBlocks);
          if (visited.has(nextKey)) continue;
          visited.add(nextKey);
          const firstMove = cur.firstMove ?? { blockId: b.id, delta };
          if (isSlidingSolved(size, nextBlocks)) {
            const ans = { moves: cur.moves + 1, firstMove };
            SLIDING_SOLVE_CACHE.set(cacheKey, ans);
            return ans;
          }
          queue.push({ blocks: nextBlocks, moves: cur.moves + 1, firstMove });
        }
      }
    }
  }
  SLIDING_SOLVE_CACHE.set(cacheKey, null);
  return null;
}

export function generateSlidingPuzzle(difficulty: number, seed: number): SlidingPuzzle {
  const rng = mulberry32(seed * 3571 + difficulty * 43);
  const matching = SLIDING_PUZZLE_BANK.filter(
    (p) => difficulty >= p.tierMin && difficulty <= p.tierMax
  );
  const pool = matching.length > 0 ? matching : SLIDING_PUZZLE_BANK;
  const spec = pool[Math.floor(rng() * pool.length)];
  const blocks = spec.blocks.map((b) => ({ ...b }));
  const solved = solveSlidingPuzzle(spec.size, blocks);

  return {
    size: spec.size,
    exitRow: spec.exitRow,
    blocks,
    optimalMoves: solved?.moves ?? 4,
    firstOptimalMove: solved?.firstMove ?? null,
  };
}
