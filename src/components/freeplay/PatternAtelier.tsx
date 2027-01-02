import { useRef, useState } from 'react';
import { soundEngine } from '../../engine/audio';
import { UiIcon } from '../Icons';

type PieceShape = 'square' | 'triangle' | 'circle' | 'arch' | 'diamond';
type PieceColor = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';
type StencilId = 'none' | 'house' | 'rocket' | 'flower';

interface PlacedPiece {
  id: number;
  shape: PieceShape;
  color: PieceColor;
  /** Stored as 0..100 percentages so layout never clips on 375px iPhones */
  xPct: number;
  yPct: number;
  rotation: number;
}

const COLOR_MAP: Record<PieceColor, string> = {
  red: 'var(--piece-red)',
  blue: 'var(--piece-blue)',
  yellow: 'var(--piece-yellow)',
  green: 'var(--piece-green)',
  purple: 'var(--piece-purple)',
  orange: 'var(--piece-orange)',
};

const COLOR_HEX: Record<PieceColor, string> = {
  red: '#c2513d',
  blue: '#34608c',
  yellow: '#c78f24',
  green: '#2d6a4f',
  purple: '#784f7d',
  orange: '#cc6d33',
};

const SHAPES: PieceShape[] = ['square', 'triangle', 'circle', 'arch', 'diamond'];
const COLORS: PieceColor[] = ['green', 'red', 'blue', 'yellow', 'orange', 'purple'];

const STARTER_PIECES: PlacedPiece[] = [
  { id: 1, shape: 'square', color: 'yellow', xPct: 50, yPct: 56, rotation: 0 },
  { id: 2, shape: 'triangle', color: 'red', xPct: 50, yPct: 40, rotation: 0 },
  { id: 3, shape: 'arch', color: 'green', xPct: 35, yPct: 56, rotation: 0 },
  { id: 4, shape: 'circle', color: 'blue', xPct: 68, yPct: 34, rotation: 0 },
];

function ShapeSvg({ shape, color, size = 56 }: { shape: PieceShape; color: PieceColor; size?: number }) {
  const fill = COLOR_MAP[color];
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true" style={{ display: 'block' }}>
      {shape === 'square' && <rect x="6" y="6" width="48" height="48" rx="6" fill={fill} stroke="var(--ink)" strokeWidth="2" />}
      {shape === 'triangle' && <polygon points="30,6 54,52 6,52" fill={fill} stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />}
      {shape === 'circle' && <circle cx="30" cy="30" r="24" fill={fill} stroke="var(--ink)" strokeWidth="2" />}
      {shape === 'arch' && <path d="M6,52 V30 A24,24 0 0,1 54,30 V52 Z" fill={fill} stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />}
      {shape === 'diamond' && <polygon points="30,4 54,30 30,56 6,30" fill={fill} stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />}
    </svg>
  );
}

function StencilOverlay({ stencil }: { stencil: StencilId }) {
  if (stencil === 'none') return null;
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 720 390"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.22 }}
    >
      <g fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="8 6">
        {stencil === 'house' && (
          <>
            <rect x="275" y="185" width="170" height="145" rx="8" />
            <polygon points="360,85 465,185 255,185" />
            <path d="M332,330 V265 A28,28 0 0,1 388,265 V330" />
            <circle cx="530" cy="105" r="34" />
          </>
        )}
        {stencil === 'rocket' && (
          <>
            <polygon points="360,55 412,135 308,135" />
            <rect x="308" y="135" width="104" height="145" rx="6" />
            <circle cx="360" cy="195" r="24" />
            <polygon points="308,215 262,285 308,280" />
            <polygon points="412,215 458,285 412,280" />
          </>
        )}
        {stencil === 'flower' && (
          <>
            <circle cx="360" cy="195" r="34" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return <circle key={deg} cx={360 + Math.cos(rad) * 74} cy={195 + Math.sin(rad) * 74} r="32" />;
            })}
          </>
        )}
      </g>
    </svg>
  );
}

/**
 * Open-ended Montessori / Bauhaus / Showa Pattern & Tangram Atelier.
 * - Pointer-captured drag-to-move with 4px click-vs-drag threshold (follows modern-web-guidance `drag`)
 * - Keyboard arrow movement + Rotate/Remove toolbar (eliminates accidental double-tap deletion!)
 * - Optional faint stencils (House, Rocket, Flower) & PNG snapshot export
 */
