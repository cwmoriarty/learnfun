export interface WonderItem {
  id: string;
  name: string;
  material: string;
  interactionNote: string;
  chimeHz: number;
}

export const WONDER_ITEMS: WonderItem[] = [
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
];

/**
 * Bounded, non-addictive variable drop schedule:
 * - Always predictable floor/ceiling (5..8 deliberate marbles)
 * - Rewards thoughtful effort on harder puzzles with a slightly sooner surprise
 * - Never triggers on rapid guessing
 */
export function pickNextCapsuleThreshold(seed: number, earnedHardSolve: boolean): number {
  const base = 5 + (Math.abs(seed) % 3); // 5, 6, or 7
  return earnedHardSolve ? Math.max(4, base - 1) : base;
}

export function pickNextWonderItem(ownedIds: string[], seed: number): WonderItem | null {
  const owned = new Set(ownedIds);
  const remaining = WONDER_ITEMS.filter((item) => !owned.has(item.id));
  if (remaining.length === 0) return null;
  return remaining[Math.abs(seed) % remaining.length];
}
