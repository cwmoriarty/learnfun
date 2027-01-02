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

const INSTRUMENTS: Array<{ id: LoomTimbre; label: string }> = [
  { id: 'marimba', label: 'Marimba' },
  { id: 'kalimba', label: 'Kalimba' },
  { id: 'bells', label: 'Bells' },
  { id: 'musicbox', label: 'Music Box' },
  { id: 'harp', label: 'Harp' },
  { id: 'flute', label: 'Flute' },
  { id: 'synth', label: 'Synth' },
  { id: 'steeldrum', label: 'Steel Drum' },
  { id: 'sk1', label: 'SK-1 Voice' },
];

const COLS = 8;
const MAX_RECORD_MS = 1400;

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
 * Calm pentatonic Music Loom with 8 acoustic/synth sound generators
 * plus a Casio SK-1 Voice Sampler mode where kids can record their own voice
 * for each note row (with automatic SK-1 pitch-shifting across unrecorded rows).
 */
export function SoundLoom() {
  const [grid, setGrid] = useState<boolean[][]>(() => MELODIES.woodland.map((r) => [...r]));
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [tempoMs, setTempoMs] = useState(440);
  const [timbre, setTimbre] = useState<LoomTimbre>('marimba');

  // SK-1 voice sampler state (stored strictly in local memory, never uploaded)
  const [samples, setSamples] = useState<Array<AudioBuffer | null>>(() =>
    Array(NOTES.length).fill(null)
  );
  const [recordingRow, setRecordingRow] = useState<number | null>(null);
  const [micError, setMicError] = useState('');

  const gridRef = useRef(grid);
  const timbreRef = useRef(timbre);
  const samplesRef = useRef(samples);
  const stepRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);

  gridRef.current = grid;
  timbreRef.current = timbre;
  samplesRef.current = samples;

  const stopRecording = () => {
    if (recTimerRef.current !== null) {
      window.clearTimeout(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop race
      }
    }
  };

  const releaseMicStream = () => {
    stopRecording();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRecordingRow(null);
  };

  useEffect(() => {
    return () => {
      releaseMicStream();
    };
  }, []);

  // Immediately turn off the OS microphone indicator when switching away from SK-1 mode
  useEffect(() => {
    if (timbre !== 'sk1') {
      releaseMicStream();
    }
  }, [timbre]);

  const playNoteAtRow = (r: number, overrideTimbre?: LoomTimbre) => {
    const activeTimbre = overrideTimbre ?? timbreRef.current;
    if (activeTimbre === 'sk1') {
      const curSamples = samplesRef.current;
      const own = curSamples[r];
      if (own) {
        soundEngine.playSampleBuffer(own, 1.0);
        return;
      }
      // Classic Casio SK-1 magic: pitch-shift the nearest recorded voice sample across unrecorded rows!
      const baseIdx = curSamples.findIndex((b) => b !== null);
      if (baseIdx !== -1 && curSamples[baseIdx]) {
        const rate = NOTES[r].hz / NOTES[baseIdx].hz;
        soundEngine.playSampleBuffer(curSamples[baseIdx]!, rate);
        return;
      }
    }
    soundEngine.playLoomNote(NOTES[r].hz, activeTimbre);
  };

  const playColumn = (col: number) => {
    const curGrid = gridRef.current;
    NOTES.forEach((_, r) => {
      if (curGrid[r][col]) {
        playNoteAtRow(r);
      }
    });
  };

  useEffect(() => {
    if (!playing) return;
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
      playNoteAtRow(r);
    } else {
      soundEngine.playTap();
    }
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = willActivate;
      return next;
    });
  };

  const handleRecordRow = async (rowIdx: number) => {
    setMicError('');

    // Tapping the currently recording row stops recording early
    if (recordingRow === rowIdx) {
      stopRecording();
      return;
    }

    // Stop any other active recording
    if (recordingRow !== null) {
      stopRecording();
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone recording is not available in this browser.');
      return;
    }

    try {
      const stream =
        streamRef.current && streamRef.current.active
          ? streamRef.current
          : await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        setRecordingRow((cur) => (cur === rowIdx ? null : cur));
        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const decoded = await soundEngine.decodeSampleBlob(blob);
        if (decoded) {
          setSamples((prev) => {
            const next = [...prev];
            next[rowIdx] = decoded;
            return next;
          });
          soundEngine.playSampleBuffer(decoded, 1.0);
        } else {
          setMicError('Could not read that recording. Try again.');
        }
      };

      setPlaying(false);
      setRecordingRow(rowIdx);
      recorder.start();

      recTimerRef.current = window.setTimeout(() => {
        recTimerRef.current = null;
        stopRecording();
      }, MAX_RECORD_MS);
    } catch {
      setRecordingRow(null);
      setMicError('Allow microphone access to record your voice for SK-1 mode.');
    }
  };

  const recordedCount = samples.filter(Boolean).length;
  const isSk1 = timbre === 'sk1';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)', width: '100%' }}>
      {/* Transport + Tunes + Pace */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className="btn-primary"
          style={{ minHeight: 42, paddingInline: 18 }}
          onClick={() => setPlaying((p) => !p)}
        >
          <UiIcon name={playing ? 'pause' : 'play'} />
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          className="btn-soft"
          style={{ minHeight: 42, paddingInline: 14, fontSize: '0.9rem' }}
          onClick={() => setTempoMs((t) => (t === 440 ? 600 : 440))}
        >
          Pace: {tempoMs === 440 ? 'Gentle' : 'Slow'}
        </button>

        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 40, paddingInline: 12, fontSize: '0.88rem' }}
          onClick={() => setGrid(MELODIES.woodland.map((r) => [...r]))}
        >
          Woodland
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 40, paddingInline: 12, fontSize: '0.88rem' }}
          onClick={() => setGrid(MELODIES.raindrops.map((r) => [...r]))}
        >
          Raindrops
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 40, paddingInline: 12, fontSize: '0.88rem' }}
          onClick={() => setGrid(MELODIES.lullaby.map((r) => [...r]))}
        >
          Lullaby
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 40, paddingInline: 12, fontSize: '0.88rem' }}
          onClick={() => {
            setPlaying(false);
            setGrid(emptyGrid());
          }}
        >
          Clear
        </button>
      </div>

      {/* 8 Sound Generators + Casio SK-1 Voice Sampler */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: 6,
          maxWidth: 820,
        }}
        role="group"
        aria-label="Sound instrument"
      >
        {INSTRUMENTS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={timbre === id}
            className={timbre === id ? 'btn-primary' : 'btn-soft'}
            style={{ minHeight: 38, paddingInline: 12, fontSize: '0.88rem' }}
            onClick={() => {
              setTimbre(id);
              setMicError('');
              playNoteAtRow(3, id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SK-1 Sampler Status Strip */}
      {isSk1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 'var(--space-2)',
            fontSize: '0.88rem',
            color: micError ? 'var(--warn)' : 'var(--ink-secondary)',
          }}
          role="status"
          aria-live="polite"
        >
          <span>
            {micError
              ? micError
              : recordingRow !== null
                ? `Recording ${NOTES[recordingRow].label}… say a sound!`
                : recordedCount > 0
                  ? `${recordedCount} of ${NOTES.length} voice notes recorded. Tap Rec on any row to add more.`
                  : 'Tap Rec on any note row to record your voice (1.4s).'}
          </span>
          {recordedCount > 0 && (
            <button
              type="button"
              className="btn-quiet"
              style={{ minHeight: 32, paddingInline: 10, fontSize: '0.82rem' }}
              onClick={() => {
                soundEngine.playTap();
                setSamples(Array(NOTES.length).fill(null));
              }}
            >
              Clear voices
            </button>
          )}
        </div>
      )}

      {/* Loom Sequencer Grid */}
      <div
        className="tray"
        style={{
          width: '100%',
          maxWidth: 740,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-2)',
          padding: 'var(--space-3) var(--space-4)',
          overflowX: 'auto',
        }}
        role="grid"
        aria-label="Pentatonic music loom"
      >
        {NOTES.map((note, r) => {
          const hasSample = samples[r] !== null;
          const isRec = recordingRow === r;
          return (
            <div
              key={note.label}
              role="row"
              style={{
                position: 'relative',
                display: 'grid',
                gridTemplateColumns: `${isSk1 ? '106px' : '44px'} repeat(${COLS}, minmax(44px, 1fr))`,
                alignItems: 'center',
                gap: 'var(--space-2)',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: isSk1 ? 112 : 48,
                  right: 8,
                  height: 2,
                  background: 'var(--border-strong)',
                  zIndex: 0,
                }}
              />
              <div role="rowheader" style={{ display: 'flex', alignItems: 'center', gap: 6, zIndex: 1 }}>
                <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-secondary)', minWidth: 24 }}>
                  {note.label}
                </span>
                {isSk1 && (
                  <button
                    type="button"
                    aria-label={isRec ? `Stop recording ${note.label}` : `Record voice for ${note.label}`}
                    aria-pressed={isRec}
                    className={isRec ? 'btn-danger' : hasSample ? 'btn-primary' : 'btn-soft'}
                    style={{
                      minHeight: 34,
                      minWidth: 66,
                      paddingInline: 10,
                      fontSize: '0.78rem',
                      gap: 4,
                    }}
                    onClick={() => void handleRecordRow(r)}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: isRec ? '#ffffff' : hasSample ? '#fff8ec' : '#df5d52',
                        flexShrink: 0,
                      }}
                    />
                    <span>{isRec ? 'Stop' : hasSample ? 'Redo' : 'Rec'}</span>
                  </button>
                )}
              </div>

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
                        width: 44,
                        height: 44,
                        minHeight: 44,
                        minWidth: 44,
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
          );
        })}
      </div>
    </div>
  );
}
