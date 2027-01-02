import type { CognitiveDomain, FreePlayId, GameId } from '../types/models';

export interface GameMetadata {
  id: GameId;
  title: string;
  classicOrigin: string;
  domain: CognitiveDomain;
  shortCue: string;
  /** Baseline minimum plausible perception/scan time in ms (scales slightly with difficulty) */
  baseMinPlausibleMs: number;
  iconKey: string;
}

export const GAMES: GameMetadata[] = [
  {
    id: 'matrices',
    title: 'Pattern Grid',
    classicOrigin: "Raven's Progressive Matrices",
    domain: 'fluid_reasoning',
    shortCue: 'Pick the piece that fits the empty box',
    baseMinPlausibleMs: 1100,
    iconKey: 'matrices',
  },
  {
    id: 'balance',
    title: 'Balance Beam',
    classicOrigin: "Siegler's Balance Scale",
    domain: 'fluid_reasoning',
    shortCue: 'Which side dips down, or does it stay flat',
    baseMinPlausibleMs: 1000,
    iconKey: 'balance',
  },
  {
    id: 'tower',
    title: 'Bead Towers',
    classicOrigin: 'Tower of London',
    domain: 'executive_planning',
    shortCue: 'Move the beads to match the picture',
    baseMinPlausibleMs: 1100,
    iconKey: 'tower',
  },
  {
    id: 'cardsort',
    title: 'Match Cards',
    classicOrigin: 'DCCS & Wisconsin Card Sort',
    domain: 'cognitive_flexibility',
    shortCue: 'Put each card on the pile that matches',
    baseMinPlausibleMs: 750,
    iconKey: 'cardsort',
  },
  {
    id: 'corsi',
    title: 'Memory Blocks',
    classicOrigin: 'Corsi Block-Tapping Task',
    domain: 'working_memory',
    shortCue: 'Watch them light up, then tap them back',
    baseMinPlausibleMs: 900,
    iconKey: 'corsi',
  },
  {
    id: 'flanker',
    title: 'Middle One',
    classicOrigin: 'NIH Toolbox Flanker Task',
    domain: 'inhibitory_control',
    shortCue: 'Tap which way the middle one points',
    baseMinPlausibleMs: 280,
    iconKey: 'flanker',
  },
  {
    id: 'inhibition',
    title: 'Sun & Moon',
    classicOrigin: 'Day-Night Stroop & Go/No-Go',
    domain: 'inhibitory_control',
    shortCue: 'Slow down and follow the rule',
    baseMinPlausibleMs: 280,
    iconKey: 'inhibition',
  },
  {
    id: 'blocks',
    title: 'Tile Mosaic',
    classicOrigin: 'Kohs / WISC Block Design',
    domain: 'visuospatial',
    shortCue: 'Turn the tiles to match the picture',
    baseMinPlausibleMs: 1400,
    iconKey: 'blocks',
  },
  {
    id: 'sliding',
    title: 'Slide Out',
    classicOrigin: 'Klotski / Rush Hour',
    domain: 'executive_planning',
    shortCue: 'Slide the blocks so the red one gets out',
    baseMinPlausibleMs: 1200,
    iconKey: 'sliding',
  },
  {
    id: 'mastermind',
    title: 'Secret Row',
    classicOrigin: 'Mastermind',
    domain: 'fluid_reasoning',
    shortCue: 'Use the dots to find the hidden shapes',
    baseMinPlausibleMs: 1400,
    iconKey: 'mastermind',
  },
  {
    id: 'sudoku',
    title: 'Picture Sudoku',
    classicOrigin: 'Latin Square / Sudoku',
    domain: 'fluid_reasoning',
    shortCue: 'Put one of each picture in every row, column, and box',
    baseMinPlausibleMs: 1500,
    iconKey: 'sudoku',
  },
  {
    id: 'trails',
    title: 'Connect Path',
    classicOrigin: 'Color-Shape Trail Making A & B',
    domain: 'processing_speed',
    shortCue: 'Tap each marker in order',
    baseMinPlausibleMs: 1200,
    iconKey: 'trails',
  },
  {
    id: 'feelings',
    title: 'Body & Storm',
    classicOrigin: 'Mahler Interoception Curriculum & Ross Greene CPS',
    domain: 'social_emotional',
    shortCue: 'Notice body clues and pick a helpful reset tool',
    baseMinPlausibleMs: 1800,
    iconKey: 'feelings',
  },
  {
    id: 'perspective',
    title: 'Two Shoes',
    classicOrigin: 'Wellman Theory of Mind & Milton Double Empathy',
    domain: 'social_emotional',
    shortCue: 'Step into two friends’ shoes to find what helps both',
    baseMinPlausibleMs: 1800,
    iconKey: 'perspective',
  },
];

export const GAME_BY_ID: Record<GameId, GameMetadata> = Object.fromEntries(
  GAMES.map((g) => [g.id, g])
) as Record<GameId, GameMetadata>;

export interface FreePlayMetadata {
  id: FreePlayId;
  title: string;
  subtitle: string;
  iconKey: string;
}

export const FREE_PLAY_TOYS: FreePlayMetadata[] = [
  {
    id: 'marbles',
    title: 'Marble Chimes',
    subtitle: 'Build ramps and drop marbles',
    iconKey: 'marbles',
  },
  {
    id: 'atelier',
    title: 'Shape Table',
    subtitle: 'Play with wood blocks and colors',
    iconKey: 'atelier',
  },
  {
    id: 'loom',
    title: 'Music Loom',
    subtitle: 'Little friends jump over the rope to play songs',
    iconKey: 'loom',
  },
  {
    id: 'draw',
    title: 'Drawing Pad',
    subtitle: 'Crayons, paint, and stamps',
    iconKey: 'draw',
  },
  {
    id: 'jigsaw',
    title: 'Picture Puzzle',
    subtitle: 'Easy 4×4 picture pieces',
    iconKey: 'jigsaw',
  },
];
