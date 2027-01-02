import type {
  ChildProfile,
  CognitiveDomain,
  DomainFocusMode,
  DomainSkillState,
  GameId,
  GuessClass,
} from '../types/models';

export const ALL_DOMAINS: CognitiveDomain[] = [
  'fluid_reasoning',
  'executive_planning',
  'cognitive_flexibility',
  'working_memory',
  'inhibitory_control',
  'visuospatial',
  'processing_speed',
  'social_emotional',
];

export const DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  fluid_reasoning: 'Reasoning',
  executive_planning: 'Planning',
  cognitive_flexibility: 'Switching',
  working_memory: 'Memory',
  inhibitory_control: 'Focus',
  visuospatial: 'Building',
  processing_speed: 'Speed',
  social_emotional: 'Feelings & Perspective',
};

export const KID_DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  fluid_reasoning: 'Patterns',
  executive_planning: 'Plan ahead',
  cognitive_flexibility: 'New rules',
  working_memory: 'Remember',
  inhibitory_control: 'Stay focused',
  visuospatial: 'Shapes',
  processing_speed: 'Connect',
  social_emotional: 'Feelings',
};

/** Canonical primary cognitive domain for each game so Flow Wave fallbacks never misclassify domains */
export const GAME_PRIMARY_DOMAIN: Record<GameId, CognitiveDomain> = {
  matrices: 'fluid_reasoning',
  balance: 'fluid_reasoning',
  mastermind: 'fluid_reasoning',
  sudoku: 'fluid_reasoning',
  tower: 'executive_planning',
  sliding: 'executive_planning',
  cardsort: 'cognitive_flexibility',
  corsi: 'working_memory',
  flanker: 'inhibitory_control',
  inhibition: 'inhibitory_control',
  blocks: 'visuospatial',
  trails: 'processing_speed',
  feelings: 'social_emotional',
  perspective: 'social_emotional',
};

/**
 * Age-expected skill rating on the 0..100 scale for ages 4..10.
 * Used as the starting baseline and as the developmental reference line in Parent Mode.
 * Importantly, games NEVER cap a child to their age baseline (critical for 2e kids).
 */
export function ageExpectedRating(age: number): number {
  const clamped = Math.max(4, Math.min(10, age));
  // Age 4 -> 18, Age 5 -> 27, Age 6 -> 36, Age 7 -> 46, Age 8 -> 56, Age 9 -> 66, Age 10 -> 76
  return Math.round(18 + (clamped - 4) * 9.67);
}

export function createInitialDomainSkills(age: number): Record<CognitiveDomain, DomainSkillState> {
  const base = ageExpectedRating(age);
  const record = {} as Record<CognitiveDomain, DomainSkillState>;
  for (const domain of ALL_DOMAINS) {
    record[domain] = {
      rating: base,
      trials: 0,
      recentOutcomes: [],
      missStreak: 0,
      winStreak: 0,
    };
  }
  return record;
}

export function ratingToDifficulty(rating: number): number {
  return Math.max(1, Math.min(10, Math.round(rating / 10)));
}

/**
 * Response Time Effort (RTE) guessing classifier.
 * Separates thoughtful work from rapid random clicking or uncertain struggle.
 */
export function classifyResponseEffort(params: {
  rtMs: number;
  firstMoveMs: number;
  correct: boolean;
  attempts: number;
  minPlausibleMs: number;
  forcedRapidFlag?: boolean;
}): GuessClass {
  const { rtMs, firstMoveMs, correct, attempts, minPlausibleMs, forcedRapidFlag } = params;
  if (forcedRapidFlag) {
    return correct ? 'lucky_fast' : 'rapid_guess';
  }
  const effectiveTime = Math.min(rtMs, Math.max(firstMoveMs, rtMs * 0.6));
  if (!correct && (rtMs < minPlausibleMs || effectiveTime < minPlausibleMs * 0.7)) {
    return 'rapid_guess';
  }
  if (correct && rtMs < minPlausibleMs * 0.65 && attempts === 1) {
    return 'lucky_fast';
  }
  if ((!correct && attempts >= 2) || rtMs > Math.max(45000, minPlausibleMs * 35)) {
    return 'uncertain';
  }
  return 'deliberate';
}

