import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32 } from '../generators/rng';
import { PictureArt } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

type StimType = 'sun' | 'moon' | 'go' | 'nogo';

/**
 * Classical pediatric inhibitory control:
 * - Tiers 1–4: Gerstadt (1994) Day-Night Stroop (tap opposite of Sun/Moon)
 * - Tiers 5–10: Calm Go/No-Go vigilance with a child-triggered Ready gate (no surprise item-1
 *   omission) and a 250ms inter-stimulus blank beat so consecutive Leaves are always distinct.
 */
export function InhibitionGame({
  difficulty,
  theme,
  hintLevel,
  puzzleSeed,
  onFirstInteract,
  onComplete,
}: GameComponentProps) {
  const mode: 'day_night' | 'gonogo' = difficulty <= 4 ? 'day_night' : 'gonogo';
  const totalTrials = mode === 'day_night' ? 6 : 8;

  const sequence = useMemo<StimType[]>(() => {
    const rng = mulberry32(puzzleSeed * 5099 + difficulty * 13);
    if (mode === 'day_night') {
      return Array.from({ length: totalTrials }, () => (rng() < 0.5 ? 'sun' : 'moon'));
    }
    const list: StimType[] = Array.from({ length: totalTrials }, () =>
      rng() < 0.32 ? 'nogo' : 'go'
    );
    if (!list.includes('nogo')) list[Math.floor(totalTrials / 2)] = 'nogo';
    if (!list.includes('go')) list[0] = 'go';
    return list;
  }, [difficulty, mode, puzzleSeed, totalTrials]);

  const [started, setStarted] = useState(mode === 'day_night');
  const [idx, setIdx] = useState(0);
  const [blankBeat, setBlankBeat] = useState(false);
  const [done, setDone] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const itemStartRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const statsRef = useRef({
    correct: 0,
    commissions: 0,
    omissions: 0,
    rts: [] as number[],
  });

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setStarted(mode === 'day_night');
    setIdx(0);
    setBlankBeat(false);
    setDone(false);
    setStatusMsg('');
    itemStartRef.current = performance.now();
    firstMoveRef.current = null;
    statsRef.current = { correct: 0, commissions: 0, omissions: 0, rts: [] };
    return clearTimers;
  }, [puzzleSeed, difficulty, mode]);

  const currentStim = sequence[Math.min(idx, sequence.length - 1)];

  const finishBlock = () => {
    setDone(true);
    setBlankBeat(false);
    const s = statsRef.current;
    const avgRt =
      s.rts.length > 0 ? Math.round(s.rts.reduce((a, b) => a + b, 0) / s.rts.length) : 1100;
    const passed = s.correct >= Math.ceil(totalTrials * 0.72);
    const t = window.setTimeout(() => {
      onComplete({
        correct: passed,
        rtMs: avgRt,
        firstMoveMs: Math.round(firstMoveRef.current ?? avgRt),
        attempts: totalTrials,
        hintsUsed: hintLevel,
        errorType:
          s.commissions >= 2
            ? 'commission'
            : s.omissions >= 2
              ? 'omission'
              : passed
                ? 'none'
                : 'commission',
        meta: {
          mode,
          correct: s.correct,
          totalTrials,
          commissions: s.commissions,
          omissions: s.omissions,
        },
      });
    }, 360);
    timersRef.current.push(t);
  };

  const advance = () => {
    if (idx + 1 >= totalTrials) {
      finishBlock();
    } else {
      setBlankBeat(true);
      const t = window.setTimeout(() => {
        setIdx((i) => i + 1);
        setBlankBeat(false);
        itemStartRef.current = performance.now();
      }, 250);
      timersRef.current.push(t);
    }
  };

  // Auto-advance timer ONLY for Go/No-Go mode AFTER the child taps Ready and stimulus is visible
  useEffect(() => {
    if (mode !== 'gonogo' || !started || done || blankBeat) return;
    const windowMs = Math.max(1550, 2250 - (difficulty - 5) * 110);
    const timer = window.setTimeout(() => {
      if (currentStim === 'nogo') {
        statsRef.current.correct++;
        soundEngine.playStep(idx);
        setStatusMsg('Nice pause');
      } else {
        statsRef.current.omissions++;
        soundEngine.playNeutralTryAgain();
        setStatusMsg('Missed leaf');
      }
      advance();
    }, windowMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, started, done, blankBeat, idx, currentStim, difficulty]);

  const handleDayNightChoice = (picked: 'sun' | 'moon') => {
    if (done || blankBeat) return;
    const rt = performance.now() - itemStartRef.current;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = rt;
      onFirstInteract?.();
    }
    statsRef.current.rts.push(rt);
    const expected = currentStim === 'sun' ? 'moon' : 'sun';
    if (picked === expected) {
      statsRef.current.correct++;
      soundEngine.playStep(idx);
      setStatusMsg('Opposite matched');
    } else {
      statsRef.current.commissions++;
      soundEngine.playNeutralTryAgain();
      setStatusMsg('Remember: tap the opposite');
    }
    advance();
  };

  const handleGoTap = () => {
    if (done || blankBeat || !started || mode !== 'gonogo') return;
    const rt = performance.now() - itemStartRef.current;
    if (firstMoveRef.current === null) {
      firstMoveRef.current = rt;
      onFirstInteract?.();
    }
    statsRef.current.rts.push(rt);

    if (currentStim === 'go') {
      statsRef.current.correct++;
      soundEngine.playStep(idx);
      setStatusMsg('Good tap');
    } else {
      statsRef.current.commissions++;
      soundEngine.playNeutralTryAgain();
      setStatusMsg('Hold still on the lantern');
    }
    advance();
  };

  useEffect(() => {
    if (done || blankBeat) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode === 'gonogo' && (e.key === ' ' || e.key === 'Enter')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        if (!started) {
          soundEngine.playTap();
          setStarted(true);
          itemStartRef.current = performance.now();
        } else {
          handleGoTap();
        }
      } else if (mode === 'day_night' && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleDayNightChoice('sun');
      } else if (mode === 'day_night' && e.key === 'ArrowRight') {
        e.preventDefault();
        handleDayNightChoice('moon');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, blankBeat, mode, started, idx, currentStim]);

  if (mode === 'gonogo' && !started) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-5)', textAlign: 'center', width: '100%' }}>
        <div style={{ display: 'flex', gap: 'var(--space-5)', flexWrap: 'wrap', justifyContent: 'center' }}>
          <div className="card-raised" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, minWidth: 160, padding: 'var(--space-5)' }}>
            <PictureArt id="leaf" theme={theme} size={84} />
            <strong>Tap Leaf</strong>
          </div>
          <div className="card-raised" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, minWidth: 160, padding: 'var(--space-5)' }}>
            <PictureArt id="lantern" theme={theme} size={84} />
            <strong>Wait on Lantern</strong>
          </div>
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ minWidth: 210, minHeight: 62, fontSize: '1.1rem' }}
          onClick={() => {
            soundEngine.playTap();
            setStarted(true);
            itemStartRef.current = performance.now();
          }}
        >
          Start round
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', textAlign: 'center' }} className="tabular">
        {mode === 'day_night'
          ? `Tap the opposite: Sun → Moon · Moon → Sun (${Math.min(idx + 1, totalTrials)}/${totalTrials})`
          : `Tap Leaf · Wait on Lantern (${Math.min(idx + 1, totalTrials)}/${totalTrials})`}
      </div>

      {mode === 'gonogo' && hintLevel >= 1 && (
        <div className="feedback-banner neutral" role="status" style={{ minBlockSize: 32, paddingBlock: 4 }}>
          Green Leaf = Tap · Glow Lantern = Hands still
        </div>
      )}

      <div
        className="card-raised"
        style={{
          width: 216,
          height: 216,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        role="img"
        aria-label={
          blankBeat
            ? 'Next card coming'
            : currentStim === 'sun'
              ? 'Sun shown'
              : currentStim === 'moon'
                ? 'Moon shown'
                : currentStim === 'go'
                  ? 'Leaf shown: tap now'
                  : 'Lantern shown: wait'
        }
      >
        {blankBeat ? (
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'var(--border-strong)',
            }}
          />
        ) : (
          <PictureArt
            id={
              currentStim === 'sun'
                ? 'sun'
                : currentStim === 'moon'
                  ? 'moon'
                  : currentStim === 'go'
                    ? 'leaf'
                    : 'lantern'
            }
            theme={theme}
            size={136}
          />
        )}
      </div>

      {statusMsg ? (
        <div className="feedback-banner neutral" role="status" style={{ minBlockSize: 34 }}>
          {statusMsg}
        </div>
      ) : (
        <div style={{ minBlockSize: 34 }} />
      )}

      {mode === 'day_night' ? (
        <div className="choice-row">
          <button
            type="button"
            disabled={done || blankBeat}
            onClick={() => handleDayNightChoice('sun')}
            className={hintLevel >= 1 && !blankBeat && currentStim === 'moon' ? 'hint-highlight' : ''}
            style={{ minWidth: 162, minHeight: 84, gap: 12, fontSize: '1.12rem', fontWeight: 500 }}
          >
            <PictureArt id="sun" theme={theme} size={48} />
            <span>Sun</span>
          </button>
          <button
            type="button"
            disabled={done || blankBeat}
            onClick={() => handleDayNightChoice('moon')}
            className={hintLevel >= 1 && !blankBeat && currentStim === 'sun' ? 'hint-highlight' : ''}
            style={{ minWidth: 162, minHeight: 84, gap: 12, fontSize: '1.12rem', fontWeight: 500 }}
          >
            <PictureArt id="moon" theme={theme} size={48} />
            <span>Moon</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn-primary"
          disabled={done || blankBeat}
          onClick={handleGoTap}
          style={{ minWidth: 248, minHeight: 76, fontSize: '1.18rem' }}
        >
          Tap for Leaf
        </button>
      )}
    </div>
  );
}
