import { WonderMiniatureArt } from './Icons';
import { ModalDialog } from './ModalDialog';
import { KawaiiGuideBubble } from './KawaiiGuide';
import type { WonderItem } from '../engine/wonderShelf';
import type { ThemeId } from '../types/models';

interface ProgressVesselProps {
  marbleCount: number;
  towardCapsule: number;
  threshold: number;
  shelfCount: number;
  onOpenShelf: () => void;
}

/**
 * learnfun's marble jar that fills on deliberate (non-guessed) solves.
 * strictly on deliberate (non-guessed) solves.
 */
export function ProgressVessel({
  marbleCount,
  towardCapsule,
  threshold,
  shelfCount,
  onOpenShelf,
}: ProgressVesselProps) {
  const filledCount = Math.min(threshold, towardCapsule);
  const marbleColors = [
    'var(--accent)',
    'var(--piece-yellow)',
    'var(--piece-blue)',
    'var(--piece-red)',
    'var(--piece-orange)',
    'var(--piece-purple)',
    'var(--accent)',
  ];

  // Position marbles neatly resting at the bottom of the vessel
  const marblePositions = [
    { cx: 22, cy: 62 },
    { cx: 34, cy: 62 },
    { cx: 46, cy: 62 },
    { cx: 28, cy: 50 },
    { cx: 40, cy: 50 },
    { cx: 22, cy: 38 },
    { cx: 34, cy: 38 },
    { cx: 46, cy: 38 },
  ];

  return (
    <div className="vessel-card">
      <svg
        className="vessel-jar"
        viewBox="0 0 68 82"
        role="img"
        aria-label={`${filledCount} of ${threshold} marbles toward next toy, ${marbleCount} total`}
      >
        <rect
          x="18"
          y="4"
          width="32"
          height="8"
          rx="3"
          fill="var(--surface-tray-edge)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <path
          d="M14 14 H54 V66 A10 10 0 0 1 44 76 H24 A10 10 0 0 1 14 66 Z"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        {Array.from({ length: filledCount }).map((_, idx) => {
          const pos = marblePositions[idx % marblePositions.length];
          return (
            <circle
              key={idx}
              cx={pos.cx}
              cy={pos.cy}
              r="6.2"
              fill={marbleColors[idx % marbleColors.length]}
              stroke="var(--ink)"
              strokeWidth="1.2"
            />
          );
        })}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        <div style={{ fontWeight: 500, fontSize: '1.14rem' }}>Marble jar</div>
        <div className="tabular" style={{ fontSize: '0.96rem', color: 'var(--ink-secondary)' }}>
          {filledCount} of {threshold} to a new toy
        </div>
        <div style={{ marginTop: '6px' }}>
          <button type="button" className="btn-soft" style={{ minHeight: 48, paddingInline: 18 }} onClick={onOpenShelf}>
            Toy shelf ({shelfCount})
          </button>
        </div>
      </div>
    </div>
  );
}

interface CapsuleRevealDialogProps {
  item: WonderItem | null;
  theme?: ThemeId;
  inActiveSession?: boolean;
  onClose: () => void;
  onVisitShelf: () => void;
}

export function CapsuleRevealDialog({
  item,
  theme = 'montessori',
  inActiveSession = false,
  onClose,
  onVisitShelf,
}: CapsuleRevealDialogProps) {
  const isKawaii = theme === 'kawaii70s';
  return (
    <ModalDialog
      open={item !== null}
      title="A new toy for your shelf"
      onClose={onClose}
      footer={
        inActiveSession ? (
          <button type="button" className="btn-primary" onClick={onClose}>
            Keep playing
          </button>
        ) : (
          <>
            <button type="button" className="btn-quiet" onClick={onClose}>
              Keep playing
            </button>
            <button type="button" className="btn-primary" onClick={onVisitShelf}>
              See toy shelf
            </button>
          </>
        )
      }
    >
      {item ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 'var(--space-3)',
            paddingBlock: 'var(--space-2)',
          }}
        >
          <div
            className="tray"
            style={{
              width: 152,
              height: 152,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <WonderMiniatureArt id={item.id} size={108} />
          </div>
          <div>
            <h2 style={{ marginBottom: 4 }}>{item.name}</h2>
            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
              {item.material} · {item.interactionNote}
            </p>
          </div>
          {isKawaii ? (
            <KawaiiGuideBubble
              theme={theme}
              character="momo"
              mood="happy"
              tone="good"
              compact
              message={
                inActiveSession
                  ? 'Yay! Your new toy is waiting on the shelf!'
                  : 'Yay! You earned a new toy by thinking carefully!'
              }
            />
          ) : (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
              {inActiveSession
                ? 'It is waiting on your toy shelf.'
                : 'Earned by taking your time to think.'}
            </p>
          )}
        </div>
      ) : null}
    </ModalDialog>
  );
}
