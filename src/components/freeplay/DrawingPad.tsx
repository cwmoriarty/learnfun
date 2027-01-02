import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../engine/audio';

type DrawTool = 'crayon' | 'marker' | 'brush' | 'stamp' | 'eraser';
type StampKind = 'star' | 'heart' | 'flower' | 'cloud' | 'sun' | 'butterfly' | 'crystal' | 'wave';
type PaperKind = 'cream' | 'sky' | 'chalk';

const COLORS = [
  { id: 'red', hex: '#df5d52', label: 'Red' },
  { id: 'orange', hex: '#eb8c4f', label: 'Orange' },
  { id: 'yellow', hex: '#f2c14e', label: 'Yellow' },
  { id: 'green', hex: '#4a9b6f', label: 'Green' },
  { id: 'blue', hex: '#5a98c8', label: 'Blue' },
  { id: 'purple', hex: '#8b6ab0', label: 'Purple' },
  { id: 'pink', hex: '#eb8fa0', label: 'Pink' },
  { id: 'ink', hex: '#44322b', label: 'Brown' },
  { id: 'white', hex: '#fffdf7', label: 'White' },
] as const;

const PAPERS: Record<PaperKind, { label: string; bg: string; dot: string }> = {
  cream: { label: 'Paper', bg: '#fffcf4', dot: 'rgba(130, 110, 82, 0.08)' },
  sky: { label: 'Sky', bg: '#edf5fb', dot: 'rgba(70, 120, 165, 0.08)' },
  chalk: { label: 'Chalk', bg: '#2f3a36', dot: 'rgba(255, 255, 255, 0.06)' },
};

const STAMPS: Array<{ id: StampKind; label: string }> = [
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'flower', label: 'Flower' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'sun', label: 'Sun' },
  { id: 'butterfly', label: 'Butterfly' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'wave', label: 'Wave' },
];

const CANVAS_W = 820;
const CANVAS_H = 500;
const MAX_UNDO = 18;

