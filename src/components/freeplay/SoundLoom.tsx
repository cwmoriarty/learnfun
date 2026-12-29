import { useEffect, useRef, useState } from 'react';
import { soundEngine, type LoomTimbre } from '../../engine/audio';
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

function makeTune(pairs: [number, number][]): boolean[][] {
  const g = emptyGrid();
  for (const [r, c] of pairs) g[r][c] = true;
  return g;
}

const MELODIES = {
  woodland: makeTune([
    [5, 0],
    [3, 1],
    [2, 2],
    [0, 3],
    [2, 4],
    [4, 5],
    [3, 6],
    [5, 7],
  ]),
  raindrops: makeTune([
    [0, 0],
    [2, 1],
    [1, 2],
    [3, 3],
    [2, 4],
    [4, 5],
    [3, 6],
    [5, 7],
    [5, 3],
  ]),
  lullaby: makeTune([
    [3, 0],
    [5, 0],
    [2, 2],
    [4, 3],
    [3, 4],
    [5, 4],
    [1, 6],
    [2, 7],
  ]),
};

/**
 * Calm pentatonic Sound Loom (inspired by Pok Pok's music toy & Montessori bells).
 * - Zero audio side effects inside React state updaters (StrictMode-safe)
 * - Stable interval timing (toggling beads never stutters tempo)
 * - Plays beat 1 immediately on Play, offers 3 calm tunes and 3 acoustic timbres
 */
export function SoundLoom() {
  const [grid, setGrid] = useState<boolean[][]>(() => MELODIES.woodland.map((r) => [...r]));
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [tempoMs, setTempoMs] = useState(440);
  const [timbre, setTimbre] = useState<LoomTimbre>('marimba');

  const gridRef = useRef(grid);
  const timbreRef = useRef(timbre);
  const stepRef = useRef(0);

  gridRef.current = grid;
  timbreRef.current = timbre;

  const playColumn = (col: number) => {
    const curGrid = gridRef.current;
    const curTimbre = timbreRef.current;
    NOTES.forEach((n, r) => {
      if (curGrid[r][col]) {
        soundEngine.playLoomNote(n.hz, curTimbre);
      }
    });
  };

  useEffect(() => {
    if (!playing) return;
    // Play beat 1 right away so Play feels immediate and never skips column 0
    stepRef.current = 0;
    setStep(0);
    playColumn(0);

    const timer = window.setInterval(() => {
      const next = (stepRef.current + 1) % COLS;
      stepRef.current = next;
      setStep(next);
      playColumn(next);
    }, tempoMs);
    return () => window.clearInterval(timer);
  }, [playing, tempoMs]);

  const toggleCell = (r: number, c: number) => {
    const willActivate = !grid[r][c];
    if (willActivate) {
      soundEngine.playLoomNote(NOTES[r].hz, timbre);
    } else {
      soundEngine.playTap();
    }
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = willActivate;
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
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>

        <div className="segmented" role="group" aria-label="Sound instrument">
          {(
            [
              ['marimba', 'Marimba'],
              ['kalimba', 'Kalimba'],
              ['bells', 'Bells'],
            ] as [LoomTimbre, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={timbre === id}
              onClick={() => {
                setTimbre(id);
                soundEngine.playLoomNote(659.25, id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setTempoMs((t) => (t === 440 ? 600 : 440))}
        >
          Pace: {tempoMs === 440 ? 'Gentle' : 'Slow'}
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setGrid(MELODIES.woodland.map((r) => [...r]))}
        >
          Woodland
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setGrid(MELODIES.raindrops.map((r) => [...r]))}
        >
          Raindrops
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setGrid(MELODIES.lullaby.map((r) => [...r]))}
        >
          Lullaby
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            setPlaying(false);
            setGrid(emptyGrid());
          }}
        >
          Clear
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
        aria-label="Pentatonic music loom"
      >
        {NOTES.map((note, r) => (
          <div
            key={note.label}
            role="row"
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: `44px repeat(${COLS}, minmax(48px, 1fr))`,
              alignItems: 'center',
              gap: 'var(--space-2)',
            }}
          >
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
            <span role="rowheader" className="mono" style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              {note.label}
            </span>
            {Array.from({ length: COLS }).map((_, c) => {
              const active = grid[r][c];
              const isCurrentCol = playing && step === c;
              return (
                <div key={c} role="gridcell" style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className={isCurrentCol && active ? 'loom-bead-ring' : undefined}
                    onClick={() => toggleCell(r, c)}
                    aria-label={`${note.label} beat ${c + 1} ${active ? 'on' : 'off'}`}
                    aria-pressed={active}
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      padding: 0,
                      background: active ? note.color : 'var(--surface-raised)',
                      borderWidth: isCurrentCol ? 3 : 2,
                      borderColor: isCurrentCol ? 'var(--accent)' : active ? 'var(--ink)' : 'var(--border-strong)',
                      transform: isCurrentCol && active ? 'scale(1.12)' : undefined,
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