/**
 * Updates per-domain adaptive skill using the 85% Rule (Wilson et al., 2019).
 * - Rapid guesses never advance difficulty or reward progress.
 * - Easy warm-up/anchor items (-2 tier below current skill) give only a small consolidation bump
 *   so they build confidence without falsely inflating ratings.
 * - Sustained streaks accelerate upward quickly so gifted/2e kids don't grind below ceiling.
 * - Two consecutive misses soften difficulty gently to prevent frustration shutdown.
 */
export function updateDomainSkill(
  prev: DomainSkillState,
  difficulty: number,
  correct: boolean,
  guessClass: GuessClass,
  hintsUsed: number
): DomainSkillState {
  if (guessClass === 'rapid_guess') {
    return {
      ...prev,
      winStreak: 0,
    };
  }

  const nextRecent = [...prev.recentOutcomes, correct ? 1 : 0].slice(-12);
  const currentTier = ratingToDifficulty(prev.rating);
  let delta = 0;

  if (correct) {
    if (guessClass === 'lucky_fast') {
      delta = 0.8;
    } else if (hintsUsed > 0) {
      delta = 1.5;
    } else if (difficulty <= currentTier - 2) {
      // Easy confidence-anchor / warm-up win: keeps momentum without inflating ceiling
      delta = 1.0;
    } else {
      const challengeBonus = difficulty >= currentTier ? 1.5 : 0;
      const streakBoost = prev.winStreak >= 3 ? 3.5 : prev.winStreak >= 2 ? 1.5 : 0;
      delta = 4 + challengeBonus + streakBoost;
    }
  } else {
    delta = prev.missStreak >= 1 ? -6.5 : -4;
  }

  // Rolling 85% Rule gentle homeostatic pull once >= 6 recent trials exist
  if (nextRecent.length >= 6) {
    const acc = nextRecent.reduce((sum, v) => sum + v, 0) / nextRecent.length;
    if (acc > 0.92 && correct && difficulty >= currentTier - 1) delta += 1.5;
    if (acc < 0.72 && !correct) delta -= 1.5;
  }

  const nextRating = Math.max(5, Math.min(99, Math.round((prev.rating + delta) * 10) / 10));

  return {
    rating: nextRating,
    trials: prev.trials + 1,
    recentOutcomes: nextRecent,
    missStreak: correct ? 0 : prev.missStreak + 1,
    winStreak: correct ? prev.winStreak + 1 : 0,
  };
}

export interface FlowWaveStep {
  gameId: GameId;
  domain: CognitiveDomain;
  difficulty: number;
  waveSlot: 'warmup' | 'stretch' | 'anchor' | 'peak' | 'close';
  label: string;
}

const DOMAIN_GAMES: Record<CognitiveDomain, GameId[]> = {
  fluid_reasoning: ['matrices', 'balance', 'mastermind', 'sudoku'],
  executive_planning: ['tower', 'sliding'],
  cognitive_flexibility: ['cardsort'],
  working_memory: ['corsi'],
  inhibitory_control: ['flanker', 'inhibition'],
  visuospatial: ['blocks', 'sliding'],
  processing_speed: ['trails'],
  social_emotional: ['feelings', 'perspective'],
};

const FOCUS_DOMAINS: Record<DomainFocusMode, CognitiveDomain[]> = {
  balanced: ALL_DOMAINS,
  stretch_strengths: ['fluid_reasoning', 'visuospatial', 'executive_planning'],
  support_working_memory: ['working_memory', 'fluid_reasoning', 'executive_planning'],
  support_flexibility: ['cognitive_flexibility', 'executive_planning', 'fluid_reasoning'],
  support_attention: ['inhibitory_control', 'processing_speed', 'working_memory'],
};

/**
 * Builds a 6-puzzle Flow Wave session:
 * 1. Warmup (easy win, -2 tier)
 * 2. Calibrated Stretch (target tier)
 * 3. Complementary Stretch (target tier, balances GAI/CPI coverage)
 * 4. Confidence Anchor (easy consolidation win, -2 tier to relieve fatigue)
 * 5. Curiosity Peak (+1 tier challenge, zero penalty)
 * 6. Mastery Close (target tier smooth finish)
 *
 * Guarantees 6 distinct games AND that every step's `domain` and `difficulty`
 * accurately match the chosen game's true cognitive domain (protecting 2e splits).
 */
