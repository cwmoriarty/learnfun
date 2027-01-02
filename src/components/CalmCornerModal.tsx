import { useEffect, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { UiIcon } from './Icons';
import { soundEngine } from '../engine/audio';

interface CalmCornerModalProps {
  open: boolean;
  onClose: () => void;
}

const BREATH_PHASES = [
  { label: 'Breathe in slowly…', seconds: 4, scale: 1.28 },
  { label: 'Hold gently…', seconds: 2, scale: 1.28 },
  { label: 'Blow out like a soft wind…', seconds: 4, scale: 0.82 },
] as const;

const BODY_RESETS = [
  'Press your palms together firmly for 5 seconds',
  'Reach both arms tall like a tree, then drop shoulders',
  'Spot 3 calm colors in the room around you',
  'Take a slow sip of water or wiggle your toes',
];

/**
 * Neurodiversity-affirming Calm Corner available anytime during puzzles or Playroom.
 * Combines tactile visual breath pacing with interoceptive body-reset ideas.
 */
export function CalmCornerModal({ open, onClose }: CalmCornerModalProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [running, setRunning] = useState(true);
  const [checkedReset, setCheckedReset] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setPhaseIdx(0);
      setRunning(true);
      setCheckedReset(null);
      return;
    }
    if (!running) return;
    const phase = BREATH_PHASES[phaseIdx];
    const timer = window.setTimeout(() => {
      const next = (phaseIdx + 1) % BREATH_PHASES.length;
      setPhaseIdx(next);
      if (next === 0) soundEngine.playBreathPause();
    }, phase.seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [open, running, phaseIdx]);

  const phase = BREATH_PHASES[phaseIdx];
  const reducedMotion =
    typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true';

  return (
    <ModalDialog
      open={open}
      title="Calm Corner"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="btn-quiet"
            onClick={() =>
              soundEngine.speakNow(
                `Let us take a slow breath together. Breathe in slowly for 4 seconds. Hold gently. Blow out like a soft wind.`
              )
            }
          >
            <UiIcon name="sound_on" size={18} />
            <span>Read aloud</span>
          </button>
          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              soundEngine.playTap();
              setRunning((r) => !r);
            }}
          >
            {running ? 'Pause breath' : 'Resume breath'}
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            Ready to play
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', textAlign: 'center' }}>
        <div
          style={{
            width: 156,
            height: 156,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 108,
              height: 108,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #a8e0c2, #4a9b6f)',
              border: '3px solid var(--accent)',
              boxShadow: '0 0 0 12px var(--accent-tint)',
              transform: reducedMotion ? 'none' : `scale(${running ? phase.scale : 1})`,
              transition: reducedMotion ? 'none' : `transform ${phase.seconds}s ease-in-out`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.92rem',
            }}
          >
            {reducedMotion && running ? `${phase.seconds}s` : null}
          </div>
        </div>

        <p style={{ fontSize: '1.14rem', fontWeight: 600, color: 'var(--accent)' }} role="status" aria-live="polite">
          {running ? phase.label : 'Take all the time your body needs.'}
        </p>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'left' }}>
          <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
            Or try a quick body reset:
          </span>
          {BODY_RESETS.map((tip, idx) => (
            <button
              key={tip}
              type="button"
              className={checkedReset === idx ? 'btn-primary' : 'btn-soft'}
              style={{ justifyContent: 'flex-start', minHeight: 42, fontSize: '0.9rem', textAlign: 'left' }}
              onClick={() => {
                soundEngine.playTap();
                setCheckedReset(idx);
              }}
            >
              <span>{checkedReset === idx ? '✓ ' : '• '}{tip}</span>
            </button>
          ))}
        </div>
      </div>
    </ModalDialog>
  );
}
