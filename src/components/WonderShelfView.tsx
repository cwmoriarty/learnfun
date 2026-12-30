import { useEffect, useRef, useState } from 'react';
import type { ThemeId } from '../types/models';
import { WONDER_ITEMS } from '../engine/wonderShelf';
import { WonderMiniatureArt, UiIcon } from './Icons';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

const TOY_MOTION: Record<string, 'spin' | 'swing' | 'hop' | 'pulse'> = {
  top: 'spin',
  windmill: 'spin',
  compass: 'spin',
  kite_spool: 'spin',
  pendulum: 'swing',
  bell: 'swing',
  chime_tube: 'swing',
  wooden_bird: 'hop',
  owl_doll: 'hop',
  tangram_cat: 'hop',
  boat_fold: 'hop',
  train_stamp: 'hop',
  abacus: 'pulse',
  prisma: 'pulse',
  kaleidoscope: 'pulse',
  rings: 'pulse',
  sundial: 'pulse',
  tuning_fork: 'pulse',
};

interface WonderShelfViewProps {
  ownedIds: string[];
  theme?: ThemeId;
  onBack: () => void;
}

export function WonderShelfView({ ownedIds, theme = 'montessori', onBack }: WonderShelfViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const ownedSet = new Set(ownedIds);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handlePoke = (id: string, chimeHz: number) => {
    soundEngine.playTone(chimeHz, 0.34, 0.065);
    setActiveId(id);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setActiveId((cur) => (cur === id ? null : cur));
    }, 620);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <div className="stage-header">
        <button type="button" className="btn-quiet" onClick={onBack}>
          <UiIcon name="back" />
          <span>Back</span>
        </button>
        <div style={{ textAlign: 'right' }}>
          <h1 style={{ fontSize: '1.35rem' }}>Toy shelf</h1>
          <p className="tabular" style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            {ownedIds.length} of {WONDER_ITEMS.length} toys
          </p>
        </div>
      </div>

      {theme === 'kawaii70s' && (
        <KawaiiGuideBubble
          theme={theme}
          character="tama"
          mood={ownedIds.length > 0 ? 'happy' : 'guide'}
          compact
          message={
            ownedIds.length > 0
              ? 'Tap any toy on the shelf to play its sound!'
              : 'Fill your marble jar in puzzles to find your first toy!'
          }
        />
      )}

      <div
        className="tray"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        {WONDER_ITEMS.map((item) => {
          const owned = ownedSet.has(item.id);
          const animating = activeId === item.id;
          const motion = TOY_MOTION[item.id] ?? 'pulse';
          return (
            <button
              key={item.id}
              type="button"
              disabled={!owned}
              onClick={() => handlePoke(item.id, item.chimeHz)}
              aria-label={owned ? `${item.name}, ${item.material}. Tap to play.` : 'Toy waiting on shelf'}
              style={{
                flexDirection: 'column',
                padding: 'var(--space-4)',
                minBlockSize: 148,
                background: owned ? 'var(--surface-raised)' : 'var(--surface)',
                opacity: owned ? 1 : 0.45,
              }}
            >
              {owned ? (
                <>
                  <div className={animating ? `toy-anim-${motion}` : undefined}>
                    <WonderMiniatureArt id={item.id} size={62} />
                  </div>
                  <span style={{ fontWeight: 500, fontSize: '0.92rem' }}>{item.name}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{item.material}</span>
                </>
              ) : (
                <>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: '50%',
                      border: '2px dashed var(--border-strong)',
                    }}
                  />
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>Waiting</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
