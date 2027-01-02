import { useEffect, useRef, useState } from 'react';
import type { AvatarJacketId, ThemeId } from '../../types/models';
import { soundEngine, type LoomTimbre } from '../../engine/audio';
import { AvatarCharacter } from '../AvatarArt';
import { UiIcon } from '../Icons';

interface NoteJumperSpec {
  label: string;
  hz: number;
  color: string;
  avatarId: string;
  jacketId: AvatarJacketId;
  charName: string;
}

const NOTES: NoteJumperSpec[] = [
  { label: 'C6', hz: 1046.5, color: 'var(--piece-red)', avatarId: 'fox', jacketId: 'red', charName: 'Fox' },
  { label: 'A5', hz: 880.0, color: 'var(--piece-orange)', avatarId: 'raccoon', jacketId: 'yellow', charName: 'Raccoon' },
  { label: 'G5', hz: 783.99, color: 'var(--piece-yellow)', avatarId: 'sparky', jacketId: 'yellow', charName: 'Sparky' },
  { label: 'E5', hz: 659.25, color: 'var(--piece-green)', avatarId: 'dragon', jacketId: 'green', charName: 'Dragon' },
  { label: 'D5', hz: 587.33, color: 'var(--piece-blue)', avatarId: 'penguin', jacketId: 'blue', charName: 'Penguin' },
  { label: 'C5', hz: 523.25, color: 'var(--piece-purple)', avatarId: 'owl', jacketId: 'purple', charName: 'Owl' },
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
 * Computes horizontal rope percentage (0..100%) across the 8 beat columns so that:
 * - At fractional beat `c + 0.28`, the rope sweeps directly underneath column `c`'s jumping characters
 *   while they are at the apex of their jump.
 * - During the tail of beat 7 (`7.58..8.0`), Bear and Rabbit trot smoothly back to the left edge.
 */
function computeRopePercent(beatFloat: number): number {
  const colCenter = (c: number) => ((c + 0.5) / COLS) * 100;
  const startPct = 2.2;
  const endPct = 97.8;

  if (beatFloat <= 7.58) {
    // Linear sweep passing colCenter(c) right at beatFloat = c + 0.28
    const pct = colCenter(0) + ((beatFloat - 0.28) / COLS) * 100;
    return Math.max(startPct, Math.min(endPct, pct));
  }

  // Smooth ease-in-out return across the meadow for the next loop
  const u = Math.max(0, Math.min(1, (beatFloat - 7.58) / (COLS - 7.58)));
  const ease = -(Math.cos(Math.PI * u) - 1) / 2;
  return endPct + (startPct - endPct) * ease;
}

/**
 * Calm pentatonic Music Loom where little storybook characters stand on a sunlit meadow
 * and jump high whenever their note plays, while two rope-mover characters (Bear & Rabbit)
 * move a braided jump rope smoothly across beneath them.
 * Includes 8 acoustic/synth sound generators plus Casio SK-1 Voice Sampler mode.
 */
export function SoundLoom({ theme = 'montessori' }: { theme?: ThemeId }) {
  const [grid, setGrid] = useState<boolean[][]>(() => MELODIES.woodland.map((r) => [...r]));
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [beatTick, setBeatTick] = useState(0);
  const [tempoMs, setTempoMs] = useState(460);
  const [timbre, setTimbre] = useState<LoomTimbre>('marimba');
  const [tappedCell, setTappedCell] = useState<{ key: string; tick: number } | null>(null);

  // SK-1 voice sampler state (stored strictly in local memory, never uploaded)
  const [samples, setSamples] = useState<Array<AudioBuffer | null>>(() =>
    Array(NOTES.length).fill(null)
  );
  const [recordingRow, setRecordingRow] = useState<number | null>(null);
  const [micError, setMicError] = useState('');

  const gridRef = useRef(grid);
  const timbreRef = useRef(timbre);
  const samplesRef = useRef(samples);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);

  // Direct DOM refs for buttery 60fps rope + Bear/Rabbit movement with zero per-frame React renders
  const topMoverRef = useRef<HTMLDivElement>(null);
  const bottomMoverRef = useRef<HTMLDivElement>(null);
  const ropeCarrierRef = useRef<HTMLDivElement>(null);
  const ropePathRef = useRef<SVGPathElement>(null);
  const ropeHighlightPathRef = useRef<SVGPathElement>(null);
  const ropeShadowPathRef = useRef<SVGPathElement>(null);
  const rafRef = useRef<number | null>(null);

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
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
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
      // Classic Casio SK-1 pitch-shift across unrecorded rows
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

  const applyRopeVisualPosition = (pct: number, bowPx: number, bobPx: number) => {
    const leftCss = `${pct.toFixed(2)}%`;
    if (topMoverRef.current) {
      topMoverRef.current.style.left = leftCss;
      topMoverRef.current.style.transform = `translate3d(-50%, ${(-Math.abs(bobPx)).toFixed(1)}px, 0)`;
    }
    if (bottomMoverRef.current) {
      bottomMoverRef.current.style.left = leftCss;
      bottomMoverRef.current.style.transform = `translate3d(-50%, ${Math.abs(bobPx).toFixed(1)}px, 0)`;
    }
    if (ropeCarrierRef.current) {
      ropeCarrierRef.current.style.left = leftCss;
    }
    const ctrlX = (18 + bowPx).toFixed(1);
    const d = `M 18 0 Q ${ctrlX} 160 18 320`;
    ropePathRef.current?.setAttribute('d', d);
    ropeHighlightPathRef.current?.setAttribute('d', d);
    ropeShadowPathRef.current?.setAttribute('d', `M 21 6 Q ${(21 + bowPx * 0.7).toFixed(1)} 160 21 314`);
  };

  // Synchronized 60fps rope sweep + musical beat scheduler
  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      applyRopeVisualPosition(2.4, 3, 0);
      return;
    }

    const prefersReduced =
      typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true';

    const startMs = performance.now();
    let lastBeat = -1;

    const frame = (now: number) => {
      const elapsed = now - startMs;
      const beatFloat = (elapsed / tempoMs) % COLS;
      const currentBeat = Math.floor(beatFloat);

      if (currentBeat !== lastBeat) {
        lastBeat = currentBeat;
        setStep(currentBeat);
        setBeatTick((t) => t + 1);
        playColumn(currentBeat);
      }

      if (prefersReduced) {
        const snappedPct = ((currentBeat + 0.5) / COLS) * 100;
        applyRopeVisualPosition(snappedPct, 0, 0);
      } else {
        const pct = computeRopePercent(beatFloat);
        // Lively forward-whip bow on the braided rope + gentle trotting bounce for Bear & Rabbit
        const bow = Math.sin(beatFloat * Math.PI * 2) * 11;
        const bob = Math.sin(beatFloat * Math.PI * 2) * 3.2;
        applyRopeVisualPosition(pct, bow, bob);
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [playing, tempoMs]);

  const toggleCell = (r: number, c: number) => {
    const willActivate = !grid[r][c];
    if (willActivate) {
      playNoteAtRow(r);
      setTappedCell((prev) => ({ key: `${r}-${c}`, tick: (prev?.tick ?? 0) + 1 }));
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

    if (recordingRow === rowIdx) {
      stopRecording();
      return;
    }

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
    <div className="jumprope-loom-wrap">
      {/* Transport + Tunes + Pace */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className="btn-primary"
          style={{ minHeight: 40, paddingInline: 18 }}
          onClick={() => setPlaying((p) => !p)}
        >
          <UiIcon name={playing ? 'pause' : 'play'} />
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          className="btn-soft"
          style={{ minHeight: 40, paddingInline: 14, fontSize: '0.88rem' }}
          onClick={() => setTempoMs((t) => (t === 460 ? 640 : 460))}
        >
          Pace: {tempoMs === 460 ? 'Gentle' : 'Slow'}
        </button>

        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 38, paddingInline: 11, fontSize: '0.86rem' }}
          onClick={() => setGrid(MELODIES.woodland.map((r) => [...r]))}
        >
          Woodland
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 38, paddingInline: 11, fontSize: '0.86rem' }}
          onClick={() => setGrid(MELODIES.raindrops.map((r) => [...r]))}
        >
          Raindrops
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 38, paddingInline: 11, fontSize: '0.86rem' }}
          onClick={() => setGrid(MELODIES.lullaby.map((r) => [...r]))}
        >
          Lullaby
        </button>
        <button
          type="button"
          className="btn-quiet"
          style={{ minHeight: 38, paddingInline: 11, fontSize: '0.86rem' }}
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
          gap: 5,
          maxWidth: 860,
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
            style={{ minHeight: 36, paddingInline: 11, fontSize: '0.84rem' }}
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
            fontSize: '0.84rem',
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
              style={{ minHeight: 30, paddingInline: 10, fontSize: '0.8rem' }}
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

      {/* Jump-Rope Meadow Sequencer Stage */}
      <div
        className="tray jumprope-stage"
        style={{
          gridTemplateColumns: `${isSk1 ? '110px' : '50px'} minmax(0, 1fr)`,
        }}
        role="grid"
        aria-label="Jump-rope musical meadow"
      >
        {/* Left Column: Note labels & optional SK-1 Record buttons aligned with the 6 character lanes */}
        <div className="jumprope-labels-col">
          <div className="jumprope-rail-spacer" aria-hidden="true" />
          {NOTES.map((note, r) => {
            const hasSample = samples[r] !== null;
            const isRec = recordingRow === r;
            return (
              <div key={note.label} className="jumprope-row-header" role="rowheader">
                <span
                  className="jumprope-note-dot"
                  style={{ background: note.color }}
                  aria-hidden="true"
                />
                <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)', minWidth: 22 }}>
                  {note.label}
                </span>
                {isSk1 && (
                  <button
                    type="button"
                    aria-label={isRec ? `Stop recording ${note.label}` : `Record voice for ${note.label}`}
                    aria-pressed={isRec}
                    className={isRec ? 'btn-danger' : hasSample ? 'btn-primary' : 'btn-soft'}
                    style={{
                      minHeight: 30,
                      minWidth: 58,
                      paddingInline: 8,
                      fontSize: '0.74rem',
                      gap: 4,
                    }}
                    onClick={() => void handleRecordRow(r)}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: isRec ? '#ffffff' : hasSample ? '#fff8ec' : '#df5d52',
                        flexShrink: 0,
                      }}
                    />
                    <span>{isRec ? 'Stop' : hasSample ? 'Redo' : 'Rec'}</span>
                  </button>
                )}
              </div>
            );
          })}
          <div className="jumprope-rail-spacer" aria-hidden="true" />
        </div>

        {/* Right Column: Top Rope-Mover (Bear) + 6x8 Grassy Jump Field + Moving Rope + Bottom Rope-Mover (Rabbit) */}
        <div className="jumprope-field-col">
          {/* Top rope-mover character (Bear) */}
          <div className="jumprope-mover-rail" aria-hidden="true">
            <div ref={topMoverRef} className="jumprope-mover-actor" style={{ left: '2.4%' }}>
              <AvatarCharacter id="bear" jacketId="stripe" theme={theme} size={42} />
            </div>
          </div>

          {/* 6x8 Sunny Grassy Jump Field with the Moving Braided Rope underneath the jumpers */}
          <div className="jumprope-grass-field">
            {/* Moving braided jump rope swept across by Bear (top) and Rabbit (bottom) */}
            <div
              ref={ropeCarrierRef}
              className={`jumprope-rope-carrier ${playing ? 'playing' : ''}`}
              style={{ left: '2.4%' }}
              aria-hidden="true"
            >
              <svg
                width="36"
                height="100%"
                viewBox="0 0 36 320"
                preserveAspectRatio="none"
                style={{ display: 'block', overflow: 'visible' }}
              >
                {/* Ground shadow beneath the moving rope */}
                <path
                  ref={ropeShadowPathRef}
                  d="M 21 6 Q 23 160 21 314"
                  fill="none"
                  stroke="rgba(42, 35, 28, 0.16)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                {/* Braided warm golden-cream jump rope */}
                <path
                  ref={ropePathRef}
                  d="M 18 0 Q 21 160 18 320"
                  fill="none"
                  stroke="#d99a3e"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
                <path
                  ref={ropeHighlightPathRef}
                  d="M 18 0 Q 21 160 18 320"
                  fill="none"
                  stroke="#fff4d2"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  opacity="0.78"
                />
                {/* Wooden rope handles held by Bear (top) & Rabbit (bottom) */}
                <rect x="13" y="-4" width="10" height="8" rx="3" fill="#8d5b3e" stroke="#44322b" strokeWidth="1.4" />
                <rect x="13" y="316" width="10" height="8" rx="3" fill="#8d5b3e" stroke="#44322b" strokeWidth="1.4" />
              </svg>
            </div>

            {NOTES.map((note, r) => (
              <div key={note.label} className="jumprope-lane" role="row">
                {Array.from({ length: COLS }).map((_, c) => {
                  const active = grid[r][c];
                  const isBeatJump = playing && step === c && active;
                  const cellKey = `${r}-${c}`;
                  const isTapJump = tappedCell?.key === cellKey && active;
                  const jumpKey = isBeatJump
                    ? `b-${beatTick}`
                    : isTapJump
                      ? `t-${tappedCell.tick}`
                      : 'idle';

                  return (
                    <div key={c} role="gridcell" className="jumprope-cell">
                      <button
                        type="button"
                        className={`jumprope-spot-btn ${active ? 'has-char' : ''} ${playing && step === c ? 'active-beat' : ''}`}
                        onClick={() => toggleCell(r, c)}
                        aria-label={`${note.charName} (${note.label}) beat ${c + 1} ${active ? 'jumping' : 'empty'}`}
                        aria-pressed={active}
                      >
                        {active ? (
                          <>
                            {/* Shadow stays on the grass BELOW the rope (z-index 2) */}
                            <span
                              aria-hidden="true"
                              className={`jumprope-char-shadow ${isBeatJump || isTapJump ? 'jumping' : ''}`}
                            />
                            {/* Little character leaps high OVER the rope (z-index 5) */}
                            <span
                              key={jumpKey}
                              className={`jumprope-char-actor ${isBeatJump || isTapJump ? 'jumping' : ''}`}
                            >
                              <AvatarCharacter
                                id={note.avatarId}
                                jacketId={note.jacketId}
                                theme={theme}
                                size={42}
                              />
                              {(isBeatJump || isTapJump) && (
                                <span
                                  aria-hidden="true"
                                  className="jumprope-note-pop"
                                  style={{ color: note.color }}
                                >
                                  ♪
                                </span>
                              )}
                            </span>
                          </>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="jumprope-empty-dot"
                            style={{ borderColor: note.color }}
                          />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Bottom rope-mover character (Rabbit) */}
          <div className="jumprope-mover-rail" aria-hidden="true">
            <div ref={bottomMoverRef} className="jumprope-mover-actor jumprope-mover-actor--bottom" style={{ left: '2.4%' }}>
              <AvatarCharacter id="rabbit" jacketId="pink" theme={theme} size={42} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
