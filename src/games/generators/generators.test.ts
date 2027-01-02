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
  it('generates valid distinct-choice Raven Matrices across tiers 1–10 with zero invisible rotation clashes', () => {
    for (let d = 1; d <= 10; d++) {
      for (let seed = 100; seed < 110; seed++) {
        const p = generateMatrixPuzzle(d, seed + d);
        expect(p.size).toBe(d <= 4 ? 2 : 3);
        expect(p.cells[p.cells.length - 1]).toBeNull();
        expect(p.answerIndex).toBeGreaterThanOrEqual(0);
        expect(p.answerIndex).toBeLessThan(p.choices.length);
        const uniqueKeys = new Set(p.choices.map(cellKey));
        expect(uniqueKeys.size).toBe(p.choices.length);
        // Simple tiers (1-2, 6-7) keep fill=solid and count=1 on all distractors
        if (d <= 2 || d === 6 || d === 7) {
          expect(p.choices.every((c) => c.fill === 'solid' && c.count === 1)).toBe(true);
        }
      }
    }
  });

  it('generates mathematically accurate and side-balanced Siegler Balance Scale puzzles', () => {
    let leftDips = 0;
    let rightDips = 0;
    for (let d = 1; d <= 10; d++) {
      for (let s = 0; s < 5; s++) {
        const p = generateBalancePuzzle(d, 200 + d * 13 + s);
        const expected =
          p.leftTorque > p.rightTorque
            ? 'left'
            : p.rightTorque > p.leftTorque
              ? 'right'
              : 'balance';
        expect(p.expected).toBe(expected);
        if (d >= 8 && expected === 'left') leftDips++;
        if (d >= 8 && expected === 'right') rightDips++;
      }
    }
    expect(leftDips).toBeGreaterThan(0);
    expect(rightDips).toBeGreaterThan(0);
  });

  it('generates BFS-solvable 3-bead and 4-bead Tower of London puzzles across tiers 1–10', () => {
    for (let d = 1; d <= 10; d++) {
      const p = generateTowerPuzzle(d, 300 + d);
      expect(p.beadCount).toBe(d >= 9 ? 4 : 3);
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

  it('verifies all 20 Klotski / Sliding puzzles in the bank have zero overlap and are BFS-solvable', () => {
    expect(SLIDING_PUZZLE_BANK.length).toBeGreaterThanOrEqual(20);
    for (const [idx, spec] of SLIDING_PUZZLE_BANK.entries()) {
      expect(hasOverlappingBlocks(spec.size, spec.blocks), `board ${idx} overlap`).toBe(false);
      const solved = solveSlidingPuzzle(spec.size, spec.blocks);
      expect(solved, `board ${idx} unsolvable`).not.toBeNull();
      expect(solved!.moves).toBeGreaterThanOrEqual(2);
    }
    for (let d = 1; d <= 10; d++) {
      const p = generateSlidingPuzzle(d, 400 + d);
      const solved = solveSlidingPuzzle(p.size, p.blocks);
      expect(solved).not.toBeNull();
      expect(solved!.moves).toBeGreaterThanOrEqual(2);
    }
  }, 20000);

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

  it('generates valid Block Design and non-overlapping Trail Making puzzles across tiers 1–10', () => {
    for (let d = 1; d <= 10; d++) {
      const bd = generateBlockDesignPuzzle(d, 700 + d);
      expect(bd.target.length).toBe(bd.size * bd.size);

      const tr = generateTrailsPuzzle(d, 800 + d);
      expect(tr.nodes.length).toBeGreaterThanOrEqual(6);
      expect(tr.nodes.every((n, i) => n.index === i)).toBe(true);
      // Verify pairwise touch-target separation on every board
      for (let i = 0; i < tr.nodes.length; i++) {
        for (let j = i + 1; j < tr.nodes.length; j++) {
          const dist = Math.hypot(
            tr.nodes[i].xPct - tr.nodes[j].xPct,
            tr.nodes[i].yPct - tr.nodes[j].yPct
          );
          expect(dist).toBeGreaterThanOrEqual(18);
        }
      }
    }
  });
});
