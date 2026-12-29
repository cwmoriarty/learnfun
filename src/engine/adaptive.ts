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
];

export const DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  fluid_reasoning: 'Reasoning',
  executive_planning: 'Planning',
  cognitive_flexibility: 'Switching',
  working_memory: 'Memory',
  inhibitory_control: 'Focus',
  visuospatial: 'Building',
  processing_speed: 'Speed',
};

export const KID_DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  fluid_reasoning: 'Patterns',
  executive_planning: 'Plan ahead',
  cognitive_flexibility: 'New rules',
  working_memory: 'Remember',
  inhibitory_control: 'Stay focused',
  visuospatial: 'Shapes',
  processing_speed: 'Connect',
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
  if ((!correct && attempts >= 2) || rtMs > minPlausibleMs * 11) {
    return 'uncertain';
  }
  return 'deliberate';
}

/**
 * Updates per-domain adaptive skill using the 85% Rule (Wilson et al., 2019).
 * - Rapid guesses never advance difficulty or reward progress.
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
  let delta = 0;

  if (correct) {
    if (guessClass === 'lucky_fast') {
      delta = 0.8;
    } else if (hintsUsed > 0) {
      delta = 1.5;
    } else {
      const challengeBonus = difficulty >= ratingToDifficulty(prev.rating) ? 1.5 : 0;
      const streakBoost = prev.winStreak >= 3 ? 3.5 : prev.winStreak >= 2 ? 1.5 : 0;
      delta = 4 + challengeBonus + streakBoost;
    }
  } else {
    delta = prev.missStreak >= 1 ? -6.5 : -4;
  }

  // Rolling 85% Rule gentle homeostatic pull once >= 6 recent trials exist
  if (nextRecent.length >= 6) {
    const acc = nextRecent.reduce((sum, v) => sum + v, 0) / nextRecent.length;
    if (acc > 0.92 && correct) delta += 1.5;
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
 */
export function buildFlowWave(profile: ChildProfile, seed: number): FlowWaveStep[] {
  const skills = profile.domainSkills;
  const focusDomains = FOCUS_DOMAINS[profile.settings.domainFocus] ?? ALL_DOMAINS;

  // Sort domains by least-sampled first so parent 2e profile gets balanced data
  const byLeastSampled = [...ALL_DOMAINS].sort((a, b) => skills[a].trials - skills[b].trials);
  const byStrongest = [...ALL_DOMAINS].sort((a, b) => skills[b].rating - skills[a].rating);

  const usedGames = new Set<GameId>();
  const ALL_GAME_IDS: GameId[] = Object.values(DOMAIN_GAMES).flat();
  const uniqueFallbackOrder = Array.from(new Set(ALL_GAME_IDS));

  const pickGame = (domain: CognitiveDomain, offset: number): GameId => {
    const list = DOMAIN_GAMES[domain];
    for (let i = 0; i < list.length; i++) {
      const candidate = list[(seed + offset + i) % list.length];
      if (!usedGames.has(candidate)) {
        usedGames.add(candidate);
        return candidate;
      }
    }
    // Never repeat a game inside a 6-puzzle Flow Wave when unused games remain
    for (let i = 0; i < uniqueFallbackOrder.length; i++) {
      const candidate = uniqueFallbackOrder[(seed + offset + i) % uniqueFallbackOrder.length];
      if (!usedGames.has(candidate)) {
        usedGames.add(candidate);
        return candidate;
      }
    }
    const fallback = list[(seed + offset) % list.length];
    usedGames.add(fallback);
    return fallback;
  };

  const warmupDomain = byStrongest[0];
  const stretch1Domain = focusDomains[seed % focusDomains.length];
  const stretch2Domain =
    byLeastSampled.find((d) => d !== stretch1Domain) ?? byLeastSampled[0];
  const anchorDomain = byStrongest[1] ?? warmupDomain;
  const peakDomain: CognitiveDomain =
    seed % 2 === 0 ? 'fluid_reasoning' : 'visuospatial';
  const closeDomain =
    byLeastSampled.find((d) => d !== stretch1Domain && d !== stretch2Domain) ??
    'executive_planning';

  const tier = (d: CognitiveDomain) => ratingToDifficulty(skills[d].rating);

  return [
    {
      gameId: pickGame(warmupDomain, 0),
      domain: warmupDomain,
      difficulty: Math.max(1, tier(warmupDomain) - 2),
      waveSlot: 'warmup',
      label: 'Warm-up',
    },
    {
      gameId: pickGame(stretch1Domain, 1),
      domain: stretch1Domain,
      difficulty: tier(stretch1Domain),
      waveSlot: 'stretch',
      label: 'Explore',
    },
    {
      gameId: pickGame(stretch2Domain, 2),
      domain: stretch2Domain,
      difficulty: tier(stretch2Domain),
      waveSlot: 'stretch',
      label: 'Focus',
    },
    {
      gameId: pickGame(anchorDomain, 3),
      domain: anchorDomain,
      difficulty: Math.max(1, tier(anchorDomain) - 2),
      waveSlot: 'anchor',
      label: 'Steady win',
    },
    {
      gameId: pickGame(peakDomain, 4),
      domain: peakDomain,
      difficulty: Math.min(10, tier(peakDomain) + 1),
      waveSlot: 'peak',
      label: 'Stretch',
    },
    {
      gameId: pickGame(closeDomain, 5),
      domain: closeDomain,
      difficulty: tier(closeDomain),
      waveSlot: 'close',
      label: 'Finish',
    },
  ];
}
