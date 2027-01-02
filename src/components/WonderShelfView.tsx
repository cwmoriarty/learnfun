import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ThemeId } from '../types/models';
import { WONDER_ITEMS } from '../engine/wonderShelf';
import { WonderMiniatureArt, UiIcon } from './Icons';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

type RoamStyle = 'soar' | 'spiral' | 'hop' | 'sail' | 'float';

const TOY_ROAM_STYLE: Record<string, RoamStyle> = {
  crane: 'soar',
  kite_spool: 'soar',
  mobile: 'soar',
  star_wheel: 'soar',
  top: 'spiral',
  windmill: 'spiral',
  compass: 'spiral',
  brass_orrery: 'spiral',
  snow_globe: 'spiral',
  owl_doll: 'hop',
  tangram_cat: 'hop',
  train_stamp: 'hop',
  rings: 'hop',
  daisy_press: 'hop',
  boat_fold: 'sail',
  pendulum: 'sail',
  bell: 'sail',
  conch_shell: 'sail',
  spyglass: 'sail',
  prism: 'float',
  abacus: 'float',
  kalimba: 'float',
  sundial: 'float',
  tuning_fork: 'float',
  honey_jar: 'float',
  ice_crystal: 'float',
  pearl_clam: 'float',
  sea_glass: 'float',
  aurora_prism: 'float',
  moon_lantern: 'float',
};

const SPARKLE_COLORS = ['#f5c754', '#74c69d', '#7da8d6', '#f59aa0', '#e99b52'];

interface RoamingToy {
  uid: number;
  toyId: string;
  style: RoamStyle;
  startX: number;
  startY: number;
  dir: 1 | -1;
  startedAt: number;
  durationMs: number;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  trails: Array<{ x: number; y: number; color: string; opacity: number; size: number }>;
}

