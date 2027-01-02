import { useEffect, useId, useRef } from 'react';
import type { AdventureWorld } from '../engine/worlds';
import { WorldBackdrop, WorldEmblem } from './WorldArt';
import { UiIcon } from './Icons';
import { soundEngine } from '../engine/audio';

interface WorldPassportModalProps {
  open: boolean;
  world: AdventureWorld;
  completedQuestIds: string[];
  totalSolves: number;
  onStampQuest: (questId: string) => void;
  onClose: () => void;
}

/**
 * Native <dialog> World Passport & Co-Play Tabletop Quest stamper.
 * Lets parent and child explore the current world's real-world off-screen quests
 * and stamp completed quests together (+1 bonus marble per quest).
 */
export function WorldPassportModal({
  open,
  world,
  completedQuestIds,
  totalSolves,
  onStampQuest,
  onClose,
}: WorldPassportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const stampedSet = new Set(completedQuestIds);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive enhancement fallback for light-dismiss when browser lacks <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open || 'closedBy' in HTMLDialogElement.prototype) return;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="native-modal passport-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div className="passport-hero" style={{ background: world.tint, borderColor: world.border }}>
        <WorldBackdrop id={world.id} intensity="card" />
        <div className="passport-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <WorldEmblem id={world.id} size={36} />
            <div>
              <h1 id={titleId} style={{ fontSize: '1.35rem', color: world.accent }}>
                {world.name}
              </h1>
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{world.tagline}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn-quiet passport-close-btn"
            aria-label="Close passport"
            autoFocus
            onClick={() => dialogRef.current?.close()}
          >
            <UiIcon name="close" size={20} />
          </button>
        </div>
      </div>

      <div className="passport-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1.02rem' }}>Tabletop Co-Play Quests</h2>
          <span className="tabular" style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            {totalSolves} thoughtful solves
          </span>
        </div>

        <div className="passport-quest-list">
          {world.offScreenQuests.map((q, idx) => {
            const questId = `${world.id}:${idx}`;
            const stamped = stampedSet.has(questId);
            return (
              <div key={questId} className={`passport-quest-card ${stamped ? 'stamped' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{q.title}</strong>
                  <span className="passport-skill-tag">{q.skill}</span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                  {q.prompt}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn-quiet"
                    style={{ minHeight: 34, paddingInline: 10, fontSize: '0.82rem' }}
                    onClick={() => soundEngine.speakNow(`${q.title}. ${q.prompt}`)}
                  >
                    <UiIcon name="sound_on" size={16} />
                    <span>Read</span>
                  </button>
                  <button
                    type="button"
                    className={stamped ? 'btn-soft' : 'btn-primary'}
                    style={{ minHeight: 36, paddingInline: 14, fontSize: '0.86rem' }}
                    disabled={stamped}
                    onClick={() => {
                      soundEngine.playSuccess();
                      onStampQuest(questId);
                    }}
                  >
                    <UiIcon name="check" size={16} />
                    <span>{stamped ? 'Stamped (+1 marble)' : 'We did this! (+1 marble)'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="passport-footer">
        <button
          type="button"
          className="btn-primary"
          onClick={() => dialogRef.current?.close()}
        >
          Back to Playroom
        </button>
      </div>
    </dialog>
  );
}

interface WorldUnlockDialogProps {
  world: AdventureWorld | null;
  onExplore: (world: AdventureWorld) => void;
  onClose: () => void;
}

/**
 * Celebratory native <dialog> shown when a child unlocks a new Adventure World
 * (at 12, 30, 55, 90, or 135 thoughtful solves).
 */
export function WorldUnlockDialog({ world, onExplore, onClose }: WorldUnlockDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (world) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [world]);

  return (
    <dialog
      ref={dialogRef}
      className="native-modal passport-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      {world && (
        <>
          <div className="passport-hero" style={{ background: world.tint, borderColor: world.border }}>
            <WorldBackdrop id={world.id} intensity="card" />
            <div className="passport-hero-content" style={{ justifyContent: 'center', textAlign: 'center', flexDirection: 'column', gap: 10 }}>
              <WorldEmblem id={world.id} size={56} />
              <div>
                <h1 id={titleId} style={{ fontSize: '1.45rem', color: world.accent }}>
                  New world unlocked: {world.name}!
                </h1>
                <p style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                  {world.tagline}
                </p>
              </div>
            </div>
          </div>
          <div className="passport-body" style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)' }}>
              Your thoughtful puzzle solving opened a new landscape with fresh chimes and 3 tabletop quests.
            </p>
          </div>
          <div className="passport-footer">
            <button type="button" className="btn-quiet" onClick={() => dialogRef.current?.close()}>
              Later
            </button>
            <button
              type="button"
              className="btn-primary"
              autoFocus
              onClick={() => {
                soundEngine.playCapsuleReveal();
                onExplore(world);
              }}
            >
              Explore {world.shortName}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
