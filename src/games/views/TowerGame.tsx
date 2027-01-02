import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import {
  PEG_CAPACITIES,
  applyTowerMove,
  cloneTower,
  generateTowerPuzzle,
  serializeTower,
  solveTowerBFS,
  type BeadColor,
  type TowerState,
} from '../generators/towerGen';
import { soundEngine } from '../../engine/audio';

const BEAD_FILL: Record<BeadColor, string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
};

function BeadGraphic({ color, lifted = false }: { color: BeadColor; lifted?: boolean }) {
  return (
    <svg
      width="54"
      height="54"
      viewBox="0 0 42 42"
      aria-hidden="true"
      style={{
        transform: lifted ? 'translateY(-10px) scale(1.07)' : undefined,
        transition: 'transform 160ms var(--ease-standard)',
      }}
    >
      <circle cx="21" cy="21" r="17" fill={BEAD_FILL[color]} stroke="var(--ink)" strokeWidth="2" />
      {/* Colorblind-safe inner symbol per bead */}
      {color === 'red' && <circle cx="21" cy="21" r="5" fill="#fffdf6" />}
      {color === 'blue' && <rect x="16" y="16" width="10" height="10" rx="1.5" fill="#fffdf6" />}
      {color === 'yellow' && <polygon points="21,14 27,26 15,26" fill="#fffdf6" />}
      {color === 'green' && <polygon points="21,13 28,21 21,29 14,21" fill="#fffdf6" />}
    </svg>
  );
}

