import { useEffect, useRef, useState } from 'react';
import type { ThemeId } from '../../types/models';
import { soundEngine } from '../../engine/audio';

interface Peg {
  x: number;
  y: number;
  r: number;
  noteIdx: number;
  flash: number;
}

interface Ramp {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  flash: number;
}

interface Marble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

type ToolMode = 'drop' | 'move' | 'peg' | 'ramp_r' | 'ramp_l' | 'erase';

const LOGICAL_W = 700;
const LOGICAL_H = 430;
const MAX_PEGS = 24;
const MAX_RAMPS = 12;
const MARBLE_COLORS = ['#2d6a4f', '#c2513d', '#34608c', '#c78f24', '#784f7d', '#cc6d33'];

const INITIAL_PEGS: Peg[] = [
  { x: 200, y: 150, r: 14, noteIdx: 0, flash: 0 },
  { x: 350, y: 150, r: 14, noteIdx: 2, flash: 0 },
  { x: 500, y: 150, r: 14, noteIdx: 4, flash: 0 },
  { x: 275, y: 245, r: 14, noteIdx: 1, flash: 0 },
  { x: 425, y: 245, r: 14, noteIdx: 3, flash: 0 },
  { x: 185, y: 340, r: 14, noteIdx: 5, flash: 0 },
  { x: 350, y: 345, r: 14, noteIdx: 6, flash: 0 },
  { x: 515, y: 340, r: 14, noteIdx: 7, flash: 0 },
];

const INITIAL_RAMPS: Ramp[] = [
  { x1: 86, y1: 82, x2: 196, y2: 112, flash: 0 },
  { x1: 614, y1: 182, x2: 472, y2: 218, flash: 0 },
];

/**
 * Pok Pok–inspired open-ended tactile Marble Chime Pegboard.
 * - Retina devicePixelRatio rendering
 * - Delta-time (dt) physics so 120Hz ProMotion iPads run at identical calm pace to 60Hz screens
 * - Elastic marble-to-marble collisions + pointer-captured dragging of pegs and ramps
 */
