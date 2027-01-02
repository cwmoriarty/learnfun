export type ThemeId = 'montessori' | 'bauhaus' | 'kawaii70s';

export type AvatarJacketId =
  | 'none'
  | 'red'
  | 'blue'
  | 'yellow'
  | 'green'
  | 'purple'
  | 'pink'
  | 'stripe';

export type WorldId =
  | 'meadow'
  | 'island'
  | 'ice_cave'
  | 'observatory'
  | 'coral_reef'
  | 'starlight';

export type CognitiveDomain =
  | 'fluid_reasoning'
  | 'executive_planning'
  | 'cognitive_flexibility'
  | 'working_memory'
  | 'inhibitory_control'
  | 'visuospatial'
  | 'processing_speed'
  | 'social_emotional';

export type GameId =
  | 'matrices'
  | 'balance'
  | 'tower'
  | 'cardsort'
  | 'corsi'
  | 'flanker'
  | 'inhibition'
  | 'blocks'
  | 'sliding'
  | 'mastermind'
  | 'sudoku'
  | 'trails'
  | 'feelings'
  | 'perspective';

export type FreePlayId = 'marbles' | 'atelier' | 'loom' | 'draw' | 'jigsaw';

export type GuessClass = 'deliberate' | 'uncertain' | 'rapid_guess' | 'lucky_fast';

export type ErrorType =
  | 'none'
  | 'perseverative'
  | 'set_loss'
  | 'commission'
  | 'omission'
  | 'incongruent_interference'
  | 'excess_moves'
  | 'rule_violation'
  | 'distractor_perceptual'
  | 'constraint_conflict'
  | 'logical_inconsistency'
  | 'order_error'
  | 'incomplete';

export type DomainFocusMode =
  | 'balanced'
  | 'stretch_strengths'
  | 'support_working_memory'
  | 'support_flexibility'
  | 'support_attention';

export interface DomainSkillState {
  /** Skill rating on a 0..100 continuous scale (maps to difficulty tier 1..10) */
  rating: number;
  /** Number of deliberate (non-rapid-guess) trials completed */
  trials: number;
  /** Rolling window of last 12 outcomes (1 = correct, 0 = incorrect) */
  recentOutcomes: number[];
  /** Consecutive misses for adaptive softening */
  missStreak: number;
  /** Consecutive deliberate wins */
  winStreak: number;
}

export interface ChildSettings {
  theme: ThemeId;
  allowChildThemeSwitch: boolean;
  soundEnabled: boolean;
  voiceNarration: boolean;
  tapToPlaceMode: boolean;
  shufflePasswordGrid: boolean;
  reducedMotion: boolean;
  sunsetMinutes: number; // 0 = off, else 10 | 15 | 20 | 30
  domainFocus: DomainFocusMode;
  parentPinHash?: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatarId: string;
  jacketId?: AvatarJacketId;
  activeWorldId?: WorldId;
  age: number; // 4..10
  /** Picture IDs stored locally in Family Space so parent can inspect/reset if needed */
  pictureSequence: string[];
  passwordHash: string;
  reversePasswordHash: string;
  settings: ChildSettings;
  domainSkills: Record<CognitiveDomain, DomainSkillState>;
  marbleCount: number;
  marblesTowardCapsule: number;
  nextCapsuleThreshold: number; // bounded variable 5..9 deliberate marbles
  wonderShelfIds: string[];
  /** Completed off-screen Co-Play Tabletop Quests stamped in the World Passport */
  completedQuestIds?: string[];
  totalDeliberateSolves: number;
  createdAt: number;
  updatedAt: number;
}

export interface TrialRecord {
  id: string;
  profileId: string;
  sessionId: string;
  sessionMinute: number;
  gameId: GameId;
  domain: CognitiveDomain;
  difficulty: number; // 1..10
  waveSlot?: 'warmup' | 'stretch' | 'anchor' | 'peak' | 'close' | 'free_pick';
  correct: boolean;
  rtMs: number;
  firstMoveMs: number;
  attempts: number;
  hintsUsed: number;
  guessClass: GuessClass;
  errorType: ErrorType;
  /** Optional game-specific psychometric payload */
  meta?: Record<string, number | string | boolean>;
  timestamp: number;
}

export interface FamilySpace {
  id: string;
  label: string;
  plan: 'free' | 'family_monthly';
  defaultTheme: ThemeId;
  profiles: ChildProfile[];
  trials: TrialRecord[];
  /** Tombstones (profileId -> deletion timestamp ms) so cross-device sync honors profile deletions */
  deletedProfileIds?: Record<string, number>;
  /** Local-only sync key stored on paired devices (stripped before persisting payload_json in D1) */
  syncCode?: string;
  /** Grown-up 7-digit Family Passcode (`200-0000`..`999-9999`), stripped before writing payload_json */
  familyPasscode?: string;
  /** Timestamp (ms) when a grown-up claimed & registered this family account */
  claimedAt?: number;
  /** Monotonic server revision from Cloudflare D1 */
  syncRevision?: number;
  /** Timestamp (ms) of last successful cloud sync */
  lastSyncedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface GameTrialResult {
  correct: boolean;
  rtMs: number;
  firstMoveMs: number;
  attempts: number;
  hintsUsed: number;
  errorType: ErrorType;
  /** True when the child tapped rapidly before plausible scan time */
  forcedRapidFlag?: boolean;
  meta?: Record<string, number | string | boolean>;
}

export interface GameComponentProps {
  difficulty: number; // 1..10
  age: number;
  theme: ThemeId;
  tapToPlaceMode: boolean;
  voiceNarration: boolean;
  hintLevel: number; // 0 = none, 1 = gentle nudge, 2 = structural highlight
  puzzleSeed: number;
  onFirstInteract?: () => void;
  onRapidGuessWarning?: () => void;
  onComplete: (result: GameTrialResult) => void;
}
