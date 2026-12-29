import { mulberry32, pickOne, shuffleSeeded } from './rng';

export interface CodeSymbol {
  id: string;
  label: string;
  color: 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';
  shape: 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hex';
}

export const CODE_SYMBOLS: CodeSymbol[] = [
  { id: 'r', label: 'Red circle', color: 'red', shape: 'circle' },
  { id: 'b', label: 'Blue square', color: 'blue', shape: 'square' },
  { id: 'y', label: 'Yellow triangle', color: 'yellow', shape: 'triangle' },
  { id: 'g', label: 'Green diamond', color: 'green', shape: 'diamond' },
  { id: 'p', label: 'Purple star', color: 'purple', shape: 'star' },
  { id: 'o', label: 'Orange hexagon', color: 'orange', shape: 'hex' },
];

export interface MastermindFeedback {
  exact: number; // right symbol, right slot
  misplaced: number; // right symbol, wrong slot
}

export interface MastermindPuzzle {
  slots: number;
  symbols: CodeSymbol[];
  secret: string[];
  allowRepeats: boolean;
  maxRows: number;
}

export function evaluateMastermindGuess(secret: string[], guess: string[]): MastermindFeedback {
  let exact = 0;
  const secRem: string[] = [];
  const guessRem: string[] = [];

  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) {
      exact++;
    } else {
      secRem.push(secret[i]);
      guessRem.push(guess[i]);
    }
  }

  let misplaced = 0;
  for (const g of guessRem) {
    const idx = secRem.indexOf(g);
    if (idx !== -1) {
      misplaced++;
      secRem.splice(idx, 1);
    }
  }
  return { exact, misplaced };
}

/**
 * Checks whether a new guess is logically consistent with every prior clue row.
 * High logical consistency separates genuine deductive reasoning from blind trial-and-error.
 */
export function isGuessConsistentWithHistory(
  guess: string[],
  history: { guess: string[]; feedback: MastermindFeedback }[]
): boolean {
  for (const row of history) {
    const simulated = evaluateMastermindGuess(guess, row.guess);
    if (simulated.exact !== row.feedback.exact || simulated.misplaced !== row.feedback.misplaced) {
      return false;
    }
  }
  return true;
}

export function generateMastermindPuzzle(difficulty: number, seed: number): MastermindPuzzle {
  const rng = mulberry32(seed * 9203 + difficulty * 29);
  const slots = difficulty <= 3 ? 2 : difficulty <= 6 ? 3 : 4;
  const symbolCount =
    difficulty <= 2 ? 3 : difficulty <= 4 ? 4 : difficulty <= 7 ? 5 : 6;
  const allowRepeats = difficulty >= 8;
  const maxRows = slots === 2 ? 5 : slots === 3 ? 7 : 8;

  const symbols = CODE_SYMBOLS.slice(0, symbolCount);
  let secret: string[];

  if (allowRepeats) {
    secret = Array.from({ length: slots }, () => pickOne(rng, symbols).id);
  } else {
    secret = shuffleSeeded(rng, symbols)
      .slice(0, slots)
      .map((s) => s.id);
  }

  return {
    slots,
    symbols,
    secret,
    allowRepeats,
    maxRows,
  };
}