export function buildFlowWave(profile: ChildProfile, seed: number): FlowWaveStep[] {
  const skills = profile.domainSkills;
  const focusDomains = FOCUS_DOMAINS[profile.settings.domainFocus] ?? ALL_DOMAINS;

  const byLeastSampled = [...ALL_DOMAINS].sort((a, b) => skills[a].trials - skills[b].trials);
  const byStrongest = [...ALL_DOMAINS].sort((a, b) => skills[b].rating - skills[a].rating);

  const usedGames = new Set<GameId>();
  const ALL_GAME_IDS: GameId[] = Object.values(DOMAIN_GAMES).flat();
  const uniqueFallbackOrder = Array.from(new Set(ALL_GAME_IDS));

  const pickGameWithDomain = (
    preferredDomain: CognitiveDomain,
    offset: number
  ): { gameId: GameId; domain: CognitiveDomain } => {
    const list = DOMAIN_GAMES[preferredDomain];
    for (let i = 0; i < list.length; i++) {
      const candidate = list[(seed + offset + i) % list.length];
      if (!usedGames.has(candidate)) {
        usedGames.add(candidate);
        return { gameId: candidate, domain: preferredDomain };
      }
    }
    // Fallback to an unused game AND adopt its real primary domain so difficulty & stats stay accurate
    for (let i = 0; i < uniqueFallbackOrder.length; i++) {
      const candidate = uniqueFallbackOrder[(seed + offset + i) % uniqueFallbackOrder.length];
      if (!usedGames.has(candidate)) {
        usedGames.add(candidate);
        return { gameId: candidate, domain: GAME_PRIMARY_DOMAIN[candidate] };
      }
    }
    const fallback = list[(seed + offset) % list.length];
    usedGames.add(fallback);
    return { gameId: fallback, domain: preferredDomain };
  };

  const warmupPref = byStrongest[0];
  const stretch1Pref = focusDomains[seed % focusDomains.length];
  const stretch2Pref =
    byLeastSampled.find((d) => d !== stretch1Pref) ?? byLeastSampled[0];
  const anchorPref = byStrongest[1] ?? warmupPref;
  const peakPref: CognitiveDomain =
    seed % 2 === 0 ? 'fluid_reasoning' : 'visuospatial';
  const closePref =
    byLeastSampled.find((d) => d !== stretch1Pref && d !== stretch2Pref) ??
    'executive_planning';

  const tier = (d: CognitiveDomain) => ratingToDifficulty(skills[d].rating);

  const s0 = pickGameWithDomain(warmupPref, 0);
  const s1 = pickGameWithDomain(stretch1Pref, 1);
  const s2 = pickGameWithDomain(stretch2Pref, 2);
  const s3 = pickGameWithDomain(anchorPref, 3);
  const s4 = pickGameWithDomain(peakPref, 4);
  const s5 = pickGameWithDomain(closePref, 5);

  return [
    {
      gameId: s0.gameId,
      domain: s0.domain,
      difficulty: Math.max(1, tier(s0.domain) - 2),
      waveSlot: 'warmup',
      label: 'Warm-up',
    },
    {
      gameId: s1.gameId,
      domain: s1.domain,
      difficulty: tier(s1.domain),
      waveSlot: 'stretch',
      label: 'Explore',
    },
    {
      gameId: s2.gameId,
      domain: s2.domain,
      difficulty: tier(s2.domain),
      waveSlot: 'stretch',
      label: 'Focus',
    },
    {
      gameId: s3.gameId,
      domain: s3.domain,
      difficulty: Math.max(1, tier(s3.domain) - 2),
      waveSlot: 'anchor',
      label: 'Steady win',
    },
    {
      gameId: s4.gameId,
      domain: s4.domain,
      difficulty: Math.min(10, tier(s4.domain) + 1),
      waveSlot: 'peak',
      label: 'Stretch',
    },
    {
      gameId: s5.gameId,
      domain: s5.domain,
      difficulty: tier(s5.domain),
      waveSlot: 'close',
      label: 'Finish',
    },
  ];
}
