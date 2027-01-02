import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import {
  evaluateMastermindGuess,
  generateMastermindPuzzle,
  isGuessConsistentWithHistory,
  type CodeSymbol,
  type MastermindFeedback,
} from '../generators/mastermindGen';
import { soundEngine } from '../../engine/audio';

const SYM_COLOR: Record<CodeSymbol['color'], string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
  purple: 'var(--piece-purple)',
  orange: 'var(--piece-orange)',
};

function CodeToken({ symbol, size = 34 }: { symbol: CodeSymbol; size?: number }) {
  const fill = SYM_COLOR[symbol.color];
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" style={{ display: 'block' }}>
      {symbol.shape === 'circle' && <circle cx="18" cy="18" r="13" fill={fill} stroke="var(--ink)" strokeWidth="1.8" />}
      {symbol.shape === 'square' && <rect x="6" y="6" width="24" height="24" rx="4" fill={fill} stroke="var(--ink)" strokeWidth="1.8" />}
      {symbol.shape === 'triangle' && <polygon points="18,4 32,30 4,30" fill={fill} stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />}
      {symbol.shape === 'diamond' && <polygon points="18,4 32,18 18,32 4,18" fill={fill} stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />}
      {symbol.shape === 'star' && (
        <polygon
          points="18,4 22,13 32,14 24.5,20.5 26.5,31 18,25.5 9.5,31 11.5,20.5 4,14 14,13"
          fill={fill}
          stroke="var(--ink)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {symbol.shape === 'hex' && (
        <polygon points="18,4 30,11 30,25 18,32 6,25 6,11" fill={fill} stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function MastermindGame({
  difficulty,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const puzzle = useMemo(
    () => generateMastermindPuzzle(difficulty, puzzleSeed),
    [difficulty, puzzleSeed]
  );

  const symById = useMemo(
    () => Object.fromEntries(puzzle.symbols.map((s) => [s.id, s])) as Record<string, CodeSymbol>,
    [puzzle.symbols]
  );

  const startRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const [history, setHistory] = useState<{ guess: string[]; feedback: MastermindFeedback }[]>([]);
  const [draft, setDraft] = useState<(string | null)[]>(() => Array(puzzle.slots).fill(null));
  const [inconsistentCount, setInconsistentCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    doneTimerRef.current = null;
    startRef.current = performance.now();
    firstMoveRef.current = null;
    setHistory([]);
    setDraft(Array(puzzle.slots).fill(null));
    setInconsistentCount(0);
    setDone(false);
    return () => {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, [puzzle]);

  const placeSymbol = (symId: string) => {
    if (done) return;
    if (!puzzle.allowRepeats && draft.includes(symId)) {
      soundEngine.playNeutralTryAgain();
      return;
    }
    const emptyIdx = draft.indexOf(null);
    if (emptyIdx === -1) return;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = performance.now() - startRef.current;
      onFirstInteract?.();
    }
    soundEngine.playTap();
    const next = [...draft];
    next[emptyIdx] = symId;
    setDraft(next);
  };

  const clearSlot = (idx: number) => {
    if (done) return;
    soundEngine.playTap();
    const next = [...draft];
    next[idx] = null;
    setDraft(next);
  };

  const draftComplete = draft.every((d) => d !== null);
  const draftConsistent = useMemo(() => {
    if (!draftComplete || history.length === 0) return true;
    return isGuessConsistentWithHistory(draft as string[], history);
  }, [draft, draftComplete, history]);

  const submitRow = () => {
    if (done || !draftComplete) return;
    const guess = draft as string[];
    const consistent = isGuessConsistentWithHistory(guess, history);
    const nextInconsistent = inconsistentCount + (consistent ? 0 : 1);
    if (!consistent) setInconsistentCount(nextInconsistent);

    const feedback = evaluateMastermindGuess(puzzle.secret, guess);
    const nextHistory = [...history, { guess, feedback }];
    setHistory(nextHistory);
    setDraft(Array(puzzle.slots).fill(null));

    const won = feedback.exact === puzzle.slots;
    const outOfRows = nextHistory.length >= puzzle.maxRows;

    if (won || outOfRows) {
      setDone(true);
      if (won) soundEngine.playSuccess();
      else soundEngine.playNeutralTryAgain();

      const elapsed = Math.round(performance.now() - startRef.current);
      const consistencyPct = Math.round(
        ((nextHistory.length - nextInconsistent) / Math.max(1, nextHistory.length)) * 100
      );
      doneTimerRef.current = window.setTimeout(() => {
        onComplete({
          correct: won,
          rtMs: elapsed,
          firstMoveMs: Math.round(firstMoveRef.current ?? elapsed),
          attempts: nextHistory.length,
          hintsUsed: hintLevel,
          errorType: won
            ? nextInconsistent >= 2
              ? 'logical_inconsistency'
              : 'none'
            : 'logical_inconsistency',
          meta: {
            slots: puzzle.slots,
            rowsUsed: nextHistory.length,
            inconsistentGuesses: nextInconsistent,
            consistencyPct,
          },
        });
      }, 650);
    } else {
      soundEngine.playStep(nextHistory.length);
    }
  };

  // Enter submits completed row
  useEffect(() => {
    if (done || !draftComplete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        submitRow();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, draftComplete, draft, history]);

  const usedInDraft = new Set(draft.filter((d): d is string => d !== null));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-3)', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
          Right piece & spot
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span aria-hidden="true" style={{ width: 11, height: 11, borderRadius: '50%', border: '2.5px solid var(--ink)', display: 'inline-block' }} />
          Right piece, other spot
        </span>
        {!puzzle.allowRepeats ? <span>All secret pieces are different</span> : null}
      </div>

      {/* Previous Guesses + Clues */}
      <div
        className="card-raised"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-3)',
          width: '100%',
          maxWidth: 520,
          padding: 'var(--space-5)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            paddingBottom: 'var(--space-2)',
            borderBottom: 'var(--border-width) solid var(--border)',
          }}
        >
          <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>Secret code</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {puzzle.secret.map((id, i) => (
              <div
                key={i}
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 'var(--radius-control)',
                  background: 'var(--surface-tray)',
                  border: '1.5px solid var(--border-strong)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {done || (hintLevel >= 2 && i === 0) ? (
                  <CodeToken symbol={symById[id]} size={36} />
                ) : (
                  <span style={{ color: 'var(--ink-muted)', fontSize: '1.15rem' }}>?</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <div className="mastermind-history-scroll">
            {history.map((row, rIdx) => (
              <div
                key={rIdx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 'var(--space-2)',
                  paddingBlock: 4,
                }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  {row.guess.map((id, i) => (
                    <div
                      key={i}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 'var(--radius-control)',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CodeToken symbol={symById[id]} size={32} />
                    </div>
                  ))}
                </div>
                <div
                  style={{ display: 'flex', gap: 6, alignItems: 'center' }}
                  role="img"
                  aria-label={`${row.feedback.exact} exact, ${row.feedback.misplaced} right piece wrong spot`}
                >
                  {Array.from({ length: row.feedback.exact }).map((_, i) => (
                    <span
                      key={`e-${i}`}
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: 'var(--accent)',
                        display: 'inline-block',
                      }}
                    />
                  ))}
                  {Array.from({ length: row.feedback.misplaced }).map((_, i) => (
                    <span
                      key={`m-${i}`}
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        border: '2.5px solid var(--ink)',
                        display: 'inline-block',
                      }}
                    />
                  ))}
                  {Array.from({
                    length: puzzle.slots - row.feedback.exact - row.feedback.misplaced,
                  }).map((_, i) => (
                    <span
                      key={`n-${i}`}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: 'var(--border)',
                        display: 'inline-block',
                      }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Current Draft Row — wraps cleanly on 375px phones */}
        {!done && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 'var(--space-2)',
              paddingTop: 'var(--space-2)',
              borderTop: 'var(--border-width) dashed var(--border-strong)',
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              {draft.map((id, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => clearSlot(i)}
                  aria-label={id ? `Remove ${symById[id].label} from slot ${i + 1}` : `Empty slot ${i + 1}`}
                  style={{
                    width: 56,
                    height: 56,
                    padding: 0,
                    background: id ? 'var(--surface-raised)' : 'var(--accent-tint)',
                    borderStyle: id ? 'solid' : 'dashed',
                    borderColor: 'var(--accent)',
                  }}
                >
                  {id ? <CodeToken symbol={symById[id]} size={40} /> : null}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-primary"
              disabled={!draftComplete}
              onClick={submitRow}
            >
              Check ({history.length + 1}/{puzzle.maxRows})
            </button>
          </div>
        )}
      </div>

      {/* Logical consistency hint badge when hint active */}
      {!done && hintLevel >= 1 && draftComplete && history.length > 0 && (
        <div className={`feedback-banner ${draftConsistent ? 'good' : 'warn'}`} role="status">
          {draftConsistent ? 'This guess fits all clues above.' : 'Wait — this clashes with an earlier clue.'}
        </div>
      )}

      {/* Symbol Picker */}
      {!done && (
        <div className="choice-row" role="group" aria-label="Choose code symbols">
          {puzzle.symbols.map((sym) => {
            const alreadyUsed = !puzzle.allowRepeats && usedInDraft.has(sym.id);
            return (
              <button
                key={sym.id}
                type="button"
                disabled={alreadyUsed}
                onClick={() => placeSymbol(sym.id)}
                aria-label={`Place ${sym.label}${alreadyUsed ? ' (already in this row)' : ''}`}
                style={{
                  width: 64,
                  height: 64,
                  padding: 0,
                  opacity: alreadyUsed ? 0.42 : 1,
                  borderStyle: alreadyUsed ? 'dashed' : 'solid',
                }}
              >
                <CodeToken symbol={sym} size={46} />
              </button>
            );
          })}
        </div>
      )}

      {hintLevel >= 1 && !done && (
        <div className="feedback-banner neutral" role="status">
          {hintLevel === 1
            ? `One of the secret pieces is ${symById[puzzle.secret[0]].label}.`
            : `First slot is shown above: ${symById[puzzle.secret[0]].label}.`}
        </div>
      )}
    </div>
  );
}
