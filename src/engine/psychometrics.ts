import type {
  ChildProfile,
  ChildSettings,
  CognitiveDomain,
  TrialRecord,
} from '../types/models';
import { ALL_DOMAINS, DOMAIN_LABELS, ageExpectedRating } from './adaptive';

export interface DomainSummary {
  domain: CognitiveDomain;
  label: string;
  rating: number;
  expectedForAge: number;
  deltaFromAge: number;
  trials: number;
  accuracyPct: number;
  medianRtMs: number;
  medianFirstMoveMs: number;
  rapidGuessPct: number;
}

export type FlagKind = 'strength' | 'watch' | 'alert';

export interface ScreeningFlag {
  id: string;
  kind: FlagKind;
  confidence: 'early' | 'established';
  title: string;
  observation: string;
  meaning: string;
  suggestedActionLabel?: string;
  suggestedPatch?: Partial<ChildSettings>;
}

export interface FatigueBucket {
  label: string;
  trials: number;
  accuracyPct: number;
  rapidGuessPct: number;
}

export interface NextStepRecommendation {
  category: 'in_app' | 'offline_play' | 'specialist';
  title: string;
  detail: string;
  actionLabel?: string;
  patch?: Partial<ChildSettings>;
}

export interface ParentAnalyticsReport {
  totalTrials: number;
  deliberateCount: number;
  uncertainCount: number;
  rapidGuessCount: number;
  luckyFastCount: number;
  guessingRatePct: number;
  deliberateAccuracyPct: number;
  gaiScore: number; // Reasoning & Spatial proxy (WISC-V GAI analogue)
  cpiScore: number; // Working Memory, Speed & Executive Control proxy (CPI analogue)
  gaiCpiGap: number; // GAI - CPI; >= +14 with strong reasoning hints at 2e asynchronous profile
  expectedForAge: number;
  domains: DomainSummary[];
  fatigueBuckets: FatigueBucket[];
  recommendedSunsetMinutes: number;
  flags: ScreeningFlag[];
  recommendations: NextStepRecommendation[];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : Math.round(sorted[mid]);
}

function coeffOfVariation(values: number[]): number {
  if (values.length < 4) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean <= 0) return 0;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