interface WonderShelfViewProps {
  ownedIds: string[];
  theme?: ThemeId;
  onBack: () => void;
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function computeRoamPose(
  roam: RoamingToy,
  t: number,
  vw: number,
  vh: number
): { x: number; y: number; rotation: number; scaleX: number; scaleY: number } {
  const { startX, startY, dir, style } = roam;
  // Envelope goes 0 -> 1 -> 0 smoothly so the toy launches from and returns to its exact shelf spot
  const env = Math.sin(Math.PI * t);
  const cx = vw * 0.5;
  const cy = vh * 0.48;
  const rx = Math.min(vw * 0.38, 420);
  const ry = Math.min(vh * 0.33, 250);

  if (style === 'soar') {
    // Graceful figure-8 flight across the viewport
    const angle = t * Math.PI * 2;
    const targetX = cx + Math.sin(angle) * rx * dir;
    const targetY = cy - Math.sin(angle * 2) * ry * 0.65;
    const blend = Math.pow(env, 0.7);
    const x = startX + (targetX - startX) * blend;
    const y = startY + (targetY - startY) * blend;
    const rotation = Math.cos(angle) * 22 * dir;
    const flap = 1 + Math.sin(t * Math.PI * 12) * 0.08 * env;
    return { x, y, rotation, scaleX: 1 + 0.35 * env, scaleY: (1 + 0.35 * env) * flap };
  }

  if (style === 'spiral') {
    // Wide whirling orbit around the screen while spinning fast
    const angle = t * Math.PI * 2.5 * dir - Math.PI * 0.5;
    const orbitX = cx + Math.cos(angle) * rx * 0.85;
    const orbitY = cy + Math.sin(angle) * ry * 0.85;
    const blend = Math.pow(env, 0.65);
    const x = startX + (orbitX - startX) * blend;
    const y = startY + (orbitY - startY) * blend;
    const rotation = t * 1080 * dir;
    const s = 1 + 0.38 * env;
    return { x, y, rotation, scaleX: s, scaleY: s };
  }

  if (style === 'hop') {
    // 5 joyful parabolic hops across the screen and back with squash & stretch
    const hops = 5;
    const hopPhase = (t * hops) % 1;
    const hopArc = Math.sin(hopPhase * Math.PI);
    const sweep = Math.sin(t * Math.PI * 2) * rx * 0.88 * dir;
    const targetX = cx + sweep;
    const targetY = cy + ry * 0.25 - hopArc * Math.min(180, vh * 0.24);
    const blend = Math.pow(env, 0.6);
    const x = startX + (targetX - startX) * blend;
    const y = startY + (targetY - startY) * blend - hopArc * 26;
    const stretch = 1 + (hopArc - 0.35) * 0.16 * env;
    const squash = 1 / Math.sqrt(Math.max(0.82, stretch));
    const baseScale = 1 + 0.32 * env;
    const rotation = Math.cos(t * Math.PI * 2) * 14 * dir * env;
    return { x, y, rotation, scaleX: baseScale * squash, scaleY: baseScale * stretch };
  }

  if (style === 'sail') {
    // Smooth sine-wave cruise across the screen with gentle rocking
    const waveX = cx + Math.sin(t * Math.PI * 2) * rx * 0.92 * dir;
    const waveY = cy + Math.sin(t * Math.PI * 6) * 58;
    const blend = Math.pow(env, 0.65);
    const x = startX + (waveX - startX) * blend;
    const y = startY + (waveY - startY) * blend;
    const rotation = Math.cos(t * Math.PI * 6) * 18 * dir * env;
    const s = 1 + 0.35 * env;
    return { x, y, rotation, scaleX: s, scaleY: s };
  }

  // 'float': dreamy looping arc upward and around the room
  const eased = easeInOutSine(t);
  const angle = eased * Math.PI * 2 * dir;
  const targetX = cx + Math.sin(angle) * rx * 0.78;
  const targetY = cy - Math.cos(angle) * ry * 0.78;
  const blend = Math.pow(env, 0.65);
  const x = startX + (targetX - startX) * blend;
  const y = startY + (targetY - startY) * blend;
  const rotation = Math.sin(t * Math.PI * 4) * 16 * dir * env;
  const pulse = 1 + 0.36 * env + Math.sin(t * Math.PI * 8) * 0.06 * env;
  return { x, y, rotation, scaleX: pulse, scaleY: pulse };
}

export function WonderShelfView({ ownedIds, theme = 'montessori', onBack }: WonderShelfViewProps) {
  const [roaming, setRoaming] = useState<RoamingToy[]>([]);
  const [reducedActiveId, setReducedActiveId] = useState<string | null>(null);
  const reducedTimerRef = useRef<number | null>(null);
  const uidCounterRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const ownedSet = new Set(ownedIds);

  useEffect(() => {
    return () => {
      if (reducedTimerRef.current !== null) window.clearTimeout(reducedTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (roaming.length === 0) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = () => {
      const now = Date.now();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setRoaming((prev) => {
        const next: RoamingToy[] = [];
        for (const r of prev) {
          const t = (now - r.startedAt) / r.durationMs;
          if (t >= 1) continue;
          const pose = computeRoamPose(r, Math.max(0, t), vw, vh);
          const trails = r.trails
            .map((p) => ({ ...p, opacity: p.opacity - 0.04 }))
            .filter((p) => p.opacity > 0.04);
          if (
            trails.length === 0 ||
            Math.hypot(pose.x - trails[trails.length - 1].x, pose.y - trails[trails.length - 1].y) > 20
          ) {
            trails.push({
              x: pose.x + (Math.random() - 0.5) * 16,
              y: pose.y + (Math.random() - 0.5) * 16,
              color: SPARKLE_COLORS[(r.uid + trails.length) % SPARKLE_COLORS.length],
              opacity: 0.9,
              size: 7 + ((r.uid + trails.length) % 4) * 2.5,
            });
          }
          next.push({ ...r, ...pose, trails: trails.slice(-16) });
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [roaming.length > 0]);

  const handlePoke = (id: string, chimeHz: number, el: HTMLButtonElement) => {
    soundEngine.playTone(chimeHz, 0.44, 0.072);
    soundEngine.triggerHaptic('light');

    const prefersReduced = document.documentElement.dataset.reducedMotion === 'true';

    if (prefersReduced) {
      setReducedActiveId(id);
      if (reducedTimerRef.current !== null) window.clearTimeout(reducedTimerRef.current);
      reducedTimerRef.current = window.setTimeout(() => {
        reducedTimerRef.current = null;
        setReducedActiveId((cur) => (cur === id ? null : cur));
      }, 620);
      return;
    }

    const rect = el.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    const uid = uidCounterRef.current++;
    const dir: 1 | -1 = uid % 2 === 0 ? 1 : -1;
    const style = TOY_ROAM_STYLE[id] ?? 'float';

    const newRoam: RoamingToy = {
      uid,
      toyId: id,
      style,
      startX,
      startY,
      dir,
      startedAt: Date.now(),
      durationMs: 2600,
      x: startX,
      y: startY,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      trails: [],
    };

    setRoaming((prev) => [...prev.filter((r) => r.toyId !== id), newRoam]);
  };

  const roamingIds = new Set(roaming.map((r) => r.toyId));

  return (
    <div className="wonder-shelf-view">
      <div className="stage-header">
        <button
          type="button"
          className="home-icon-btn"
          onClick={onBack}
          aria-label="Playroom"
          title="Playroom"
        >
          <UiIcon name="home" size={22} />
        </button>
        <div style={{ textAlign: 'right' }}>
          <h1 style={{ fontSize: '1.3rem' }}>Toy shelf</h1>
          <p className="tabular" style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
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
              ? 'Tap any toy to watch it zoom around the screen!'
              : 'Fill your marble jar in puzzles to find your first toy!'
          }
        />
      )}

      <div className="tray wonder-shelf-grid">
        {WONDER_ITEMS.map((item) => {
          const owned = ownedSet.has(item.id);
          const isRoaming = roamingIds.has(item.id);
          const isReducedAnimating = reducedActiveId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`wonder-shelf-tile ${owned ? 'owned' : 'locked'} ${isRoaming ? 'roaming' : ''}`}
              disabled={!owned}
              onClick={(e) => handlePoke(item.id, item.chimeHz, e.currentTarget)}
              aria-label={owned ? `${item.name}, ${item.material}. Tap to animate.` : 'Toy waiting on shelf'}
            >
              {owned ? (
                <>
                  <div
                    className={isReducedAnimating ? 'toy-anim-pulse' : undefined}
                    style={{ opacity: isRoaming ? 0.22 : 1, transition: 'opacity 180ms ease' }}
                  >
                    <WonderMiniatureArt id={item.id} size={64} />
                  </div>
                  <span style={{ fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.2 }}>{item.name}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{item.material}</span>
                </>
              ) : (
                <>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      border: '2px dashed var(--border-strong)',
                    }}
                  />
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>Waiting</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Full-viewport portal overlay for toys animating around the screen */}
      {roaming.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="roaming-toy-layer" aria-hidden="true">
            {roaming.map((r) => (
              <div key={r.uid}>
                {r.trails.map((p, idx) => (
                  <span
                    key={idx}
                    className="roaming-toy-sparkle"
                    style={{
                      left: p.x,
                      top: p.y,
                      width: p.size,
                      height: p.size,
                      background: p.color,
                      opacity: p.opacity,
                    }}
                  />
                ))}
                <div
                  className="roaming-toy-actor"
                  style={{
                    transform: `translate3d(${r.x}px, ${r.y}px, 0) translate(-50%, -50%) rotate(${r.rotation.toFixed(1)}deg) scale(${r.scaleX.toFixed(3)}, ${r.scaleY.toFixed(3)})`,
                  }}
                >
                  <WonderMiniatureArt id={r.toyId} size={108} />
                </div>
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