function drawPaperBase(ctx: CanvasRenderingContext2D, paper: PaperKind) {
  const p = PAPERS[paper];
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Subtle tactile paper grain dots
  ctx.fillStyle = p.dot;
  for (let y = 12; y < CANVAS_H; y += 22) {
    for (let x = 12; x < CANVAS_W; x += 22) {
      ctx.fillRect(x + ((y * 7) % 5), y + ((x * 3) % 5), 1.5, 1.5);
    }
  }
  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  kind: StampKind,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#44322b';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const r = size;

  if (kind === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.78);
    ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 0.95, -r * 0.85, 0, -r * 0.25);
    ctx.bezierCurveTo(r * 0.95, -r * 0.85, r * 1.15, r * 0.1, 0, r * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'flower') {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f6d167';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'cloud') {
    ctx.beginPath();
    ctx.arc(-r * 0.42, r * 0.1, r * 0.44, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.12, r * 0.54, 0, Math.PI * 2);
    ctx.arc(r * 0.46, r * 0.12, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'sun') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
      ctx.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'butterfly') {
    ctx.beginPath();
    ctx.ellipse(-r * 0.48, -r * 0.22, r * 0.48, r * 0.36, -0.35, 0, Math.PI * 2);
    ctx.ellipse(r * 0.48, -r * 0.22, r * 0.48, r * 0.36, 0.35, 0, Math.PI * 2);
    ctx.ellipse(-r * 0.38, r * 0.3, r * 0.36, r * 0.28, 0.3, 0, Math.PI * 2);
    ctx.ellipse(r * 0.38, r * 0.3, r * 0.36, r * 0.28, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#44322b';
    ctx.beginPath();
    ctx.ellipse(0, 0.05 * r, r * 0.12, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'crystal') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(r * 0.56, -r * 0.15);
    ctx.lineTo(r * 0.32, r * 0.85);
    ctx.lineTo(-r * 0.32, r * 0.85);
    ctx.lineTo(-r * 0.56, -r * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(0, r * 0.85);
    ctx.stroke();
  } else if (kind === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, r * 0.4);
    ctx.quadraticCurveTo(-r * 0.45, -r * 0.65, r * 0.15, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.65, -r * 0.75, r * 0.95, r * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function DrawingPad() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);

  const [tool, setTool] = useState<DrawTool>('crayon');
  const [color, setColor] = useState<string>(COLORS[0].hex);
  const [sizeIdx, setSizeIdx] = useState<0 | 1 | 2>(1);
  const [stamp, setStamp] = useState<StampKind>('star');
  const [paper, setPaper] = useState<PaperKind>('cream');
  const [canUndo, setCanUndo] = useState(false);

  const brushSizes = [7, 15, 28] as const;
  const activeSize = brushSizes[sizeIdx];

  const resetCanvas = useCallback((nextPaper: PaperKind) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPaperBase(ctx, nextPaper);
    undoStackRef.current = [];
    setCanUndo(false);
  }, []);

  useEffect(() => {
    resetCanvas(paper);
  }, [paper, resetCanvas]);

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    undoStackRef.current = [...undoStackRef.current.slice(-(MAX_UNDO - 1)), snap];
    setCanUndo(true);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || undoStackRef.current.length === 0) return;
    soundEngine.playTap();
    const prev = undoStackRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const drawSegment = (
    ctx: CanvasRenderingContext2D,
    from: { x: number; y: number },
    to: { x: number; y: number }
  ) => {
    ctx.save();
    if (tool === 'eraser') {
      ctx.strokeStyle = PAPERS[paper].bg;
      ctx.lineWidth = activeSize * 1.9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    } else if (tool === 'marker') {
      ctx.strokeStyle = color;
      ctx.lineWidth = activeSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    } else if (tool === 'brush') {
      ctx.strokeStyle = color;
      ctx.lineWidth = activeSize * 1.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    } else if (tool === 'crayon') {
      // Soft grainy wax crayon texture along the stroke
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(dist / 2.2));
      ctx.fillStyle = color;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = from.x + (to.x - from.x) * t;
        const cy = from.y + (to.y - from.y) * t;
        const grains = Math.max(5, Math.floor(activeSize * 0.8));
        for (let g = 0; g < grains; g++) {
          const angle = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (activeSize * 0.56);
          ctx.globalAlpha = 0.28 + Math.random() * 0.45;
          ctx.fillRect(cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad, 2.3, 2.3);
        }
      }
    }
    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    pushUndoSnapshot();

    if (tool === 'stamp') {
      drawStamp(ctx, stamp, pt.x, pt.y, activeSize * 1.35 + 10, color);
      soundEngine.playTone(587.33 + (Math.round(pt.x) % 5) * 55, 0.28, 0.055);
      return;
    }

    drawingRef.current = true;
    lastPtRef.current = pt;
    drawSegment(ctx, pt, { x: pt.x + 0.1, y: pt.y + 0.1 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    drawSegment(ctx, lastPtRef.current, pt);
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  return (
    <div className="drawing-pad-layout">
      <div className="tray drawing-pad-tools">
        {/* Tool selector */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="group" aria-label="Drawing tools">
          {(
            [
              ['crayon', 'Crayon'],
              ['marker', 'Marker'],
              ['brush', 'Paint'],
              ['stamp', 'Stamps'],
              ['eraser', 'Eraser'],
            ] as [DrawTool, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tool === id}
              className={tool === id ? 'btn-primary' : 'btn-soft'}
              style={{ minHeight: 40, paddingInline: 12, fontSize: '0.88rem' }}
              onClick={() => {
                soundEngine.playTap();
                setTool(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Stamp picker (shown when Stamp tool is active) */}
        {tool === 'stamp' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="group" aria-label="Stamp shapes">
            {STAMPS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={stamp === s.id}
                className={stamp === s.id ? 'btn-primary' : 'btn-quiet'}
                style={{ minHeight: 36, paddingInline: 10, fontSize: '0.84rem' }}
                onClick={() => {
                  soundEngine.playTap();
                  setStamp(s.id);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {/* Color palette */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }} role="group" aria-label="Colors">
          {COLORS.map((c) => {
            const selected = color === c.hex && tool !== 'eraser';
            return (
              <button
                key={c.id}
                type="button"
                aria-label={c.label}
                aria-pressed={selected}
                onClick={() => {
                  soundEngine.playTap();
                  setColor(c.hex);
                  if (tool === 'eraser') setTool('crayon');
                }}
                style={{
                  width: 34,
                  height: 34,
                  minWidth: 34,
                  minHeight: 34,
                  padding: 0,
                  borderRadius: '50%',
                  background: c.hex,
                  border: selected ? '3px solid var(--accent)' : '2px solid rgba(42, 35, 28, 0.35)',
                  transform: selected ? 'scale(1.14)' : undefined,
                  boxShadow: selected ? '0 0 0 2px var(--surface-raised)' : undefined,
                }}
              />
            );
          })}
        </div>

        {/* Size + Paper + Undo/Clear */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} role="group" aria-label="Brush size">
            {(['S', 'M', 'L'] as const).map((label, idx) => (
              <button
                key={label}
                type="button"
                aria-pressed={sizeIdx === idx}
                className={sizeIdx === idx ? 'btn-primary' : 'btn-soft'}
                style={{ minHeight: 36, minWidth: 38, paddingInline: 8, fontSize: '0.84rem' }}
                onClick={() => {
                  soundEngine.playTap();
                  setSizeIdx(idx as 0 | 1 | 2);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }} role="group" aria-label="Paper color">
            {(Object.keys(PAPERS) as PaperKind[]).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={paper === p}
                className={paper === p ? 'btn-primary' : 'btn-soft'}
                style={{ minHeight: 36, paddingInline: 10, fontSize: '0.84rem' }}
                onClick={() => {
                  soundEngine.playTap();
                  setPaper(p);
                  if (p === 'chalk' && color === '#44322b') setColor('#fffdf7');
                }}
              >
                {PAPERS[p].label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-soft"
              style={{ minHeight: 36, paddingInline: 12, fontSize: '0.86rem' }}
              disabled={!canUndo}
              onClick={handleUndo}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn-quiet"
              style={{ minHeight: 36, paddingInline: 12, fontSize: '0.86rem' }}
              onClick={() => {
                soundEngine.playTap();
                resetCanvas(paper);
              }}
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="drawing-pad-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="canvas-stage drawing-pad-canvas"
          aria-label="Drawing pad canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>
    </div>
  );
}
