import type { WorldId } from '../types/models';

export interface WonderItem {
  id: string;
  name: string;
  material: string;
  interactionNote: string;
  chimeHz: number;
  worldId?: WorldId;
}

export const WONDER_ITEMS: WonderItem[] = [
  // Original 18 classic Montessori curios (NEVER rename or reorder IDs — production accounts reference these!)
  { id: 'top', name: 'Wood Top', material: 'Wood', interactionNote: 'Tap to spin', chimeHz: 523.25 },
  { id: 'crane', name: 'Paper Crane', material: 'Paper', interactionNote: 'Tap to flap', chimeHz: 587.33 },
  { id: 'pendulum', name: 'Brass Swing', material: 'Brass', interactionNote: 'Tap to swing', chimeHz: 440.0 },
  { id: 'abacus', name: 'Bead Frame', material: 'Wood', interactionNote: 'Tap to slide', chimeHz: 659.25 },
  { id: 'windmill', name: 'Pinwheel', material: 'Paper', interactionNote: 'Tap to turn', chimeHz: 783.99 },
  { id: 'prism', name: 'Rainbow Glass', material: 'Glass', interactionNote: 'Tap to ring', chimeHz: 880.0 },
  { id: 'mobile', name: 'Tiny Mobile', material: 'Tin', interactionNote: 'Tap to sway', chimeHz: 493.88 },
  { id: 'kalimba', name: 'Thumb Harp', material: 'Wood', interactionNote: 'Tap to pluck', chimeHz: 523.25 },
  { id: 'train_stamp', name: 'Ink Stamp', material: 'Wood', interactionNote: 'Tap to stamp', chimeHz: 392.0 },
  { id: 'rings', name: 'Stacking Rings', material: 'Wood', interactionNote: 'Tap to chime', chimeHz: 659.25 },
  { id: 'boat_fold', name: 'Paper Boat', material: 'Paper', interactionNote: 'Tap to rock', chimeHz: 587.33 },
  { id: 'compass', name: 'Compass', material: 'Brass', interactionNote: 'Tap to turn', chimeHz: 739.99 },
  { id: 'owl_doll', name: 'Wood Owl', material: 'Wood', interactionNote: 'Tap to blink', chimeHz: 440.0 },
  { id: 'tangram_cat', name: 'Shape Cat', material: 'Tiles', interactionNote: 'Tap to chime', chimeHz: 698.46 },
  { id: 'bell', name: 'Desk Bell', material: 'Brass', interactionNote: 'Tap to ring', chimeHz: 1046.5 },
  { id: 'kite_spool', name: 'Kite Spool', material: 'Wood', interactionNote: 'Tap to unwind', chimeHz: 523.25 },
  { id: 'sundial', name: 'Sundial', material: 'Clay', interactionNote: 'Tap to chime', chimeHz: 587.33 },
  { id: 'tuning_fork', name: 'Sound Fork', material: 'Steel', interactionNote: 'Tap to hum', chimeHz: 440.0 },
  // 12 Adventure World expedition curios (2 per world — expanding Months 2–12 collection to 30)
  { id: 'daisy_press', name: 'Flower Press', material: 'Wood', interactionNote: 'Tap to bloom', chimeHz: 659.25, worldId: 'meadow' },
  { id: 'honey_jar', name: 'Meadow Lantern', material: 'Glass', interactionNote: 'Tap to glow', chimeHz: 587.33, worldId: 'meadow' },
  { id: 'conch_shell', name: 'Sea Conch', material: 'Shell', interactionNote: 'Tap to hum', chimeHz: 392.0, worldId: 'island' },
  { id: 'spyglass', name: 'Brass Spyglass', material: 'Brass', interactionNote: 'Tap to zoom', chimeHz: 523.25, worldId: 'island' },
  { id: 'ice_crystal', name: 'Frost Crystal', material: 'Quartz', interactionNote: 'Tap to shimmer', chimeHz: 987.77, worldId: 'ice_cave' },
  { id: 'snow_globe', name: 'Glacier Globe', material: 'Glass', interactionNote: 'Tap to swirl', chimeHz: 880.0, worldId: 'ice_cave' },
  { id: 'star_wheel', name: 'Star Chart', material: 'Paper', interactionNote: 'Tap to spin', chimeHz: 783.99, worldId: 'observatory' },
  { id: 'brass_orrery', name: 'Planet Wheel', material: 'Brass', interactionNote: 'Tap to orbit', chimeHz: 659.25, worldId: 'observatory' },
  { id: 'pearl_clam', name: 'Pearl Shell', material: 'Shell', interactionNote: 'Tap to open', chimeHz: 739.99, worldId: 'coral_reef' },
  { id: 'sea_glass', name: 'Sea Glass', material: 'Glass', interactionNote: 'Tap to twinkle', chimeHz: 932.33, worldId: 'coral_reef' },
  { id: 'aurora_prism', name: 'Aurora Stone', material: 'Quartz', interactionNote: 'Tap to shine', chimeHz: 1046.5, worldId: 'starlight' },
  { id: 'moon_lantern', name: 'Moon Bell', material: 'Brass', interactionNote: 'Tap to chime', chimeHz: 523.25, worldId: 'starlight' },
];

/**
 * Bounded, non-addictive variable drop schedule:
 * - Always predictable floor/ceiling (4..7 deliberate marbles)
 * - Rewards thoughtful effort on harder puzzles with a slightly sooner surprise
 * - Never triggers on rapid guessing
 */
export function pickNextCapsuleThreshold(seed: number, earnedHardSolve: boolean): number {
  const base = 5 + (Math.abs(seed) % 3); // 5, 6, or 7
  return earnedHardSolve ? Math.max(4, base - 1) : base;
}

export function pickNextWonderItem(
  ownedIds: string[],
  seed: number,
  activeWorldId?: WorldId
): WonderItem | null {
  const owned = new Set(ownedIds);
  const remaining = WONDER_ITEMS.filter((item) => !owned.has(item.id));
  if (remaining.length === 0) return null;
  if (activeWorldId) {
    const worldCurios = remaining.filter((item) => item.worldId === activeWorldId);
    if (worldCurios.length > 0 && Math.abs(seed) % 2 === 0) {
      return worldCurios[Math.abs(seed) % worldCurios.length];
    }
  }
  return remaining[Math.abs(seed) % remaining.length];
}
