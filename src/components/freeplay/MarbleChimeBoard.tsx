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

type ToolMode = 'drop' | 'peg' | 'ramp_r' | 'ramp_l' | 'erase';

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
 * Zero scores, zero timers — pure physics cause-and-effect and gentle pentatonic acoustics.
 */
export function MarbleChimeBoard({ theme }: { theme: ThemeId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pegsRef = useRef<Peg[]>(INITIAL_PEGS.map((p) => ({ ...p })));
  const rampsRef = useRef<Ramp[]>(INITIAL_RAMPS.map((r) => ({ ...r })));
  const marblesRef = useRef<Marble[]>([]);
  const colorIdxRef = useRef(0);

  const [tool, setTool] = useState<ToolMode>('drop');
  const [marbleCount, setMarbleCount] = useState(0);

  const spawnMarble = (x: number, y = 26) => {
    const color = MARBLE_COLORS[colorIdxRef.current % MARBLE_COLORS.length];
    colorIdxRef.current++;
    marblesRef.current.push({
      x,
      y,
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

    let rafId = 0;
    const W = 700;
    const H = 430;

    const bgColor =
      theme === 'bauhaus' ? '#ffffff' : theme === 'kawaii70s' ? '#fffdf5' : '#fbf8f2';
    const pegFill =
      theme === 'bauhaus' ? '#161616' : theme === 'kawaii70s' ? '#dfa02b' : '#c9a57b';
    const rampStroke =
      theme === 'bauhaus' ? '#1d4e9e' : theme === 'kawaii70s' ? '#227265' : '#9c7850';

    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, W, H);

      // Subtle guide dots
      ctx.fillStyle = 'rgba(42, 35, 28, 0.08)';
      for (let gx = 40; gx < W; gx += 40) {
        for (let gy = 40; gy < H; gy += 40) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update marbles
      const marbles = marblesRef.current;
      const pegs = pegsRef.current;
      const ramps = rampsRef.current;

      for (let i = marbles.length - 1; i >= 0; i--) {
        const m = marbles[i];
        m.vy += 0.24; // calm gravity
        m.vx *= 0.996;
        m.x += m.vx;
        m.y += m.vy;

        // Walls
        if (m.x < m.r + 8) {
          m.x = m.r + 8;
          m.vx = Math.abs(m.vx) * 0.72;
        } else if (m.x > W - m.r - 8) {
          m.x = W - m.r - 8;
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
            m.vx = (m.vx - 2 * dot * nx) * 0.76 + (Math.random() - 0.5) * 0.35;
            m.vy = (m.vy - 2 * dot * ny) * 0.76;
            if (p.flash <= 0.1) {
              soundEngine.playStep(p.noteIdx);
            }
            p.flash = 1;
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

        // Loop marble softly back to top when it falls through the tray floor
        if (m.y > H + 24) {
          marbles.splice(i, 1);
          setMarbleCount(marbles.length);
        }
      }

      // Draw ramps
      for (const r of ramps) {
        r.flash = Math.max(0, r.flash - 0.04);
        ctx.strokeStyle = r.flash > 0.2 ? '#2d6a4f' : rampStroke;
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
      }

      // Draw pegs + gentle acoustic ripple
      for (const p of pegs) {
        p.flash = Math.max(0, p.flash - 0.035);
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
        // Subtle specular dot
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

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 700;
    const y = ((e.clientY - rect.top) / rect.height) * 430;

    if (tool === 'drop') {
      spawnMarble(x, Math.min(y, 95));
    } else if (tool === 'peg') {
      pegsRef.current.push({
        x,
        y: Math.max(60, Math.min(390, y)),
        r: 14,
        noteIdx: pegsRef.current.length % 8,
        flash: 0.7,
      });
      soundEngine.playStep(pegsRef.current.length % 8);
    } else if (tool === 'ramp_r') {
      rampsRef.current.push({ x1: x - 62, y1: y - 18, x2: x + 62, y2: y + 18, flash: 0.7 });
      soundEngine.playTap();
    } else if (tool === 'ramp_l') {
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className={tool === 'drop' ? 'btn-primary' : ''}
          onClick={() => setTool('drop')}
        >
          Drop marble
        </button>
        <button
          type="button"
          className={tool === 'peg' ? 'btn-primary' : ''}
          onClick={() => setTool('peg')}
        >
          Add chime peg
        </button>
        <button
          type="button"
          className={tool === 'ramp_r' ? 'btn-primary' : ''}
          onClick={() => setTool('ramp_r')}
        >
          Ramp ↘
        </button>
        <button
          type="button"
          className={tool === 'ramp_l' ? 'btn-primary' : ''}
          onClick={() => setTool('ramp_l')}
        >
          Ramp ↙
        </button>
        <button
          type="button"
          className={tool === 'erase' ? 'btn-primary' : ''}
          onClick={() => setTool('erase')}
        >
          Remove piece
        </button>
        <button
          type="button"
          className="btn-soft"
          onClick={() => {
            spawnMarble(180 + Math.random() * 340, 24);
          }}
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
          Reset board
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={700}
        height={430}
        className="canvas-stage"
        onPointerDown={handleCanvasPointer}
        aria-label={`Marble chime board with ${marbleCount} rolling marbles. Tap to ${tool}.`}
      />
    </div>
  );
}
