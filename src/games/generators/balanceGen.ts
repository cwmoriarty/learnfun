import { mulberry32, randInt } from './rng';

export interface PegWeights {
  /** Distance from center fulcrum: 1..pegCount */
  distance: number;
  count: number;
}

export type BalanceOutcome = 'left' | 'balance' | 'right';
export type SieglerStage = 'rule_1_weight' | 'rule_2_distance' | 'rule_3_conflict' | 'rule_4_torque';

export interface BalancePuzzle {
  pegCount: number;
  left: PegWeights[];
  right: PegWeights[];
  leftTorque: number;
  rightTorque: number;
  expected: BalanceOutcome;
  stage: SieglerStage;
  explanation: string;
}

function calcTorque(pegs: PegWeights[]): number {
  return pegs.reduce((sum, p) => sum + p.distance * p.count, 0);
}

/**
 * Generates classical Siegler (1976) Balance Scale problems spanning Rules I–IV.
 */
export function generateBalancePuzzle(difficulty: number, seed: number): BalancePuzzle {
  const rng = mulberry32(seed * 6151 + difficulty * 97);
  const pegCount = difficulty <= 4 ? 4 : 5;
  let left: PegWeights[] = [];
  let right: PegWeights[] = [];
  let stage: SieglerStage = 'rule_1_weight';

  if (difficulty <= 2) {
    // Rule I: Equal distance, unequal weight (or equal balance)
    stage = 'rule_1_weight';
    const d = randInt(rng, 1, pegCount);
    const w1 = randInt(rng, 1, 4);
    const makeBalance = rng() < 0.28;
    const w2 = makeBalance ? w1 : ((w1 + randInt(rng, 1, 3) - 1) % 4) + 1;
    left = [{ distance: d, count: w1 }];
    right = [{ distance: d, count: w2 === w1 && !makeBalance ? (w1 % 4) + 1 : w2 }];
  } else if (difficulty <= 4) {
    // Rule II: Equal weights, different distances
    stage = 'rule_2_distance';
    const w = randInt(rng, 1, 4);
    const d1 = randInt(rng, 1, pegCount);
    let d2 = randInt(rng, 1, pegCount);
    if (d1 === d2 && rng() < 0.78) {
      d2 = (d1 % pegCount) + 1;
    }
    left = [{ distance: d1, count: w }];
    right = [{ distance: d2, count: w }];
  } else if (difficulty <= 7) {
    // Rule III: Conflict problems — one side has more weight, other has greater distance
    stage = 'rule_3_conflict';
    const wSmall = randInt(rng, 1, 3);
    const wBig = wSmall + randInt(rng, 1, 2);
    const dShort = randInt(rng, 1, 2);
    const dFar = randInt(rng, dShort + 1, pegCount);
    if (rng() < 0.5) {
      left = [{ distance: dShort, count: wBig }];
      right = [{ distance: dFar, count: wSmall }];
    } else {
      left = [{ distance: dFar, count: wSmall }];
      right = [{ distance: dShort, count: wBig }];
    }
  } else {
    // Rule IV: True proportional torque (including exact conflict-balance and multi-peg sums)
    stage = 'rule_4_torque';
    if (rng() < 0.35) {
      // Exact conflict balance, e.g. 2x3 = 3x2 or 2x4 = 4x2 or 1x4 = 2x2
      const pairs: [number, number, number, number][] = [
        [2, 3, 3, 2],
        [2, 4, 4, 2],
        [1, 4, 2, 2],
        [3, 4, 4, 3],
        [2, 5, 5, 2],
      ];
      const [lw, ld, rw, rd] = pairs[randInt(rng, 0, pairs.length - 1)];
      left = [{ distance: ld, count: lw }];
      right = [{ distance: rd, count: rw }];
    } else if (difficulty >= 9 && rng() < 0.5) {
      // Multi-peg sum on one side vs single peg on the other
      const ld1 = randInt(rng, 1, 2);
      const ld2 = randInt(rng, 3, pegCount);
      left = [
        { distance: ld1, count: randInt(rng, 1, 2) },
        { distance: ld2, count: randInt(rng, 1, 2) },
      ];
      right = [{ distance: randInt(rng, 2, pegCount), count: randInt(rng, 2, 4) }];
    } else {
      // Close torque conflict (difference of 1..3)
      const lw = randInt(rng, 2, 5);
      const ld = randInt(rng, 1, 3);
      const rw = randInt(rng, 1, lw - 1);
      const rd = randInt(rng, ld + 1, pegCount);
      left = [{ distance: ld, count: lw }];
      right = [{ distance: rd, count: rw }];
    }
  }

  const leftTorque = calcTorque(left);
  const rightTorque = calcTorque(right);
  const expected: BalanceOutcome =
    leftTorque > rightTorque ? 'left' : rightTorque > leftTorque ? 'right' : 'balance';

  const fmt = (pegs: PegWeights[]) =>
    pegs.map((p) => `${p.count} × step ${p.distance}`).join(' + ');

  const explanation =
    expected === 'balance'
      ? `Both sides match: ${fmt(left)} = ${leftTorque} and ${fmt(right)} = ${rightTorque}.`
      : expected === 'left'
        ? `Left pulls harder: ${fmt(left)} = ${leftTorque} vs. right ${fmt(right)} = ${rightTorque}.`
        : `Right pulls harder: ${fmt(right)} = ${rightTorque} vs. left ${fmt(left)} = ${leftTorque}.`;

  return {
    pegCount,
    left,
    right,
    leftTorque,
    rightTorque,
    expected,
    stage,
    explanation,
  };
}
