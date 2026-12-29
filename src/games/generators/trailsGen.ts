import { mulberry32, shuffleSeeded } from './rng';

export interface TrailNode {
  index: number; // 0..count-1 correct order
  label: string;
  stream: 'a' | 'b'; // stream 'a' = circle (primary), stream 'b' = square (secondary)
  xPct: number; // 10..90
  yPct: number; // 12..88
}

export interface TrailsPuzzle {
  mode: 'trails_a' | 'trails_b_shapes' | 'trails_b_alphanum';
  nodes: TrailNode[];
  prompt: string;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function generateTrailsPuzzle(difficulty: number, seed: number): TrailsPuzzle {
  const rng = mulberry32(seed * 4129 + difficulty * 37);
  const mode: TrailsPuzzle['mode'] =
    difficulty <= 3
      ? 'trails_a'
      : difficulty <= 7
        ? 'trails_b_shapes'
        : 'trails_b_alphanum';

  const count =
    mode === 'trails_a'
      ? Math.min(9, 5 + difficulty) // 6..8
      : mode === 'trails_b_shapes'
        ? Math.min(12, 6 + (difficulty - 3) * 2) // 8..12 even
        : Math.min(14, 10 + (difficulty - 7) * 2); // 10..14 even

  // Place nodes on a jittered non-overlapping 4x3 or 5x3 grid for guaranteed touch spacing
  const cols = count <= 9 ? 4 : 5;
  const rows = 3;
  const slots: { xPct: number; yPct: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const baseX = 12 + (c * 76) / Math.max(1, cols - 1);
      const baseY = 18 + (r * 64) / Math.max(1, rows - 1);
      const jx = (rng() - 0.5) * 7;
      const jy = (rng() - 0.5) * 9;
      slots.push({
        xPct: Math.round(Math.max(10, Math.min(90, baseX + jx))),
        yPct: Math.round(Math.max(14, Math.min(86, baseY + jy))),
      });
    }
  }
  const pickedSlots = shuffleSeeded(rng, slots).slice(0, count);

  const nodes: TrailNode[] = [];
  for (let i = 0; i < count; i++) {
    let label = String(i + 1);
    let stream: 'a' | 'b' = 'a';

    if (mode === 'trails_b_shapes') {
      const num = Math.floor(i / 2) + 1;
      stream = i % 2 === 0 ? 'a' : 'b';
      label = String(num);
    } else if (mode === 'trails_b_alphanum') {
      const pairIdx = Math.floor(i / 2);
      stream = i % 2 === 0 ? 'a' : 'b';
      label = stream === 'a' ? String(pairIdx + 1) : LETTERS[pairIdx];
    }

    nodes.push({
      index: i,
      label,
      stream,
      xPct: pickedSlots[i].xPct,
      yPct: pickedSlots[i].yPct,
    });
  }

  const prompt =
    mode === 'trails_a'
      ? 'Tap in order: 1, 2, 3...'
      : mode === 'trails_b_shapes'
        ? 'Alternate shapes: Circle 1, Square 1, Circle 2, Square 2...'
        : 'Alternate number and letter: 1, A, 2, B, 3, C...';

  return { mode, nodes, prompt };
}
