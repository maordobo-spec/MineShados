import React, { useMemo } from 'react';
import { ItemId, ITEMS } from '../game/types';

interface ItemIconProps {
  itemId: ItemId;
  size?: number;
}

const ICON_CACHE = new Map<ItemId, string>();

type PixelGrid = (string | null)[][];

function createGrid(size = 32): PixelGrid {
  return Array.from({ length: size }, () => Array<string | null>(size).fill(null));
}

function setPx(grid: PixelGrid, x: number, y: number, color: string) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix >= 1 && ix < 31 && iy >= 1 && iy < 31) {
    grid[iy][ix] = color;
  }
}

function drawDisk(grid: PixelGrid, cx: number, cy: number, r: number, color: string) {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        setPx(grid, x, y, color);
      }
    }
  }
}

function drawSeg(
  grid: PixelGrid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thickness = 1
) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    if (thickness <= 1) {
      setPx(grid, px, py, color);
    } else {
      drawDisk(grid, px, py, thickness * 0.5, color);
    }
  }
}

function addOutline(grid: PixelGrid, outlineColor = '#0c121a') {
  const copy = grid.map((row) => row.slice());
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 1; y < 31; y++) {
    for (let x = 1; x < 31; x++) {
      if (copy[y][x] !== null) continue;
      for (const [dx, dy] of dirs) {
        if (copy[y + dy]?.[x + dx] !== null) {
          grid[y][x] = outlineColor;
          break;
        }
      }
    }
  }
}

