import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameComponentProps } from '../../types/models';
import { mulberry32 } from '../generators/rng';
import { PictureArt } from '../../components/Icons';
import { soundEngine } from '../../engine/audio';

type StimType = 'sun' | 'moon' | 'go' | 'nogo';

/**
 * Classical pediatric inhibitory control:
 * - Tiers 1–4: Gerstadt (1994) Day-Night Stroop (zero reading: tap opposite of Sun/Moon)
 * - Tiers 5–10: Calm Go/No-Go vigilance (separates commission impulsivity vs omission drift)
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
    // ~30% No-Go rate so prepotent Go habit forms authentically
    const list: StimType[] = Array.from({ length: totalTrials }, () =>
      rng() < 0.32 ? 'nogo' : 'go'
    );
    if (!list.includes('nogo')) list[Math.floor(totalTrials / 2)] = 'nogo';
    if (!list.includes('go')) list[0] = 'go';
    return list;
  }, [difficulty, mode, puzzleSeed, totalTrials]);

  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const itemStartRef = useRef(performance.now());
  const firstMoveRef = useRef<number | null>(null);
  const statsRef = useRef({
    correct: 0,
    commissions: 0,
    omissions: 0,
    rts: [] as number[],
  });

  useEffect(() => {
    setIdx(0);
    setDone(false);
    setStatusMsg('');
    itemStartRef.current = performance.now();
    firstMoveRef.current = null;
    statsRef.current = { correct: 0, commissions: 0, omissions: 0, rts: [] };
  }, [puzzleSeed, difficulty]);

  const currentStim = sequence[Math.min(idx, sequence.length - 1)];

  const finishBlock = () => {
    setDone(true);
    const s = statsRef.current;
    const avgRt =
      s.rts.length > 0 ? Math.round(s.rts.reduce((a, b) => a + b, 0) / s.rts.length) : 1100;
    const passed = s.correct >= Math.ceil(totalTrials * 0.72);
    setTimeout(() => {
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
  };

  const advance = () => {
    if (idx + 1 >= totalTrials) {
      finishBlock();
    } else {
      setIdx((i) => i + 1);
      itemStartRef.current = performance.now();
    }
  };

  // Auto-advance timer ONLY for Go/No-Go mode (calm window: 2.1s -> 1.65s)
  useEffect(() => {
    if (mode !== 'gonogo' || done) return;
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
  }, [mode, done, idx, currentStim, difficulty]);

  const handleDayNightChoice = (picked: 'sun' | 'moon') => {
    if (done) return;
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
    if (done || mode !== 'gonogo') return;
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', textAlign: 'center' }} className="tabular">
        {mode === 'day_night'
          ? `Tap the opposite: Sun -> Moon · Moon -> Sun (${Math.min(idx + 1, totalTrials)}/${totalTrials})`
          : `Tap Leaf · Wait on Lantern (${Math.min(idx + 1, totalTrials)}/${totalTrials})`}
      </div>

      <div
        className="card-raised"
        style={{
          width: 170,
          height: 170,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        role="img"
        aria-label={
          currentStim === 'sun'
            ? 'Sun shown'
            : currentStim === 'moon'
              ? 'Moon shown'
              : currentStim === 'go'
                ? 'Leaf shown: tap now'
                : 'Lantern shown: wait'
        }
      >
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
          size={96}
        />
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
            disabled={done}
            onClick={() => handleDayNightChoice('sun')}
            className={hintLevel >= 1 && currentStim === 'moon' ? 'hint-highlight' : ''}
            style={{ minWidth: 140, minHeight: 72, gap: 10 }}
          >
            <PictureArt id="sun" theme={theme} size={34} />
            <span>Sun</span>
          </button>
          <button
            type="button"
            disabled={done}
            onClick={() => handleDayNightChoice('moon')}
            className={hintLevel >= 1 && currentStim === 'sun' ? 'hint-highlight' : ''}
            style={{ minWidth: 140, minHeight: 72, gap: 10 }}
          >
            <PictureArt id="moon" theme={theme} size={34} />
            <span>Moon</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn-primary"
          disabled={done}
          onClick={handleGoTap}
          style={{ minWidth: 210, minHeight: 68, fontSize: '1.05rem' }}
        >
          Tap for Leaf
        </button>
      )}
    </div>
  );
}
