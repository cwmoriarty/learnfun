import { describe, expect, it } from 'vitest';
import { cellKey, generateMatrixPuzzle } from './matricesGen';
import { generateBalancePuzzle } from './balanceGen';
import { applyTowerMove, generateTowerPuzzle, serializeTower } from './towerGen';
import {
  SLIDING_PUZZLE_BANK,
  generateSlidingPuzzle,
  hasOverlappingBlocks,
  solveSlidingPuzzle,
} from './slidingGen';
import {
  evaluateMastermindGuess,
  generateMastermindPuzzle,
  isGuessConsistentWithHistory,
} from './mastermindGen';
import { countSudokuSolutions, generateSudokuPuzzle } from './sudokuGen';
import { generateBlockDesignPuzzle } from './blockDesignGen';
import { generateTrailsPuzzle } from './trailsGen';

describe('Verified Classical Puzzle Generators (Tiers 1–10)', () => {
  it('generates valid distinct-choice Raven Matrices across tiers 1–10', () => {
    for (let d = 1; d <= 10; d++) {
      const p = generateMatrixPuzzle(d, 100 + d);
      expect(p.size).toBe(d <= 5 ? 2 : 3);
      expect(p.cells[p.cells.length - 1]).toBeNull();
      expect(p.answerIndex).toBeGreaterThanOrEqual(0);
      expect(p.answerIndex).toBeLessThan(p.choices.length);
      const uniqueKeys = new Set(p.choices.map(cellKey));
      expect(uniqueKeys.size).toBe(p.choices.length);
    }
  });

  it('generates mathematically accurate Siegler Balance Scale puzzles', () => {
    for (let d = 1; d <= 10; d++) {
      const p = generateBalancePuzzle(d, 200 + d);
      const expected =
        p.leftTorque > p.rightTorque
          ? 'left'
          : p.rightTorque > p.leftTorque
            ? 'right'
            : 'balance';
      expect(p.expected).toBe(expected);
    }
  });

  it('generates BFS-solvable Tower of London puzzles across tiers 1–10', () => {
    for (let d = 1; d <= 10; d++) {
      const p = generateTowerPuzzle(d, 300 + d);
      let state = p.start;
      for (const mv of p.optimalPath) {
        const next = applyTowerMove(state, mv);
        expect(next).not.toBeNull();
        state = next!;
      }
      expect(serializeTower(state)).toBe(serializeTower(p.goal));
      expect(p.optimalMoves).toBe(p.optimalPath.length);
      expect(p.optimalMoves).toBeGreaterThanOrEqual(1);
    }
  });

  it('verifies every Klotski / Sliding puzzle in the bank has zero overlap and is BFS-solvable', () => {
    for (const spec of SLIDING_PUZZLE_BANK) {
      expect(hasOverlappingBlocks(spec.size, spec.blocks)).toBe(false);
      const solved = solveSlidingPuzzle(spec.size, spec.blocks);
      expect(solved).not.toBeNull();
      expect(solved!.moves).toBeGreaterThanOrEqual(2);
    }
    for (let d = 1; d <= 10; d++) {
      const p = generateSlidingPuzzle(d, 400 + d);
      const solved = solveSlidingPuzzle(p.size, p.blocks);
      expect(solved).not.toBeNull();
      expect(solved!.moves).toBeGreaterThanOrEqual(2);
    }
  }, 15000);

  it('evaluates Mastermind clues and logical consistency accurately', () => {
    expect(evaluateMastermindGuess(['r', 'b', 'y', 'g'], ['r', 'y', 'b', 'o'])).toEqual({
      exact: 1,
      misplaced: 2,
    });
    const hist = [{ guess: ['r', 'b', 'y'], feedback: { exact: 1, misplaced: 1 } }];
    expect(isGuessConsistentWithHistory(['r', 'y', 'g'], hist)).toBe(true);
    expect(isGuessConsistentWithHistory(['g', 'p', 'o'], hist)).toBe(false);

    for (let d = 1; d <= 10; d++) {
      const p = generateMastermindPuzzle(d, 500 + d);
      expect(p.secret.length).toBe(p.slots);
    }
  });

  it('generates unique-solution 4x4 and 6x6 Picture Sudoku boards', () => {
    for (const d of [1, 3, 5, 6, 8, 10]) {
      const p = generateSudokuPuzzle(d, 600 + d);
      expect(countSudokuSolutions(p.given, p.size, p.boxRows, p.boxCols, 2)).toBe(1);
      expect(p.given.some((v) => v === 0)).toBe(true);
    }
  });

  it('generates valid Block Design and Trail Making puzzles across tiers 1–10', () => {
    for (let d = 1; d <= 10; d++) {
      const bd = generateBlockDesignPuzzle(d, 700 + d);
      expect(bd.target.length).toBe(bd.size * bd.size);

      const tr = generateTrailsPuzzle(d, 800 + d);
      expect(tr.nodes.length).toBeGreaterThanOrEqual(6);
      expect(tr.nodes.every((n, i) => n.index === i)).toBe(true);
    }
  });
});
