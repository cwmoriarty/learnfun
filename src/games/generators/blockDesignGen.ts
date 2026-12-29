import { mulberry32, pickOne } from './rng';

/**
 * Six classical Kohs / WISC-V Block Design tile faces:
 * - 'a': solid primary color
 * - 'b': solid cream/neutral
 * - 'nw', 'ne', 'se', 'sw': diagonal split with primary triangle in that corner
 */
export type BlockFace = 'a' | 'b' | 'nw' | 'ne' | 'se' | 'sw';

export const BLOCK_FACE_ORDER: BlockFace[] = ['a', 'b', 'nw', 'ne', 'se', 'sw'];

export interface BlockDesignPuzzle {
  size: 2 | 3;
  target: BlockFace[];
  allowDiagonals: boolean;
}

const PRESETS_2X2_SOLID: BlockFace[][] = [
  ['a', 'b', 'b', 'a'],
  ['a', 'a', 'b', 'b'],
  ['a', 'b', 'a', 'b'],
  ['a', 'a', 'a', 'b'],
  ['b', 'a', 'a', 'a'],
  ['b', 'b', 'a', 'a'],
];

const PRESETS_2X2_DIAG: BlockFace[][] = [
  ['se', 'sw', 'ne', 'nw'], // diamond center
  ['nw', 'ne', 'sw', 'se'], // hollow diamond
  ['a', 'sw', 'ne', 'a'],
  ['se', 'a', 'a', 'nw'],
  ['ne', 'nw', 'se', 'sw'], // hourglass
  ['nw', 'a', 'b', 'se'],
  ['sw', 'se', 'nw', 'ne'], // bowtie
  ['ne', 'se', 'nw', 'sw'], // pinwheel
  ['a', 'se', 'nw', 'b'],
  ['sw', 'a', 'a', 'ne'],
];

const PRESETS_3X3_DIAG: BlockFace[][] = [
  ['se', 'a', 'sw', 'a', 'b', 'a', 'ne', 'a', 'nw'], // classic chevron ring
  ['b', 'se', 'sw', 'se', 'a', 'sw', 'ne', 'nw', 'b'],
  ['nw', 'b', 'ne', 'b', 'a', 'b', 'sw', 'b', 'se'],
  ['se', 'b', 'sw', 'a', 'a', 'a', 'ne', 'b', 'nw'],
  ['a', 'sw', 'b', 'ne', 'a', 'sw', 'b', 'ne', 'a'], // diagonal stripe
  ['nw', 'ne', 'nw', 'sw', 'a', 'se', 'nw', 'ne', 'nw'], // woven ribbon
  ['b', 'se', 'b', 'se', 'a', 'sw', 'b', 'nw', 'b'], // tilted star
  ['a', 'b', 'a', 'sw', 'a', 'se', 'ne', 'b', 'nw'], // crown
  ['se', 'sw', 'se', 'ne', 'b', 'nw', 'se', 'sw', 'se'], // zigzag
  ['nw', 'a', 'ne', 'b', 'a', 'b', 'sw', 'a', 'se'], // pillar
];

export function generateBlockDesignPuzzle(difficulty: number, seed: number): BlockDesignPuzzle {
  const rng = mulberry32(seed * 7331 + difficulty * 41);

  if (difficulty <= 2) {
    return {
      size: 2,
      target: [...pickOne(rng, PRESETS_2X2_SOLID)],
      allowDiagonals: false,
    };
  }
  if (difficulty <= 5) {
    return {
      size: 2,
      target: [...pickOne(rng, PRESETS_2X2_DIAG)],
      allowDiagonals: true,
    };
  }
  if (difficulty <= 7) {
    return {
      size: 3,
      target: [...pickOne(rng, PRESETS_3X3_DIAG)],
      allowDiagonals: true,
    };
  }

  // Tier 8..10: procedurally generated symmetric or asymmetric 3x3 diagonal mosaics
  const faces: BlockFace[] = ['a', 'b', 'nw', 'ne', 'se', 'sw'];
  const target: BlockFace[] = Array.from({ length: 9 }, () => pickOne(rng, faces));
  // Ensure at least 4 diagonal tiles for genuine mental-rotation challenge
  for (let i = 0; i < 4; i++) {
    const idx = (i * 2) % 9;
    target[idx] = pickOne(rng, ['nw', 'ne', 'se', 'sw']);
  }
  return {
    size: 3,
    target,
    allowDiagonals: true,
  };
}
