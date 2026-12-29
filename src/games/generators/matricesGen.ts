import { mulberry32, pickOne, shuffleSeeded } from './rng';

export type MatrixShape = 'circle' | 'square' | 'triangle' | 'diamond';
export type MatrixColor = 'red' | 'blue' | 'yellow' | 'green';
export type MatrixFill = 'solid' | 'striped' | 'outline';

export interface MatrixCellSpec {
  shape: MatrixShape;
  color: MatrixColor;
  fill: MatrixFill;
  count: 1 | 2 | 3;
  rotation: 0 | 90 | 180 | 270;
}

export interface MatrixPuzzle {
  size: 2 | 3;
  cells: (MatrixCellSpec | null)[]; // last cell is null (the missing piece)
  choices: MatrixCellSpec[];
  answerIndex: number;
  ruleSummary: string;
}

const SHAPES: MatrixShape[] = ['circle', 'square', 'triangle', 'diamond'];
const COLORS: MatrixColor[] = ['red', 'blue', 'yellow', 'green'];
const FILLS: MatrixFill[] = ['solid', 'striped', 'outline'];
const COUNTS: (1 | 2 | 3)[] = [1, 2, 3];
const ROTATIONS: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];

export function cellKey(c: MatrixCellSpec): string {
  // Rotation is only visually observable on asymmetric shapes (triangle)
  const effectiveRot = c.shape === 'triangle' ? c.rotation : 0;
  return `${c.shape}|${c.color}|${c.fill}|${c.count}|${effectiveRot}`;
}