export function analyzeChildProfile(
  profile: ChildProfile,
  allTrials: TrialRecord[]
): ParentAnalyticsReport {
  const trials = allTrials.filter((t) => t.profileId === profile.id);
  const expected = ageExpectedRating(profile.age);

  const deliberate = trials.filter((t) => t.guessClass === 'deliberate');
  const uncertain = trials.filter((t) => t.guessClass === 'uncertain');
  const rapid = trials.filter((t) => t.guessClass === 'rapid_guess');
  const lucky = trials.filter((t) => t.guessClass === 'lucky_fast');

  const totalTrials = trials.length;
  const guessingRatePct =
    totalTrials > 0 ? Math.round(((rapid.length + lucky.length) / totalTrials) * 100) : 0;
  const deliberateAccuracyPct =
    deliberate.length > 0
      ? Math.round((deliberate.filter((t) => t.correct).length / deliberate.length) * 100)
      : 0;

  const domains: DomainSummary[] = ALL_DOMAINS.map((domain) => {
    const dt = trials.filter((t) => t.domain === domain);
    const skill = profile.domainSkills[domain];
    const dtRapid = dt.filter((t) => t.guessClass === 'rapid_guess' || t.guessClass === 'lucky_fast');
    return {
      domain,
      label: DOMAIN_LABELS[domain],
      rating: Math.round(skill.rating),
      expectedForAge: expected,
      deltaFromAge: Math.round(skill.rating - expected),
      trials: dt.length,
      accuracyPct:
        dt.length > 0 ? Math.round((dt.filter((t) => t.correct).length / dt.length) * 100) : 0,
      medianRtMs: median(dt.map((t) => t.rtMs)),
      medianFirstMoveMs: median(dt.map((t) => t.firstMoveMs)),
      rapidGuessPct: dt.length > 0 ? Math.round((dtRapid.length / dt.length) * 100) : 0,
    };
  });

  const getRating = (d: CognitiveDomain) => Math.round(profile.domainSkills[d].rating);
  const gaiScore = Math.round(
    (getRating('fluid_reasoning') * 0.45 +
      getRating('visuospatial') * 0.35 +
      getRating('executive_planning') * 0.2)
  );
  const cpiScore = Math.round(
    (getRating('working_memory') * 0.35 +
      getRating('inhibitory_control') * 0.25 +
      getRating('cognitive_flexibility') * 0.2 +
      getRating('processing_speed') * 0.2)
  );
  const gaiCpiGap = gaiScore - cpiScore;

  // Session fatigue curve by minute buckets
  const bucketDefs = [
    { label: '0–4 min', min: 0, max: 5 },
    { label: '5–9 min', min: 5, max: 10 },
    { label: '10–14 min', min: 10, max: 15 },
    { label: '15+ min', min: 15, max: 999 },
  ];
  const fatigueBuckets: FatigueBucket[] = bucketDefs.map((b) => {
    const bt = trials.filter((t) => t.sessionMinute >= b.min && t.sessionMinute < b.max);
    const btGuess = bt.filter((t) => t.guessClass === 'rapid_guess' || t.guessClass === 'lucky_fast');
    return {
      label: b.label,
      trials: bt.length,
      accuracyPct:
        bt.length > 0 ? Math.round((bt.filter((t) => t.correct).length / bt.length) * 100) : 0,
      rapidGuessPct: bt.length > 0 ? Math.round((btGuess.length / bt.length) * 100) : 0,
    };
  });

  // Recommended Digital Sunset length based on fatigue curve
  let recommendedSunsetMinutes = profile.age <= 5 ? 12 : profile.age <= 7 ? 15 : 20;
  const earlyAcc = fatigueBuckets[0].trials >= 4 ? fatigueBuckets[0].accuracyPct : 85;
  if (fatigueBuckets[2].trials >= 4 && fatigueBuckets[2].accuracyPct < earlyAcc - 18) {
    recommendedSunsetMinutes = 10;
  } else if (fatigueBuckets[3].trials >= 4 && fatigueBuckets[3].accuracyPct < earlyAcc - 15) {
    recommendedSunsetMinutes = 15;
  }

  // Observational Flags (Gifts & Support Areas — never medical diagnoses)
  const flags: ScreeningFlag[] = [];
  const confidenceOf = (n: number): 'early' | 'established' => (n >= 12 ? 'established' : 'early');

  // 1. Standout Fluid Reasoning / Spatial Strengths
  const fluidSummary = domains.find((d) => d.domain === 'fluid_reasoning')!;
  const spatialSummary = domains.find((d) => d.domain === 'visuospatial')!;
  if (fluidSummary.trials >= 4 && fluidSummary.deltaFromAge >= 12) {
    flags.push({
      id: 'gift_fluid',
      kind: 'strength',
      confidence: confidenceOf(fluidSummary.trials),
      title: 'Strong abstract & pattern reasoning',
      observation: `Fluid reasoning is running +${fluidSummary.deltaFromAge} points above the age-${profile.age} baseline (${fluidSummary.accuracyPct}% across ${fluidSummary.trials} trials).`,
      meaning:
        'Indicates rapid grasp of nonverbal rules, matrices, and proportional relationships. Keep the adaptive ceiling open rather than restricting by age.',
      suggestedActionLabel: 'Stretch strengths in Flow sets',
      suggestedPatch: { domainFocus: 'stretch_strengths' },
    });
  }
  if (spatialSummary.trials >= 4 && spatialSummary.deltaFromAge >= 12) {
    flags.push({
      id: 'gift_spatial',
      kind: 'strength',
      confidence: confidenceOf(spatialSummary.trials),
      title: 'Standout visuospatial construction',
      observation: `Visuospatial mastery is +${spatialSummary.deltaFromAge} points above age-${profile.age} expectation across ${spatialSummary.trials} puzzles.`,
      meaning:
        'Strong mental rotation and block reconstruction often co-occurs with high visual-spatial giftedness (including in twice-exceptional learners).',
    });
  }

  // 2. Classic 2e Asynchronous Split (GAI > CPI)
  const gaiTrials =
    fluidSummary.trials +
    spatialSummary.trials +
    (domains.find((d) => d.domain === 'executive_planning')?.trials ?? 0);
  const cpiTrials =
    (domains.find((d) => d.domain === 'working_memory')?.trials ?? 0) +
    (domains.find((d) => d.domain === 'inhibitory_control')?.trials ?? 0) +
    (domains.find((d) => d.domain === 'cognitive_flexibility')?.trials ?? 0) +
    (domains.find((d) => d.domain === 'processing_speed')?.trials ?? 0);

  if (gaiTrials >= 4 && cpiTrials >= 4 && gaiCpiGap >= 14) {
    flags.push({
      id: 'split_2e',
      kind: 'watch',
      confidence: confidenceOf(Math.min(gaiTrials, cpiTrials)),
      title: 'Asynchronous reasoning vs. proficiency gap (2e pattern)',
      observation: `Untimed Reasoning & Spatial (${gaiScore}) is ${gaiCpiGap} points higher than Working Memory, Flexibility & Speed (${cpiScore}).`,
      meaning:
        'In pediatric evaluations (like WISC-V GAI vs. CPI splits), high reasoning paired with lower working memory or processing speed is a common twice-exceptional pattern. Avoid timed drills and keep complex thinking unlocked.',
      suggestedActionLabel: 'Support working memory gently',
      suggestedPatch: { domainFocus: 'support_working_memory' },
    });
  }

  // 3. Elevated Rapid Guessing
  if (totalTrials >= 6 && guessingRatePct >= 22) {
    flags.push({
      id: 'guessing_elevated',
      kind: 'alert',
      confidence: confidenceOf(totalTrials),
      title: 'Frequent rapid guessing detected',
      observation: `${guessingRatePct}% of responses (${rapid.length + lucky.length} of ${totalTrials}) were faster than plausible scanning time.`,
      meaning:
        'Rapid tapping can happen from rushing or skipping hard puzzles. learnfun pauses briefly and skips marble rewards on rapid guesses.',
      suggestedActionLabel: `Shorten wind-down to ${Math.min(12, recommendedSunsetMinutes)} min`,
      suggestedPatch: { sunsetMinutes: Math.min(12, recommendedSunsetMinutes) },
    });
  }

  // 4. Impulsive Planning / Commission Errors
  const towerTrials = trials.filter((t) => t.gameId === 'tower');
  const inhibitionTrials = trials.filter((t) => t.gameId === 'inhibition' || t.gameId === 'flanker');
  const commissions = inhibitionTrials.filter((t) => t.errorType === 'commission').length;
  const avgTowerPlanMs = median(towerTrials.map((t) => t.firstMoveMs));
  if (
    (towerTrials.length >= 3 && avgTowerPlanMs > 0 && avgTowerPlanMs < 1300) ||
    (inhibitionTrials.length >= 4 && commissions / inhibitionTrials.length >= 0.3)
  ) {
    flags.push({
      id: 'impulsivity_signal',
      kind: 'watch',
      confidence: confidenceOf(towerTrials.length + inhibitionTrials.length),
      title: 'Fast first moves & impulse-control slips',
      observation:
        towerTrials.length >= 3
          ? `Median first-move planning time on Tower of London is ${(avgTowerPlanMs / 1000).toFixed(1)}s with ${commissions} impulse commission error(s).`
          : `${commissions} impulse-control commission error(s) observed across ${inhibitionTrials.length} attention trials.`,
      meaning:
        'Jumping into multi-step puzzles before scanning can reflect emerging executive planning or ADHD-related impulsivity rather than a reasoning deficit. Practice a quiet "look first, touch second" habit.',
      suggestedActionLabel: 'Prioritize attention & impulse games',
      suggestedPatch: { domainFocus: 'support_attention' },
    });
  }

  // 5. Cognitive Rigidity / Perseveration (DCCS / WCST)
  const cardSortTrials = trials.filter((t) => t.gameId === 'cardsort');
  const perseverations = cardSortTrials.filter((t) => t.errorType === 'perseverative').length;
  if (cardSortTrials.length >= 4 && perseverations >= 2) {
    flags.push({
      id: 'perseveration_signal',
      kind: 'watch',
      confidence: confidenceOf(cardSortTrials.length),
      title: 'Rule-switching friction (perseveration)',
      observation: `${perseverations} perseverative rule-sticking error(s) across ${cardSortTrials.length} Card Sort rounds.`,
      meaning:
        'Staying with a previously working rule after the pattern changes points to cognitive flexibility load. Gentle set-shifting practice helps children notice rule changes without frustration.',
      suggestedActionLabel: 'Prioritize flexibility games',
      suggestedPatch: { domainFocus: 'support_flexibility' },
    });
  }

  // 6. Working Memory Lag
  const wmSummary = domains.find((d) => d.domain === 'working_memory')!;
  if (wmSummary.trials >= 4 && wmSummary.deltaFromAge <= -10) {
    flags.push({
      id: 'wm_support',
      kind: 'watch',
      confidence: confidenceOf(wmSummary.trials),
      title: 'Working memory load below age baseline',
      observation: `Corsi visuospatial span sits ${Math.abs(wmSummary.deltaFromAge)} points below the age-${profile.age} reference (${wmSummary.accuracyPct}% accuracy).`,
      meaning:
        'Working memory holds steps in mind during multi-step math or directions. Breaking tasks into short visual steps and playing low-pressure span games supports real-world carryover.',
      suggestedActionLabel: 'Enable calm voice cues',
      suggestedPatch: { voiceNarration: true },
    });
  }

  // 7. High Response-Time Variability (Inattention Drift)
  const rtCV = coeffOfVariation(deliberate.map((t) => t.rtMs));
  const omissions = inhibitionTrials.filter((t) => t.errorType === 'omission').length;
  if (deliberate.length >= 10 && (rtCV > 0.72 || omissions >= 3)) {
    flags.push({
      id: 'rt_variability',
      kind: 'watch',
      confidence: confidenceOf(deliberate.length),
      title: 'Variable focus pace across trials',
      observation: `Response-time variability (CV ${rtCV.toFixed(2)}) with ${omissions} missed-target omission(s).`,
      meaning:
        'Large swings between fast and slow trials often reflect momentary attention drift or mental fatigue. Shorter sets with free-play breaks between rounds help sustain steady flow.',
      suggestedActionLabel: 'Set 15 min Digital Sunset',
      suggestedPatch: { sunsetMinutes: 15 },
    });
  }

  // 8. Visual-Motor / Scanning Lag vs Reasoning
  const speedSummary = domains.find((d) => d.domain === 'processing_speed')!;
  if (
    speedSummary.trials >= 3 &&
    fluidSummary.trials >= 3 &&
    fluidSummary.rating - speedSummary.rating >= 15
  ) {
    flags.push({
      id: 'motor_scanning',
      kind: 'watch',
      confidence: confidenceOf(speedSummary.trials),
      title: 'Visual scanning slower than reasoning',
      observation: `Trail-making scanning (${speedSummary.rating}) lags abstract reasoning (${fluidSummary.rating}) by ${fluidSummary.rating - speedSummary.rating} points.`,
      meaning:
        'Common in bright children with processing-speed differences, dyspraxia, or visual tracking fatigue. Tap-to-Place mode removes drag precision friction.',
      suggestedActionLabel: 'Enable Tap-to-Place mode',
      suggestedPatch: { tapToPlaceMode: true },
    });
  }

  // Tailored Next Steps Recommendations
  const recommendations: NextStepRecommendation[] = [];

  if (totalTrials < 12) {
    recommendations.push({
      category: 'in_app',
      title: 'Build a balanced baseline across 3–4 short play sets',
      detail:
        'Have your child complete a few 6-puzzle Flow Sets over several days. Reliable 2e discrepancy and guessing flags emerge cleanly after ~12–20 deliberate trials.',
    });
  }

  if (flags.some((f) => f.id === 'gift_fluid' || f.id === 'gift_spatial')) {
    recommendations.push({
      category: 'offline_play',
      title: 'Feed high-ceiling visual & deductive play offline',
      detail:
        'Classic hands-on matches: SET, Rush Hour, Katamino, Blokus, Mastermind, Qwirkle, and Montessori Constructive Triangles. Focus on asking "How did you figure that out?" rather than praising speed.',
    });
  } else {
    recommendations.push({
      category: 'offline_play',
      title: 'Pair screen puzzles with tactile tabletop classics',
      detail:
        'Reinforce reasoning transfer with physical wooden tangrams, simple 4×4 picture Sudoku, Rush Hour Jr., or building symmetrical block patterns together.',
    });
  }

  if (flags.some((f) => f.id === 'impulsivity_signal' || f.id === 'guessing_elevated')) {
    recommendations.push({
      category: 'offline_play',
      title: 'Practice a calm "Pause, Look, Touch" rhythm',
      detail:
        'Before touching a piece in board games or Tower puzzles, invite your child to trace their first two moves with their eyes only. Celebrate thoughtful pauses even when a hypothesis is wrong.',
    });
  }

  if (flags.some((f) => f.id === 'split_2e' || f.id === 'wm_support' || f.id === 'perseveration_signal')) {
    recommendations.push({
      category: 'specialist',
      title: 'Share objective patterns with a specialist or school team',
      detail:
        'If these asynchronous patterns persist across 3+ weeks and show up at home or school (homework fatigue, skipping steps, big reactions to minor mistakes), export the Specialist Summary below to share with a pediatric neuropsychologist, occupational therapist, or 504/IEP team.',
    });
  } else {
    recommendations.push({
      category: 'specialist',
      title: 'Use the Specialist Summary for check-ins anytime',
      detail:
        'learnfun tracks game patterns—not diagnoses. Print or download a clean summary anytime for teachers or specialists.',
    });
  }

  return {
    totalTrials,
    deliberateCount: deliberate.length,
    uncertainCount: uncertain.length,
    rapidGuessCount: rapid.length,
    luckyFastCount: lucky.length,
    guessingRatePct,
    deliberateAccuracyPct,
    gaiScore,
    cpiScore,
    gaiCpiGap,
    expectedForAge: expected,
    domains,
    fatigueBuckets,
    recommendedSunsetMinutes,
    flags,
    recommendations,
  };
}

