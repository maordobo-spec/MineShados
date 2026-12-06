import * as THREE from 'three';
import { CharacterConfig, presetToCharacterConfig } from './types';

/**
 * Procedural 5x5 Hytale 1:1 32x32 Pixel-Painted Texture Atlas
 * + Dynamic Modular Character Face/Torso Painters & Hytale Monster Textures.
 */
export const ATLAS_GRID = 6;
export const ART_RES = 32;
export const TEXEL_SCALE = 2;
export const TILE_PX = ART_RES * TEXEL_SCALE; // 64px

export const TILE = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  MOSSY_STONE: 4,
  OAK_LOG_SIDE: 5,
  OAK_LOG_TOP: 6,
  OAK_LEAVES: 7,
  AUTUMN_LEAVES: 8,
  SAND: 9,
  WATER: 10,
  PLANKS: 11,
  RUNE_BRICK: 12,
  MANA_CRYSTAL: 13,
  GOLD_ORE: 14,
  TORCH: 15,
  SNOW: 16,
  ICE: 17,
  PINE_LEAVES: 18,
  DEEPSLATE: 19,
  IRON_ORE: 20,
  THORIUM_ORE: 21,
  COBALT_ORE: 22,
  ENCHANTED_GRASS_TOP: 23,
  ENCHANTED_GRASS_SIDE: 24,
  ENCHANTED_LOG_SIDE: 25,
  ENCHANTED_LOG_TOP: 26,
  ENCHANTED_LEAVES: 27,
  GLOW_SHROOM: 28,
} as const;

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type PlotFn = (x: number, y: number, color: string, w?: number, h?: number, bump?: number) => void;

function drawTile(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  tileIndex: number,
  painter: (p: PlotFn, rand: () => number) => void
) {
  const col = tileIndex % ATLAS_GRID;
  const row = Math.floor(tileIndex / ATLAS_GRID);
  const ox = col * TILE_PX;
  const oy = row * TILE_PX;

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(ox, oy, TILE_PX, TILE_PX);

  const plot: PlotFn = (x, y, color, w = 1, h = 1, bump?: number) => {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const px = ((Math.floor(x + dx) % ART_RES) + ART_RES) % ART_RES;
        const py = ((Math.floor(y + dy) % ART_RES) + ART_RES) % ART_RES;
        ctx.fillStyle = color;
        ctx.fillRect(ox + px * TEXEL_SCALE, oy + py * TEXEL_SCALE, TEXEL_SCALE, TEXEL_SCALE);
        if (bump !== undefined) {
          const b = Math.max(0, Math.min(255, Math.round(bump)));
          bumpCtx.fillStyle = `rgb(${b},${b},${b})`;
          bumpCtx.fillRect(ox + px * TEXEL_SCALE, oy + py * TEXEL_SCALE, TEXEL_SCALE, TEXEL_SCALE);
        }
      }
    }
  };

  painter(plot, seededRand(7919 + tileIndex * 313));
}

function paintRoundedStone(
  p: PlotFn,
  x: number,
  y: number,
  w: number,
  h: number,
  base: string,
  light: string,
  dark: string,
  bumpBase = 142
) {
  p(x + 1, y, base, w - 2, h, bumpBase);
  p(x, y + 1, base, w, h - 2, bumpBase);
  p(x + 1, y, light, Math.max(1, w - 3), 1, bumpBase + 26);
  p(x, y + 1, light, 1, Math.max(1, h - 3), bumpBase + 20);
  p(x + 2, y + h - 1, dark, Math.max(1, w - 3), 1, bumpBase - 30);
  p(x + w - 1, y + 2, dark, 1, Math.max(1, h - 3), bumpBase - 26);
}

export interface MobTextureSet {
  trorkFace: THREE.CanvasTexture;
  trorkChest: THREE.CanvasTexture;
  chieftainFace: THREE.CanvasTexture;
  kweebecFace: THREE.CanvasTexture;
  kweebecElderFace: THREE.CanvasTexture;
  skeletonFace: THREE.CanvasTexture;
  golemChest: THREE.CanvasTexture;
  caveGoblinFace: THREE.CanvasTexture;
  caveCrawlerFace: THREE.CanvasTexture;
  forestSpiritFace: THREE.CanvasTexture;
}

export interface WeaponTextureSet {
  runeSteelMap: THREE.CanvasTexture;
  runeSteelBump: THREE.CanvasTexture;
  shadowObsidianMap: THREE.CanvasTexture;
  shadowObsidianBump: THREE.CanvasTexture;
  thoriumBladeMap: THREE.CanvasTexture;
  thoriumBladeBump: THREE.CanvasTexture;
  sunMithrilMap: THREE.CanvasTexture;
  sunMithrilBump: THREE.CanvasTexture;
  woodGripMap: THREE.CanvasTexture;
  woodGripBump: THREE.CanvasTexture;
  flameStaffMap: THREE.CanvasTexture;
  flameStaffBump: THREE.CanvasTexture;
  ironPickMap: THREE.CanvasTexture;
}

