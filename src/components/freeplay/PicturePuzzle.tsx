import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../../engine/audio';

const GRID = 4;
const TOTAL = GRID * GRID;
const ART_SIZE = 480;
const TILE_SIZE = ART_SIZE / GRID;

type SceneId = 'dragon' | 'rocket' | 'whale' | 'village' | 'ice_cave' | 'coral';

const SCENES: Array<{ id: SceneId; label: string }> = [
  { id: 'dragon', label: 'Dragon Hill' },
  { id: 'rocket', label: 'Rocket Sky' },
  { id: 'whale', label: 'Ocean Whale' },
  { id: 'village', label: 'Cozy Town' },
  { id: 'ice_cave', label: 'Crystal Cave' },
  { id: 'coral', label: 'Coral Lagoon' },
];

/**
 * Renders a rich, colorful storybook scene onto a 480×480 canvas so every
 * 4×4 piece has unmistakable colors and landmarks for ages 4–10.
 */
function renderSceneDataUrls(scene: SceneId): { fullUrl: string; tiles: string[] } {
  const canvas = document.createElement('canvas');
  canvas.width = ART_SIZE;
  canvas.height = ART_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const ink = '#44322b';

  if (scene === 'dragon') {
    // Warm sunlit sky + rainbow + rolling green hills + friendly dragon + flowers
    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#bfe3f7');
    sky.addColorStop(1, '#fff6df');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, ART_SIZE, ART_SIZE);

    // Rainbow arc across upper half
    const rbColors = ['#e66a5e', '#f19c55', '#f5cf5e', '#65b483', '#6ba8d6'];
    rbColors.forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(240, 290, 215 - i * 16, Math.PI, 0);
      ctx.strokeStyle = c;
      ctx.lineWidth = 15;
      ctx.stroke();
    });

    // Sun top-left
    ctx.fillStyle = '#f6cb52';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(82, 78, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy cloud top-right
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.arc(365, 84, 28, 0, Math.PI * 2);
    ctx.arc(398, 76, 34, 0, Math.PI * 2);
    ctx.arc(430, 88, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Back hill & front meadow
    ctx.fillStyle = '#8bc48a';
    ctx.beginPath();
    ctx.ellipse(120, 390, 240, 120, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5da474';
    ctx.beginPath();
    ctx.ellipse(350, 420, 260, 130, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Friendly storybook dragon in center
    // Wings
    ctx.fillStyle = '#f2b84b';
    ctx.beginPath();
    ctx.ellipse(168, 275, 42, 26, -0.4, 0, Math.PI * 2);
    ctx.ellipse(312, 275, 42, 26, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail
    ctx.strokeStyle = '#3f8c60';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(295, 340);
    ctx.quadraticCurveTo(390, 345, 400, 275);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    // Body
    ctx.fillStyle = '#4ea372';
    ctx.beginPath();
    ctx.ellipse(240, 322, 72, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cream belly
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(240, 330, 44, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#4ea372';
    ctx.beginPath();
    ctx.ellipse(240, 215, 68, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute horns
    ctx.fillStyle = '#f5c754';
    ctx.beginPath();
    ctx.moveTo(192, 174);
    ctx.lineTo(176, 134);
    ctx.lineTo(212, 162);
    ctx.closePath();
    ctx.moveTo(288, 174);
    ctx.lineTo(304, 134);
    ctx.lineTo(268, 162);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Eyes & rosy cheeks
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(214, 214, 8, 0, Math.PI * 2);
    ctx.arc(266, 214, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(211, 211, 3, 0, Math.PI * 2);
    ctx.arc(263, 211, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59aa0';
    ctx.beginPath();
    ctx.ellipse(192, 228, 12, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(288, 228, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Smile
    ctx.beginPath();
    ctx.arc(240, 228, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Flowers in bottom corners
    const flowers = [
      { x: 74, y: 418, c: '#df6c5c' },
      { x: 132, y: 438, c: '#f6d167' },
      { x: 378, y: 425, c: '#eb8fa0' },
      { x: 426, y: 405, c: '#f6d167' },
    ];
    flowers.forEach((f) => {
      ctx.fillStyle = f.c;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * 12, f.y + Math.sin(a) * 12, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fff8ec';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 7, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (scene === 'rocket') {
    // Deep cozy indigo night sky + planets + rocket + golden stars
    const bg = ctx.createLinearGradient(0, 0, 0, ART_SIZE);
    bg.addColorStop(0, '#273a5c');
    bg.addColorStop(1, '#4b6594');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, ART_SIZE, ART_SIZE);

    // Golden stars
    const stars = [
      [70, 80, 14], [180, 56, 10], [410, 84, 16], [428, 220, 11],
      [64, 240, 12], [96, 390, 15], [405, 415, 14], [320, 440, 10],
    ];
    ctx.fillStyle = '#f6d167';
    stars.forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? sr : sr * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    });

    // Ringed planet top-left
    ctx.strokeStyle = '#f5c754';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(106, 148, 72, 20, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#eb8c4f';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(106, 148, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Smiling crescent moon top-right
    ctx.fillStyle = '#fce38a';
    ctx.beginPath();
    ctx.arc(386, 150, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334a73';
    ctx.beginPath();
    ctx.arc(406, 138, 36, 0, Math.PI * 2);
    ctx.fill();

    // Green planet bottom-left
    ctx.fillStyle = '#65b483';
    ctx.beginPath();
    ctx.arc(92, 370, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rocket in center
    // Flame
    ctx.fillStyle = '#f5c754';
    ctx.beginPath();
    ctx.moveTo(208, 344);
    ctx.quadraticCurveTo(240, 455, 272, 344);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.moveTo(222, 344);
    ctx.quadraticCurveTo(240, 415, 258, 344);
    ctx.closePath();
    ctx.fill();
    // Fins
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.moveTo(186, 274);
    ctx.lineTo(142, 348);
    ctx.lineTo(192, 340);
    ctx.closePath();
    ctx.moveTo(294, 274);
    ctx.lineTo(338, 348);
    ctx.lineTo(288, 340);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath();
    ctx.moveTo(240, 96);
    ctx.quadraticCurveTo(306, 175, 294, 344);
    ctx.lineTo(186, 344);
    ctx.quadraticCurveTo(174, 175, 240, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red nose cone
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.moveTo(240, 96);
    ctx.quadraticCurveTo(274, 134, 282, 168);
    ctx.lineTo(198, 168);
    ctx.quadraticCurveTo(206, 134, 240, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Porthole window
    ctx.fillStyle = '#7ec4e8';
    ctx.beginPath();
    ctx.arc(240, 232, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (scene === 'whale') {
    // Sunny ocean sky + lighthouse + sailboat + big smiling blue whale
    ctx.fillStyle = '#dff2fc';
    ctx.fillRect(0, 0, ART_SIZE, 240);
    ctx.fillStyle = '#5da4cf';
    ctx.fillRect(0, 240, ART_SIZE, 240);

    // Sun top-right
    ctx.fillStyle = '#f6cb52';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(400, 78, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red-and-white lighthouse left
    ctx.fillStyle = '#df5d52';
    ctx.fillRect(48, 118, 48, 122);
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(48, 154, 48, 28);
    ctx.fillRect(48, 206, 48, 24);
    ctx.strokeRect(48, 118, 48, 122);
    ctx.fillStyle = '#f6cb52';
    ctx.fillRect(54, 92, 36, 26);
    ctx.strokeRect(54, 92, 36, 26);
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.moveTo(44, 92);
    ctx.lineTo(72, 62);
    ctx.lineTo(100, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sailboat center-right
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.moveTo(318, 108);
    ctx.lineTo(318, 210);
    ctx.lineTo(256, 210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eb8c4f';
    ctx.beginPath();
    ctx.moveTo(324, 130);
    ctx.lineTo(366, 210);
    ctx.lineTo(324, 210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8d5b3e';
    ctx.beginPath();
    ctx.moveTo(246, 214);
    ctx.lineTo(376, 214);
    ctx.lineTo(356, 244);
    ctx.lineTo(266, 244);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Happy blue whale in lower half
    // Water spout
    ctx.strokeStyle = '#9be0f7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(196, 268);
    ctx.quadraticCurveTo(188, 204, 152, 202);
    ctx.moveTo(196, 268);
    ctx.quadraticCurveTo(204, 204, 240, 202);
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#3b79ad';
    ctx.beginPath();
    ctx.ellipse(216, 354, 128, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail
    ctx.beginPath();
    ctx.moveTo(332, 344);
    ctx.lineTo(426, 294);
    ctx.lineTo(408, 358);
    ctx.lineTo(436, 404);
    ctx.lineTo(332, 376);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cream belly
    ctx.fillStyle = '#e8f5fc';
    ctx.beginPath();
    ctx.ellipse(186, 396, 86, 38, 0.08, 0, Math.PI);
    ctx.fill();
    // Eye & blush
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(138, 340, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59aa0';
    ctx.beginPath();
    ctx.ellipse(158, 358, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (scene === 'ice_cave') {
    // Glowing Ice Cave with crystal spires, warm frost lanterns, and friendly penguin
    const bg = ctx.createLinearGradient(0, 0, 0, ART_SIZE);
    bg.addColorStop(0, '#c2e1f8');
    bg.addColorStop(1, '#eaf6ff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, ART_SIZE, ART_SIZE);

    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    // Tall ice crystals
    const spires: Array<[number, number, number, string]> = [
      [40, 290, 88, '#7eb7e6'],
      [110, 250, 96, '#a5d2f4'],
      [340, 240, 102, '#8ac0ec'],
      [410, 290, 86, '#6ca8df'],
    ];
    for (const [cx, topY, w, fill] of spires) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + w / 2, 410);
      ctx.lineTo(cx - w / 2, 410);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Snowy floor
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(240, 445, 290, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hanging warm lanterns
    for (const lx of [145, 335]) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 96);
      ctx.stroke();
      ctx.fillStyle = '#f6d167';
      ctx.beginPath();
      ctx.arc(lx, 114, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Friendly penguin explorer in center
    ctx.fillStyle = '#334d66';
    ctx.beginPath();
    ctx.ellipse(240, 316, 68, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.ellipse(240, 326, 44, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Scarf
    ctx.fillStyle = '#df5d52';
    ctx.fillRect(190, 256, 100, 20);
    ctx.strokeRect(190, 256, 100, 20);
    // Eyes & beak
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(218, 224, 7, 0, Math.PI * 2);
    ctx.arc(262, 224, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eb8c4f';
    ctx.beginPath();
    ctx.moveTo(226, 236);
    ctx.lineTo(254, 236);
    ctx.lineTo(240, 254);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (scene === 'coral') {
    // Sunny Coral Reef Lagoon with sea turtle, branching coral, and golden fish
    const bg = ctx.createLinearGradient(0, 0, 0, ART_SIZE);
    bg.addColorStop(0, '#9be0eb');
    bg.addColorStop(1, '#4c9cb8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, ART_SIZE, ART_SIZE);

    ctx.fillStyle = '#f3d6a2';
    ctx.fillRect(0, 372, ART_SIZE, 108);

    // Coral branches
    ctx.strokeStyle = '#df6c5c';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(86, 392);
    ctx.lineTo(86, 250);
    ctx.moveTo(86, 320);
    ctx.lineTo(44, 274);
    ctx.moveTo(86, 294);
    ctx.lineTo(132, 256);
    ctx.stroke();

    ctx.strokeStyle = '#f2a45a';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(392, 392);
    ctx.lineTo(392, 236);
    ctx.moveTo(392, 310);
    ctx.lineTo(348, 266);
    ctx.moveTo(392, 286);
    ctx.lineTo(436, 248);
    ctx.stroke();

    // Sea turtle center
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#65b483';
    ctx.beginPath();
    ctx.ellipse(150, 224, 34, 24, -0.3, 0, Math.PI * 2);
    ctx.ellipse(290, 174, 46, 20, -0.4, 0, Math.PI * 2);
    ctx.ellipse(290, 272, 46, 20, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3d8b63';
    ctx.beginPath();
    ctx.ellipse(252, 224, 76, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6d167';
    ctx.beginPath();
    ctx.arc(252, 224, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(138, 218, 6, 0, Math.PI * 2);
    ctx.fill();
    // Bright fish top-right
    ctx.fillStyle = '#f6cb52';
    ctx.beginPath();
    ctx.ellipse(362, 108, 42, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(400, 108);
    ctx.lineTo(434, 84);
    ctx.lineTo(434, 132);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Cozy storybook village: hot air balloon + colorful houses + trees + winding river
    ctx.fillStyle = '#f7e6cf';
    ctx.fillRect(0, 0, ART_SIZE, ART_SIZE);
    ctx.fillStyle = '#92c78e';
    ctx.fillRect(0, 250, ART_SIZE, 230);

    // Winding blue river
    ctx.strokeStyle = '#68a9d4';
    ctx.lineWidth = 52;
    ctx.beginPath();
    ctx.moveTo(0, 410);
    ctx.bezierCurveTo(160, 360, 290, 455, 480, 392);
    ctx.stroke();

    // Hot air balloon top-left
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.arc(110, 108, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6cb52';
    ctx.beginPath();
    ctx.ellipse(110, 108, 24, 55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8d5b3e';
    ctx.fillRect(94, 174, 32, 24);
    ctx.strokeRect(94, 174, 32, 24);

    // Red-roofed cottage center
    ctx.fillStyle = '#fff8ec';
    ctx.fillRect(172, 212, 132, 118);
    ctx.strokeRect(172, 212, 132, 118);
    ctx.fillStyle = '#df5d52';
    ctx.beginPath();
    ctx.moveTo(156, 216);
    ctx.lineTo(238, 138);
    ctx.lineTo(320, 216);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Door & windows
    ctx.fillStyle = '#5a98c8';
    ctx.fillRect(218, 266, 40, 64);
    ctx.strokeRect(218, 266, 40, 64);
    ctx.fillStyle = '#f6cb52';
    ctx.fillRect(188, 234, 24, 24);
    ctx.fillRect(264, 234, 24, 24);
    ctx.strokeRect(188, 234, 24, 24);
    ctx.strokeRect(264, 234, 24, 24);

    // Yellow cottage right
    ctx.fillStyle = '#f8d97c';
    ctx.fillRect(344, 238, 102, 94);
    ctx.strokeRect(344, 238, 102, 94);
    ctx.fillStyle = '#8b6ab0';
    ctx.beginPath();
    ctx.moveTo(332, 240);
    ctx.lineTo(395, 176);
    ctx.lineTo(458, 240);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pine trees left
    [52, 118].forEach((tx, idx) => {
      ctx.fillStyle = '#8d5b3e';
      ctx.fillRect(tx - 8, 294, 16, 44);
      ctx.fillStyle = idx === 0 ? '#3f8c60' : '#4fa874';
      ctx.beginPath();
      ctx.moveTo(tx, 216);
      ctx.lineTo(tx - 34, 298);
      ctx.lineTo(tx + 34, 298);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  const fullUrl = canvas.toDataURL('image/png');
  const tiles: string[] = [];
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = TILE_SIZE;
  tileCanvas.height = TILE_SIZE;
  const tctx = tileCanvas.getContext('2d')!;

  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      tctx.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
      tctx.drawImage(
        canvas,
        col * TILE_SIZE,
        row * TILE_SIZE,
        TILE_SIZE,
        TILE_SIZE,
        0,
        0,
        TILE_SIZE,
        TILE_SIZE
      );
      tiles.push(tileCanvas.toDataURL('image/png'));
    }
  }
  return { fullUrl, tiles };
}

function shuffledOrder(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function PicturePuzzle() {
  const [scene, setScene] = useState<SceneId>('dragon');
  const [placed, setPlaced] = useState<boolean[]>(() => Array(TOTAL).fill(false));
  const [trayOrder, setTrayOrder] = useState<number[]>(() => shuffledOrder(TOTAL));
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [justSnapped, setJustSnapped] = useState<number | null>(null);
  const [nudgeSlot, setNudgeSlot] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [dragState, setDragState] = useState<{
    pieceIdx: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const art = useMemo(() => renderSceneDataUrls(scene), [scene]);

  const placedCount = placed.filter(Boolean).length;
  const solved = placedCount === TOTAL;

  const startNew = (nextScene: SceneId) => {
    soundEngine.playTap();
    setScene(nextScene);
    setPlaced(Array(TOTAL).fill(false));
    setTrayOrder(shuffledOrder(TOTAL));
    setSelectedPiece(null);
    setJustSnapped(null);
    setNudgeSlot(null);
  };

  useEffect(() => {
    if (justSnapped === null) return;
    const t = window.setTimeout(() => setJustSnapped(null), 500);
    return () => window.clearTimeout(t);
  }, [justSnapped]);

  useEffect(() => {
    if (nudgeSlot === null) return;
    const t = window.setTimeout(() => setNudgeSlot(null), 360);
    return () => window.clearTimeout(t);
  }, [nudgeSlot]);

  const tryPlacePiece = (pieceIdx: number, slotIdx: number) => {
    if (placed[slotIdx]) return;
    if (pieceIdx === slotIdx) {
      const next = [...placed];
      next[slotIdx] = true;
      setPlaced(next);
      setSelectedPiece(null);
      setJustSnapped(slotIdx);
      const count = next.filter(Boolean).length;
      setAnnouncement(count === TOTAL ? 'Picture complete!' : `Placed piece ${slotIdx + 1}`);
      if (count === TOTAL) {
        soundEngine.playCapsuleReveal();
      } else {
        soundEngine.playStep(count % 6);
      }
    } else {
      soundEngine.playNeutralTryAgain();
      setNudgeSlot(slotIdx);
      setAnnouncement('Try another spot on the board.');
    }
  };

  const handlePiecePointerDown = (e: React.PointerEvent<HTMLButtonElement>, pieceIdx: number) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      pieceIdx,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
    });
  };

  const handlePiecePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    setDragState((cur) => {
      if (!cur) return null;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const active = cur.active || dist > 6;
      if (!active) return cur;
      return { ...cur, x: e.clientX, y: e.clientY, active: true };
    });
  };

  const finishPieceDrag = (clientX: number, clientY: number) => {
    setDragState((cur) => {
      if (!cur) return null;
      if (cur.active) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
        const hits = document.elementsFromPoint(clientX, clientY);
        const slotEl = hits.find((el) => el instanceof HTMLElement && el.dataset.jigsawSlot !== undefined) as
          | HTMLElement
          | undefined;
        if (slotEl?.dataset.jigsawSlot !== undefined) {
          const slotIdx = Number.parseInt(slotEl.dataset.jigsawSlot, 10);
          if (Number.isFinite(slotIdx)) {
            window.setTimeout(() => tryPlacePiece(cur.pieceIdx, slotIdx), 0);
          }
        }
      }
      return null;
    });
  };

  const remainingPieces = trayOrder.filter((idx) => !placed[idx]);

  return (
    <div className="jigsaw-layout">
      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>
      {/* Top scene picker + guide toggle */}
      <div className="jigsaw-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} role="group" aria-label="Choose picture">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={scene === s.id}
              className={scene === s.id ? 'btn-primary' : 'btn-soft'}
              style={{ minHeight: 38, paddingInline: 12, fontSize: '0.88rem' }}
              onClick={() => startNew(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="tabular" style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
            {placedCount} / {TOTAL}
          </span>
          <button
            type="button"
            aria-pressed={showGuide}
            className={showGuide ? 'btn-soft' : 'btn-quiet'}
            style={{ minHeight: 38, paddingInline: 12, fontSize: '0.86rem' }}
            onClick={() => {
              soundEngine.playTap();
              setShowGuide((g) => !g);
            }}
          >
            {showGuide ? 'Hide guide' : 'Show guide'}
          </button>
          <button
            type="button"
            className="btn-quiet"
            style={{ minHeight: 38, paddingInline: 12, fontSize: '0.86rem' }}
            onClick={() => startNew(scene)}
          >
            Shuffle
          </button>
        </div>
      </div>

      {/* Main 1-page workspace: 4×4 Board on left, 16-piece Tray on right */}
      <div className="jigsaw-workspace">
        <div className="tray jigsaw-board-wrap">
          <div
            className={`jigsaw-board ${solved ? 'solved' : ''}`}
            role="grid"
            aria-label="4 by 4 picture puzzle board"
          >
            {showGuide && !solved && (
              <img
                src={art.fullUrl}
                alt=""
                aria-hidden="true"
                className="jigsaw-guide-img"
              />
            )}
            {Array.from({ length: TOTAL }).map((_, slotIdx) => {
              const isPlaced = placed[slotIdx];
              const isSnapped = justSnapped === slotIdx;
              const isNudged = nudgeSlot === slotIdx;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  data-jigsaw-slot={slotIdx}
                  className={`jigsaw-slot ${isPlaced ? 'placed' : ''} ${(selectedPiece !== null || dragState?.active) && !isPlaced ? 'ready' : ''} ${isSnapped ? 'snapped' : ''} ${isNudged ? 'nudged' : ''}`}
                  aria-label={isPlaced ? `Piece ${slotIdx + 1} placed` : `Empty spot ${slotIdx + 1}`}
                  onClick={() => {
                    if (selectedPiece !== null) {
                      tryPlacePiece(selectedPiece, slotIdx);
                    }
                  }}
                >
                  {isPlaced && (
                    <img
                      src={art.tiles[slotIdx]}
                      alt=""
                      className="jigsaw-piece-img"
                      draggable={false}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="tray jigsaw-tray">
          {solved ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-3)', textAlign: 'center', height: '100%', padding: 'var(--space-4)' }}>
              <h2 style={{ fontSize: '1.3rem' }}>You finished the picture!</h2>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const idx = SCENES.findIndex((s) => s.id === scene);
                    startNew(SCENES[(idx + 1) % SCENES.length].id);
                  }}
                >
                  Next picture
                </button>
                <button type="button" className="btn-soft" onClick={() => startNew(scene)}>
                  Play again
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginBottom: 6 }}>
                {selectedPiece !== null
                  ? 'Tap where this piece goes on the board.'
                  : 'Tap or drag a piece onto the board.'}
              </div>
              <div className="jigsaw-pieces-grid">
                {remainingPieces.map((pieceIdx) => {
                  const isSelected = selectedPiece === pieceIdx;
                  const isDraggingThis = dragState?.active && dragState.pieceIdx === pieceIdx;
                  return (
                    <button
                      key={pieceIdx}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`Puzzle piece ${pieceIdx + 1}`}
                      className={`jigsaw-tray-piece ${isSelected ? 'selected' : ''} ${isDraggingThis ? 'dragging' : ''}`}
                      onPointerDown={(e) => handlePiecePointerDown(e, pieceIdx)}
                      onPointerMove={handlePiecePointerMove}
                      onPointerUp={(e) => finishPieceDrag(e.clientX, e.clientY)}
                      onPointerCancel={() => setDragState(null)}
                      onLostPointerCapture={() => setDragState(null)}
                      onClick={() => {
                        if (suppressClickRef.current) return;
                        soundEngine.playTap();
                        setSelectedPiece((cur) => (cur === pieceIdx ? null : pieceIdx));
                      }}
                    >
                      <img
                        src={art.tiles[pieceIdx]}
                        alt=""
                        className="jigsaw-piece-img"
                        draggable={false}
                      />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {dragState?.active &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="jigsaw-drag-ghost"
            aria-hidden="true"
            style={{
              transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0) translate(-50%, -50%)`,
            }}
          >
            <img src={art.tiles[dragState.pieceIdx]} alt="" className="jigsaw-piece-img" draggable={false} />
          </div>,
          document.body
        )}
    </div>
  );
}
