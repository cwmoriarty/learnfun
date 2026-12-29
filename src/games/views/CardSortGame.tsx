import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32, pickOne } from '../generators/rng';
import { soundEngine } from '../../engine/audio';

type CardColor = 'red' | 'blue' | 'yellow' | 'green';
type CardShape = 'circle' | 'square' | 'triangle' | 'star';
type SortRule = 'color' | 'shape' | 'count';

interface SortCard {
  color: CardColor;
  shape: CardShape;
  count: 1 | 2 | 3 | 4;
}

// Four classic Wisconsin Card Sort reference cards — each unique in color, shape, and count
const REFERENCE_CARDS: SortCard[] = [
  { color: 'red', shape: 'circle', count: 1 },
  { color: 'green', shape: 'triangle', count: 2 },
  { color: 'blue', shape: 'square', count: 3 },
  { color: 'yellow', shape: 'star', count: 4 },
];

const COLOR_VAR: Record<CardColor, string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
};

function CardFace({ card, compact = false }: { card: SortCard; compact?: boolean }) {
  const fill = COLOR_VAR[card.color];
  const coords: [number, number][] =
    card.count === 1
      ? [[40, 48]]
      : card.count === 2
        ? [
            [40, 30],
            [40, 66],
          ]
        : card.count === 3
          ? [
              [40, 24],
              [26, 62],
              [54, 62],
            ]
          : [
              [26, 30],
              [54, 30],
              [26, 66],
              [54, 66],
            ];
  const r = card.count === 1 ? 15 : card.count === 2 ? 12 : 10;

  return (
    <svg width={compact ? 68 : 88} height={compact ? 82 : 106} viewBox="0 0 80 96" aria-hidden="true">
      {coords.map(([cx, cy], idx) => (
        <g key={idx}>
          {card.shape === 'circle' && (
            <circle cx={cx} cy={cy} r={r} fill={fill} stroke="var(--ink)" strokeWidth="1.7" />
          )}
          {card.shape === 'square' && (
            <rect
              x={cx - r}
              y={cy - r}
              width={r * 2}
              height={r * 2}
              rx="2.5"
              fill={fill}
              stroke="var(--ink)"
              strokeWidth="1.7"
            />
          )}
          {card.shape === 'triangle' && (
            <polygon
              points={`${cx},${cy - r * 1.1} ${cx + r * 1.1},${cy + r * 0.9} ${cx - r * 1.1},${cy + r * 0.9}`}
              fill={fill}
              stroke="var(--ink)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          )}
          {card.shape === 'star' && (
            <polygon
              points={`${cx},${cy - r * 1.15} ${cx + r * 0.35},${cy - r * 0.35} ${cx + r * 1.15},${cy - r * 0.25} ${cx + r * 0.55},${cy + r * 0.3} ${cx + r * 0.7},${cy + r * 1.1} ${cx},${cy + r * 0.65} ${cx - r * 0.7},${cy + r * 1.1} ${cx - r * 0.55},${cy + r * 0.3} ${cx - r * 1.15},${cy - r * 0.25} ${cx - r * 0.35},${cy - r * 0.35}`}
              fill={fill}
              stroke="var(--ink)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * Dimensional Change Card Sort (ages 4–6 explicit rule switch) transitioning smoothly
 * into classic Wisconsin Card Sorting Test (ages 7–10+ hidden rule discovery & shift).
 */
export function CardSortGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const hiddenRuleMode = difficulty >= 5;
  const totalCards = difficulty <= 3 ? 6 : 8;

  const deck = useMemo(() => {
    const rng = mulberry32(puzzleSeed * 6299 + difficulty * 19);
    const colors: CardColor[] = ['red', 'green', 'blue', 'yellow'];
    const shapes: CardShape[] = ['circle', 'triangle', 'square', 'star'];
    const counts: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];

    const cards: SortCard[] = [];
    for (let i = 0; i < totalCards; i++) {
      // Avoid unambiguous triple-match cards so rule-switching truly tests cognitive flexibility!
      let c = pickOne(rng, colors);
      let s = pickOne(rng, shapes);
      let n = pickOne(rng, counts);
      let guard = 0;
      while (
        guard < 20 &&
        REFERENCE_CARDS.some(
          (ref) =>
            (ref.color === c && ref.shape === s) ||
            (ref.color === c && ref.count === n) ||
            (ref.shape === s && ref.count === n)
        )
      ) {
        c = pickOne(rng, colors);
        s = pickOne(rng, shapes);
        n = pickOne(rng, counts);
        guard++;
      }
      cards.push({ color: c, shape: s, count: n });
    }
    return cards;
  }, [difficulty, puzzleSeed, totalCards]);

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);

  const [cardIdx, setCardIdx] = useState(0);
  const [rule, setRule] = useState<SortRule>('color');
  const [prevRule, setPrevRule] = useState<SortRule | null>(null);
  const [streakInRule, setStreakInRule] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [perseverativeErrors, setPerseverativeErrors] = useState(0);
  const [setLossErrors, setSetLossErrors] = useState(0);
  const [wrongPilesThisCard, setWrongPilesThisCard] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<'none' | 'match' | 'shift'>('none');
  const [done, setDone] = useState(false);

  useEffect(() => {
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setCardIdx(0);
    setRule(puzzleSeed % 2 === 0 ? 'color' : 'shape');
    setPrevRule(null);
    setStreakInRule(0);
    setCorrectCount(0);
    setPerseverativeErrors(0);
    setSetLossErrors(0);
    setWrongPilesThisCard(new Set());
    setFeedback('none');
    setDone(false);
  }, [puzzleSeed, difficulty]);

  const activeCard = deck[Math.min(cardIdx, deck.length - 1)];

  const matchesRule = (card: SortCard, ref: SortCard, r: SortRule) =>
    r === 'color' ? card.color === ref.color : r === 'shape' ? card.shape === ref.shape : card.count === ref.count;

  const handleSort = (refIdx: number) => {
    if (done || wrongPilesThisCard.has(refIdx)) return;
    const now = performance.now();
    if (firstMoveRef.current === null) {
      firstMoveRef.current = now - startRef.current;
      onFirstInteract?.();
    }

    const ref = REFERENCE_CARDS[refIdx];
    const isCorrect = matchesRule(activeCard, ref, rule);
    const firstTryOnCard = wrongPilesThisCard.size === 0;

    if (!isCorrect) {
      soundEngine.playNeutralTryAgain();
      setFeedback('shift');
      if (firstTryOnCard) {
        if (prevRule && matchesRule(activeCard, ref, prevRule)) {
          setPerseverativeErrors((p) => p + 1);
        } else if (streakInRule >= 2) {
          setSetLossErrors((s) => s + 1);
        }
        setStreakInRule(0);
      }
      setWrongPilesThisCard((prev) => {
        const next = new Set(prev);
        next.add(refIdx);
        return next;
      });
      return;
    }

    soundEngine.playStep(cardIdx);
    const nextCorrect = correctCount + (firstTryOnCard ? 1 : 0);
    let nextRule = rule;
    let nextPrevRule = prevRule;
    let nextStreak = firstTryOnCard ? streakInRule + 1 : 1;

    setFeedback('match');

    // Shift rule midway (explicit in DCCS, silent in WCST)
    const shiftAt = difficulty <= 3 ? 3 : 4;
    if (nextStreak >= shiftAt && cardIdx < totalCards - 2) {
      const order: SortRule[] = difficulty >= 7 ? ['color', 'shape', 'count'] : ['color', 'shape'];
      nextPrevRule = rule;
      nextRule = order[(order.indexOf(rule) + 1) % order.length];
      nextStreak = 0;
    }

    setCorrectCount(nextCorrect);
    setRule(nextRule);
    setPrevRule(nextPrevRule);
    setStreakInRule(nextStreak);
    setWrongPilesThisCard(new Set());

    if (cardIdx + 1 >= totalCards) {
      setDone(true);
      const acc = nextCorrect / totalCards;
      setTimeout(() => {
        onComplete({
          correct: acc >= 0.62,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: totalCards,
          hintsUsed: hintLevel,
          errorType:
            perseverativeErrors >= 2
              ? 'perseverative'
              : setLossErrors >= 2
                ? 'set_loss'
                : acc >= 0.62
                  ? 'none'
                  : 'incomplete',
          meta: {
            hiddenRuleMode,
            correctCount: nextCorrect,
            totalCards,
            perseverativeErrors,
            setLossErrors,
          },
        });
      }, 360);
    } else {
      setCardIdx((i) => i + 1);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap', justifyContent: 'center' }}>
        <span className="tabular" style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          Card {Math.min(cardIdx + 1, totalCards)} of {totalCards}
        </span>
        {(!hiddenRuleMode || hintLevel >= 1) && (
          <span className="feedback-banner neutral" style={{ minBlockSize: 32, paddingBlock: 4 }}>
            Match by: <strong style={{ fontWeight: 600 }}>{rule}</strong>
          </span>
        )}
        {hiddenRuleMode && hintLevel === 0 && (
          <span className="feedback-banner neutral" style={{ minBlockSize: 32, paddingBlock: 4 }}>
            {difficulty >= 7
              ? 'Find the rule: color, shape, or count'
              : 'Find the rule: color or shape'}
          </span>
        )}
      </div>

      {/* Reference Piles */}
      <div className="choice-row" role="group" aria-label="Sorting piles">
        {REFERENCE_CARDS.map((ref, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSort(idx)}
            disabled={done || wrongPilesThisCard.has(idx)}
            aria-label={`Pile ${idx + 1}: ${ref.count} ${ref.color} ${ref.shape}`}
            style={{
              padding: 'var(--space-2)',
              height: 'auto',
              minWidth: 88,
              borderRadius: 'var(--radius-tile)',
              background: 'var(--surface-raised)',
              opacity: wrongPilesThisCard.has(idx) ? 0.35 : 1,
            }}
          >
            <CardFace card={ref} compact />
          </button>
        ))}
      </div>

      {/* Active Card to Sort */}
      <div
        className="card-raised"
        style={{
          padding: 'var(--space-3) var(--space-5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-2)',
          borderColor:
            feedback === 'match'
              ? 'var(--good)'
              : feedback === 'shift'
                ? 'var(--warn)'
                : 'var(--border-strong)',
        }}
      >
        <CardFace card={activeCard} />
        <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }} role="status">
          {feedback === 'match'
            ? 'Matched'
            : feedback === 'shift'
              ? 'Try another rule'
              : 'Tap the pile that matches'}
        </span>
      </div>
    </div>
  );
}