export function createVoxelAtlasTexture(maxAnisotropy: number): {
  atlasTexture: THREE.CanvasTexture;
  bumpTexture: THREE.CanvasTexture;
  foliageTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  mobTextures: MobTextureSet;
} {
  const size = ATLAS_GRID * TILE_PX;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  bumpCtx.imageSmoothingEnabled = false;

  // 0: Hytale 1:1 Zone 1 Grass Top (rich painted clusters, clover & sun blades)
  drawTile(ctx, bumpCtx, TILE.GRASS_TOP, (p, rand) => {
    p(0, 0, '#4f9e38', 32, 32, 128);
    const bands = ['#5eb242', '#448d31', '#6bc04a', '#3a7c29', '#77cc52'];
    for (let i = 0; i < 64; i++) {
      const bx = Math.floor(rand() * 32);
      const by = Math.floor(rand() * 32);
      const c = bands[Math.floor(rand() * bands.length)];
      p(bx, by, c, 3, 2, 134);
      p(bx + 1, by + 1, c, 2, 2, 138);
    }
    for (let i = 0; i < 28; i++) {
      const gx = Math.floor(rand() * 32);
      const gy = Math.floor(rand() * 32);
      p(gx, gy, '#8be05a', 1, 2, 156);
      p(gx + 1, gy - 1, '#a3ee6e', 1, 1, 164);
      p(gx, gy + 2, '#2d6320', 1, 1, 110);
    }
    // Tiny painted wildflower & clover speckles
    for (let i = 0; i < 6; i++) {
      const cx = 2 + Math.floor(rand() * 28);
      const cy = 2 + Math.floor(rand() * 28);
      p(cx, cy, i % 2 === 0 ? '#bae6fd' : '#fde68a', 1, 1, 168);
      p(cx + 1, cy, '#3b7d2b', 1, 1, 148);
    }
  });

  // 1: Hytale 1:1 Zone 1 Grass Side (layered lush overhang + dark rim shadow)
  drawTile(ctx, bumpCtx, TILE.GRASS_SIDE, (p, rand) => {
    p(0, 0, '#6e462c', 32, 32, 118);
    const soils = ['#603b24', '#7d5235', '#55341f', '#895c3c'];
    for (let i = 0; i < 46; i++) {
      p(Math.floor(rand() * 32), 9 + Math.floor(rand() * 23), soils[Math.floor(rand() * soils.length)], 3, 2, 112);
    }
    paintRoundedStone(p, 3, 18, 5, 4, '#817368', '#a09186', '#5b5048', 140);
    paintRoundedStone(p, 18, 23, 6, 4, '#77695f', '#95877c', '#534840', 140);
    paintRoundedStone(p, 25, 14, 4, 3, '#897b70', '#a6988c', '#61564d', 140);

    const drops = [
      7, 8, 10, 10, 8, 6, 5, 7, 9, 11, 10, 7, 6, 7, 9, 10,
      9, 6, 5, 6, 8, 10, 11, 8, 6, 7, 9, 10, 8, 6, 6, 7,
    ];
    for (let x = 0; x < 32; x++) {
      const d = drops[x];
      p(x, d, '#382011', 1, 2, 80);
      p(x, 0, '#4f9e38', 1, d, 156);
      p(x, 0, '#86de56', 1, 2, 174);
      if (x % 2 === 0) p(x, 2, '#69c246', 1, 2, 166);
      if (x % 3 === 0) p(x, 1, '#9eed6d', 1, 1, 178);
      p(x, d - 1, '#2f6822', 1, 1, 146);
      if (d >= 9) p(x, d - 2, '#3d822c', 1, 1, 152);
    }
  });

  // 2: Hytale Loam Dirt
  drawTile(ctx, bumpCtx, TILE.DIRT, (p, rand) => {
    p(0, 0, '#6e462c', 32, 32, 118);
    const tones = ['#603b24', '#7d5235', '#55341f', '#895c3c'];
    for (let i = 0; i < 48; i++) {
      p(Math.floor(rand() * 32), Math.floor(rand() * 32), tones[Math.floor(rand() * tones.length)], 3 + (i % 2), 2, 110 + (i % 4) * 8);
    }
    paintRoundedStone(p, 6, 7, 4, 3, '#82756a', '#9f9186', '#5c5149', 140);
    paintRoundedStone(p, 21, 20, 5, 3, '#796d62', '#97897e', '#554a42', 140);
  });

  // 3: Hytale Quarry Cobble Stone
  drawTile(ctx, bumpCtx, TILE.STONE, (p) => {
    p(0, 0, '#444e58', 32, 32, 68);
    paintRoundedStone(p, 1, 1, 14, 9, '#768390', '#96a4b2', '#55606c');
    paintRoundedStone(p, 16, 1, 15, 9, '#808d9a', '#a1afbd', '#5d6874');
    paintRoundedStone(p, 1, 11, 9, 10, '#6d7985', '#8c99a6', '#4e5864');
    paintRoundedStone(p, 11, 11, 12, 10, '#788592', '#98a6b4', '#56616d');
    paintRoundedStone(p, 24, 11, 7, 10, '#7f8c99', '#a0aebc', '#5c6773');
    paintRoundedStone(p, 1, 22, 17, 9, '#7a8794', '#9aa8b6', '#58636f');
    paintRoundedStone(p, 19, 22, 12, 9, '#6e7b87', '#8d9ba8', '#4f5965');
  });

  // 4: Hytale Mossy Stone
  drawTile(ctx, bumpCtx, TILE.MOSSY_STONE, (p, rand) => {
    p(0, 0, '#3e4750', 32, 32, 70);
    paintRoundedStone(p, 1, 1, 14, 9, '#6f7b87', '#8f9ca9', '#4f5965');
    paintRoundedStone(p, 16, 1, 15, 9, '#77838f', '#97a4b1', '#545e6a');
    paintRoundedStone(p, 1, 11, 10, 10, '#687480', '#8794a1', '#4a535e');
    paintRoundedStone(p, 12, 11, 19, 10, '#727e8a', '#929fac', '#515b66');
    paintRoundedStone(p, 1, 22, 15, 9, '#6c7783', '#8c98a5', '#4d5762');
    paintRoundedStone(p, 17, 22, 14, 9, '#75818d', '#95a2af', '#535d68');
    const clusters: [number, number, number, number][] = [
      [2, 0, 11, 4],
      [18, 8, 9, 5],
      [6, 10, 7, 4],
      [23, 18, 7, 4],
      [1, 21, 9, 3],
    ];
    for (const [mx, my, mw, mh] of clusters) {
      p(mx + 1, my, '#51a13d', mw - 2, mh, 166);
      p(mx, my + 1, '#51a13d', mw, mh - 1, 166);
      p(mx + 1, my, '#78cf50', Math.max(1, mw - 3), 1, 180);
    }
    for (let i = 0; i < 10; i++) {
      p(Math.floor(rand() * 30), Math.floor(rand() * 28), '#61b546', 2, 1, 168);
    }
  });

  // 5: Oak Bark
  drawTile(ctx, bumpCtx, TILE.OAK_LOG_SIDE, (p) => {
    p(0, 0, '#5c371e', 32, 32, 124);
    const strips = [0, 5, 11, 16, 22, 27];
    strips.forEach((cx, idx) => {
      const w = idx % 2 === 0 ? 4 : 5;
      p(cx, 0, '#704628', w, 32, 148);
      p(cx + 1, 0, '#855633', Math.max(1, w - 2), 32, 162);
      p(cx + w, 0, '#3c2110', 1, 32, 72);
    });
  });

  // 6: Oak Log Top
  drawTile(ctx, bumpCtx, TILE.OAK_LOG_TOP, (p) => {
    p(0, 0, '#5a361d', 32, 32, 150);
    p(2, 2, '#d2a068', 28, 28, 134);
    p(5, 5, '#b8854e', 22, 22, 124);
    p(8, 8, '#dead77', 16, 16, 134);
    p(11, 11, '#b17f48', 10, 10, 122);
    p(13, 13, '#8c5e33', 6, 6, 110);
  });

  // 7: Oak Leaves
  drawTile(ctx, bumpCtx, TILE.OAK_LEAVES, (p, rand) => {
    p(0, 0, '#245423', 32, 32, 96);
    const tones = [
      ['#30702e', '#408e3a', '#20491f'],
      ['#3e8838', '#59b24c', '#285e26'],
      ['#4ea344', '#74cf59', '#32742f'],
    ];
    for (let i = 0; i < 36; i++) {
      const lx = Math.floor(rand() * 32);
      const ly = Math.floor(rand() * 32);
      const t = tones[i % tones.length];
      p(lx + 1, ly, t[0], 3, 4, 126 + (i % 3) * 14);
      p(lx, ly + 1, t[0], 5, 2, 126 + (i % 3) * 14);
      p(lx + 1, ly, t[1], 2, 1, 152 + (i % 3) * 12);
    }
  });

  // 8: Autumn Leaves
  drawTile(ctx, bumpCtx, TILE.AUTUMN_LEAVES, (p, rand) => {
    p(0, 0, '#7d2810', 32, 32, 96);
    const tones = [
      ['#a83c17', '#cc5622', '#69200c'],
      ['#c9571d', '#ee852c', '#852e12'],
      ['#e07b26', '#f7be43', '#a14116'],
    ];
    for (let i = 0; i < 36; i++) {
      const lx = Math.floor(rand() * 32);
      const ly = Math.floor(rand() * 32);
      const t = tones[i % tones.length];
      p(lx + 1, ly, t[0], 3, 4, 126 + (i % 3) * 14);
      p(lx, ly + 1, t[0], 5, 2, 126 + (i % 3) * 14);
      p(lx + 1, ly, t[1], 2, 1, 152 + (i % 3) * 12);
    }
  });

  // 9: Sand
  drawTile(ctx, bumpCtx, TILE.SAND, (p, rand) => {
    p(0, 0, '#e5cf94', 32, 32, 126);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const wave = Math.sin((x + y * 0.6) * 0.42);
        if (wave > 0.58) p(x, y, '#f2e2b2', 1, 1, 138);
        else if (wave < -0.58) p(x, y, '#cfb678', 1, 1, 116);
      }
    }
    for (let i = 0; i < 12; i++) {
      p(Math.floor(rand() * 32), Math.floor(rand() * 32), '#c4a96a', 1, 1, 118);
    }
  });

  // 10: Water
  drawTile(ctx, bumpCtx, TILE.WATER, (p) => {
    p(0, 0, '#1e96b8', 32, 32, 128);
    p(3, 6, '#5cd9f0', 9, 1, 136);
    p(5, 7, '#a2f1fd', 5, 1, 140);
    p(17, 15, '#5cd9f0', 10, 1, 136);
    p(20, 16, '#a2f1fd', 5, 1, 140);
    p(7, 25, '#42c3e0', 8, 1, 134);
  });

  // 11: Planks
  drawTile(ctx, bumpCtx, TILE.PLANKS, (p) => {
    const wood = ['#ad7340', '#ba814a', '#a36a39', '#c28952'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 8;
      p(0, y0, wood[row], 32, 7, 138);
      p(0, y0, '#dba56a', 32, 1, 156);
      p(0, y0 + 7, '#422510', 32, 1, 68);
      const splitX = row % 2 === 0 ? 14 : 25;
      p(splitX, y0, '#422510', 1, 7, 70);
    }
  });

  // 12: Rune Brick
  drawTile(ctx, bumpCtx, TILE.RUNE_BRICK, (p) => {
    p(0, 0, '#364352', 32, 32, 132);
    p(5, 5, '#222b36', 22, 22, 82);
    p(7, 7, '#3c4b5d', 18, 18, 138);
    p(3, 3, '#f59e0b', 2, 2, 176);
    p(27, 3, '#f59e0b', 2, 2, 176);
    p(3, 27, '#f59e0b', 2, 2, 176);
    p(27, 27, '#f59e0b', 2, 2, 176);
    p(14, 9, '#0ea5e9', 4, 14, 182);
    p(9, 14, '#0ea5e9', 14, 4, 182);
    p(13, 13, '#e0f2fe', 6, 6, 210);
  });

  // 13: Mana Crystal
  drawTile(ctx, bumpCtx, TILE.MANA_CRYSTAL, (p) => {
    p(0, 0, '#0c7c99', 32, 32, 132);
    p(2, 2, '#14a6c9', 14, 28, 154);
    p(16, 4, '#0891b2', 14, 24, 142);
    p(4, 3, '#67e8f9', 5, 24, 186);
    p(5, 5, '#cffafe', 2, 18, 206);
  });

  // 14: Gold Ore
  drawTile(ctx, bumpCtx, TILE.GOLD_ORE, (p) => {
    p(0, 0, '#454e58', 32, 32, 72);
    paintRoundedStone(p, 1, 1, 14, 9, '#6f7b87', '#8f9ca8', '#515b66');
    paintRoundedStone(p, 16, 1, 15, 9, '#76838f', '#96a4b0', '#56606b');
    paintRoundedStone(p, 1, 11, 30, 10, '#6b7783', '#8b98a4', '#4e5863');
    paintRoundedStone(p, 1, 22, 30, 9, '#6e7a86', '#8e9ba7', '#505a65');
    for (const [vx, vy, vw, vh] of [
      [5, 4, 6, 4],
      [21, 5, 5, 4],
      [11, 14, 7, 5],
      [22, 24, 6, 4],
    ] as [number, number, number, number][]) {
      p(vx, vy, '#b45309', vw, vh, 170);
      p(vx + 1, vy + 1, '#f59e0b', vw - 2, vh - 2, 190);
    }
  });

  // 15: Torch Block
  drawTile(ctx, bumpCtx, TILE.TORCH, (p) => {
    p(0, 0, '#54331b', 32, 32, 145);
    p(3, 3, '#2d3748', 26, 26, 152);
    p(5, 5, '#d97706', 22, 22, 158);
    p(7, 7, '#fbbf24', 18, 18, 178);
    p(10, 10, '#fef08a', 12, 12, 198);
    p(15, 3, '#1e293b', 2, 26, 166);
    p(3, 15, '#1e293b', 26, 2, 166);
  });

  // 16: Snow
  drawTile(ctx, bumpCtx, TILE.SNOW, (p, rand) => {
    p(0, 0, '#eef6fc', 32, 32, 134);
    for (let i = 0; i < 65; i++) {
      p(rand() * 32, rand() * 32, rand() > 0.45 ? '#dbeafe' : '#ffffff', 2 + Math.floor(rand() * 3), 1, 146);
    }
  });

  // 17: Glacier Ice
  drawTile(ctx, bumpCtx, TILE.ICE, (p, rand) => {
    p(0, 0, '#38bdf8', 32, 32, 128);
    p(0, 0, '#0284c7', 32, 2, 118);
    p(0, 30, '#0369a1', 32, 2, 118);
    for (let i = 0; i < 16; i++) {
      const x = rand() * 26;
      const y = rand() * 26;
      p(x, y, '#bae6fd', 4, 2, 156);
    }
  });

  // 18: Pine Leaves
  drawTile(ctx, bumpCtx, TILE.PINE_LEAVES, (p, rand) => {
    p(0, 0, '#143b34', 32, 32, 112);
    const tones = ['#1b4d43', '#236355', '#2d7a68', '#dbeafe'];
    for (let i = 0; i < 120; i++) {
      const col = rand() > 0.84 ? tones[3] : tones[Math.floor(rand() * 3)];
      p(Math.floor(rand() * 30), Math.floor(rand() * 30), col, 2, 2, col === tones[3] ? 155 : 138);
    }
  });

  // 19: Deepslate (Dark Abyssal Cavern Stone)
  drawTile(ctx, bumpCtx, TILE.DEEPSLATE, (p) => {
    p(0, 0, '#181e29', 32, 32, 62);
    paintRoundedStone(p, 1, 1, 18, 8, '#283142', '#3a465c', '#1c222e', 142);
    paintRoundedStone(p, 20, 1, 11, 8, '#232b3a', '#354054', '#181e29', 140);
    paintRoundedStone(p, 1, 10, 11, 10, '#252e3d', '#374357', '#1a202b', 140);
    paintRoundedStone(p, 13, 10, 18, 10, '#2c3648', '#414e66', '#1e2431', 146);
    paintRoundedStone(p, 1, 21, 15, 10, '#293243', '#3b475d', '#1b212d', 142);
    paintRoundedStone(p, 17, 21, 14, 10, '#222a38', '#333e52', '#171c26', 138);
  });

  // 20: Iron Ore
  drawTile(ctx, bumpCtx, TILE.IRON_ORE, (p) => {
    p(0, 0, '#3e4852', 32, 32, 72);
    paintRoundedStone(p, 1, 1, 14, 9, '#667380', '#8794a2', '#49535e');
    paintRoundedStone(p, 16, 1, 15, 9, '#6e7b88', '#8e9ca9', '#4f5965');
    paintRoundedStone(p, 1, 11, 30, 10, '#626f7c', '#82909d', '#47515c');
    paintRoundedStone(p, 1, 22, 30, 9, '#687582', '#8997a5', '#4b5561');
    for (const [vx, vy, vw, vh] of [
      [4, 4, 6, 4],
      [20, 4, 6, 4],
      [10, 14, 7, 5],
      [21, 23, 6, 4],
    ] as [number, number, number, number][]) {
      p(vx, vy, '#9a5b3c', vw, vh, 172);
      p(vx + 1, vy + 1, '#e2955a', vw - 2, vh - 2, 194);
      p(vx + 1, vy + 1, '#fed7aa', 2, 1, 206);
    }
  });

  // 21: Thorium Ore (Emerald Crystal Ore in Deepslate)
  drawTile(ctx, bumpCtx, TILE.THORIUM_ORE, (p) => {
    p(0, 0, '#181e29', 32, 32, 66);
    paintRoundedStone(p, 1, 1, 15, 9, '#273142', '#39465c', '#1a202b');
    paintRoundedStone(p, 17, 1, 14, 9, '#2c3649', '#3f4d66', '#1c2330');
    paintRoundedStone(p, 1, 11, 30, 10, '#232c3b', '#364257', '#181e29');
    paintRoundedStone(p, 1, 22, 30, 9, '#283244', '#3b485e', '#1a202b');
    for (const [vx, vy, vw, vh] of [
      [4, 3, 6, 5],
      [21, 6, 6, 4],
      [11, 13, 8, 5],
      [5, 24, 5, 4],
      [22, 23, 6, 5],
    ] as [number, number, number, number][]) {
      p(vx, vy, '#047857', vw, vh, 176);
      p(vx + 1, vy + 1, '#10b981', vw - 2, vh - 2, 198);
      p(vx + 2, vy + 1, '#a7f3d0', 2, 2, 215);
    }
  });

  // 22: Cobalt Ore (Sapphire Crystal Ore in Deepslate)
  drawTile(ctx, bumpCtx, TILE.COBALT_ORE, (p) => {
    p(0, 0, '#161d2b', 32, 32, 66);
    paintRoundedStone(p, 1, 1, 15, 9, '#253046', '#374766', '#181f2e');
    paintRoundedStone(p, 17, 1, 14, 9, '#2a364e', '#3c4d6e', '#1b2232');
    paintRoundedStone(p, 1, 11, 30, 10, '#222c40', '#33425e', '#161d2b');
    paintRoundedStone(p, 1, 22, 30, 9, '#273249', '#3a4a69', '#19202f');
    for (const [vx, vy, vw, vh] of [
      [5, 4, 6, 4],
      [20, 5, 6, 5],
      [12, 13, 7, 5],
      [6, 23, 6, 4],
      [21, 23, 6, 4],
    ] as [number, number, number, number][]) {
      p(vx, vy, '#1d4ed8', vw, vh, 176);
      p(vx + 1, vy + 1, '#3b82f6', vw - 2, vh - 2, 200);
      p(vx + 2, vy + 1, '#bfdbfe', 2, 2, 218);
    }
  });

  // 23: Enchanted Forest Grass Top
  drawTile(ctx, bumpCtx, TILE.ENCHANTED_GRASS_TOP, (p, rand) => {
    p(0, 0, '#1c6c6e', 32, 32, 128);
    const bands = ['#228082', '#17595d', '#3b5791', '#2fa39e'];
    for (let i = 0; i < 48; i++) {
      const bx = Math.floor(rand() * 32);
      const by = Math.floor(rand() * 32);
      const c = bands[Math.floor(rand() * bands.length)];
      p(bx, by, c, 3, 2, 136);
    }
    for (let i = 0; i < 20; i++) {
      const gx = Math.floor(rand() * 30);
      const gy = Math.floor(rand() * 30);
      p(gx, gy, i % 2 === 0 ? '#67e8f9' : '#e879f9', 2, 1, 162);
    }
  });

  // 24: Enchanted Forest Grass Side
  drawTile(ctx, bumpCtx, TILE.ENCHANTED_GRASS_SIDE, (p, rand) => {
    p(0, 0, '#44324d', 32, 32, 118);
    const soils = ['#382840', '#513c5c', '#2e2036', '#5e476b'];
    for (let i = 0; i < 38; i++) {
      p(Math.floor(rand() * 32), 9 + Math.floor(rand() * 23), soils[Math.floor(rand() * soils.length)], 3, 2, 112);
    }
    const drops = [
      7, 9, 10, 8, 6, 7, 9, 11, 10, 7, 6, 8, 10, 9, 7, 6,
      8, 10, 11, 8, 6, 7, 9, 10, 8, 6, 7, 9, 8, 6, 7, 8,
    ];
    for (let x = 0; x < 32; x++) {
      const d = drops[x];
      p(x, d, '#14333a', 1, 2, 84);
      p(x, 0, '#1c6c6e', 1, d, 156);
      p(x, 0, '#38bdf8', 1, 2, 174);
      if (x % 4 === 0) p(x, d - 2, '#e879f9', 1, 1, 170);
    }
  });

  // 25: Enchanted Log Side (Silver-Violet Bark + Glowing Cyan Rune Sap)
  drawTile(ctx, bumpCtx, TILE.ENCHANTED_LOG_SIDE, (p) => {
    p(0, 0, '#4c3f63', 32, 32, 126);
    const strips = [0, 5, 11, 17, 23, 28];
    strips.forEach((cx, idx) => {
      const w = idx % 2 === 0 ? 4 : 5;
      p(cx, 0, '#62537d', w, 32, 148);
      p(cx + 1, 0, '#786796', Math.max(1, w - 2), 32, 162);
      p(cx + w, 0, idx === 2 ? '#22d3ee' : '#312642', 1, 32, idx === 2 ? 175 : 74);
    });
  });

  // 26: Enchanted Log Top
  drawTile(ctx, bumpCtx, TILE.ENCHANTED_LOG_TOP, (p) => {
    p(0, 0, '#4c3f63', 32, 32, 150);
    p(2, 2, '#b9a6db', 28, 28, 134);
    p(6, 6, '#9681bd', 20, 20, 126);
    p(10, 10, '#cbbcf0', 12, 12, 138);
    p(13, 13, '#38bdf8', 6, 6, 176);
  });

  // 27: Enchanted Leaves (Amethyst & Bioluminescent Cyan)
  drawTile(ctx, bumpCtx, TILE.ENCHANTED_LEAVES, (p, rand) => {
    p(0, 0, '#4a1d78', 32, 32, 98);
    const tones = [
      ['#6b21a8', '#9333ea', '#3b0764'],
      ['#7e22ce', '#c084fc', '#4c1d95'],
      ['#0e7490', '#67e8f9', '#164e63'],
    ];
    for (let i = 0; i < 40; i++) {
      const lx = Math.floor(rand() * 32);
      const ly = Math.floor(rand() * 32);
      const t = i % 5 === 0 ? tones[2] : tones[i % 2];
      p(lx + 1, ly, t[0], 3, 4, 130 + (i % 3) * 14);
      p(lx, ly + 1, t[0], 5, 2, 130 + (i % 3) * 14);
      p(lx + 1, ly, t[1], 2, 1, 164 + (i % 3) * 10);
    }
  });

  // 28: Bioluminescent Glow Shroom Block
  drawTile(ctx, bumpCtx, TILE.GLOW_SHROOM, (p) => {
    p(0, 0, '#0891b2', 32, 32, 138);
    p(2, 2, '#06b6d4', 28, 28, 152);
    p(4, 4, '#22d3ee', 24, 24, 164);
    p(6, 7, '#f0abfc', 6, 6, 195);
    p(19, 6, '#cffafe', 7, 5, 204);
    p(12, 17, '#e879f9', 8, 7, 198);
    p(4, 21, '#a5f3fc', 5, 5, 194);
    p(22, 20, '#f5d0fe', 5, 5, 194);
  });

  const atlasTexture = new THREE.CanvasTexture(canvas);
  atlasTexture.colorSpace = THREE.SRGBColorSpace;
  atlasTexture.magFilter = THREE.NearestFilter;
  atlasTexture.minFilter = THREE.NearestMipmapNearestFilter;
  atlasTexture.anisotropy = maxAnisotropy;
  atlasTexture.needsUpdate = true;

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.magFilter = THREE.NearestFilter;
  bumpTexture.minFilter = THREE.NearestMipmapNearestFilter;
  bumpTexture.anisotropy = maxAnisotropy;
  bumpTexture.needsUpdate = true;

  // Alpha-cutout 2x2 Hytale Painted Flora Atlas (Grass Tuft, Azure Bell, Sun Marigold, Enchanted Fern)
  const foliageTexture = createFoliageAtlasTexture(maxAnisotropy);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10, 16, 20, 0.55)');
  grad.addColorStop(0.65, 'rgba(10, 16, 20, 0.22)');
  grad.addColorStop(1, 'rgba(10, 16, 20, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);

  const contactShadowTexture = new THREE.CanvasTexture(shadowCanvas);
  contactShadowTexture.colorSpace = THREE.SRGBColorSpace;
  contactShadowTexture.needsUpdate = true;

  const mobTextures: MobTextureSet = {
    trorkFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#4e7e3e';
      fctx.fillRect(0, 0, 64, 64);
      // Brow & nose bridge shadows
      fctx.fillStyle = '#385f2b';
      fctx.fillRect(0, 0, 64, 16);
      fctx.fillRect(26, 26, 12, 16);
      // War paint crimson stripe across cheeks
      fctx.fillStyle = '#991b1b';
      fctx.fillRect(4, 34, 18, 7);
      fctx.fillRect(42, 34, 18, 7);
      // Fierce deep-set golden Hytale eyes
      fctx.fillStyle = '#181412';
      fctx.fillRect(8, 18, 16, 12);
      fctx.fillRect(40, 18, 16, 12);
      fctx.fillStyle = '#f59e0b';
      fctx.fillRect(11, 21, 10, 7);
      fctx.fillRect(43, 21, 10, 7);
      fctx.fillStyle = '#fef08a';
      fctx.fillRect(14, 22, 4, 4);
      fctx.fillRect(46, 22, 4, 4);
      // Scowling mouth & nostrils
      fctx.fillStyle = '#243c1c';
      fctx.fillRect(27, 36, 4, 4);
      fctx.fillRect(33, 36, 4, 4);
      fctx.fillStyle = '#1c1917';
      fctx.fillRect(14, 48, 36, 8);
    }),
    trorkChest: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#5c3a21';
      fctx.fillRect(0, 0, 64, 64);
      // Exposed green chest scar & war strap
      fctx.fillStyle = '#4e7e3e';
      fctx.fillRect(14, 6, 36, 24);
      fctx.fillStyle = '#7f1d1d';
      fctx.fillRect(20, 12, 22, 4);
      // Diagonal leather harness
      fctx.fillStyle = '#3b2414';
      for (let i = 0; i < 52; i += 4) {
        fctx.fillRect(i, i, 12, 8);
      }
      // Studded iron rivets & skull buckle
      fctx.fillStyle = '#94a3b8';
      fctx.fillRect(10, 10, 4, 4);
      fctx.fillRect(34, 34, 4, 4);
      fctx.fillStyle = '#e7d8b9';
      fctx.fillRect(24, 44, 16, 14);
      fctx.fillStyle = '#1c1917';
      fctx.fillRect(27, 48, 4, 4);
      fctx.fillRect(33, 48, 4, 4);
    }),
    chieftainFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#3f6832';
      fctx.fillRect(0, 0, 64, 64);
      // Skull war-paint markings
      fctx.fillStyle = '#1c1917';
      fctx.fillRect(0, 0, 64, 18);
      fctx.fillStyle = '#e7d8b9';
      fctx.fillRect(6, 12, 20, 6);
      fctx.fillRect(38, 12, 20, 6);
      fctx.fillStyle = '#b91c1c';
      fctx.fillRect(28, 4, 8, 30);
      // Glowing ember warlord eyes
      fctx.fillStyle = '#09090b';
      fctx.fillRect(8, 20, 17, 12);
      fctx.fillRect(39, 20, 17, 12);
      fctx.fillStyle = '#fb923c';
      fctx.fillRect(12, 22, 9, 7);
      fctx.fillRect(43, 22, 9, 7);
      fctx.fillStyle = '#fef08a';
      fctx.fillRect(15, 24, 3, 3);
      fctx.fillRect(46, 24, 3, 3);
      // Grimace & gold nose ring
      fctx.fillStyle = '#111827';
      fctx.fillRect(12, 47, 40, 10);
      fctx.fillStyle = '#fbbf24';
      fctx.fillRect(28, 39, 8, 6);
    }),
    kweebecFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#85593b';
      fctx.fillRect(0, 0, 64, 64);
      // Bark grain ridges
      fctx.fillStyle = '#634028';
      fctx.fillRect(6, 4, 4, 56);
      fctx.fillRect(54, 4, 4, 56);
      fctx.fillRect(28, 4, 8, 12);
      // Warm oversized Hytale Kweebec eyes
      fctx.fillStyle = '#1c1917';
      fctx.fillRect(10, 22, 15, 16);
      fctx.fillRect(39, 22, 15, 16);
      fctx.fillStyle = '#fbbf24';
      fctx.fillRect(12, 24, 11, 12);
      fctx.fillRect(41, 24, 11, 12);
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(14, 25, 4, 4);
      fctx.fillRect(43, 25, 4, 4);
      // Leafy cheek tufts & smile
      fctx.fillStyle = '#86efac';
      fctx.fillRect(8, 42, 10, 5);
      fctx.fillRect(46, 42, 10, 5);
      fctx.fillStyle = '#4a2e1b';
      fctx.fillRect(24, 46, 16, 4);
    }),
    kweebecElderFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#6b472f';
      fctx.fillRect(0, 0, 64, 64);
      // Wise mossy white-green eyebrows & beard
      fctx.fillStyle = '#d9f99d';
      fctx.fillRect(8, 16, 18, 6);
      fctx.fillRect(38, 16, 18, 6);
      fctx.fillStyle = '#1c1917';
      fctx.fillRect(11, 23, 14, 13);
      fctx.fillRect(39, 23, 14, 13);
      fctx.fillStyle = '#fde047';
      fctx.fillRect(13, 25, 10, 9);
      fctx.fillRect(41, 25, 10, 9);
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(15, 26, 3, 3);
      fctx.fillRect(43, 26, 3, 3);
      fctx.fillStyle = '#ecfccb';
      fctx.fillRect(14, 42, 36, 22);
    }),
    skeletonFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#e7e2d3';
      fctx.fillRect(0, 0, 64, 64);
      // Bone cracks
      fctx.fillStyle = '#a8a29e';
      fctx.fillRect(12, 4, 3, 12);
      fctx.fillRect(44, 6, 4, 10);
      // Deep sockets + glowing cyan Outlands eyes
      fctx.fillStyle = '#111827';
      fctx.fillRect(10, 22, 16, 14);
      fctx.fillRect(38, 22, 16, 14);
      fctx.fillRect(28, 38, 8, 8);
      fctx.fillStyle = '#38bdf8';
      fctx.fillRect(15, 26, 6, 6);
      fctx.fillRect(43, 26, 6, 6);
      // Teeth slits
      fctx.fillStyle = '#292524';
      for (let x = 14; x <= 46; x += 8) {
        fctx.fillRect(x, 50, 4, 10);
      }
    }),
    golemChest: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#475569';
      fctx.fillRect(0, 0, 64, 64);
      // Basalt plates + glowing cyan arcane cracks
      fctx.fillStyle = '#334155';
      fctx.fillRect(4, 4, 56, 56);
      fctx.fillStyle = '#22d3ee';
      fctx.fillRect(12, 14, 40, 4);
      fctx.fillRect(12, 46, 40, 4);
      fctx.fillRect(12, 14, 4, 36);
      fctx.fillRect(48, 14, 4, 36);
      // Moss veins
      fctx.fillStyle = '#4ca647';
      fctx.fillRect(0, 0, 18, 10);
      fctx.fillRect(42, 50, 22, 14);
    }),
    caveGoblinFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#476b5a';
      fctx.fillRect(0, 0, 64, 64);
      // Soot & cave dust forehead
      fctx.fillStyle = '#2c4237';
      fctx.fillRect(0, 0, 64, 16);
      fctx.fillRect(8, 36, 14, 8);
      fctx.fillRect(42, 36, 14, 8);
      // Large gleaming amber cave eyes
      fctx.fillStyle = '#0f172a';
      fctx.fillRect(8, 18, 18, 15);
      fctx.fillRect(38, 18, 18, 15);
      fctx.fillStyle = '#f59e0b';
      fctx.fillRect(11, 21, 12, 10);
      fctx.fillRect(41, 21, 12, 10);
      fctx.fillStyle = '#fef08a';
      fctx.fillRect(14, 23, 5, 5);
      fctx.fillRect(44, 23, 5, 5);
      // Pointed goblin nose & toothy grin
      fctx.fillStyle = '#335244';
      fctx.fillRect(27, 29, 10, 12);
      fctx.fillStyle = '#18181b';
      fctx.fillRect(14, 48, 36, 9);
      fctx.fillStyle = '#e7d8b9';
      fctx.fillRect(18, 49, 5, 6);
      fctx.fillRect(41, 49, 5, 6);
    }),
    caveCrawlerFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#1f1b38';
      fctx.fillRect(0, 0, 64, 64);
      // Chitin plate grooves
      fctx.fillStyle = '#312b57';
      fctx.fillRect(4, 4, 56, 14);
      fctx.fillStyle = '#0f0c1d';
      fctx.fillRect(29, 8, 6, 40);
      // 4 Glowing Cobalt/Magenta Spider Eyes
      fctx.fillStyle = '#38bdf8';
      fctx.fillRect(10, 22, 12, 10);
      fctx.fillRect(42, 22, 12, 10);
      fctx.fillStyle = '#e879f9';
      fctx.fillRect(18, 36, 8, 7);
      fctx.fillRect(38, 36, 8, 7);
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(13, 24, 4, 4);
      fctx.fillRect(45, 24, 4, 4);
    }),
    forestSpiritFace: createFaceCanvasTexture((fctx) => {
      fctx.fillStyle = '#c4b5fd';
      fctx.fillRect(0, 0, 64, 64);
      // Mystic rune markings on mask
      fctx.fillStyle = '#0e7490';
      fctx.fillRect(28, 6, 8, 22);
      fctx.fillRect(22, 14, 20, 4);
      // Luminous cyan spirit eyes
      fctx.fillStyle = '#1e1b4b';
      fctx.fillRect(9, 24, 15, 13);
      fctx.fillRect(40, 24, 15, 13);
      fctx.fillStyle = '#22d3ee';
      fctx.fillRect(12, 27, 9, 7);
      fctx.fillRect(43, 27, 9, 7);
      fctx.fillStyle = '#ecfeff';
      fctx.fillRect(14, 28, 4, 4);
      fctx.fillRect(45, 28, 4, 4);
      // Soft orchid cheek runes
      fctx.fillStyle = '#e879f9';
      fctx.fillRect(8, 44, 12, 4);
      fctx.fillRect(44, 44, 12, 4);
    }),
  };

  return {
    atlasTexture,
    bumpTexture,
    foliageTexture,
    contactShadowTexture,
    mobTextures,
  };
}

function createFoliageAtlasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const tile = 64; // 32x32 logical pixels @ 2x
  const c = document.createElement('canvas');
  c.width = tile * 2;
  c.height = tile * 2;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, c.width, c.height);

  const px = (tileCol: number, tileRow: number, x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(tileCol * tile + x * 2, tileRow * tile + y * 2, w * 2, h * 2);
  };

  // Helper to paint curved multi-tone grass blades inside a 32x32 tile
  const paintGrassBase = (tc: number, tr: number, dark: string, mid: string, light: string, tip: string) => {
    const blades: { x0: number; lean: number; h: number }[] = [
      { x0: 6, lean: -4, h: 17 },
      { x0: 10, lean: -2, h: 23 },
      { x0: 14, lean: 0, h: 27 },
      { x0: 18, lean: 1, h: 25 },
      { x0: 22, lean: 3, h: 21 },
      { x0: 26, lean: 4, h: 15 },
    ];
    for (const b of blades) {
      for (let i = 0; i < b.h; i++) {
        const t = i / b.h;
        const bx = Math.round(b.x0 + b.lean * t * t);
        const by = 31 - i;
        const w = i < b.h * 0.45 ? 2 : 1;
        const col = t < 0.25 ? dark : t < 0.62 ? mid : t < 0.85 ? light : tip;
        px(tc, tr, bx, by, col, w, 1);
        if (w === 2 && t >= 0.25) {
          px(tc, tr, bx + 1, by, dark, 1, 1);
        }
      }
    }
    // Ground shadow root cluster
    px(tc, tr, 8, 30, dark, 16, 2);
  };

  // (0,0) Tile 0: Emerald Hytale Grass Tuft
  paintGrassBase(0, 0, '#245c1e', '#469e35', '#76cf4c', '#a8f06c');

  // (1,0) Tile 1: Azure Bluebell Wildflower Clump
  paintGrassBase(1, 0, '#235920', '#3d8f34', '#5fb844', '#7ed454');
  const bells: [number, number][] = [
    [9, 10],
    [16, 6],
    [22, 11],
  ];
  for (const [fx, fy] of bells) {
    px(1, 0, fx, fy + 4, '#2d7029', 1, 8);
    px(1, 0, fx - 2, fy, '#1d4ed8', 5, 4);
    px(1, 0, fx - 1, fy - 1, '#38bdf8', 3, 4);
    px(1, 0, fx - 1, fy, '#bae6fd', 2, 2);
    px(1, 0, fx, fy + 3, '#fde047', 1, 1);
  }

  // (0,1) Tile 2: Golden Sun Marigold Clump
  paintGrassBase(0, 1, '#265c20', '#459636', '#69bd46', '#8ade5a');
  const marigolds: [number, number][] = [
    [8, 11],
    [16, 6],
    [23, 12],
  ];
  for (const [fx, fy] of marigolds) {
    px(0, 1, fx, fy + 4, '#2c6b27', 1, 8);
    px(0, 1, fx - 3, fy, '#b45309', 7, 5);
    px(0, 1, fx - 2, fy - 1, '#f59e0b', 5, 5);
    px(0, 1, fx - 1, fy, '#fef08a', 3, 3);
    px(0, 1, fx, fy + 1, '#ea580c', 1, 1);
  }

  // (1,1) Tile 3: Enchanted Forest Arcane Sprouts & Star Blossom
  paintGrassBase(1, 1, '#123e4a', '#1b7a7c', '#2cd1c8', '#7df9ff');
  const spirits: [number, number][] = [
    [10, 9],
    [17, 5],
    [23, 11],
  ];
  for (const [fx, fy] of spirits) {
    px(1, 1, fx, fy + 4, '#1b6d75', 1, 8);
    px(1, 1, fx - 2, fy, '#7e22ce', 5, 4);
    px(1, 1, fx - 1, fy - 1, '#e879f9', 3, 4);
    px(1, 1, fx, fy, '#cffafe', 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createWeaponPairTexture(
  maxAnisotropy: number,
  paint: (ctx: CanvasRenderingContext2D, bctx: CanvasRenderingContext2D) => void
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const bc = document.createElement('canvas');
  bc.width = 64;
  bc.height = 64;
  const bctx = bc.getContext('2d')!;
  bctx.imageSmoothingEnabled = false;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 64, 64);

  paint(ctx, bctx);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapNearestFilter;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bc);
  bump.magFilter = THREE.NearestFilter;
  bump.minFilter = THREE.NearestMipmapNearestFilter;
  bump.anisotropy = maxAnisotropy;
  bump.needsUpdate = true;

  return { map, bump };
}