export function PatternAtelier() {
  const matRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pieceId: number;
    startClientX: number;
    startClientY: number;
    originXPct: number;
    originYPct: number;
    dragging: boolean;
  } | null>(null);

  const [pieces, setPieces] = useState<PlacedPiece[]>(STARTER_PIECES);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [shape, setShape] = useState<PieceShape>('triangle');
  const [color, setColor] = useState<PieceColor>('green');
  const [showGuides, setShowGuides] = useState(true);
  const [stencil, setStencil] = useState<StencilId>('none');
  const [announcement, setAnnouncement] = useState('');

  const announce = (msg: string) => {
    setAnnouncement(msg);
  };

  const clampPct = (v: number) => Math.max(6, Math.min(94, v));
  const snapPct = (v: number) => (showGuides ? Math.round(v / 3.333) * 3.333 : v);

  const handlePlace = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = clampPct(snapPct(((e.clientX - rect.left) / rect.width) * 100));
    const yPct = clampPct(snapPct(((e.clientY - rect.top) / rect.height) * 100));
    const id = Date.now() + Math.random();
    soundEngine.playTap();
    setPieces((prev) => [...prev.slice(-40), { id, shape, color, xPct, yPct, rotation: 0 }]);
    setSelectedId(id);
    announce(`Placed ${color} ${shape}`);
  };

  const rotatePiece = (id: number) => {
    setPieces((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextRot = (item.rotation + 45) % 360;
        soundEngine.playStep(Math.round(nextRot / 45));
        announce(`Turned ${item.color} ${item.shape} to ${nextRot} degrees`);
        return { ...item, rotation: nextRot };
      })
    );
  };

  const nudgePiece = (id: number, dxPct: number, dyPct: number, dirLabel: string) => {
    setPieces((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, xPct: clampPct(item.xPct + dxPct), yPct: clampPct(item.yPct + dyPct) }
          : item
      )
    );
    soundEngine.playTap();
    announce(`Moved shape ${dirLabel}`);
  };

  const savePngSnapshot = () => {
    const W = 1080;
    const H = 585;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#fbf8f2';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#d3be9f';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    for (const p of pieces) {
      const cx = (p.xPct / 100) * W;
      const cy = (p.yPct / 100) * H;
      const s = 44;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = COLOR_HEX[p.color];
      ctx.strokeStyle = '#2a231c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (p.shape === 'square') {
        ctx.roundRect(-s, -s, s * 2, s * 2, 10);
      } else if (p.shape === 'circle') {
        ctx.arc(0, 0, s, 0, Math.PI * 2);
      } else if (p.shape === 'triangle') {
        ctx.moveTo(0, -s);
        ctx.lineTo(s, s * 0.9);
        ctx.lineTo(-s, s * 0.9);
        ctx.closePath();
      } else if (p.shape === 'diamond') {
        ctx.moveTo(0, -s * 1.08);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s * 1.08);
        ctx.lineTo(-s, 0);
        ctx.closePath();
      } else {
        ctx.moveTo(-s, s * 0.9);
        ctx.lineTo(-s, 0);
        ctx.arc(0, 0, s, Math.PI, 0, false);
        ctx.lineTo(s, s * 0.9);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const url = canvas.toDataURL('image/png');
    if (window.webkit?.messageHandlers?.learnfunShare) {
      window.webkit.messageHandlers.learnfunShare.postMessage({
        filename: 'learnfun-shape-picture.png',
        content: url,
        mimeType: 'image/png',
      });
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'learnfun-shape-picture.png';
      a.click();
    }
    soundEngine.playSuccess();
  };

  const selectedPiece = pieces.find((p) => p.id === selectedId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 'var(--space-2)' }}>
        {SHAPES.map((s) => (
          <button
            key={s}
            type="button"
            className={shape === s ? 'btn-primary' : ''}
            onClick={() => {
              soundEngine.playTap();
              setShape(s);
            }}
          >
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
        <button
          type="button"
          className="btn-quiet"
          onClick={() => setShowGuides((g) => !g)}
        >
          {showGuides ? 'Snap: on' : 'Snap: off'}
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            const order: StencilId[] = ['none', 'house', 'rocket', 'flower'];
            const next = order[(order.indexOf(stencil) + 1) % order.length];
            soundEngine.playTap();
            setStencil(next);
          }}
        >
          Outline: {stencil === 'none' ? 'Off' : stencil[0].toUpperCase() + stencil.slice(1)}
        </button>
        <button type="button" className="btn-soft" onClick={savePngSnapshot}>
          <UiIcon name="download" size={16} />
          <span>Save picture</span>
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            soundEngine.playTap();
            setPieces([]);
            setSelectedId(null);
          }}
        >
          Clear
        </button>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }} role="group" aria-label="Piece color">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Color ${c}`}
            aria-pressed={color === c}
            onClick={() => {
              soundEngine.playTap();
              setColor(c);
            }}
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: COLOR_MAP[c],
              border: color === c ? '3px solid var(--ink)' : '2px solid transparent',
            }}
          />
        ))}
      </div>

      <div
        ref={matRef}
        onClick={handlePlace}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 720,
          height: 390,
          borderRadius: 'var(--radius-panel)',
          border: 'var(--border-width) solid var(--surface-tray-edge)',
          backgroundColor: 'var(--surface-raised)',
          backgroundImage: showGuides
            ? 'radial-gradient(circle, var(--border-strong) 1.2px, transparent 1.2px)'
            : 'none',
          backgroundSize: '20px 20px',
          overflow: 'hidden',
          cursor: 'crosshair',
        }}
        role="region"
        aria-label="Shape table mat. Tap open space to add a shape. Drag a shape to move it, or tap it to turn."
      >
        <StencilOverlay stencil={stencil} />

        {pieces.map((p) => {
          const isSelected = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                setSelectedId(p.id);
                dragRef.current = {
                  pieceId: p.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  originXPct: p.xPct,
                  originYPct: p.yPct,
                  dragging: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = dragRef.current;
                if (!drag || drag.pieceId !== p.id || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const dx = e.clientX - drag.startClientX;
                const dy = e.clientY - drag.startClientY;
                if (!drag.dragging && Math.hypot(dx, dy) >= 5) {
                  drag.dragging = true;
                }
                if (!drag.dragging || !matRef.current) return;
                const rect = matRef.current.getBoundingClientRect();
                const nextX = clampPct(snapPct(drag.originXPct + (dx / rect.width) * 100));
                const nextY = clampPct(snapPct(drag.originYPct + (dy / rect.height) * 100));
                setPieces((prev) =>
                  prev.map((item) => (item.id === p.id ? { ...item, xPct: nextX, yPct: nextY } : item))
                );
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                const drag = dragRef.current;
                dragRef.current = null;
                if (drag && drag.pieceId === p.id && !drag.dragging) {
                  rotatePiece(p.id);
                } else if (drag?.dragging) {
                  soundEngine.playTap();
                  announce(`Moved ${p.color} ${p.shape}`);
                }
              }}
              onPointerCancel={() => {
                dragRef.current = null;
              }}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  nudgePiece(p.id, -3, 0, 'left');
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  nudgePiece(p.id, 3, 0, 'right');
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  nudgePiece(p.id, 0, -4, 'up');
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  nudgePiece(p.id, 0, 4, 'down');
                } else if (e.key === 'r' || e.key === 'R') {
                  e.preventDefault();
                  rotatePiece(p.id);
                } else if (e.key === 'Backspace' || e.key === 'Delete') {
                  e.preventDefault();
                  setPieces((prev) => prev.filter((item) => item.id !== p.id));
                  setSelectedId(null);
                  soundEngine.playTap();
                }
              }}
              aria-label={`${p.color} ${p.shape}, turned ${p.rotation} degrees. Drag or use arrow keys to move, tap to turn.`}
              style={{
                position: 'absolute',
                left: `${p.xPct}%`,
                top: `${p.yPct}%`,
                transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
                padding: 2,
                border: isSelected ? '2px dashed var(--accent)' : '2px solid transparent',
                borderRadius: 10,
                background: 'transparent',
                boxShadow: 'none',
                cursor: 'grab',
                touchAction: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none',
              }}
            >
              <ShapeSvg shape={p.shape} color={p.color} size={56} />
            </button>
          );
        })}
      </div>

      {/* Selected piece safe toolbar (no accidental double-tap deletion!) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', minBlockSize: 44, flexWrap: 'wrap', justifyContent: 'center' }}>
        {selectedPiece ? (
          <>
            <button type="button" className="btn-soft" onClick={() => rotatePiece(selectedPiece.id)}>
              Turn 45°
            </button>
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                soundEngine.playTap();
                setPieces((prev) => prev.filter((item) => item.id !== selectedPiece.id));
                setSelectedId(null);
              }}
            >
              <UiIcon name="trash" size={16} />
              <span>Remove shape</span>
            </button>
          </>
        ) : (
          <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            Tap mat to add · Drag a shape to move · Tap a shape to turn
          </p>
        )}
      </div>
    </div>
  );
}