export function generateMatrixPuzzle(difficulty: number, seed: number): MatrixPuzzle {
  const rng = mulberry32(seed * 7919 + difficulty * 31);
  const size: 2 | 3 = difficulty <= 5 ? 2 : 3;
  const shapes = shuffleSeeded(rng, SHAPES);
  const colors = shuffleSeeded(rng, COLORS);
  const fills = shuffleSeeded(rng, FILLS);

  const grid: MatrixCellSpec[] = [];
  let ruleSummary = '';
  let variesFill = false;
  let variesCount = false;
  let variesRotation = false;

  if (size === 2) {
    if (difficulty <= 2) {
      // Single clean rule: each row keeps the same shape, each column keeps the same color
      const rowShapes = [shapes[0], shapes[1]];
      const colColors = [colors[0], colors[1]];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          grid.push({
            shape: rowShapes[r],
            color: colColors[c],
            fill: 'solid',
            count: 1,
            rotation: 0,
          });
        }
      }
      ruleSummary = 'Each row shares one shape; each column shares one color.';
    } else if (difficulty <= 4) {
      // Row = shape & fill, Column = color & count (1 vs 2)
      variesFill = true;
      variesCount = true;
      const rowShapes = [shapes[0], shapes[1]];
      const rowFills: MatrixFill[] = [fills[0], fills[1]];
      const colColors = [colors[0], colors[1]];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          grid.push({
            shape: rowShapes[r],
            color: colColors[c],
            fill: rowFills[r],
            count: (c + 1) as 1 | 2,
            rotation: 0,
          });
        }
      }
      ruleSummary = 'Rows match shape and fill; columns match color and count.';
    } else {
      // Diagonal color match + unmistakable 90° rotation using directional triangles
      variesFill = true;
      variesCount = true;
      variesRotation = true;
      const colColors = [colors[0], colors[1]];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          grid.push({
            shape: 'triangle',
            color: colColors[(r + c) % 2],
            fill: fills[c],
            count: (r + 1) as 1 | 2,
            rotation: (((r + c) * 90) % 360) as 0 | 90 | 180 | 270,
          });
        }
      }
      ruleSummary = 'Count follows rows, fill follows columns, color swaps diagonally, and triangles turn 90°.';
    }
  } else {
    // 3x3 Raven's Progressive Matrices — distribution-of-three (Latin square) + progressive rules
    const s3 = shapes.slice(0, 3);
    const c3 = colors.slice(0, 3);
    const f3 = fills.slice(0, 3);

    if (difficulty <= 7) {
      // Distribution-of-three on shape & color
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          grid.push({
            shape: s3[(r + c) % 3],
            color: c3[(r + 2 * c) % 3],
            fill: 'solid',
            count: 1,
            rotation: 0,
          });
        }
      }
      ruleSummary = 'Every row and column has each shape once and each color once.';
    } else if (difficulty <= 8) {
      // Distribution-of-three on shape & color + row fill + column count progression
      variesFill = true;
      variesCount = true;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          grid.push({
            shape: s3[(r + c) % 3],
            color: c3[(r + 2 * c) % 3],
            fill: f3[r],
            count: COUNTS[c],
            rotation: 0,
          });
        }
      }
      ruleSummary = 'Shapes and colors appear once per row; fill matches the row; count grows 1, 2, 3 across.';
    } else {
      // Full Raven's 4-attribute Latin square: shape, color, fill, AND count all appear once per row & column
      // Zero invisible rotations on symmetric shapes!
      variesFill = true;
      variesCount = true;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          grid.push({
            shape: s3[(r + c) % 3],
            color: c3[(r + 2 * c) % 3],
            fill: f3[(2 * r + c) % 3],
            count: COUNTS[(r + 2 * c + 1) % 3],
            rotation: 0,
          });
        }
      }
      ruleSummary = 'Shape, color, fill, and count each appear exactly once in every row and column.';
    }
  }

  const answer = grid[grid.length - 1];
  const choiceCount = size === 2 ? 4 : 6;
  const seen = new Set<string>([cellKey(answer)]);
  const distractors: MatrixCellSpec[] = [];

  // Build principled on-rule distractors (never introduce unused fill/count attributes on simple tiers!)
  const mutateCandidates: MatrixCellSpec[] = [
    { ...answer, color: colors.find((c) => c !== answer.color) ?? 'blue' },
    { ...answer, shape: shapes.find((s) => s !== answer.shape) ?? 'circle' },
    grid[grid.length - 2],
    grid[0],
  ];

  if (variesRotation) {
    mutateCandidates.unshift(
      { ...answer, rotation: ((answer.rotation + 90) % 360) as 0 | 90 | 180 | 270 },
      { ...answer, rotation: ((answer.rotation + 180) % 360) as 0 | 90 | 180 | 270 }
    );
  }
  if (variesFill) {
    mutateCandidates.push({ ...answer, fill: fills.find((f) => f !== answer.fill) ?? 'outline' });
  }
  if (variesCount) {
    mutateCandidates.push({ ...answer, count: answer.count === 1 ? 2 : 1 });
  }
  mutateCandidates.push({
    ...answer,
    shape: shapes.find((s) => s !== answer.shape) ?? shapes[0],
    color: colors.find((c) => c !== answer.color) ?? colors[0],
  });

  for (const cand of mutateCandidates) {
    if (distractors.length >= choiceCount - 1) break;
    const key = cellKey(cand);
    if (!seen.has(key)) {
      seen.add(key);
      distractors.push(cand);
    }
  }

  const activeShapes = size === 2 && !variesRotation ? shapes.slice(0, 2) : variesRotation ? ['triangle' as MatrixShape] : shapes.slice(0, 3);
  const activeColors = size === 2 ? colors.slice(0, 2) : colors.slice(0, 3);
  const activeFills: MatrixFill[] = variesFill ? (size === 2 ? fills.slice(0, 2) : fills) : ['solid'];
  const activeCounts: (1 | 2 | 3)[] = variesCount ? (size === 2 ? [1, 2] : [1, 2, 3]) : [1];

  let guard = 0;
  while (distractors.length < choiceCount - 1 && guard < 100) {
    guard++;
    const cand: MatrixCellSpec = {
      shape: pickOne(rng, guard > 50 ? SHAPES : activeShapes),
      color: pickOne(rng, guard > 50 ? COLORS : activeColors),
      fill: pickOne(rng, activeFills),
      count: pickOne(rng, activeCounts),
      rotation: variesRotation ? pickOne(rng, ROTATIONS) : 0,
    };
    const key = cellKey(cand);
    if (!seen.has(key)) {
      seen.add(key);
      distractors.push(cand);
    }
  }

  const choices = shuffleSeeded(rng, [answer, ...distractors]);
  const answerIndex = choices.findIndex((c) => cellKey(c) === cellKey(answer));
  const cells: (MatrixCellSpec | null)[] = [...grid.slice(0, -1), null];

  return {
    size,
    cells,
    choices,
    answerIndex,
    ruleSummary,
  };
}
