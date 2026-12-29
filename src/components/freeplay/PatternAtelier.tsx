import { useState } from 'react';
import { soundEngine } from '../../engine/audio';

type PieceShape = 'square' | 'triangle' | 'circle' | 'arch' | 'diamond';
type PieceColor = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange';

interface PlacedPiece {
  id: number;
  shape: PieceShape;
  color: PieceColor;
  x: number;
  y: number;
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

const SHAPES: PieceShape[] = ['square', 'triangle', 'circle', 'arch', 'diamond'];
const COLORS: PieceColor[] = ['green', 'red', 'blue', 'yellow', 'orange', 'purple'];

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

/**
 * Open-ended Montessori / Bauhaus / Showa Pattern & Tangram Atelier.
 * Tap canvas to stamp geometric tiles, tap existing tile to turn 45° cleanly.
 */
export function PatternAtelier() {
  const [pieces, setPieces] = useState<PlacedPiece[]>([
    { id: 1, shape: 'square', color: 'yellow', x: 320, y: 210, rotation: 0 },
    { id: 2, shape: 'triangle', color: 'red', x: 320, y: 152, rotation: 0 },
    { id: 3, shape: 'arch', color: 'green', x: 240, y: 210, rotation: 0 },
    { id: 4, shape: 'circle', color: 'blue', x: 400, y: 150, rotation: 0 },
  ]);
  const [shape, setShape] = useState<PieceShape>('triangle');
  const [color, setColor] = useState<PieceColor>('green');
  const [showGuides, setShowGuides] = useState(true);

  const handlePlace = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    // Gentle 20px Montessori magnetic snap when guides are on
    const x = showGuides ? Math.round(rawX / 20) * 20 : Math.round(rawX);
    const y = showGuides ? Math.round(rawY / 20) * 20 : Math.round(rawY);
    soundEngine.playTap();
    setPieces((prev) => [
      ...prev.slice(-40),
      { id: Date.now() + Math.random(), shape, color, x, y, rotation: 0 },
    ]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)', width: '100%' }}>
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
          {showGuides ? 'Snap grid: on' : 'Snap grid: off'}
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            soundEngine.playTap();
            setPieces([]);
          }}
        >
          Clear mat
        </button>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }} role="group" aria-label="Piece color">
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
        aria-label="Pattern Atelier mat. Tap open space to place a shape, or tap a placed shape to rotate it."
      >
        {pieces.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playStep(Math.round(p.rotation / 45));
              setPieces((prev) =>
                prev.map((item) =>
                  item.id === p.id ? { ...item, rotation: (item.rotation + 45) % 360 } : item
                )
              );
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setPieces((prev) => prev.filter((item) => item.id !== p.id));
            }}
            aria-label={`${p.color} ${p.shape}, rotated ${p.rotation} degrees. Tap to turn, double-tap to remove.`}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
              padding: 0,
              border: 'none',
              background: 'transparent',
              boxShadow: 'none',
            }}
          >
            <ShapeSvg shape={p.shape} color={p.color} size={58} />
          </button>
        ))}
      </div>

      <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
        Tap to add · Tap a shape to turn · Double-tap to clear
      </p>
    </div>
  );
}
