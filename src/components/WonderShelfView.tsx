import { useState } from 'react';
import { WONDER_ITEMS } from '../engine/wonderShelf';
import { WonderMiniatureArt, UiIcon } from './Icons';
import { soundEngine } from '../engine/audio';

interface WonderShelfViewProps {
  ownedIds: string[];
  onBack: () => void;
}

export function WonderShelfView({ ownedIds, onBack }: WonderShelfViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const ownedSet = new Set(ownedIds);

  const handlePoke = (id: string, chimeHz: number) => {
    soundEngine.playTone(chimeHz, 0.34, 0.065);
    setActiveId(id);
    window.setTimeout(() => setActiveId((cur) => (cur === id ? null : cur)), 500);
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
          return (
            <button
              key={item.id}
              type="button"
              disabled={!owned}
              onClick={() => handlePoke(item.id, item.chimeHz)}
              style={{
                flexDirection: 'column',
                padding: 'var(--space-4)',
                minBlockSize: 148,
                background: owned ? 'var(--surface-raised)' : 'var(--surface)',
                opacity: owned ? 1 : 0.45,
                transform: animating ? 'rotate(-5deg) scale(1.04)' : undefined,
              }}
            >
              {owned ? (
                <>
                  <WonderMiniatureArt id={item.id} size={62} />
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
