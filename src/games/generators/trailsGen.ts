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

  // Use a 4x3 grid for <=9 nodes and a roomy 4x4 grid for 10..14 nodes so every pair
  // preserves >= 19% pairwise spacing (never overlapping on 375px iPhones!).
  const cols = 4;
  const rows = count <= 9 ? 3 : 4;
  const baseSlots: { xPct: number; yPct: number }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const baseX = 12 + (c * 76) / Math.max(1, cols - 1);
      const baseY = 13 + (r * 74) / Math.max(1, rows - 1);
      const jx = (rng() - 0.5) * 4.5;
      const jy = (rng() - 0.5) * 4.5;
      baseSlots.push({
        xPct: Math.round(Math.max(10, Math.min(90, baseX + jx))),
        yPct: Math.round(Math.max(11, Math.min(89, baseY + jy))),
      });
    }
  }

  // Verify minimum pairwise separation >= 18.5 units across selected slots
  const shuffled = shuffleSeeded(rng, baseSlots);
  const pickedSlots: { xPct: number; yPct: number }[] = [];
  for (const s of shuffled) {
    if (pickedSlots.length >= count) break;
    const ok = pickedSlots.every((p) => Math.hypot(p.xPct - s.xPct, p.yPct - s.yPct) >= 18.5);
    if (ok) pickedSlots.push(s);
  }
  // Fallback fill from remaining grid slots if jitter ever filtered one out
  for (const s of shuffled) {
    if (pickedSlots.length >= count) break;
    if (!pickedSlots.includes(s)) pickedSlots.push(s);
  }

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
      ? 'Tap in order: 1 → 2 → 3 ...'
      : mode === 'trails_b_shapes'
        ? 'Switch shapes: ○ 1 → □ 1 → ○ 2 → □ 2 ...'
        : 'Switch number & letter: ○ 1 → □ A → ○ 2 → □ B ...';

  return { mode, nodes, prompt };
}
