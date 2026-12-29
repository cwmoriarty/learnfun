import { mulberry32, pickOne } from './rng';

export type BeadColor = 'red' | 'blue' | 'yellow' | 'green';
/** Three pegs with classic Tower of London capacities: [3, 2, 1] */
export type TowerState = [BeadColor[], BeadColor[], BeadColor[]];

export const PEG_CAPACITIES: readonly [number, number, number] = [3, 2, 1];

export interface TowerMove {
  from: 0 | 1 | 2;
  to: 0 | 1 | 2;
}

export interface TowerPuzzle {
  start: TowerState;
  goal: TowerState;
  optimalMoves: number;
  optimalPath: TowerMove[];
  beadCount: 3 | 4;
}

export function serializeTower(state: TowerState): string {
  return `${state[0].join(',')}|${state[1].join(',')}|${state[2].join(',')}`;
}

export function cloneTower(state: TowerState): TowerState {
  return [[...state[0]], [...state[1]], [...state[2]]];
}

export function applyTowerMove(state: TowerState, move: TowerMove): TowerState | null {
  if (move.from === move.to) return null;
  if (state[move.from].length === 0) return null;
  if (state[move.to].length >= PEG_CAPACITIES[move.to]) return null;
  const next = cloneTower(state);
  const bead = next[move.from].pop()!;
  next[move.to].push(bead);
  return next;
}

/** Exact BFS shortest-path solver for Tower of London (3-bead and 4-bead) */
export function solveTowerBFS(start: TowerState, goal: TowerState): TowerMove[] {
  const startKey = serializeTower(start);
  const goalKey = serializeTower(goal);
  if (startKey === goalKey) return [];

  const queue: { state: TowerState; path: TowerMove[] }[] = [{ state: start, path: [] }];
  const visited = new Set<string>([startKey]);

  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    for (let from = 0 as 0 | 1 | 2; from < 3; from = (from + 1) as 0 | 1 | 2) {
      for (let to = 0 as 0 | 1 | 2; to < 3; to = (to + 1) as 0 | 1 | 2) {
        if (from === to) continue;
        const next = applyTowerMove(current.state, { from, to });
        if (!next) continue;
        const key = serializeTower(next);
        if (visited.has(key)) continue;
        const nextPath = [...current.path, { from, to }];
        if (key === goalKey) return nextPath;
        visited.add(key);
        queue.push({ state: next, path: nextPath });
      }
    }
  }
  return [];
}

function enumerateReachable(start: TowerState): { state: TowerState; path: TowerMove[] }[] {
  const results: { state: TowerState; path: TowerMove[] }[] = [];
  const queue: { state: TowerState; path: TowerMove[] }[] = [{ state: start, path: [] }];
  const visited = new Set<string>([serializeTower(start)]);

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    results.push(cur);
    for (let from = 0 as 0 | 1 | 2; from < 3; from = (from + 1) as 0 | 1 | 2) {
      for (let to = 0 as 0 | 1 | 2; to < 3; to = (to + 1) as 0 | 1 | 2) {
        if (from === to) continue;
        const next = applyTowerMove(cur.state, { from, to });
        if (!next) continue;
        const key = serializeTower(next);
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({ state: next, path: [...cur.path, { from, to }] });
      }
    }
  }
  return results;
}

const CANONICAL_STARTS_3: TowerState[] = [
  [['red', 'blue'], ['yellow'], []],
  [['yellow', 'red'], ['blue'], []],
  [['blue'], ['red'], ['yellow']],
  [['red', 'yellow', 'blue'], [], []],
  [['blue', 'yellow'], [], ['red']],
];

const CANONICAL_STARTS_4: TowerState[] = [
  [['red', 'blue', 'green'], ['yellow'], []],
  [['yellow', 'red'], ['blue', 'green'], []],
  [['green', 'blue'], ['red'], ['yellow']],
  [['blue', 'yellow', 'red'], [], ['green']],
];

export function generateTowerPuzzle(difficulty: number, seed: number): TowerPuzzle {
  const rng = mulberry32(seed * 4871 + difficulty * 53);
  const useFourBeads = difficulty >= 9;
  const targetMoves =
    difficulty <= 1
      ? 1
      : difficulty <= 3
        ? 2
        : difficulty <= 5
          ? 3
          : difficulty <= 7
            ? 4
            : difficulty <= 8
              ? 5
              : difficulty === 9
                ? 5
                : 6;

  const start = cloneTower(pickOne(rng, useFourBeads ? CANONICAL_STARTS_4 : CANONICAL_STARTS_3));
  const reachable = enumerateReachable(start);
  const matching = reachable.filter((r) => r.path.length === targetMoves);
  const pool =
    matching.length > 0
      ? matching
      : reachable.filter((r) => r.path.length >= Math.max(1, targetMoves - 1));
  const chosen = pickOne(rng, pool);

  return {
    start,
    goal: chosen.state,
    optimalMoves: chosen.path.length,
    optimalPath: chosen.path,
    beadCount: useFourBeads ? 4 : 3,
  };
}