function hashPx(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

function paintWeaponOrSpecial(grid: PixelGrid, itemId: ItemId): boolean {
  if (itemId === 'sword_rune') {
    // Pommel & leather hilt
    drawDisk(grid, 6, 26, 2.1, '#d97706');
    setPx(grid, 6, 26, '#38bdf8');
    setPx(grid, 5, 25, '#fef08a');
    drawSeg(grid, 7, 25, 11, 21, '#78350f', 2.4);
    setPx(grid, 8, 24, '#92400e');
    setPx(grid, 10, 22, '#92400e');

    // Winged gold guard
    drawSeg(grid, 8, 17, 15, 24, '#b45309', 2.6);
    drawSeg(grid, 8, 16, 15, 23, '#fbbf24', 1.5);
    setPx(grid, 11, 20, '#fef08a');

    // Broad forged steel blade with dark edge + cyan rune groove
    for (let i = 0; i <= 15; i++) {
      const bx = 12 + i;
      const by = 20 - i;
      setPx(grid, bx - 1, by - 1, '#e2e8f0');
      setPx(grid, bx, by - 1, '#f8fafc');
      setPx(grid, bx - 1, by, '#cbd5e1');
      setPx(grid, bx + 1, by + 1, '#64748b');
      setPx(grid, bx + 1, by, '#94a3b8');
      setPx(grid, bx, by + 1, '#475569');
      // Glowing rune fuller
      setPx(grid, bx, by, i % 3 === 0 ? '#a5f3fc' : '#0ea5e9');
    }
    // Tip
    setPx(grid, 28, 4, '#ffffff');
    setPx(grid, 27, 4, '#e2e8f0');
    setPx(grid, 28, 5, '#94a3b8');
    return true;
  }

  if (itemId === 'daggers_shadow') {
    // Offhand shadow dagger (lower right)
    drawSeg(grid, 14, 27, 17, 24, '#4c1d95', 2.0);
    drawSeg(grid, 15, 21, 20, 26, '#94a3b8', 1.4);
    for (let i = 0; i <= 10; i++) {
      const bx = 18 + i;
      const by = 23 - i;
      setPx(grid, bx, by, '#1e1b4b');
      setPx(grid, bx - 1, by - 1, '#c084fc');
      setPx(grid, bx + 1, by + 1, '#312e81');
      if (i > 1 && i < 9) setPx(grid, bx, by, i % 2 === 0 ? '#e879f9' : '#38bdf8');
    }
    // Primary shadow dagger (upper left)
    drawSeg(grid, 5, 23, 9, 19, '#581c87', 2.2);
    drawSeg(grid, 7, 14, 13, 20, '#cbd5e1', 1.6);
    for (let i = 0; i <= 12; i++) {
      const bx = 11 + i;
      const by = 17 - i;
      setPx(grid, bx, by, '#312e81');
      setPx(grid, bx - 1, by - 1, '#e879f9');
      setPx(grid, bx + 1, by + 1, '#1e1b4b');
      if (i > 1 && i < 10) setPx(grid, bx, by, '#22d3ee');
    }
    setPx(grid, 24, 4, '#f5d0fe');
    return true;
  }

  if (itemId === 'battleaxe_thorium') {
    // Heavy ashwood haft
    drawSeg(grid, 5, 27, 23, 9, '#5c3317', 2.6);
    drawSeg(grid, 6, 26, 22, 10, '#8b5a2b', 1.2);
    drawDisk(grid, 5, 27, 1.8, '#d97706');

    // Double emerald crescent axe heads
    for (let y = 5; y <= 19; y++) {
      for (let x = 13; x <= 28; x++) {
        const dx = x - 19;
        const dy = y - 12;
        const dist = Math.hypot(dx, dy);
        if (dist >= 3.2 && dist <= 8.2 && (dx > 1.5 || dx < -2.2) && Math.abs(dy) < 6.4) {
          const edge = dist > 6.8;
          setPx(grid, x, y, edge ? '#a7f3d0' : dist > 5.0 ? '#10b981' : '#065f46');
        }
      }
    }
    // Socket & glowing thorium core
    drawDisk(grid, 19, 12, 2.6, '#334155');
    drawDisk(grid, 19, 12, 1.5, '#6ee7b7');
    setPx(grid, 19, 12, '#ecfdf5');
    return true;
  }

  if (itemId === 'mace_sun') {
    // Golden shaft
    drawSeg(grid, 5, 27, 17, 15, '#78350f', 2.5);
    drawSeg(grid, 6, 26, 16, 16, '#b45309', 1.2);
    drawDisk(grid, 5, 27, 1.8, '#fbbf24');

    // Sunburst spiked flanged head
    drawDisk(grid, 21, 11, 5.2, '#b45309');
    drawDisk(grid, 21, 11, 4.1, '#f59e0b');
    drawDisk(grid, 20.5, 10.5, 2.5, '#fef08a');
    setPx(grid, 20, 10, '#ffffff');
    // Spikes
    const spikes: [number, number][] = [
      [21, 3], [21, 4], [28, 11], [27, 11], [14, 11], [15, 11],
      [21, 18], [26, 6], [16, 6], [26, 16],
    ];
    for (const [sx, sy] of spikes) {
      setPx(grid, sx, sy, '#fde047');
    }
    return true;
  }

  if (itemId === 'bow_hunter') {
    // Bowstring
    drawSeg(grid, 8, 6, 25, 23, '#cbd5e1', 1);
    // Curved recurve stave
    for (let t = 0; t <= 1; t += 0.025) {
      const ang = -Math.PI * 0.65 + t * Math.PI * 0.9;
      const bx = 13 + Math.cos(ang) * 10.5;
      const by = 18 + Math.sin(ang) * 10.5;
      drawDisk(grid, bx, by, 1.2, t < 0.12 || t > 0.88 ? '#fbbf24' : '#7c2d12');
      setPx(grid, bx - 0.5, by - 0.5, '#b45309');
    }
    // Nocked emerald-fletched arrow
    drawSeg(grid, 7, 25, 24, 8, '#d97706', 1.3);
    drawSeg(grid, 6, 24, 9, 27, '#4ade80', 1.4);
    drawDisk(grid, 25, 7, 1.8, '#e2e8f0');
    setPx(grid, 26, 6, '#ffffff');
    return true;
  }

  if (itemId === 'staff_flame') {
    // Gnarled charred wood shaft with ember cracks
    drawSeg(grid, 5, 27, 19, 13, '#431407', 2.6);
    drawSeg(grid, 6, 26, 18, 14, '#7c2d12', 1.2);
    setPx(grid, 11, 21, '#f97316');
    setPx(grid, 14, 18, '#fbbf24');

    // Golden claw prongs
    drawSeg(grid, 17, 13, 19, 7, '#d97706', 1.5);
    drawSeg(grid, 19, 15, 25, 13, '#d97706', 1.5);

    // Blazing fire orb
    drawDisk(grid, 23, 9, 4.3, '#dc2626');
    drawDisk(grid, 23, 9, 3.3, '#f97316');
    drawDisk(grid, 22.5, 8.5, 2.2, '#facc15');
    setPx(grid, 22, 8, '#fef9c3');
    setPx(grid, 26, 4, '#fb923c');
    setPx(grid, 20, 4, '#fde047');
    return true;
  }

  if (itemId === 'pickaxe_iron') {
    // Wood shaft
    drawSeg(grid, 6, 26, 21, 11, '#78350f', 2.4);
    drawSeg(grid, 7, 25, 20, 12, '#a16207', 1.1);
    // Curved tempered steel pick head
    for (let t = 0; t <= 1; t += 0.03) {
      const ang = -Math.PI * 0.48 + t * Math.PI * 0.65;
      const hx = 13 + Math.cos(ang) * 12;
      const hy = 18 + Math.sin(ang) * 12;
      drawDisk(grid, hx, hy, t > 0.15 && t < 0.85 ? 1.8 : 1.1, '#64748b');
      setPx(grid, hx + 0.5, hy - 0.5, '#e2e8f0');
    }
    drawDisk(grid, 20, 12, 2.1, '#334155');
    setPx(grid, 20, 12, '#94a3b8');
    return true;
  }

  if (itemId === 'elixir_heal') {
    // Cork & brass collar
    drawSeg(grid, 14, 4, 18, 4, '#b45309', 2.2);
    drawSeg(grid, 13, 7, 19, 7, '#fbbf24', 1.6);
    drawSeg(grid, 13, 9, 19, 9, '#94a3b8', 2.0);
    // Flask body
    drawDisk(grid, 16, 19, 7.2, '#991b1b');
    drawDisk(grid, 16, 19, 6.2, '#ef4444');
    // Liquid meniscus + glass shine
    drawSeg(grid, 11, 16, 21, 16, '#fca5a5', 1.4);
    drawSeg(grid, 12, 18, 12, 22, '#ffffff', 1.2);
    setPx(grid, 18, 22, '#f87171');
    return true;
  }

  if (itemId === 'block_torch') {
    drawSeg(grid, 16, 15, 16, 27, '#78350f', 3.0);
    drawSeg(grid, 15, 16, 15, 26, '#a16207', 1.2);
    // Iron sconce ring
    drawSeg(grid, 12, 16, 20, 16, '#334155', 2.0);
    drawSeg(grid, 12, 20, 20, 20, '#475569', 1.4);
    // Flame
    drawDisk(grid, 16, 11, 4.2, '#ea580c');
    drawDisk(grid, 16, 10, 3.0, '#f59e0b');
    drawDisk(grid, 16, 10, 1.8, '#fef08a');
    setPx(grid, 16, 6, '#fde047');
    return true;
  }

  if (itemId === 'ore_iron' || itemId === 'ore_thorium' || itemId === 'ore_cobalt') {
    const cDark = itemId === 'ore_thorium' ? '#047857' : itemId === 'ore_cobalt' ? '#1d4ed8' : '#b45309';
    const cMid = itemId === 'ore_thorium' ? '#10b981' : itemId === 'ore_cobalt' ? '#3b82f6' : '#ea8c55';
    const cHi = itemId === 'ore_thorium' ? '#a7f3d0' : itemId === 'ore_cobalt' ? '#93c5fd' : '#fed7aa';
    drawDisk(grid, 16, 17, 8.2, '#334155');
    drawDisk(grid, 15, 15, 7.2, '#475569');
    drawDisk(grid, 18, 19, 6.2, '#1e293b');
    // Embedded ore crystals
    drawDisk(grid, 13, 13, 2.8, cDark);
    drawDisk(grid, 12.5, 12.5, 1.8, cMid);
    setPx(grid, 12, 12, cHi);
    drawDisk(grid, 19, 17, 2.6, cDark);
    drawDisk(grid, 18.5, 16.5, 1.6, cMid);
    setPx(grid, 18, 16, cHi);
    drawDisk(grid, 13, 21, 2.0, cMid);
    setPx(grid, 12, 20, cHi);
    return true;
  }

  if (itemId === 'block_glow_shroom') {
    // Ivory stalk
    drawSeg(grid, 16, 16, 16, 26, '#cbd5e1', 4.4);
    drawSeg(grid, 15, 16, 15, 25, '#f8fafc', 1.8);
    // Glowing cyan/violet dome cap
    for (let y = 7; y <= 17; y++) {
      for (let x = 6; x <= 26; x++) {
        const dx = (x - 16) / 9.5;
        const dy = (y - 16) / 8.8;
        if (dx * dx + dy * dy <= 1 && y <= 16) {
          setPx(grid, x, y, y < 11 ? '#22d3ee' : '#0891b2');
        }
      }
    }
    drawDisk(grid, 12, 12, 1.5, '#f0abfc');
    drawDisk(grid, 20, 13, 1.3, '#cffafe');
    drawDisk(grid, 16, 9, 1.2, '#f5d0fe');
    return true;
  }

  return false;
}

function paintTexturedVoxelBlock(grid: PixelGrid, itemId: ItemId) {
  const def = ITEMS[itemId];
  const seed = itemId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);

  // Isometric cube bounds in 32x32: center (16, 16), halfW = 10, topHalfH = 5, sideH = 11
  for (let y = 5; y <= 27; y++) {
    for (let x = 6; x <= 26; x++) {
      const rx = x - 16;
      const ry = y - 15;
      const n = hashPx(x, y, seed);

      // Top face diamond: |rx|/10 + |ry - (-5)|/5 <= 1
      const topDy = y - 10;
      if (Math.abs(rx) * 0.5 + Math.abs(topDy) <= 5.2) {
        let col = def.accentColor;
        if (itemId === 'block_crystal' || itemId === 'block_ice') {
          col = n > 0.72 ? '#e0f2fe' : def.accentColor;
        } else if (itemId === 'block_rune') {
          const isRune = Math.abs(rx) <= 2 && Math.abs(topDy) <= 1.5;
          col = isRune ? '#38bdf8' : n > 0.65 ? '#64748b' : def.accentColor;
        } else if (n > 0.78) {
          col = '#ffffff38';
        }
        setPx(grid, x, y, col);
        if (n > 0.78 && itemId !== 'block_crystal' && itemId !== 'block_ice' && itemId !== 'block_rune') {
          // Subtle brighter grass/snow/wood speckle
          setPx(grid, x, y, itemId === 'block_grass' ? '#65c452' : def.accentColor);
        }
        continue;
      }

      // Left and right side faces below the top diamond edge
      if (Math.abs(rx) <= 10) {
        const topEdgeY = 10 + (10 - Math.abs(rx)) * 0.5;
        const botEdgeY = 22 + (10 - Math.abs(rx)) * 0.5;
        if (y >= topEdgeY && y <= botEdgeY) {
          const isLeft = rx < 0;
          const depthFromTop = y - topEdgeY;

          let col = def.color;
          if (itemId === 'block_grass' && depthFromTop < 2.6 + (n > 0.5 ? 1.2 : 0)) {
            col = isLeft ? '#4da83b' : '#3d8b2f';
          } else if (itemId === 'block_snow' && depthFromTop < 3.0) {
            col = isLeft ? '#f8fafc' : '#cbd5e1';
          } else if (itemId === 'block_planks') {
            const seam = Math.floor(depthFromTop) % 3 === 0;
            col = seam ? '#784821' : isLeft ? '#b67d43' : '#966331';
          } else if (itemId === 'block_log' || itemId === 'block_enchanted_log') {
            const stripe = (x + (n > 0.6 ? 1 : 0)) % 3 === 0;
            col = stripe ? (itemId === 'block_enchanted_log' ? '#581c87' : '#4a311e') : def.color;
          } else if (itemId === 'block_rune') {
            const runeGlow = Math.abs(rx) > 3 && Math.abs(rx) < 7 && depthFromTop > 3.5 && depthFromTop < 7.5;
            col = runeGlow ? '#22d3ee' : isLeft ? '#475569' : '#334155';
          } else if (itemId === 'block_gold' && n > 0.78) {
            col = '#fef08a';
          } else if (itemId === 'block_mossy' && n > 0.7) {
            col = '#4da83b';
          } else if (!isLeft) {
            // Subtle darker shade on right face using darker fallback tint
            col =
              itemId === 'block_stone' || itemId === 'block_deepslate'
                ? '#334155'
                : itemId === 'block_crystal'
                ? '#0284c7'
                : itemId === 'block_dirt' || itemId === 'block_grass'
                ? '#5e3c23'
                : itemId === 'block_sand'
                ? '#b89452'
                : def.color;
          }
          setPx(grid, x, y, col);
          // Bevel highlight along center vertical edge
          if (Math.abs(rx) <= 0.6 && ry > -1 && ry < 11) {
            setPx(grid, x, y, def.accentColor);
          }
        }
      }
    }
  }
}

function renderItemSpriteDataUrl(itemId: ItemId): string {
  const cached = ICON_CACHE.get(itemId);
  if (cached) return cached;

  const grid = createGrid(32);
  const painted = paintWeaponOrSpecial(grid, itemId);
  if (!painted) {
    paintTexturedVoxelBlock(grid, itemId);
  }
  addOutline(grid, '#090e15');

  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const c = grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  const url = canvas.toDataURL('image/png');
  ICON_CACHE.set(itemId, url);
  return url;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, size = 28 }) => {
  const src = useMemo(() => renderItemSpriteDataUrl(itemId), [itemId]);
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      style={{ imageRendering: 'pixelated' }}
      className="select-none pointer-events-none"
    />
  );
};