export function formatClinicianSummaryText(
  profile: ChildProfile,
  report: ParentAnalyticsReport
): string {
  const lines = [
    `LEARNFUN SUMMARY`,
    `Generated: ${new Date().toLocaleDateString()}`,
    `Child: ${profile.name} | Age: ${profile.age}`,
    `Notice: Game-task patterns for parents, teachers, or specialists. Not a clinical diagnosis.`,
    ``,
    `COMPOSITE OVERVIEW`,
    `- Total trials logged: ${report.totalTrials} (Deliberate: ${report.deliberateCount}, Uncertain: ${report.uncertainCount}, Rapid/Lucky fast: ${report.rapidGuessCount + report.luckyFastCount})`,
    `- Rapid guessing rate: ${report.guessingRatePct}% | Deliberate accuracy: ${report.deliberateAccuracyPct}%`,
    `- Reasoning & Spatial proxy (GAI-aligned): ${report.gaiScore} (Age-${profile.age} baseline: ${report.expectedForAge})`,
    `- Working Memory, Flexibility & Speed proxy (CPI-aligned): ${report.cpiScore}`,
    `- Asynchronous Gap (Reasoning - Proficiency): ${report.gaiCpiGap >= 0 ? '+' : ''}${report.gaiCpiGap}`,
    ``,
    `DOMAIN BREAKDOWN`,
    ...report.domains.map(
      (d) =>
        `- ${d.label}: Rating ${d.rating} (${d.deltaFromAge >= 0 ? '+' : ''}${d.deltaFromAge} vs age baseline) | Trials: ${d.trials} | Acc: ${d.accuracyPct}% | Median RT: ${(d.medianRtMs / 1000).toFixed(1)}s | Rapid guess: ${d.rapidGuessPct}%`
    ),
    ``,
    `OBSERVED PATTERNS & FLAGS`,
    ...(report.flags.length > 0
      ? report.flags.map((f) => `- [${f.kind.toUpperCase()} / ${f.confidence}] ${f.title}: ${f.observation} ${f.meaning}`)
      : ['- No atypical discrepancy or elevated guessing flags yet (or still gathering baseline).']),
    ``,
    `NEXT STEPS`,
    ...report.recommendations.map((r) => `- ${r.title}: ${r.detail}`),
  ];
  return lines.join('\n');
}
