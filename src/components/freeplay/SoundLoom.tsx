import { useEffect, useState } from 'react';
import { soundEngine } from '../../engine/audio';
import { UiIcon } from '../Icons';

const NOTES = [
  { label: 'C6', hz: 1046.5, color: 'var(--piece-red)' },
  { label: 'A5', hz: 880.0, color: 'var(--piece-orange)' },
  { label: 'G5', hz: 783.99, color: 'var(--piece-yellow)' },
  { label: 'E5', hz: 659.25, color: 'var(--piece-green)' },
  { label: 'D5', hz: 587.33, color: 'var(--piece-blue)' },
  { label: 'C5', hz: 523.25, color: 'var(--piece-purple)' },
];

const COLS = 8;

function emptyGrid(): boolean[][] {
  return Array.from({ length: NOTES.length }, () => Array(COLS).fill(false));
}

function starterGrid(): boolean[][] {
  const g = emptyGrid();
  g[5][0] = true;
  g[3][1] = true;
  g[2][2] = true;
  g[0][3] = true;
  g[2][4] = true;
  g[4][5] = true;
  g[3][6] = true;
  g[5][7] = true;
  return g;
}

/**
 * Calm pentatonic Sound Loom (inspired by Pok Pok's music toy & Montessori bells).
 * Every combination is harmoniously pentatonic — zero harsh tones.
 */
export function SoundLoom() {
  const [grid, setGrid] = useState<boolean[][]>(() => starterGrid());
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [tempoMs, setTempoMs] = useState(440);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep((prev) => {
        const next = (prev + 1) % COLS;
        NOTES.forEach((n, r) => {
          if (grid[r][next]) {
            soundEngine.playTone(n.hz, 0.34, 0.055);
          }
        });
        return next;
      });
    }, tempoMs);
    return () => window.clearInterval(timer);
  }, [playing, tempoMs, grid]);

  const toggleCell = (r: number, c: number) => {
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = !next[r][c];
      if (next[r][c]) {
        soundEngine.playTone(NOTES[r].hz, 0.28, 0.06);
      } else {
        soundEngine.playTap();
      }
      return next;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setPlaying((p) => !p)}
        >
          <UiIcon name={playing ? 'pause' : 'play'} />
          <span>{playing ? 'Pause loom' : 'Play loom'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTempoMs((t) => (t === 440 ? 600 : 440))}
        >
          Pace: {tempoMs === 440 ? 'Gentle' : 'Slow'}
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setGrid(starterGrid())}
        >
          Woodland tune
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            setPlaying(false);
            setGrid(emptyGrid());
          }}
        >
          Clear beads
        </button>
      </div>

      <div
        className="tray"
        style={{
          width: '100%',
          maxWidth: 680,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
          overflowX: 'auto',
        }}
        role="grid"
        aria-label="Pentatonic sound loom"
      >
        {NOTES.map((note, r) => (
          <div
            key={note.label}
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: `44px repeat(${COLS}, minmax(48px, 1fr))`,
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
            {/* Horizontal string line */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 48,
                right: 8,
                height: 2,
                background: 'var(--border-strong)',
                zIndex: 0,
              }}
            />
            <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              {note.label}
            </span>
            {Array.from({ length: COLS }).map((_, c) => {
              const active = grid[r][c];
              const isCurrentCol = playing && step === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCell(r, c)}
                  aria-label={`${note.label} beat ${c + 1} ${active ? 'on' : 'off'}`}
                  aria-pressed={active}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    width: 48,
                    height: 48,
                    marginInline: 'auto',
                    borderRadius: '50%',
                    padding: 0,
                    background: active ? note.color : 'var(--surface-raised)',
                    borderWidth: isCurrentCol ? 3 : 2,
                    borderColor: isCurrentCol ? 'var(--accent)' : active ? 'var(--ink)' : 'var(--border-strong)',
                    transform: isCurrentCol && active ? 'scale(1.12)' : undefined,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