export function createWeaponTextures(maxAnisotropy = 4): WeaponTextureSet {
  // 1. Forged Damascus Rune Steel (Rune Sword)
  const runeSteel = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#8b9bb0';
    ctx.fillRect(0, 0, 64, 64);
    // Razor bright beveled outer edges + shadow transition bevel
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 6, 64);
    ctx.fillRect(58, 0, 6, 64);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(6, 0, 6, 64);
    ctx.fillRect(52, 0, 6, 64);
    bctx.fillStyle = '#d4d4d4';
    bctx.fillRect(0, 0, 8, 64);
    bctx.fillRect(56, 0, 8, 64);
    // Hand-hammered Damascus wave bands
    for (let y = 0; y < 64; y += 4) {
      const shift = Math.round(Math.sin(y * 0.25) * 3);
      ctx.fillStyle = y % 8 === 0 ? '#a9b7c9' : '#6f7e91';
      ctx.fillRect(12 + shift, y, 40 - Math.abs(shift), 2);
      bctx.fillStyle = y % 8 === 0 ? '#9c9c9c' : '#6c6c6c';
      bctx.fillRect(12, y, 40, 2);
    }
    // Deep recessed central fuller + Orbis cyan glyph knots
    ctx.fillStyle = '#2b3647';
    ctx.fillRect(25, 2, 14, 60);
    ctx.fillStyle = '#475569';
    ctx.fillRect(27, 4, 10, 56);
    bctx.fillStyle = '#323232';
    bctx.fillRect(25, 2, 14, 60);
    ctx.fillStyle = '#22d3ee';
    for (let y = 6; y < 58; y += 10) {
      ctx.fillRect(29, y, 6, 6);
      ctx.fillRect(23, y + 2, 18, 2);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(30, y + 2, 4, 2);
      ctx.fillStyle = '#22d3ee';
    }
  });

  // 2. Chipped Shadow Obsidian (Shadow Daggers)
  const shadowObsidian = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#17133b';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#d8b4fe';
    ctx.fillRect(0, 0, 6, 64);
    ctx.fillRect(58, 0, 6, 64);
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(6, 0, 4, 64);
    ctx.fillRect(54, 0, 4, 64);
    bctx.fillStyle = '#e0e0e0';
    bctx.fillRect(0, 0, 7, 64);
    bctx.fillRect(57, 0, 7, 64);
    for (let y = 0; y < 64; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? '#2e276b' : '#0f0c29';
      ctx.fillRect(10, y, 44, 4);
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(18, y + 1, 28, 2);
      bctx.fillStyle = '#525252';
      bctx.fillRect(16, y, 32, 3);
    }
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(29, 8, 6, 46);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(31, 14, 2, 34);
  });

  // 3. Hammered Thorium Jade Steel (Thorium Battleaxe)
  const thoriumBlade = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(0, 0, 7, 64);
    ctx.fillRect(57, 0, 7, 64);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(7, 0, 5, 64);
    ctx.fillRect(52, 0, 5, 64);
    bctx.fillStyle = '#e4e4e4';
    bctx.fillRect(0, 0, 9, 64);
    bctx.fillRect(55, 0, 9, 64);
    ctx.fillStyle = '#0d9468';
    ctx.fillRect(12, 4, 40, 56);
    ctx.fillStyle = '#046c4e';
    ctx.fillRect(18, 10, 28, 44);
    bctx.fillStyle = '#484848';
    bctx.fillRect(18, 10, 28, 44);
    // Dwarven Thorium Rune Knotwork
    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(26, 14, 12, 36);
    ctx.fillRect(16, 28, 32, 8);
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(29, 24, 6, 16);
    for (const [rx, ry] of [
      [13, 8],
      [46, 8],
      [13, 50],
      [46, 50],
    ]) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx - 1, ry - 1, 7, 7);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx, ry, 5, 5);
    }
  });

  // 4. Sun Mithril & Ornate Gold Filigree (Sun Mace / Guards)
  const sunMithril = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(5, 5, 54, 54);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(9, 9, 46, 46);
    bctx.fillStyle = '#b8b8b8';
    bctx.fillRect(6, 6, 52, 52);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 24, 64, 16);
    ctx.fillRect(24, 0, 16, 64);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(2, 26, 60, 12);
    ctx.fillRect(26, 2, 12, 60);
    bctx.fillStyle = '#ebebeb';
    bctx.fillRect(0, 24, 64, 16);
    bctx.fillRect(24, 0, 16, 64);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(26, 26, 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1, 1, 4, 62);
    ctx.fillRect(59, 1, 4, 62);
  });

  // 5. Stitched Leather Grip & Rich Oak Woodgrain
  const woodGrip = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#5c3419';
    ctx.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? '#7c4825' : '#4a2913';
      ctx.fillRect(x, 0, 4, 64);
      bctx.fillStyle = x % 12 === 0 ? '#a8a8a8' : '#6c6c6c';
      bctx.fillRect(x, 0, 4, 64);
    }
    for (let y = 4; y < 60; y += 10) {
      ctx.fillStyle = '#291509';
      ctx.fillRect(0, y, 64, 5);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, y + 1, 64, 3);
      ctx.fillStyle = '#d97706';
      for (let sx = 4; sx < 64; sx += 12) {
        ctx.fillRect(sx, y + 1, 4, 2);
      }
      bctx.fillStyle = '#444444';
      bctx.fillRect(0, y, 64, 5);
    }
  });

  // 6. Charred Ember Ashwood (Flame Staff)
  const flameStaff = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#26140d';
    ctx.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = '#3f2217';
      ctx.fillRect(x, 0, 5, 64);
    }
    ctx.fillStyle = '#ea580c';
    for (let y = 6; y < 60; y += 12) {
      ctx.fillRect(8, y, 48, 3);
      ctx.fillRect(27, y - 3, 10, 9);
      bctx.fillStyle = '#343434';
      bctx.fillRect(8, y, 48, 3);
    }
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(30, 10, 4, 44);
  });

  // 7. Tempered Forged Iron (Pickaxe & Shields)
  const ironPick = createWeaponPairTexture(maxAnisotropy, (ctx, bctx) => {
    ctx.fillStyle = '#526071';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 64, 9);
    ctx.fillRect(0, 55, 64, 9);
    bctx.fillStyle = '#e0e0e0';
    bctx.fillRect(0, 0, 64, 9);
    bctx.fillRect(0, 55, 64, 9);
    for (let x = 6; x < 64; x += 14) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, 12, 6, 40);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 6, 16, 4, 32);
      bctx.fillStyle = '#5e5e5e';
      bctx.fillRect(x, 12, 6, 40);
    }
  });

  return {
    runeSteelMap: runeSteel.map,
    runeSteelBump: runeSteel.bump,
    shadowObsidianMap: shadowObsidian.map,
    shadowObsidianBump: shadowObsidian.bump,
    thoriumBladeMap: thoriumBlade.map,
    thoriumBladeBump: thoriumBlade.bump,
    sunMithrilMap: sunMithril.map,
    sunMithrilBump: sunMithril.bump,
    woodGripMap: woodGrip.map,
    woodGripBump: woodGrip.bump,
    flameStaffMap: flameStaff.map,
    flameStaffBump: flameStaff.bump,
    ironPickMap: ironPick.map,
  };
}

