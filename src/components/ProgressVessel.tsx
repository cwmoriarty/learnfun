import { WonderMiniatureArt } from './Icons';
import { ModalDialog } from './ModalDialog';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { WONDER_ITEMS, type WonderItem } from '../engine/wonderShelf';
import type { ThemeId } from '../types/models';

interface ProgressVesselProps {
  marbleCount: number;
  towardCapsule: number;
  threshold: number;
  shelfCount: number;
  onOpenShelf: () => void;
}

/**
 * learnfun's marble jar that fills strictly on deliberate (non-guessed) solves.
 */
export function ProgressVessel({
  marbleCount,
  towardCapsule,
  threshold,
  shelfCount,
  onOpenShelf,
}: ProgressVesselProps) {
  const allCollected = shelfCount >= WONDER_ITEMS.length;
  const filledCount = allCollected ? Math.min(8, Math.max(5, threshold)) : Math.min(threshold, towardCapsule);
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
        viewBox="0 0 72 86"
        role="img"
        aria-label={`${filledCount} of ${threshold} marbles toward next toy, ${marbleCount} total`}
      >
        {/* Soft jar shelf shadow */}
        <ellipse cx="36" cy="80.5" rx="22" ry="3.2" fill="var(--ink)" opacity="0.1" />
        {/* Tapered wooden cork stopper with subtle grain */}
        <path
          d="M23 6.5 C23 4.5 25 3.5 28 3.5 H44 C47 3.5 49 4.5 49 6.5 L47.2 15.5 H24.8 Z"
          fill="var(--surface-tray-edge)"
          stroke="var(--ink)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M28 7.5 H38 M33 11 H44"
          stroke="var(--ink)"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.32"
        />
        {/* Handcrafted shouldered apothecary glass jar */}
        <path
          d="M22 15.5 H50 C50 19.5 57 21 57 27.5 V66 A12 12 0 0 1 45 78 H27 A12 12 0 0 1 15 66 V27.5 C15 21 22 19.5 22 15.5 Z"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.85"
          strokeLinejoin="round"
        />
        {/* Subtle glass depth tint at base */}
        <path
          d="M17.5 64 C17.5 71 22 75.5 28 75.5 H44 C50 75.5 54.5 71 54.5 64 V68 A9.5 9.5 0 0 1 45 76.5 H27 A9.5 9.5 0 0 1 17.5 68 Z"
          fill="var(--piece-blue)"
          opacity="0.11"
        />
        {/* Glass collar lip & twine highlight */}
        <rect
          x="19.5"
          y="14"
          width="33"
          height="4.4"
          rx="2.2"
          fill="var(--surface-raised)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        {/* Earned glossy marbles resting inside */}
        {Array.from({ length: filledCount }).map((_, idx) => {
          const pos = marblePositions[idx % marblePositions.length];
          return (
            <g key={idx}>
              <circle
                cx={pos.cx + 2}
                cy={pos.cy + 4}
                r="6.2"
                fill={marbleColors[idx % marbleColors.length]}
                stroke="var(--ink)"
                strokeWidth="1.45"
              />
              <circle
                cx={pos.cx}
                cy={pos.cy + 2}
                r="1.65"
                fill="#fdf8ee"
                opacity="0.82"
              />
            </g>
          );
        })}
        {/* Curved specular glass sheen */}
        <path
          d="M21 28 V62 C21 66 23 68.5 25.5 70"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.72"
        />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
        <div style={{ fontWeight: 600, fontSize: '1.02rem' }}>Marble jar</div>
        <div className="tabular" style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          {allCollected
            ? `${marbleCount} total marbles · Full shelf`
            : `${filledCount} of ${threshold} to a new toy`}
        </div>
        <div style={{ marginTop: '4px' }}>
          <button
            type="button"
            className="btn-soft"
            style={{ minHeight: 38, paddingInline: 14, fontSize: '0.9rem' }}
            onClick={onOpenShelf}
          >
            Toy shelf ({shelfCount}/{WONDER_ITEMS.length})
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
