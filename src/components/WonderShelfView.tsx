import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ThemeId } from '../types/models';
import { WONDER_ITEMS, type WonderItem } from '../engine/wonderShelf';
import { WonderMiniatureArt, UiIcon } from './Icons';
import { KawaiiGuideBubble } from './KawaiiGuide';
import { soundEngine } from '../engine/audio';

const KEEPY_UPPY_GOAL = 8;
const SPARKLE_COLORS = ['#f5c754', '#74c69d', '#7da8d6', '#f59aa0', '#e99b52'];

interface SparkleParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface KeepyUppyPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vr: number;
  scaleX: number;
  scaleY: number;
  floorY: number;
  ceilY: number;
  active: boolean;
  landed: boolean;
  sparkles: SparkleParticle[];
}

interface WonderShelfViewProps {
  ownedIds: string[];
  theme?: ThemeId;
  onEarnBonusMarble?: () => void;
  onBack: () => void;
}

export function WonderShelfView({
  ownedIds,
  theme = 'montessori',
  onEarnBonusMarble,
  onBack,
}: WonderShelfViewProps) {
  const [activeToy, setActiveToy] = useState<WonderItem | null>(null);
  const [bounces, setBounces] = useState(0);
  const [bestBounces, setBestBounces] = useState(0);
  const [landed, setLanded] = useState(false);
  const [earnedThisRound, setEarnedThisRound] = useState(false);
  const [awardedToyIds, setAwardedToyIds] = useState<Set<string>>(() => new Set());
  const [announcement, setAnnouncement] = useState('');

  const actorRef = useRef<HTMLButtonElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const sparkleLayerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const pointerHandledRef = useRef(false);
  const bouncesRef = useRef(0);
  const sparkleIdRef = useRef(1);
  const awardedRef = useRef<Set<string>>(awardedToyIds);
  awardedRef.current = awardedToyIds;

  const physRef = useRef<KeepyUppyPhysics>({
    x: 400,
    y: 300,
    vx: 0,
    vy: 0,
    rotation: 0,
    vr: 0,
    scaleX: 1,
    scaleY: 1,
    floorY: 640,
    ceilY: 118,
    active: false,
    landed: false,
    sparkles: [],
  });

  const ownedSet = new Set(ownedIds);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const spawnSparkles = (x: number, y: number, count: number) => {
    const p = physRef.current;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 90 + Math.random() * 190;
      p.sparkles.push({
        id: sparkleIdRef.current++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        size: 7 + (i % 4) * 2.5,
        life: 1,
      });
    }
    if (p.sparkles.length > 42) {
      p.sparkles = p.sparkles.slice(-42);
    }
  };

  const renderPhysicsDom = () => {
    const p = physRef.current;
    if (actorRef.current) {
      actorRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${p.rotation.toFixed(1)}deg) scale(${p.scaleX.toFixed(3)}, ${p.scaleY.toFixed(3)})`;
    }
    if (shadowRef.current) {
      const heightRatio = Math.max(0, Math.min(1, (p.floorY - p.y) / Math.max(120, p.floorY - p.ceilY)));
      const shadowScale = 1.05 - heightRatio * 0.62;
      const shadowOpacity = 0.28 - heightRatio * 0.19;
      shadowRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.floorY + 38).toFixed(1)}px, 0) translate(-50%, -50%) scale(${shadowScale.toFixed(3)})`;
      shadowRef.current.style.opacity = shadowOpacity.toFixed(3);
    }
    if (sparkleLayerRef.current) {
      let html = '';
      for (const s of p.sparkles) {
        html += `<span class="roaming-toy-sparkle" style="left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px;width:${s.size}px;height:${s.size}px;background:${s.color};opacity:${s.life.toFixed(2)}"></span>`;
      }
      sparkleLayerRef.current.innerHTML = html;
    }
  };

  // Run 60fps Keepy Uppy balloon-like physics while a toy is active
  useEffect(() => {
    if (!activeToy) {
      stopLoop();
      return;
    }

    const prefersReduced =
      typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true';
    const gravity = prefersReduced ? 220 : 380;
    const maxFallSpeed = prefersReduced ? 185 : 300;

    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const p = physRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      p.floorY = Math.max(260, vh - 86);
      p.ceilY = 118;
      const minX = 76;
      const maxX = Math.max(minX + 40, vw - 76);

      if (!p.landed) {
        p.vy = Math.min(maxFallSpeed, p.vy + gravity * dt);
        // Gentle air drag keeps sideways drifts calm and catchable for ages 4-10
        p.vx *= Math.pow(0.986, dt * 60);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;
        p.vr *= Math.pow(0.975, dt * 60);

        // Soft elastic bounce off side walls & top edge
        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx) * 0.78 + 30;
          p.vr = prefersReduced ? 0 : 80;
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx) * 0.78 - 30;
          p.vr = prefersReduced ? 0 : -80;
        }
        if (p.y < p.ceilY) {
          p.y = p.ceilY;
          p.vy = Math.abs(p.vy) * 0.45;
        }

        // Gently relax squash-and-stretch back toward 1.0
        p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 11);
        p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 11);

        // Floor landing check
        if (p.y >= p.floorY) {
          p.y = p.floorY;
          p.vx = 0;
          p.vy = 0;
          p.vr = 0;
          p.rotation = 0;
          p.scaleX = 1.18;
          p.scaleY = 0.84;
          p.landed = true;
          soundEngine.playNeutralTryAgain();
          setLanded(true);
        }
      } else {
        p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 10);
        p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 10);
      }

      // Update sparkle particles
      for (const s of p.sparkles) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 260 * dt;
        s.life -= dt * 1.9;
      }
      p.sparkles = p.sparkles.filter((s) => s.life > 0.04);

      renderPhysicsDom();
      rafRef.current = window.requestAnimationFrame(tick);
    };

    renderPhysicsDom();
    rafRef.current = window.requestAnimationFrame(tick);
    return () => stopLoop();
  }, [activeToy, stopLoop]);

  // Escape closes Keepy Uppy cleanly
  useEffect(() => {
    if (!activeToy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveToy(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeToy]);

  const launchToyKeepyUppy = (item: WonderItem, originEl: HTMLButtonElement) => {
    const rect = originEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const startX = Math.max(96, Math.min(vw - 96, rect.left + rect.width / 2));
    const startY = Math.max(180, Math.min(vh * 0.62, rect.top + rect.height / 2));
    const prefersReduced = document.documentElement.dataset.reducedMotion === 'true';
    const towardCenter = (vw * 0.5 - startX) * 0.55;

    physRef.current = {
      x: startX,
      y: startY,
      vx: Math.max(-170, Math.min(170, towardCenter)),
      vy: prefersReduced ? -260 : -460,
      rotation: 0,
      vr: prefersReduced ? 0 : towardCenter >= 0 ? 70 : -70,
      scaleX: 0.88,
      scaleY: 1.16,
      floorY: Math.max(260, vh - 86),
      ceilY: 118,
      active: true,
      landed: false,
      sparkles: [],
    };
    spawnSparkles(startX, startY, 10);

    soundEngine.playTone(item.chimeHz, 0.44, 0.072);
    soundEngine.triggerHaptic('light');
    bouncesRef.current = 0;
    setBounces(0);
    setLanded(false);
    setEarnedThisRound(false);
    setAnnouncement(`Keepy Uppy started with ${item.name}. Keep tapping to bounce it ${KEEPY_UPPY_GOAL} times!`);
    setActiveToy(item);
  };

  const bounceActiveToy = (clientX?: number) => {
    if (!activeToy) return;
    const p = physRef.current;
    const prefersReduced = document.documentElement.dataset.reducedMotion === 'true';
    const vw = window.innerWidth;

    if (p.landed) {
      // Tapping a landed toy restarts a fresh Keepy Uppy round immediately
      p.landed = false;
      p.vy = prefersReduced ? -270 : -480;
      p.vx = ((vw * 0.5 - p.x) * 0.35) + (Math.random() - 0.5) * 90;
      p.vr = prefersReduced ? 0 : (Math.random() - 0.5) * 140;
      p.scaleX = 1.2;
      p.scaleY = 0.82;
      spawnSparkles(p.x, p.y, 10);
      soundEngine.playTone(activeToy.chimeHz, 0.38, 0.068);
      soundEngine.triggerHaptic('light');
      bouncesRef.current = 1;
      setBounces(1);
      setLanded(false);
      setEarnedThisRound(false);
      setAnnouncement('1 bounce! Keep it up!');
      return;
    }

    // Directional balloon-like tap physics: tap left side -> nudges right, tap right -> nudges left
    const offsetX = clientX !== undefined ? clientX - p.x : (Math.random() - 0.5) * 32;
    const nudgeX = Math.max(-220, Math.min(220, -offsetX * 3.6 + (Math.random() - 0.5) * 48));

    p.vy = prefersReduced ? -275 : -(455 + Math.random() * 55);
    p.vx = p.vx * 0.35 + nudgeX;
    p.vr = prefersReduced ? 0 : Math.max(-210, Math.min(210, nudgeX * 0.85));
    p.scaleX = 1.22;
    p.scaleY = 0.8;

    const nextBounces = bouncesRef.current + 1;
    bouncesRef.current = nextBounces;
    setBounces(nextBounces);
    setBestBounces((b) => Math.max(b, nextBounces));
    spawnSparkles(p.x, p.y, nextBounces === KEEPY_UPPY_GOAL ? 20 : 9);

    if (nextBounces === KEEPY_UPPY_GOAL && !awardedRef.current.has(activeToy.id)) {
      const nextAwarded = new Set(awardedRef.current);
      nextAwarded.add(activeToy.id);
      awardedRef.current = nextAwarded;
      setAwardedToyIds(nextAwarded);
      setEarnedThisRound(true);
      soundEngine.playCapsuleReveal();
      soundEngine.triggerHaptic('success');
      onEarnBonusMarble?.();
      setAnnouncement(`${KEEPY_UPPY_GOAL} bounces! You earned a bonus marble!`);
    } else {
      soundEngine.playStep(nextBounces - 1);
      soundEngine.triggerHaptic('light');
      setAnnouncement(`${nextBounces} ${nextBounces === 1 ? 'bounce' : 'bounces'}`);
    }
  };

  const toyAlreadyAwarded = activeToy ? awardedToyIds.has(activeToy.id) : false;

  return (
    <div className="wonder-shelf-view">
      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>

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
            {ownedIds.length} of {WONDER_ITEMS.length} toys · Tap any toy for Keepy Uppy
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
              ? `Tap any toy to play Keepy Uppy — ${KEEPY_UPPY_GOAL} bounces wins a bonus marble!`
              : 'Fill your marble jar in puzzles to find your first toy!'
          }
        />
      )}

      <div className="tray wonder-shelf-grid">
        {WONDER_ITEMS.map((item) => {
          const owned = ownedSet.has(item.id);
          const isPlayingThis = activeToy?.id === item.id;
          const gotBonus = awardedToyIds.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`wonder-shelf-tile ${owned ? 'owned' : 'locked'} ${isPlayingThis ? 'roaming' : ''}`}
              disabled={!owned}
              onClick={(e) => launchToyKeepyUppy(item, e.currentTarget)}
              aria-label={
                owned
                  ? `${item.name}, ${item.material}. Tap to play Keepy Uppy.`
                  : 'Toy waiting on shelf'
              }
            >
              {owned ? (
                <>
                  {gotBonus && (
                    <span className="keepy-uppy-star-badge" title="Bonus marble earned" aria-hidden="true">
                      ★
                    </span>
                  )}
                  <div style={{ opacity: isPlayingThis ? 0.2 : 1, transition: 'opacity 180ms ease' }}>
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

      {/* Full-viewport interactive Keepy Uppy play overlay */}
      {activeToy &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="keepy-uppy-overlay" role="region" aria-label={`Keepy Uppy with ${activeToy.name}`}>
            {/* Soft sunlit floor cushion & toy height shadow */}
            <div className="keepy-uppy-floor" aria-hidden="true" />
            <div ref={shadowRef} className="keepy-uppy-shadow" aria-hidden="true" />
            <div ref={sparkleLayerRef} className="keepy-uppy-sparkles" aria-hidden="true" />

            {/* Top calm HUD pill */}
            <div className="keepy-uppy-hud">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1rem' }}>Keepy Uppy · {activeToy.name}</strong>
                <div className="keepy-uppy-dots" aria-hidden="true">
                  {Array.from({ length: KEEPY_UPPY_GOAL }).map((_, i) => (
                    <span
                      key={i}
                      className={`keepy-uppy-dot ${i < bounces ? 'filled' : ''}`}
                    />
                  ))}
                </div>
                <span className="tabular" style={{ fontWeight: 700, color: 'var(--accent)', fontSize: '0.98rem' }}>
                  {earnedThisRound
                    ? `+1 bonus marble! (${bounces})`
                    : toyAlreadyAwarded
                      ? `${bounces} bounces${bestBounces > 0 ? ` · Best ${bestBounces}` : ''}`
                      : `${Math.min(bounces, KEEPY_UPPY_GOAL)} / ${KEEPY_UPPY_GOAL} for +1 marble`}
                </span>
              </div>
              <button
                type="button"
                className="btn-soft"
                style={{ minHeight: 38, paddingInline: 14, fontSize: '0.88rem' }}
                onClick={() => {
                  soundEngine.playTap();
                  setActiveToy(null);
                }}
              >
                Done
              </button>
            </div>

            {/* Gentle landing banner when the toy touches the floor */}
            {landed && (
              <div className="keepy-uppy-landed-pill" role="status">
                <span>
                  {earnedThisRound
                    ? `Awesome! ${bounces} bounces & +1 bonus marble!`
                    : `${bounces} ${bounces === 1 ? 'bounce' : 'bounces'}! Tap ${activeToy.name} to bounce again.`}
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ minHeight: 38, paddingInline: 14, fontSize: '0.88rem' }}
                  onClick={() => bounceActiveToy()}
                >
                  Bounce again
                </button>
              </div>
            )}

            {/* Interactive bouncing toy button (generous 136px hit target for small hands) */}
            <button
              ref={actorRef}
              type="button"
              className="roaming-toy-actor keepy-uppy-toy-btn"
              aria-label={`Bounce ${activeToy.name} (${bounces} of ${KEEPY_UPPY_GOAL})`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                pointerHandledRef.current = true;
                window.setTimeout(() => {
                  pointerHandledRef.current = false;
                }, 120);
                bounceActiveToy(e.clientX);
              }}
              onClick={() => {
                // Keyboard (Space / Enter) activation path
                if (pointerHandledRef.current) return;
                bounceActiveToy();
              }}
            >
              <WonderMiniatureArt id={activeToy.id} size={108} />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}