export function createDynamicCharacterTextures(initialConfig?: CharacterConfig): {
  face: THREE.CanvasTexture;
  torso: THREE.CanvasTexture;
  faceCanvas: HTMLCanvasElement;
  torsoCanvas: HTMLCanvasElement;
} {
  const cfg = initialConfig ?? presetToCharacterConfig('ranger');

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 64;
  faceCanvas.height = 64;
  const fctx = faceCanvas.getContext('2d')!;
  fctx.imageSmoothingEnabled = false;
  drawCharacterFace(fctx, cfg);
  const face = new THREE.CanvasTexture(faceCanvas);
  face.colorSpace = THREE.SRGBColorSpace;
  face.magFilter = THREE.NearestFilter;
  face.minFilter = THREE.NearestFilter;
  face.needsUpdate = true;

  const torsoCanvas = document.createElement('canvas');
  torsoCanvas.width = 64;
  torsoCanvas.height = 64;
  const tctx = torsoCanvas.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  drawCharacterTorso(tctx, cfg);
  const torso = new THREE.CanvasTexture(torsoCanvas);
  torso.colorSpace = THREE.SRGBColorSpace;
  torso.magFilter = THREE.NearestFilter;
  torso.minFilter = THREE.NearestFilter;
  torso.needsUpdate = true;

  return { face, torso, faceCanvas, torsoCanvas };
}