function PegRack({
  state,
  interactive,
  selectedPeg,
  hintFrom,
  hintTo,
  onTapPeg,
}: {
  state: TowerState;
  interactive: boolean;
  selectedPeg: number | null;
  hintFrom?: number;
  hintTo?: number;
  onTapPeg?: (pegIdx: 0 | 1 | 2) => void;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(84px, 108px))',
        gap: 'var(--space-3)',
        alignItems: 'end',
        padding: 'var(--space-5) var(--space-4) var(--space-4)',
        background: 'var(--surface-raised)',
        borderRadius: 'var(--radius-card)',
        border: 'var(--border-width) solid var(--border-strong)',
      }}
    >
      {([0, 1, 2] as const).map((pegIdx) => {
        const cap = PEG_CAPACITIES[pegIdx];
        const beads = state[pegIdx];
        const pegHeight = cap * 58 + 20;
        const isSelected = selectedPeg === pegIdx;
        const isValidDest =
          interactive && selectedPeg !== null && selectedPeg !== pegIdx && beads.length < cap;
        const isHint = hintFrom === pegIdx || hintTo === pegIdx;

        const inner = (
          <div
            style={{
              position: 'relative',
              height: 204,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                width: 12,
                height: pegHeight,
                borderRadius: '6px 6px 0 0',
                background: isHint ? 'var(--accent)' : 'var(--surface-tray-edge)',
                border: '1.5px solid var(--ink)',
              }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                display: 'flex',
                flexDirection: 'column-reverse',
                alignItems: 'center',
                gap: 2,
                paddingBottom: 2,
              }}
            >
              {beads.map((b, i) => (
                <BeadGraphic
                  key={`${b}-${i}`}
                  color={b}
                  lifted={isSelected && i === beads.length - 1}
                />
              ))}
            </div>
          </div>
        );

        const beadDesc = beads.length > 0 ? `: ${beads.join(', ')} from bottom to top` : ', empty';

        if (!interactive) {
          return (
            <div
              key={pegIdx}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}
              aria-label={`Goal peg ${pegIdx + 1}, ${beads.length} of ${cap}${beadDesc}`}
            >
              {inner}
              <div style={{ width: '100%', height: 8, borderRadius: 4, background: 'var(--surface-tray-edge)' }} />
            </div>
          );
        }

        return (
          <button
            key={pegIdx}
            type="button"
            onClick={() => onTapPeg?.(pegIdx)}
            aria-label={`Peg ${pegIdx + 1}, holds ${beads.length} of ${cap} beads${beadDesc}${isValidDest ? '. Tap to place lifted bead here.' : ''}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: 'var(--space-2)',
              borderStyle: isValidDest && !isHint ? 'dashed' : 'solid',
              borderWidth: isSelected || isHint || isValidDest ? 2 : 1,
              borderColor:
                isSelected || isHint || isValidDest ? 'var(--accent)' : 'var(--border)',
              background: isSelected
                ? 'var(--accent-tint)'
                : isValidDest
                  ? 'var(--surface-subtle)'
                  : 'var(--surface)',
            }}
          >
            {inner}
            <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {beads.length}/{cap}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function TowerGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateTowerPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const cumulativeMovesRef = useRef(0);
  const doneTimerRef = useRef<number | null>(null);

  const [state, setState] = useState<TowerState>(() => cloneTower(puzzle.start));
  const [selectedPeg, setSelectedPeg] = useState<0 | 1 | 2 | null>(null);
  const [movesMade, setMovesMade] = useState(0);
  const [totalMovesDisplay, setTotalMovesDisplay] = useState(0);
  const [ruleViolations, setRuleViolations] = useState(0);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = null;
    startRef.current = performance.now();
    firstMoveRef.current = null;
    cumulativeMovesRef.current = 0;
    setState(cloneTower(puzzle.start));
    setSelectedPeg(null);
    setMovesMade(0);
    setTotalMovesDisplay(0);
    setRuleViolations(0);
    setSolved(false);
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, [puzzle]);

  const optimalHint = useMemo(() => {
    if (hintLevel < 1 || solved) return null;
    const path = solveTowerBFS(state, puzzle.goal);
    return path[0] ?? null;
  }, [hintLevel, solved, state, puzzle.goal]);

  const handleTapPeg = (pegIdx: 0 | 1 | 2) => {
    if (solved) return;
    const now = performance.now();

    if (selectedPeg === null) {
      if (state[pegIdx].length === 0) {
        soundEngine.playNeutralTryAgain();
        return;
      }
      if (firstMoveRef.current === null) {
        firstMoveRef.current = now - startRef.current;
        onFirstInteract?.();
      }
      soundEngine.playTap();
      setSelectedPeg(pegIdx);
      return;
    }

    if (selectedPeg === pegIdx) {
      soundEngine.playTap();
      setSelectedPeg(null);
      return;
    }

    const next = applyTowerMove(state, { from: selectedPeg, to: pegIdx });
    if (!next) {
      soundEngine.playNeutralTryAgain();
      setRuleViolations((v) => v + 1);
      setSelectedPeg(null);
      return;
    }

    const nextMoves = movesMade + 1;
    cumulativeMovesRef.current += 1;
    soundEngine.playStep(nextMoves);
    setState(next);
    setMovesMade(nextMoves);
    setTotalMovesDisplay(cumulativeMovesRef.current);
    setSelectedPeg(null);

    if (serializeTower(next) === serializeTower(puzzle.goal)) {
      const honestMoves = Math.max(nextMoves, cumulativeMovesRef.current);
      const excessMoves = Math.max(0, honestMoves - puzzle.optimalMoves);
      const passed = excessMoves <= 2;
      if (passed) soundEngine.playSuccess();
      else soundEngine.playNeutralTryAgain();

      setSolved(true);
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: passed,
          rtMs: Math.round(now - startRef.current),
          firstMoveMs: Math.round(firstMoveRef.current ?? now - startRef.current),
          attempts: honestMoves,
          hintsUsed: hintLevel,
          errorType: excessMoves > 2 ? 'excess_moves' : ruleViolations > 0 ? 'rule_violation' : 'none',
          meta: {
            optimalMoves: puzzle.optimalMoves,
            movesMade: honestMoves,
            excessMoves,
            ruleViolations,
            beadCount: puzzle.beadCount,
          },
        });
      }, 450);
    }
  };

  // Keyboard shortcuts 1 / 2 / 3 to lift or place on Peg 1, 2, or 3
  useEffect(() => {
    if (solved) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        handleTapPeg((Number(e.key) - 1) as 0 | 1 | 2);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, selectedPeg, state, movesMade]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: 'var(--space-5)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
            Match this
          </span>
          <PegRack state={puzzle.goal} interactive={false} selectedPeg={null} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
            Your pegs · <span className="tabular">{totalMovesDisplay}</span> moves (best {puzzle.optimalMoves})
          </span>
          <PegRack
            state={state}
            interactive={!solved}
            selectedPeg={selectedPeg}
            hintFrom={optimalHint?.from}
            hintTo={hintLevel >= 2 ? optimalHint?.to : undefined}
            onTapPeg={handleTapPeg}
          />
        </div>
      </div>

      {hintLevel >= 1 && optimalHint && (
        <div className="feedback-banner neutral" role="status">
          {hintLevel === 1
            ? `Try lifting the top bead from peg ${optimalHint.from + 1}.`
            : `Move the top bead from peg ${optimalHint.from + 1} to peg ${optimalHint.to + 1}.`}
        </div>
      )}

      <div>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            soundEngine.playTap();
            setState(cloneTower(puzzle.start));
            setSelectedPeg(null);
            setMovesMade(0);
          }}
          disabled={solved || movesMade === 0}
        >
          Reset beads
        </button>
      </div>
    </div>
  );
}