export function MarbleChimeBoard({ theme }: { theme: ThemeId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pegsRef = useRef<Peg[]>(INITIAL_PEGS.map((p) => ({ ...p })));
  const rampsRef = useRef<Ramp[]>(INITIAL_RAMPS.map((r) => ({ ...r })));
  const marblesRef = useRef<Marble[]>([]);
  const colorIdxRef = useRef(0);
  const dragRef = useRef<
    | { kind: 'peg'; idx: number }
    | { kind: 'ramp'; idx: number; dx1: number; dy1: number; dx2: number; dy2: number }
    | null
  >(null);

  const [tool, setTool] = useState<ToolMode>('drop');
  const [marbleCount, setMarbleCount] = useState(0);

  const spawnMarble = (x: number, y = 26) => {
    const color = MARBLE_COLORS[colorIdxRef.current % MARBLE_COLORS.length];
    colorIdxRef.current++;
    marblesRef.current.push({
      x: Math.max(24, Math.min(LOGICAL_W - 24, x)),
      y: Math.max(18, Math.min(110, y)),
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0.4,
      r: 12,
      color,
    });
    if (marblesRef.current.length > 26) {
      marblesRef.current.shift();
    }
    setMarbleCount(marblesRef.current.length);
    soundEngine.playTap();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(LOGICAL_W * dpr);
    canvas.height = Math.round(LOGICAL_H * dpr);

    let rafId = 0;
    let lastTime = performance.now();

    const bgColor =
      theme === 'bauhaus' ? '#ffffff' : theme === 'kawaii70s' ? '#fffdf5' : '#fbf8f2';
    const pegFill =
      theme === 'bauhaus' ? '#161616' : theme === 'kawaii70s' ? '#dfa02b' : '#c9a57b';
    const rampStroke =
      theme === 'bauhaus' ? '#1d4e9e' : theme === 'kawaii70s' ? '#227265' : '#9c7850';

    const tick = (now: number) => {
      // Normalize physics to 60fps equivalent (16.667ms) so 120Hz ProMotion iPads stay calm
      const dt = Math.max(0.25, Math.min((now - lastTime) / 16.667, 2));
      lastTime = now;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle guide dots
      ctx.fillStyle = 'rgba(42, 35, 28, 0.08)';
      for (let gx = 40; gx < LOGICAL_W; gx += 40) {
        for (let gy = 40; gy < LOGICAL_H; gy += 40) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const marbles = marblesRef.current;
      const pegs = pegsRef.current;
      const ramps = rampsRef.current;
      const dragFriction = Math.pow(0.996, dt);

      // Marble-to-marble elastic collisions
      for (let i = 0; i < marbles.length; i++) {
        for (let j = i + 1; j < marbles.length; j++) {
          const a = marbles[i];
          const b = marbles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const dvx = b.vx - a.vx;
            const dvy = b.vy - a.vy;
            const relVel = dvx * nx + dvy * ny;
            if (relVel < 0) {
              const impulse = -0.85 * relVel;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;
            }
          }
        }
      }

      let removedAny = false;
      for (let i = marbles.length - 1; i >= 0; i--) {
        const m = marbles[i];
        m.vy += 0.24 * dt;
        m.vx *= dragFriction;
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        // Walls
        if (m.x < m.r + 8) {
          m.x = m.r + 8;
          m.vx = Math.abs(m.vx) * 0.72;
        } else if (m.x > LOGICAL_W - m.r - 8) {
          m.x = LOGICAL_W - m.r - 8;
          m.vx = -Math.abs(m.vx) * 0.72;
        }

        // Peg collisions
        for (const p of pegs) {
          const dx = m.x - p.x;
          const dy = m.y - p.y;
          const dist = Math.hypot(dx, dy);
          const minDist = m.r + p.r;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            m.x = p.x + nx * minDist;
            m.y = p.y + ny * minDist;
            const dot = m.vx * nx + m.vy * ny;
            if (dot < 0) {
              m.vx = (m.vx - 2 * dot * nx) * 0.76 + (Math.random() - 0.5) * 0.3;
              m.vy = (m.vy - 2 * dot * ny) * 0.76;
              if (p.flash <= 0.1) {
                soundEngine.playStep(p.noteIdx);
              }
              p.flash = 1;
            }
          }
        }

        // Ramp segment collisions
        for (const r of ramps) {
          const abx = r.x2 - r.x1;
          const aby = r.y2 - r.y1;
          const abLenSq = abx * abx + aby * aby;
          const t = Math.max(0, Math.min(1, ((m.x - r.x1) * abx + (m.y - r.y1) * aby) / abLenSq));
          const cx = r.x1 + t * abx;
          const cy = r.y1 + t * aby;
          const dx = m.x - cx;
          const dy = m.y - cy;
          const dist = Math.hypot(dx, dy);
          const minDist = m.r + 6;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            m.x = cx + nx * minDist;
            m.y = cy + ny * minDist;
            const dot = m.vx * nx + m.vy * ny;
            if (dot < 0) {
              m.vx = (m.vx - 1.55 * dot * nx) * 0.88;
              m.vy = (m.vy - 1.55 * dot * ny) * 0.88;
              if (r.flash <= 0.15) {
                soundEngine.playTone(392, 0.12, 0.04);
              }
              r.flash = 1;
            }
          }
        }

        if (m.y > LOGICAL_H + 24) {
          marbles.splice(i, 1);
          removedAny = true;
        }
      }
      if (removedAny) {
        setMarbleCount(marbles.length);
      }

      // Draw ramps
      for (const r of ramps) {
        r.flash = Math.max(0, r.flash - 0.04 * dt);
        ctx.strokeStyle = r.flash > 0.2 ? '#2d6a4f' : rampStroke;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
      }

      // Draw pegs + acoustic ripple
      for (const p of pegs) {
        p.flash = Math.max(0, p.flash - 0.035 * dt);
        if (p.flash > 0.02) {
          ctx.strokeStyle = `rgba(45, 106, 79, ${p.flash * 0.55})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + (1 - p.flash) * 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = p.flash > 0.2 ? '#2d6a4f' : pegFill;
        ctx.strokeStyle = '#2a231c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Draw marbles
      for (const m of marbles) {
        ctx.fillStyle = m.color;
        ctx.strokeStyle = '#2a231c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.arc(m.x - 3.5, m.y - 3.5, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [theme]);

  const toLogical = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const { x, y } = toLogical(e);

    if (tool === 'move') {
      const pegIdx = pegsRef.current.findIndex((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 14);
      if (pegIdx !== -1) {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { kind: 'peg', idx: pegIdx };
        soundEngine.playTap();
        return;
      }
      const rampIdx = rampsRef.current.findIndex(
        (r) => Math.hypot((r.x1 + r.x2) / 2 - x, (r.y1 + r.y2) / 2 - y) <= 56
      );
      if (rampIdx !== -1) {
        const r = rampsRef.current[rampIdx];
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
          kind: 'ramp',
          idx: rampIdx,
          dx1: r.x1 - x,
          dy1: r.y1 - y,
          dx2: r.x2 - x,
          dy2: r.y2 - y,
        };
        soundEngine.playTap();
      }
      return;
    }

    if (tool === 'drop') {
      spawnMarble(x, Math.min(y, 95));
    } else if (tool === 'peg') {
      if (pegsRef.current.length >= MAX_PEGS) pegsRef.current.shift();
      pegsRef.current.push({
        x: Math.max(30, Math.min(LOGICAL_W - 30, x)),
        y: Math.max(60, Math.min(390, y)),
        r: 14,
        noteIdx: pegsRef.current.length % 8,
        flash: 0.7,
      });
      soundEngine.playStep(pegsRef.current.length % 8);
    } else if (tool === 'ramp_r') {
      if (rampsRef.current.length >= MAX_RAMPS) rampsRef.current.shift();
      rampsRef.current.push({ x1: x - 62, y1: y - 18, x2: x + 62, y2: y + 18, flash: 0.7 });
      soundEngine.playTap();
    } else if (tool === 'ramp_l') {
      if (rampsRef.current.length >= MAX_RAMPS) rampsRef.current.shift();
      rampsRef.current.push({ x1: x + 62, y1: y - 18, x2: x - 62, y2: y + 18, flash: 0.7 });
      soundEngine.playTap();
    } else if (tool === 'erase') {
      pegsRef.current = pegsRef.current.filter((p) => Math.hypot(p.x - x, p.y - y) > 28);
      rampsRef.current = rampsRef.current.filter(
        (r) => Math.hypot((r.x1 + r.x2) / 2 - x, (r.y1 + r.y2) / 2 - y) > 48
      );
      soundEngine.playTap();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = toLogical(e);
    if (drag.kind === 'peg' && pegsRef.current[drag.idx]) {
      pegsRef.current[drag.idx].x = Math.max(26, Math.min(LOGICAL_W - 26, x));
      pegsRef.current[drag.idx].y = Math.max(54, Math.min(LOGICAL_H - 30, y));
    } else if (drag.kind === 'ramp' && rampsRef.current[drag.idx]) {
      const cx = Math.max(70, Math.min(LOGICAL_W - 70, x));
      const cy = Math.max(50, Math.min(LOGICAL_H - 40, y));
      const r = rampsRef.current[drag.idx];
      const hw = (r.x2 - r.x1) / 2;
      const hh = (r.y2 - r.y1) / 2;
      r.x1 = cx - hw;
      r.y1 = cy - hh;
      r.x2 = cx + hw;
      r.y2 = cy + hh;
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-2)' }}>
        <button type="button" className={tool === 'drop' ? 'btn-primary' : ''} onClick={() => setTool('drop')}>
          Drop marble
        </button>
        <button type="button" className={tool === 'move' ? 'btn-primary' : ''} onClick={() => setTool('move')}>
          Move piece
        </button>
        <button type="button" className={tool === 'peg' ? 'btn-primary' : ''} onClick={() => setTool('peg')}>
          Add peg
        </button>
        <button type="button" className={tool === 'ramp_r' ? 'btn-primary' : ''} onClick={() => setTool('ramp_r')}>
          Ramp ↘
        </button>
        <button type="button" className={tool === 'ramp_l' ? 'btn-primary' : ''} onClick={() => setTool('ramp_l')}>
          Ramp ↙
        </button>
        <button type="button" className={tool === 'erase' ? 'btn-primary' : ''} onClick={() => setTool('erase')}>
          Remove
        </button>
        <button
          type="button"
          className="btn-soft"
          onClick={() => spawnMarble(180 + Math.random() * 340, 24)}
        >
          Release one
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            pegsRef.current = INITIAL_PEGS.map((p) => ({ ...p }));
            rampsRef.current = INITIAL_RAMPS.map((r) => ({ ...r }));
            marblesRef.current = [];
            setMarbleCount(0);
          }}
        >
          Reset
        </button>
      </div>

      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="canvas-stage"
        style={{
          aspectRatio: `${LOGICAL_W} / ${LOGICAL_H}`,
          cursor: tool === 'move' ? 'grab' : 'pointer',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            spawnMarble(180 + Math.random() * 340, 24);
          }
        }}
        aria-label={`Marble chime board with ${marbleCount} rolling marbles. Tap to ${tool}, or press Space to drop a marble.`}
      />
    </div>
  );
}