export function repaintCharacterTextures(
  config: CharacterConfig,
  faceTex: THREE.CanvasTexture,
  torsoTex: THREE.CanvasTexture,
  faceCanvas: HTMLCanvasElement,
  torsoCanvas: HTMLCanvasElement
) {
  const fctx = faceCanvas.getContext('2d')!;
  fctx.imageSmoothingEnabled = false;
  drawCharacterFace(fctx, config);
  faceTex.needsUpdate = true;

  const tctx = torsoCanvas.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  drawCharacterTorso(tctx, config);
  torsoTex.needsUpdate = true;
}

function drawCharacterFace(ctx: CanvasRenderingContext2D, cfg: CharacterConfig) {
  ctx.fillStyle = cfg.skinTone;
  ctx.fillRect(0, 0, 64, 64);

  if (cfg.eyeStyle === 'creeper') {
    const spots = ['#2d8a24', '#56d147', '#329127', '#6be05a'];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = spots[(x * 3 + y * 5) % spots.length];
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }
    ctx.fillStyle = '#0a0f0a';
    ctx.fillRect(8, 16, 16, 16);
    ctx.fillRect(40, 16, 16, 16);
    ctx.fillRect(24, 32, 16, 8);
    ctx.fillRect(16, 40, 32, 16);
    ctx.fillRect(16, 56, 8, 8);
    ctx.fillRect(40, 56, 8, 8);
    return;
  }

  // Hair fringe across forehead
  ctx.fillStyle = cfg.hairColor;
  ctx.fillRect(0, 0, 64, 14);
  if (cfg.headgear === 'alex' || cfg.headgear === 'spiky') {
    ctx.fillRect(0, 14, 12, 10);
    ctx.fillRect(52, 14, 12, 6);
  }

  // Eyebrows (angled when determined)
  ctx.fillStyle = cfg.hairColor;
  if (cfg.eyeStyle === 'determined') {
    ctx.fillRect(8, 19, 10, 4);
    ctx.fillRect(18, 22, 6, 3);
    ctx.fillRect(46, 19, 10, 4);
    ctx.fillRect(40, 22, 6, 3);
  } else {
    ctx.fillRect(8, 20, 16, 4);
    ctx.fillRect(40, 20, 16, 4);
  }

  // Eyes
  if (cfg.eyeStyle === 'arcane') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(8, 26, 16, 12);
    ctx.fillRect(40, 26, 16, 12);
    ctx.fillStyle = cfg.eyeColor;
    ctx.fillRect(10, 28, 12, 8);
    ctx.fillRect(42, 28, 12, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13, 29, 5, 5);
    ctx.fillRect(45, 29, 5, 5);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 26, 16, 12);
    ctx.fillRect(40, 26, 16, 12);
    ctx.fillStyle = cfg.eyeColor;
    ctx.fillRect(12, 26, 10, 12);
    ctx.fillRect(42, 26, 10, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 28, 6, 8);
    ctx.fillRect(44, 28, 6, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13, 27, 4, 4);
    ctx.fillRect(43, 27, 4, 4);
  }

  // Nose & mouth
  ctx.fillStyle = 'rgba(90,45,25,0.28)';
  ctx.fillRect(28, 39, 8, 4);

  // Facial details
  if (cfg.facialDetail === 'stubble') {
    ctx.fillStyle = '#4a2a18';
    ctx.fillRect(18, 46, 28, 12);
    ctx.fillStyle = cfg.skinTone;
    ctx.fillRect(24, 46, 16, 6);
  } else if (cfg.facialDetail === 'beard') {
    ctx.fillStyle = cfg.hairColor;
    ctx.fillRect(12, 44, 40, 20);
    ctx.fillStyle = '#c98862';
    ctx.fillRect(26, 46, 12, 4);
  } else if (cfg.facialDetail === 'warpaint') {
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(8, 40, 14, 4);
    ctx.fillRect(42, 40, 14, 4);
    ctx.fillStyle = 'rgba(70,35,20,0.45)';
    ctx.fillRect(24, 49, 16, 3);
  } else {
    ctx.fillStyle = 'rgba(70,35,20,0.45)';
    ctx.fillRect(24, 49, 16, 3);
  }
}

function drawCharacterTorso(ctx: CanvasRenderingContext2D, cfg: CharacterConfig) {
  ctx.fillStyle = cfg.primaryColor;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, 5, 64);
  ctx.fillRect(59, 0, 5, 64);
  ctx.fillRect(0, 58, 64, 6);

  ctx.fillStyle = cfg.skinTone;
  ctx.fillRect(22, 0, 20, 8);

  if (cfg.torsoStyle === 'bedrock_tee') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(20, 8, 24, 5);
    ctx.fillRect(26, 13, 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(6, 10, 10, 44);
  } else if (cfg.torsoStyle === 'creeper_hoodie') {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(30, 8, 4, 56);
    ctx.fillStyle = '#090d08';
    ctx.fillRect(18, 20, 10, 10);
    ctx.fillRect(36, 20, 10, 10);
    ctx.fillRect(26, 30, 12, 6);
    ctx.fillRect(22, 36, 20, 10);
  } else if (cfg.torsoStyle === 'knight_plate') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(8, 12, 48, 36);
    ctx.fillStyle = cfg.metalColor;
    ctx.fillRect(26, 18, 12, 22);
    ctx.fillRect(18, 24, 28, 8);
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(29, 25, 6, 6);
  } else if (cfg.torsoStyle === 'arcane_robe') {
    ctx.fillStyle = cfg.cloakColor;
    ctx.fillRect(12, 6, 8, 58);
    ctx.fillRect(44, 6, 8, 58);
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(28, 18, 8, 26);
    ctx.fillRect(22, 26, 20, 6);
  } else if (cfg.torsoStyle === 'trapper_fur') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6, 6, 52, 10);
    ctx.fillStyle = cfg.secondaryColor;
    ctx.fillRect(14, 16, 36, 32);
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(28, 22, 8, 14);
  } else {
    // ranger_tunic
    ctx.fillStyle = cfg.secondaryColor;
    for (let i = 0; i < 46; i += 4) {
      ctx.fillRect(8 + i, 8 + i, 10, 6);
    }
    ctx.fillStyle = cfg.accentColor;
    ctx.fillRect(22, 22, 7, 7);
  }

  ctx.fillStyle = cfg.secondaryColor;
  ctx.fillRect(0, 50, 64, 10);
  ctx.fillStyle = cfg.accentColor;
  ctx.fillRect(26, 49, 12, 12);
}

function createFaceCanvasTexture(draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

