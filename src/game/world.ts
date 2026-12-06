import * as THREE from 'three';
import { BlockType } from './types';
import { ATLAS_GRID, TILE } from './textures';

export const CHUNK_SIZE = 16;
export const WORLD_Y = 40;
export const SEA_LEVEL = 14;
export const RENDER_RADIUS = 3; // 7 x 7 = 49 active chunks around the player
export const UNLOAD_RADIUS = 5;

function hash2D(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, z * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export function chunkCoord(v: number): number {
  return Math.floor(v / CHUNK_SIZE);
}

export function localCoord(v: number): number {
  const m = v % CHUNK_SIZE;
  return m < 0 ? m + CHUNK_SIZE : m;
}

function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

function localIdx(lx: number, y: number, lz: number): number {
  return (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
}

export function isBlockSolid(b: BlockType): boolean {
  return b !== BlockType.AIR && b !== BlockType.WATER;
}

export function isBlockOpaque(b: BlockType): boolean {
  return b !== BlockType.AIR && b !== BlockType.WATER;
}

function getBlockTile(block: BlockType, dirY: number): number {
  switch (block) {
    case BlockType.GRASS:
      if (dirY > 0) return TILE.GRASS_TOP;
      if (dirY < 0) return TILE.DIRT;
      return TILE.GRASS_SIDE;
    case BlockType.DIRT:
      return TILE.DIRT;
    case BlockType.STONE:
      return TILE.STONE;
    case BlockType.MOSSY_STONE:
      return TILE.MOSSY_STONE;
    case BlockType.OAK_LOG:
      return dirY !== 0 ? TILE.OAK_LOG_TOP : TILE.OAK_LOG_SIDE;
    case BlockType.OAK_LEAVES:
      return TILE.OAK_LEAVES;
    case BlockType.AUTUMN_LEAVES:
      return TILE.AUTUMN_LEAVES;
    case BlockType.SAND:
      return TILE.SAND;
    case BlockType.WATER:
      return TILE.WATER;
    case BlockType.PLANKS:
      return TILE.PLANKS;
    case BlockType.RUNE_BRICK:
      return TILE.RUNE_BRICK;
    case BlockType.MANA_CRYSTAL:
      return TILE.MANA_CRYSTAL;
    case BlockType.GOLD_ORE:
      return TILE.GOLD_ORE;
    case BlockType.TORCH_BLOCK:
      return TILE.TORCH;
    case BlockType.SNOW:
      return TILE.SNOW;
    case BlockType.ICE:
      return TILE.ICE;
    case BlockType.PINE_LEAVES:
      return TILE.PINE_LEAVES;
    case BlockType.DEEPSLATE:
      return TILE.DEEPSLATE;
    case BlockType.IRON_ORE:
      return TILE.IRON_ORE;
    case BlockType.THORIUM_ORE:
      return TILE.THORIUM_ORE;
    case BlockType.COBALT_ORE:
      return TILE.COBALT_ORE;
    case BlockType.ENCHANTED_GRASS:
      if (dirY > 0) return TILE.ENCHANTED_GRASS_TOP;
      if (dirY < 0) return TILE.DIRT;
      return TILE.ENCHANTED_GRASS_SIDE;
    case BlockType.ENCHANTED_LOG:
      return dirY !== 0 ? TILE.ENCHANTED_LOG_TOP : TILE.ENCHANTED_LOG_SIDE;
    case BlockType.ENCHANTED_LEAVES:
      return TILE.ENCHANTED_LEAVES;
    case BlockType.GLOW_SHROOM:
      return TILE.GLOW_SHROOM;
    default:
      return TILE.STONE;
  }
}

interface FaceDef {
  dir: [number, number, number];
  corners: [number, number, number][];
  uvs: [number, number][];
  shade: number;
}

const FACES: FaceDef[] = [
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 1.0,
  },
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.56,
  },
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.86,
  },
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.8,
  },
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.91,
  },
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    uvs: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    shade: 0.74,
  },
];

export interface ChunkMeshes {
  solid: THREE.Mesh | null;
  water: THREE.Mesh | null;
  emissive: THREE.Mesh | null;
}

export interface RaycastHit {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  block: BlockType;
  distance: number;
}

export type BiomeKind = 'emerald' | 'autumn' | 'sands' | 'borea' | 'enchanted';

export interface FoliageSpot {
  x: number;
  y: number;
  z: number;
  kind: 'grass' | 'azure' | 'marigold' | 'enchanted';
  scale: number;
  rotY: number;
}

export class VoxelWorld {
  private chunkData = new Map<string, Uint8Array>();
  private chunkFoliage = new Map<string, FoliageSpot[]>();
  private dirtyChunks = new Set<string>();
  public chunkGroup = new THREE.Group();
  private chunkMap = new Map<string, ChunkMeshes>();
  private lastCenterCx = 999999;
  private lastCenterCz = 999999;

  private solidMat: THREE.MeshStandardMaterial;
  private waterMat: THREE.MeshStandardMaterial;
  private emissiveMat: THREE.MeshStandardMaterial;
  public waterTimeUniform = { value: 0 };

  public spawnPos = new THREE.Vector3(24.5, 19, 32.5);
  public campfirePos = new THREE.Vector3(26.5, 18, 30.5);
  public templeCenter = new THREE.Vector3(48.5, 19, 44.5);
  public chestPos = new THREE.Vector3(48.5, 19, 46.5);
  public trorkCampPos = new THREE.Vector3(17.5, 18, 48.5);
  public portalTemplePos = new THREE.Vector3(48.5, 19, 39.5);
  public portalDesertPos = new THREE.Vector3(56.5, 18, 18.5);
  public bossArenaPos = new THREE.Vector3(57.5, 18, 12.5);
  public kweebecElderPos = new THREE.Vector3(29.5, 18, 22.5);
  public boreaPeakPos = new THREE.Vector3(14.5, 24, 13.5);
  public enchantedCenter = new THREE.Vector3(70.5, 19, 68.5);
  public caveEntrancePos = new THREE.Vector3(28.5, 18, 37.5);
  public caveSpawns: THREE.Vector3[] = [];
  public enchantedSpawns: THREE.Vector3[] = [];

  constructor(atlasTexture: THREE.CanvasTexture, bumpTexture: THREE.CanvasTexture) {
    this.solidMat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      bumpMap: bumpTexture,
      bumpScale: 0.025,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.12,
    });

    this.waterMat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      roughness: 0.34,
      metalness: 0.05,
      envMapIntensity: 0.26,
      depthWrite: false,
    });

    this.waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = this.waterTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWaterTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float wave = sin(position.x * 1.8 + uWaterTime * 2.4) * cos(position.z * 1.6 + uWaterTime * 1.9);
           transformed.y += wave * 0.055;`
        );
    };

    this.emissiveMat = new THREE.MeshStandardMaterial({
      map: atlasTexture,
      vertexColors: true,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: atlasTexture,
      emissiveIntensity: 1.05,
      roughness: 0.24,
      metalness: 0.15,
      envMapIntensity: 0.5,
    });

    this.generateStarterValley();
    this.updateChunksAround(this.spawnPos.x, this.spawnPos.z);
  }

  private ensureChunkArray(cx: number, cz: number): Uint8Array {
    const key = chunkKey(cx, cz);
    let arr = this.chunkData.get(key);
    if (!arr) {
      arr = new Uint8Array(CHUNK_SIZE * WORLD_Y * CHUNK_SIZE);
      this.chunkData.set(key, arr);
    }
    return arr;
  }

  private isStarterChunk(cx: number, cz: number): boolean {
    return cx >= 0 && cx <= 5 && cz >= 0 && cz <= 5;
  }

  public inBounds(_x: number, y: number, _z: number): boolean {
    return y >= 0 && y < WORLD_Y;
  }

  public getBlock(x: number, y: number, z: number): BlockType {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (iy < 0 || iy >= WORLD_Y) return BlockType.AIR;
    const arr = this.chunkData.get(chunkKey(chunkCoord(ix), chunkCoord(iz)));
    if (!arr) return BlockType.AIR;
    return arr[localIdx(localCoord(ix), iy, localCoord(iz))] as BlockType;
  }

  public setBlockRaw(x: number, y: number, z: number, block: BlockType) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (iy < 0 || iy >= WORLD_Y) return;
    const arr = this.ensureChunkArray(chunkCoord(ix), chunkCoord(iz));
    arr[localIdx(localCoord(ix), iy, localCoord(iz))] = block;
  }

  public setBlockAndRebuild(x: number, y: number, z: number, block: BlockType) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    if (iy < 0 || iy >= WORLD_Y) return;
    const cx = chunkCoord(ix);
    const cz = chunkCoord(iz);
    const lx = localCoord(ix);
    const lz = localCoord(iz);

    const arr = this.ensureChunkArray(cx, cz);
    arr[localIdx(lx, iy, lz)] = block;
    this.dirtyChunks.add(chunkKey(cx, cz));

    const affected = new Set<string>([chunkKey(cx, cz)]);
    if (lx === 0) affected.add(chunkKey(cx - 1, cz));
    if (lx === CHUNK_SIZE - 1) affected.add(chunkKey(cx + 1, cz));
    if (lz === 0) affected.add(chunkKey(cx, cz - 1));
    if (lz === CHUNK_SIZE - 1) affected.add(chunkKey(cx, cz + 1));

    for (const key of affected) {
      if (this.chunkMap.has(key)) {
        const [acx, acz] = key.split(',').map(Number);
        this.rebuildChunk(acx, acz);
      }
    }
  }

  public sampleBiomeAt(wx: number, wz: number): BiomeKind {
    // Preserve Orbis Valley starter regions inside [0..90] with soft edge blend
    if (wx >= -6 && wx <= 96 && wz >= -6 && wz <= 96) {
      if (wx <= 24 && wz <= 23) return 'borea';
      if (wx >= 47 && wz <= 31) return 'sands';
      if (wx >= 56 && wz >= 46) return 'enchanted';
      if (wx > 39 && wz < 34) return 'autumn';
      if (wx >= 0 && wx <= 90 && wz >= 0 && wz <= 90) return 'emerald';
    }

    const temp = fbm(wx * 0.011 + 13.7, wz * 0.011 - 9.2, 3);
    const magic = fbm(wx * 0.013 - 21.4, wz * 0.013 + 17.8, 3);
    if (temp < 0.36) return 'borea';
    if (temp > 0.62) return 'sands';
    if (magic > 0.58) return 'enchanted';
    if (magic > 0.48) return 'autumn';
    return 'emerald';
  }

  public sampleColumn(wx: number, wz: number): { h: number; biome: BiomeKind } {
    const biome = this.sampleBiomeAt(wx, wz);
    const baseNoise = fbm(wx * 0.042, wz * 0.042, 4);
    const detailNoise = fbm(wx * 0.11 + 19, wz * 0.11 + 7, 2);

    const insideStarter = wx >= 0 && wx < 90 && wz >= 0 && wz < 90;
    let hFloat = 14 + baseNoise * 6.4 + detailNoise * 1.9;

    if (insideStarter) {
      const lakeDist = Math.hypot(wx - 35, wz - 24);
      const lakeDip = Math.max(0, 1 - lakeDist / 11.5) * 4.8;
      const boreaPeakLift =
        wx <= 24 && wz <= 22 ? Math.max(0, 1 - Math.hypot(wx - 13, wz - 12) / 14) * 5.2 : 0;
      const enchantedLift =
        wx >= 56 && wz >= 46 ? Math.max(0, 1 - Math.hypot(wx - 70, wz - 68) / 22) * 2.2 : 0;

      hFloat = 14 + baseNoise * 6.2 + detailNoise * 1.8 - lakeDip + boreaPeakLift + enchantedLift;

      const campDist = Math.hypot(wx - 25, wz - 31);
      const campFlat = campDist < 6.5 ? 1 - campDist / 6.5 : 0;
      const templeDist = Math.hypot(wx - 48, wz - 44);
      const templeFlat = templeDist < 9.5 ? 1 - templeDist / 9.5 : 0;
      const trorkDist = Math.hypot(wx - 17, wz - 48);
      const trorkFlat = trorkDist < 6 ? 1 - trorkDist / 6 : 0;
      const desertDist = Math.hypot(wx - 57, wz - 15);
      const desertFlat = desertDist < 8 ? 1 - desertDist / 8 : 0;
      const enchantedDist = Math.hypot(wx - 70, wz - 68);
      const enchantedFlat = enchantedDist < 8 ? 1 - enchantedDist / 8 : 0;

      if (campFlat > 0.22) hFloat = THREE.MathUtils.lerp(hFloat, 17, campFlat);
      if (templeFlat > 0.22) hFloat = THREE.MathUtils.lerp(hFloat, 18, templeFlat);
      if (trorkFlat > 0.25) hFloat = THREE.MathUtils.lerp(hFloat, 17, trorkFlat);
      if (desertFlat > 0.22) hFloat = THREE.MathUtils.lerp(hFloat, 17, desertFlat);
      if (enchantedFlat > 0.22) hFloat = THREE.MathUtils.lerp(hFloat, 18, enchantedFlat);
    } else {
      // Infinite rolling hills, ocean inlets & alpine peaks without any border wall
      const macroNoise = fbm(wx * 0.016 + 41.3, wz * 0.016 - 27.1, 3);
      const riverDip = Math.max(0, 0.36 - macroNoise) * 16;
      const mountainLift =
        biome === 'borea'
          ? Math.max(0, baseNoise - 0.38) * 18
          : Math.max(0, macroNoise - 0.62) * 18;
      hFloat = 13.5 + baseNoise * 6.5 + detailNoise * 2.0 + mountainLift - riverDip;
    }

    const h = THREE.MathUtils.clamp(Math.round(hFloat), 11, WORLD_Y - 6);
    return { h, biome };
  }

  public isUndergroundAt(x: number, y: number, z: number): boolean {
    if (y > 12) return false;
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const startY = Math.max(0, Math.floor(y) + 2);
    let solidRoofCount = 0;
    for (let cy = startY; cy < WORLD_Y; cy++) {
      const b = this.getBlock(ix, cy, iz);
      if (
        isBlockSolid(b) &&
        b !== BlockType.OAK_LEAVES &&
        b !== BlockType.AUTUMN_LEAVES &&
        b !== BlockType.PINE_LEAVES &&
        b !== BlockType.ENCHANTED_LEAVES
      ) {
        solidRoofCount++;
        if (solidRoofCount >= 2) return true;
      }
    }
    return false;
  }

  public getBiomeAt(x: number, z: number, y = 22): string {
    if (this.isUndergroundAt(x, y, z)) return 'מערות העומק והעפרות';
    if (Math.hypot(x - this.templeCenter.x, z - this.templeCenter.z) < 13) {
      return 'מקדש הרונות העתיק';
    }
    if (Math.hypot(x - this.trorkCampPos.x, z - this.trorkCampPos.z) < 10) {
      return 'מחנה הטרורקים';
    }
    if (Math.hypot(x - 35, z - 24) < 12) return 'לגונת הבדולח';

    const col = this.sampleColumn(Math.floor(x), Math.floor(z));
    if (col.h <= SEA_LEVEL - 1 && col.biome !== 'borea') return 'לגונת הבדולח';
    switch (col.biome) {
      case 'borea':
        return 'פסגות בוראה המושלגות';
      case 'sands':
        return 'דיונות החול השואג';
      case 'enchanted':
        return 'היער הקסום';
      case 'autumn':
        return 'חורשת השלכת הזהובה';
      default:
        return 'יער האזמרגד';
    }
  }

  public groundHeightAt(x: number, z: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const key = chunkKey(chunkCoord(ix), chunkCoord(iz));
    if (this.chunkData.has(key)) {
      for (let y = WORLD_Y - 1; y >= 0; y--) {
        const b = this.getBlock(ix, y, iz);
        if (isBlockSolid(b)) {
          return y + 1;
        }
      }
    }
    return Math.max(SEA_LEVEL + 1, this.sampleColumn(ix, iz).h + 1);
  }

  public groundHeightAtNear(x: number, z: number, nearY: number): number {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const key = chunkKey(chunkCoord(ix), chunkCoord(iz));
    if (!this.chunkData.has(key)) {
      return this.sampleColumn(ix, iz).h + 1;
    }
    const maxCheck = THREE.MathUtils.clamp(Math.floor(nearY + 3.2), 1, WORLD_Y - 3);
    for (let y = maxCheck; y >= 0; y--) {
      const b = this.getBlock(ix, y, iz);
      if (
        isBlockSolid(b) &&
        !isBlockSolid(this.getBlock(ix, y + 1, iz)) &&
        !isBlockSolid(this.getBlock(ix, y + 2, iz))
      ) {
        return y + 1;
      }
    }
    return this.groundHeightAt(x, z);
  }

  private fillTerrainColumn(x: number, z: number) {
    const { h, biome } = this.sampleColumn(x, z);
    const isZone3Borea = biome === 'borea';
    const isZone2Sands = biome === 'sands';
    const isEnchantedForest = biome === 'enchanted';

    for (let y = 0; y < WORLD_Y; y++) {
      if (y <= 1) {
        this.setBlockRaw(x, y, z, BlockType.DEEPSLATE);
      } else if (y < h - 3) {
        const oreRoll = hash2D(x * 3.1 + y * 1.7, z * 2.7 - y * 1.3);
        if (y <= 6) {
          if (oreRoll > 0.962) {
            this.setBlockRaw(x, y, z, BlockType.COBALT_ORE);
          } else if (oreRoll > 0.922) {
            this.setBlockRaw(x, y, z, BlockType.THORIUM_ORE);
          } else if (oreRoll < 0.028) {
            this.setBlockRaw(x, y, z, BlockType.MANA_CRYSTAL);
          } else if (oreRoll < 0.055) {
            this.setBlockRaw(x, y, z, BlockType.GOLD_ORE);
          } else {
            this.setBlockRaw(x, y, z, BlockType.DEEPSLATE);
          }
        } else {
          if (oreRoll > 0.945) {
            this.setBlockRaw(x, y, z, BlockType.IRON_ORE);
          } else if (oreRoll > 0.915) {
            this.setBlockRaw(x, y, z, BlockType.GOLD_ORE);
          } else if (oreRoll < 0.025) {
            this.setBlockRaw(x, y, z, BlockType.MANA_CRYSTAL);
          } else {
            this.setBlockRaw(x, y, z, BlockType.STONE);
          }
        }
      } else if (y < h) {
        if (isZone3Borea) {
          this.setBlockRaw(x, y, z, y === h - 1 ? BlockType.ICE : BlockType.STONE);
        } else if (h <= SEA_LEVEL + 1 || isZone2Sands) {
          this.setBlockRaw(x, y, z, BlockType.SAND);
        } else if (h >= 24) {
          this.setBlockRaw(x, y, z, y === h - 1 ? BlockType.MOSSY_STONE : BlockType.STONE);
        } else {
          this.setBlockRaw(x, y, z, BlockType.DIRT);
        }
      } else if (y === h) {
        if (isZone3Borea) {
          const glacierPool = Math.hypot(x - 19, z - 17) < 3.6;
          this.setBlockRaw(x, y, z, glacierPool ? BlockType.ICE : BlockType.SNOW);
        } else if (h <= SEA_LEVEL + 1 || isZone2Sands) {
          this.setBlockRaw(x, y, z, BlockType.SAND);
        } else if (h >= 25) {
          this.setBlockRaw(x, y, z, hash2D(x, z) > 0.38 ? BlockType.MOSSY_STONE : BlockType.STONE);
        } else if (isEnchantedForest) {
          this.setBlockRaw(x, y, z, BlockType.ENCHANTED_GRASS);
        } else {
          this.setBlockRaw(x, y, z, BlockType.GRASS);
        }
      } else if (y <= SEA_LEVEL) {
        this.setBlockRaw(x, y, z, isZone3Borea ? BlockType.ICE : BlockType.WATER);
      }
    }
  }

  private carveEllipsoid(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) {
    const minX = Math.max(2, Math.floor(cx - rx));
    const maxX = Math.min(93, Math.ceil(cx + rx));
    const minY = Math.max(3, Math.floor(cy - ry));
    const maxY = Math.min(10, Math.ceil(cy + ry));
    const minZ = Math.max(2, Math.floor(cz - rz));
    const maxZ = Math.min(93, Math.ceil(cz + rz));

    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let y = minY; y <= maxY; y++) {
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          const nz = (z - cz) / rz;
          if (nx * nx + ny * ny + nz * nz <= 1.0) {
            this.setBlockRaw(x, y, z, BlockType.AIR);
          }
        }
      }
    }
  }

  private carveEntranceRamp(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    wallBlock: BlockType
  ) {
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = Math.round(THREE.MathUtils.lerp(x0, x1, t));
      const sy = Math.round(THREE.MathUtils.lerp(y0, y1, t));
      const sz = Math.round(THREE.MathUtils.lerp(z0, z1, t));

      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = 0; dy <= 3; dy++) {
            this.setBlockRaw(sx + dx, sy + dy, sz + dz, BlockType.AIR);
          }
          if (sy - 1 >= 1 && !isBlockSolid(this.getBlock(sx + dx, sy - 1, sz + dz))) {
            this.setBlockRaw(sx + dx, sy - 1, sz + dz, wallBlock);
          }
        }
      }
      if (i % 7 === 3 && sy + 1 < WORLD_Y - 1) {
        this.setBlockRaw(sx - 1, sy, sz + 1, BlockType.TORCH_BLOCK);
      }
    }
  }

  private generateStarterValley() {
    // Pre-allocate starter chunks cx: 0..5, cz: 0..5 (covering 0..95)
    for (let cx = 0; cx <= 5; cx++) {
      for (let cz = 0; cz <= 5; cz++) {
        this.ensureChunkArray(cx, cz);
      }
    }

    for (let x = 0; x < 96; x++) {
      for (let z = 0; z < 96; z++) {
        this.fillTerrainColumn(x, z);
      }
    }

    // Pass 1B: Carve Deep Stone & Deepslate Caves + Two Surface Entrances
    const mineEntX = 28;
    const mineEntZ = 37;
    const mineEntY = this.findSolidTop(mineEntX, mineEntZ);
    this.caveEntrancePos.set(mineEntX + 0.5, mineEntY + 1, mineEntZ + 0.5);

    const grottoEntX = 71;
    const grottoEntZ = 57;
    const grottoEntY = this.findSolidTop(grottoEntX, grottoEntZ);

    const tunnelWaypoints: [number, number, number][] = [
      [38, 5, 41],
      [44, 5, 43],
      [50, 5, 46],
      [56, 5, 51],
      [62, 5, 57],
    ];
    for (let i = 0; i < tunnelWaypoints.length - 1; i++) {
      const a = tunnelWaypoints[i];
      const b = tunnelWaypoints[i + 1];
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        this.carveEllipsoid(
          THREE.MathUtils.lerp(a[0], b[0], t),
          THREE.MathUtils.lerp(a[1], b[1], t),
          THREE.MathUtils.lerp(a[2], b[2], t),
          2.8,
          2.6,
          2.8
        );
      }
    }
    this.carveEllipsoid(45, 5.5, 43, 6.5, 3.6, 5.8);
    this.carveEllipsoid(62, 5.5, 57, 6.0, 3.6, 5.4);

    this.carveEntranceRamp(mineEntX, mineEntY, mineEntZ, 38, 3, 41, BlockType.STONE);
    this.carveEntranceRamp(grottoEntX, grottoEntY, grottoEntZ, 62, 3, 57, BlockType.DEEPSLATE);

    for (let dy = 1; dy <= 3; dy++) {
      this.setBlockRaw(mineEntX - 1, mineEntY + dy, mineEntZ - 2, BlockType.STONE);
      this.setBlockRaw(mineEntX + 2, mineEntY + dy, mineEntZ - 2, BlockType.STONE);
    }
    this.setBlockRaw(mineEntX, mineEntY + 3, mineEntZ - 2, BlockType.TORCH_BLOCK);
    this.setBlockRaw(mineEntX + 1, mineEntY + 3, mineEntZ - 2, BlockType.TORCH_BLOCK);

    this.setBlockRaw(grottoEntX + 2, grottoEntY + 1, grottoEntZ - 2, BlockType.ENCHANTED_LOG);
    this.setBlockRaw(grottoEntX + 2, grottoEntY + 2, grottoEntZ - 2, BlockType.GLOW_SHROOM);
    this.setBlockRaw(grottoEntX - 2, grottoEntY + 1, grottoEntZ + 2, BlockType.ENCHANTED_LOG);
    this.setBlockRaw(grottoEntX - 2, grottoEntY + 2, grottoEntZ + 2, BlockType.GLOW_SHROOM);

    for (let x = 28; x <= 70; x++) {
      for (let z = 36; z <= 63; z++) {
        for (let y = 2; y <= 9; y++) {
          const cur = this.getBlock(x, y, z);
          if (cur === BlockType.AIR) {
            const below = this.getBlock(x, y - 1, z);
            if (isBlockSolid(below) && y <= 6) {
              const floraRoll = hash2D(x * 7.3 + y, z * 4.1);
              if (floraRoll > 0.945) {
                this.setBlockRaw(x, y, z, BlockType.GLOW_SHROOM);
              } else if (floraRoll < 0.022) {
                this.setBlockRaw(x, y, z, BlockType.TORCH_BLOCK);
              }
            }
          } else if (cur === BlockType.DEEPSLATE || cur === BlockType.STONE) {
            const adjAir =
              this.getBlock(x + 1, y, z) === BlockType.AIR ||
              this.getBlock(x - 1, y, z) === BlockType.AIR ||
              this.getBlock(x, y, z + 1) === BlockType.AIR ||
              this.getBlock(x, y, z - 1) === BlockType.AIR;
            if (adjAir) {
              const vein = hash2D(x * 5.1 + y * 2.3, z * 6.7 - y);
              if (vein > 0.91) {
                this.setBlockRaw(x, y, z, BlockType.COBALT_ORE);
              } else if (vein > 0.84) {
                this.setBlockRaw(x, y, z, BlockType.THORIUM_ORE);
              } else if (vein > 0.75) {
                this.setBlockRaw(x, y, z, BlockType.IRON_ORE);
              } else if (vein < 0.06) {
                this.setBlockRaw(x, y, z, BlockType.MANA_CRYSTAL);
              }
            }
          }
        }
      }
    }

    this.caveSpawns = [];
    for (const [cx, cz] of [
      [39, 41],
      [44, 44],
      [48, 41],
      [54, 49],
      [60, 56],
      [64, 58],
    ]) {
      const floorY = this.groundHeightAtNear(cx + 0.5, cz + 0.5, 4);
      this.caveSpawns.push(new THREE.Vector3(cx + 0.5, floorY, cz + 0.5));
    }

    // Pass 2: Mana Crystal Spires
    for (const [cx, cz] of [
      [33, 21],
      [38, 27],
      [41, 18],
      [28, 17],
      [55, 24],
    ]) {
      const groundY = this.findSolidTop(cx, cz);
      if (groundY >= SEA_LEVEL) {
        for (let dy = 1; dy <= 3; dy++) {
          this.setBlockRaw(cx, groundY + dy, cz, BlockType.MANA_CRYSTAL);
        }
        this.setBlockRaw(cx + 1, groundY + 1, cz, BlockType.MANA_CRYSTAL);
        this.setBlockRaw(cx, groundY + 1, cz + 1, BlockType.MOSSY_STONE);
      }
    }

    // Pass 3: Starter Camp & Kweebec Elder Arbor
    const campY = this.findSolidTop(25, 31);
    this.campfirePos.set(26.5, campY + 1, 30.5);
    for (let dx = 0; dx <= 3; dx++) {
      for (let dz = 0; dz <= 3; dz++) {
        this.setBlockRaw(21 + dx, campY, 27 + dz, BlockType.PLANKS);
      }
    }
    for (let dy = 1; dy <= 3; dy++) {
      this.setBlockRaw(21, campY + dy, 27, BlockType.OAK_LOG);
      this.setBlockRaw(24, campY + dy, 27, BlockType.OAK_LOG);
      this.setBlockRaw(21, campY + dy, 30, BlockType.OAK_LOG);
      this.setBlockRaw(24, campY + dy, 30, BlockType.OAK_LOG);
    }
    for (let dx = 0; dx <= 3; dx++) {
      for (let dz = 0; dz <= 3; dz++) {
        this.setBlockRaw(21 + dx, campY + 4, 27 + dz, BlockType.PLANKS);
      }
    }
    this.setBlockRaw(24, campY + 2, 30, BlockType.TORCH_BLOCK);
    this.setBlockRaw(28, campY + 1, 31, BlockType.TORCH_BLOCK);

    const kwY = this.findSolidTop(29, 21);
    this.kweebecElderPos.set(29.5, kwY + 1, 22.5);
    this.setBlockRaw(28, kwY + 1, 21, BlockType.OAK_LOG);
    this.setBlockRaw(28, kwY + 2, 21, BlockType.OAK_LOG);
    this.setBlockRaw(30, kwY + 1, 21, BlockType.OAK_LOG);
    this.setBlockRaw(30, kwY + 2, 21, BlockType.OAK_LOG);
    this.setBlockRaw(28, kwY + 3, 21, BlockType.OAK_LEAVES);
    this.setBlockRaw(29, kwY + 3, 21, BlockType.TORCH_BLOCK);
    this.setBlockRaw(30, kwY + 3, 21, BlockType.OAK_LEAVES);

    // Pass 4: Trork Outpost Camp
    const trorkY = this.findSolidTop(17, 48);
    this.trorkCampPos.set(17.5, trorkY + 1, 48.5);
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        if ((Math.abs(dx) === 3 || Math.abs(dz) === 3) && dx !== 0 && dz !== 0) {
          this.setBlockRaw(17 + dx, trorkY + 1, 48 + dz, BlockType.OAK_LOG);
          if ((dx + dz) % 2 === 0) {
            this.setBlockRaw(17 + dx, trorkY + 2, 48 + dz, BlockType.OAK_LOG);
          }
        }
      }
    }
    this.setBlockRaw(15, trorkY + 2, 46, BlockType.TORCH_BLOCK);
    this.setBlockRaw(19, trorkY + 2, 50, BlockType.TORCH_BLOCK);
    this.setBlockRaw(17, trorkY + 1, 45, BlockType.STONE);
    this.setBlockRaw(17, trorkY + 2, 45, BlockType.TORCH_BLOCK);

    // Pass 5: Ancient Rune Temple + Chest + Portal A
    const tx = 48;
    const tz = 44;
    const ty = this.findSolidTop(tx, tz);
    this.templeCenter.set(tx + 0.5, ty + 1, tz + 0.5);
    this.chestPos.set(tx + 0.5, ty + 1, tz + 2.5);
    for (let dx = -5; dx <= 5; dx++) {
      for (let dz = -5; dz <= 5; dz++) {
        const isEdge = Math.abs(dx) === 5 || Math.abs(dz) === 5;
        this.setBlockRaw(
          tx + dx,
          ty,
          tz + dz,
          isEdge ? BlockType.MOSSY_STONE : BlockType.RUNE_BRICK
        );
      }
    }
    for (const [px, pz, ph] of [
      [-4, -4, 5],
      [4, -4, 4],
      [-4, 4, 3],
      [4, 4, 5],
    ]) {
      for (let dy = 1; dy <= ph; dy++) {
        this.setBlockRaw(
          tx + px,
          ty + dy,
          tz + pz,
          dy === ph ? BlockType.TORCH_BLOCK : dy % 2 === 0 ? BlockType.RUNE_BRICK : BlockType.MOSSY_STONE
        );
      }
    }
    this.setBlockRaw(tx, ty + 1, tz, BlockType.RUNE_BRICK);
    this.setBlockRaw(tx, ty + 2, tz, BlockType.MANA_CRYSTAL);
    this.setBlockRaw(tx, ty + 3, tz, BlockType.MANA_CRYSTAL);

    const ptx = 48;
    const ptz = 38;
    const pty = this.findSolidTop(ptx, ptz);
    this.portalTemplePos.set(ptx + 0.5, pty + 1, ptz + 1.8);
    for (let dy = 1; dy <= 4; dy++) {
      this.setBlockRaw(ptx - 2, pty + dy, ptz, BlockType.RUNE_BRICK);
      this.setBlockRaw(ptx + 2, pty + dy, ptz, BlockType.RUNE_BRICK);
    }
    for (let dx = -2; dx <= 2; dx++) {
      this.setBlockRaw(ptx + dx, pty + 5, ptz, BlockType.RUNE_BRICK);
    }
    this.setBlockRaw(ptx, pty + 5, ptz, BlockType.MANA_CRYSTAL);

    // Pass 5B: Zone 2 Howling Sands Boss Arena & Portal B
    const dxCenter = 57;
    const dzCenter = 13;
    const dyCenter = this.findSolidTop(dxCenter, dzCenter);
    this.bossArenaPos.set(dxCenter + 0.5, dyCenter + 1, dzCenter + 0.5);
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        this.setBlockRaw(
          dxCenter + dx,
          dyCenter,
          dzCenter + dz,
          Math.abs(dx) === 4 || Math.abs(dz) === 4 ? BlockType.STONE : BlockType.SAND
        );
      }
    }
    for (const [ox, oz] of [
      [-4, -4],
      [4, -4],
      [-4, 4],
      [4, 4],
    ]) {
      for (let dy = 1; dy <= 4; dy++) {
        this.setBlockRaw(
          dxCenter + ox,
          dyCenter + dy,
          dzCenter + oz,
          dy === 4 ? BlockType.TORCH_BLOCK : BlockType.RUNE_BRICK
        );
      }
    }

    const pdx = 56;
    const pdz = 20;
    const pdy = this.findSolidTop(pdx, pdz);
    this.portalDesertPos.set(pdx + 0.5, pdy + 1, pdz - 1.8);
    for (let dy = 1; dy <= 4; dy++) {
      this.setBlockRaw(pdx - 2, pdy + dy, pdz, BlockType.STONE);
      this.setBlockRaw(pdx + 2, pdy + dy, pdz, BlockType.STONE);
    }
    for (let dx = -2; dx <= 2; dx++) {
      this.setBlockRaw(pdx + dx, pdy + 5, pdz, BlockType.RUNE_BRICK);
    }
    this.setBlockRaw(pdx, pdy + 5, pdz, BlockType.GOLD_ORE);

    // Pass 5C: Enchanted Forest Arcane Shrine
    const ex = 70;
    const ez = 68;
    const ey = this.findSolidTop(ex, ez);
    this.enchantedCenter.set(ex + 0.5, ey + 1, ez + 0.5);
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const edge = Math.abs(dx) === 4 || Math.abs(dz) === 4;
        this.setBlockRaw(
          ex + dx,
          ey,
          ez + dz,
          edge ? BlockType.DEEPSLATE : BlockType.RUNE_BRICK
        );
      }
    }
    for (const [px, pz] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ]) {
      this.setBlockRaw(ex + px, ey + 1, ez + pz, BlockType.ENCHANTED_LOG);
      this.setBlockRaw(ex + px, ey + 2, ez + pz, BlockType.ENCHANTED_LOG);
      this.setBlockRaw(ex + px, ey + 3, ez + pz, BlockType.GLOW_SHROOM);
    }
    this.setBlockRaw(ex, ey + 1, ez, BlockType.DEEPSLATE);
    this.setBlockRaw(ex, ey + 2, ez, BlockType.MANA_CRYSTAL);
    this.setBlockRaw(ex, ey + 3, ez, BlockType.GLOW_SHROOM);

    // Pass 6: Starter Valley Trees (borderless across 0..95)
    this.populateTreesInBounds(0, 95, 0, 95, 0, 95, 0, 95, true);

    this.enchantedSpawns = [];
    for (const [sx, sz] of [
      [66, 62],
      [74, 72],
      [62, 74],
      [77, 63],
    ]) {
      const sy = this.groundHeightAt(sx + 0.5, sz + 0.5);
      this.enchantedSpawns.push(new THREE.Vector3(sx + 0.5, sy, sz + 0.5));
    }

    const bx = 14;
    const bz = 13;
    const by = this.findSolidTop(bx, bz);
    this.boreaPeakPos.set(bx + 0.5, by + 1, bz + 0.5);
    this.setBlockRaw(bx, by + 1, bz, BlockType.ICE);
    this.setBlockRaw(bx, by + 2, bz, BlockType.MANA_CRYSTAL);
    this.setBlockRaw(bx - 1, by + 1, bz, BlockType.TORCH_BLOCK);

    const sx = 23;
    const sz = 33;
    const groundY = this.groundHeightAt(sx + 0.5, sz + 0.5);
    for (let dy = 0; dy <= 3; dy++) {
      this.setBlockRaw(sx, groundY + dy, sz, BlockType.AIR);
    }
    this.spawnPos.set(sx + 0.5, groundY, sz + 0.5);

    // Collect foliage for all starter chunks
    for (let cx = 0; cx <= 5; cx++) {
      for (let cz = 0; cz <= 5; cz++) {
        this.collectChunkFoliage(cx, cz);
      }
    }
  }

  private generateWildChunk(cx: number, cz: number) {
    const key = chunkKey(cx, cz);
    if (this.chunkData.has(key)) return;
    this.ensureChunkArray(cx, cz);

    const startX = cx * CHUNK_SIZE;
    const endX = startX + CHUNK_SIZE - 1;
    const startZ = cz * CHUNK_SIZE;
    const endZ = startZ + CHUNK_SIZE - 1;

    for (let x = startX; x <= endX; x++) {
      for (let z = startZ; z <= endZ; z++) {
        this.fillTerrainColumn(x, z);

        // Infinite 3D deep stone & deepslate caves + glow shrooms
        const { h } = this.sampleColumn(x, z);
        if (h >= SEA_LEVEL + 2) {
          for (let y = 2; y <= Math.min(9, h - 4); y++) {
            const c1 = Math.abs(smoothNoise(x * 0.13 + y * 0.25, z * 0.13 - y * 0.21) - 0.5);
            const c2 = Math.abs(smoothNoise(x * 0.07 - y * 0.14, z * 0.07 + y * 0.17) - 0.5);
            if (c1 + c2 < 0.165) {
              this.setBlockRaw(x, y, z, BlockType.AIR);
              if (y === 2 && hash2D(x * 7.3, z * 4.1) > 0.94) {
                this.setBlockRaw(x, y, z, BlockType.GLOW_SHROOM);
              }
            }
          }
        }
      }
    }

    // Deterministic borderless trees extending cleanly across chunk edges
    this.populateTreesInBounds(startX, endX, startZ, endZ, startX - 4, endX + 4, startZ - 4, endZ + 4, false);
    this.collectChunkFoliage(cx, cz);
  }

  private populateTreesInBounds(
    writeMinX: number,
    writeMaxX: number,
    writeMinZ: number,
    writeMaxZ: number,
    scanMinX: number,
    scanMaxX: number,
    scanMinZ: number,
    scanMaxZ: number,
    isStarterPass: boolean
  ) {
    const gx0 = Math.floor(scanMinX / 4) * 4;
    const gz0 = Math.floor(scanMinZ / 4) * 4;

    for (let gx = gx0; gx <= scanMaxX; gx += 4) {
      for (let gz = gz0; gz <= scanMaxZ; gz += 4) {
        const jx = gx + Math.floor(hash2D(gx, gz) * 3) - 1;
        const jz = gz + Math.floor(hash2D(gz + 11, gx) * 3) - 1;

        const inStarterCore = jx >= 2 && jx < 94 && jz >= 2 && jz < 94;
        if (!isStarterPass && inStarterCore) continue;

        if (inStarterCore) {
          if (Math.hypot(jx - 25, jz - 31) < 8) continue;
          if (Math.hypot(jx - 35, jz - 24) < 11) continue;
          if (Math.hypot(jx - 48, jz - 44) < 9) continue;
          if (Math.hypot(jx - 17, jz - 48) < 7) continue;
          if (Math.hypot(jx - 28, jz - 37) < 5.5) continue;
          if (Math.hypot(jx - 71, jz - 57) < 5) continue;
          if (Math.hypot(jx - 70, jz - 68) < 6.5) continue;
          if (jx >= 46 && jz <= 31) continue;
        }

        const { h: topY, biome } = this.sampleColumn(jx, jz);
        if (topY <= SEA_LEVEL + 1) continue;

        if (biome === 'borea' && topY < 30) {
          const bRoll = hash2D(jx * 1.9, jz * 2.1);
          if (bRoll > 0.56) {
            this.placeTreeClamped(
              jx,
              topY,
              jz,
              BlockType.PINE_LEAVES,
              5 + Math.floor(bRoll * 2),
              BlockType.OAK_LOG,
              writeMinX,
              writeMaxX,
              writeMinZ,
              writeMaxZ
            );
          } else if (bRoll < 0.14 && jx >= writeMinX && jx <= writeMaxX && jz >= writeMinZ && jz <= writeMaxZ) {
            this.setBlockRaw(jx, topY + 1, jz, BlockType.MANA_CRYSTAL);
          }
          continue;
        }

        if (biome === 'enchanted' && topY < 26) {
          const eRoll = hash2D(jx * 2.1, jz * 1.8);
          if (eRoll > 0.42) {
            this.placeTreeClamped(
              jx,
              topY,
              jz,
              BlockType.ENCHANTED_LEAVES,
              6 + Math.floor(eRoll * 3),
              BlockType.ENCHANTED_LOG,
              writeMinX,
              writeMaxX,
              writeMinZ,
              writeMaxZ
            );
            if (
              jx + 1 >= writeMinX &&
              jx + 1 <= writeMaxX &&
              jz >= writeMinZ &&
              jz <= writeMaxZ &&
              this.getBlock(jx + 1, topY + 1, jz) === BlockType.AIR
            ) {
              this.setBlockRaw(jx + 1, topY + 1, jz, BlockType.GLOW_SHROOM);
            }
          } else if (eRoll < 0.24 && jx >= writeMinX && jx <= writeMaxX && jz >= writeMinZ && jz <= writeMaxZ) {
            this.setBlockRaw(jx, topY + 1, jz, BlockType.GLOW_SHROOM);
          } else if (eRoll < 0.34 && jx >= writeMinX && jx <= writeMaxX && jz >= writeMinZ && jz <= writeMaxZ) {
            this.setBlockRaw(jx, topY + 1, jz, BlockType.MANA_CRYSTAL);
          }
          continue;
        }

        if (biome === 'sands' || topY > 24) continue;

        const roll = hash2D(jx * 1.7, jz * 2.3);
        if (roll > 0.42) {
          const leafType = biome === 'autumn' ? BlockType.AUTUMN_LEAVES : BlockType.OAK_LEAVES;
          this.placeTreeClamped(
            jx,
            topY,
            jz,
            leafType,
            4 + Math.floor(roll * 3),
            BlockType.OAK_LOG,
            writeMinX,
            writeMaxX,
            writeMinZ,
            writeMaxZ
          );
        } else if (roll < 0.14 && jx >= writeMinX && jx <= writeMaxX && jz >= writeMinZ && jz <= writeMaxZ) {
          this.setBlockRaw(jx, topY + 1, jz, BlockType.MOSSY_STONE);
          if (jx + 1 <= writeMaxX) this.setBlockRaw(jx + 1, topY + 1, jz, BlockType.IRON_ORE);
          this.setBlockRaw(jx, topY + 2, jz, BlockType.MOSSY_STONE);
        }
      }
    }
  }

  private placeTreeClamped(
    x: number,
    groundY: number,
    z: number,
    leafType: BlockType,
    height: number,
    logType: BlockType,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number
  ) {
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      for (let dy = 1; dy <= height; dy++) {
        this.setBlockRaw(x, groundY + dy, z, logType);
      }
    }
    const crownBase = groundY + height - 1;
    for (let dy = 0; dy <= 3; dy++) {
      const radius = dy === 0 ? 2 : dy === 1 ? 2 : 1;
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          if (dx === 0 && dz === 0 && dy < 2) continue;
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && (dy === 0 || hash2D(x + dx, z + dz) > 0.45)) {
            continue;
          }
          if (dy === 3 && Math.abs(dx) + Math.abs(dz) > 1) continue;
          const wx = x + dx;
          const wz = z + dz;
          if (wx < minX || wx > maxX || wz < minZ || wz > maxZ) continue;
          const existing = this.getBlock(wx, crownBase + dy, wz);
          if (existing === BlockType.AIR) {
            this.setBlockRaw(wx, crownBase + dy, wz, leafType);
          }
        }
      }
    }
  }

  private collectChunkFoliage(cx: number, cz: number) {
    const key = chunkKey(cx, cz);
    const spots: FoliageSpot[] = [];
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const x = startX + lx;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const z = startZ + lz;
        if (Math.hypot(x - 25, z - 31) < 4.5) continue;

        const topY = this.findSolidTop(x, z);
        const topBlock = this.getBlock(x, topY, z);
        if (topBlock !== BlockType.GRASS && topBlock !== BlockType.ENCHANTED_GRASS) continue;
        if (this.getBlock(x, topY + 1, z) !== BlockType.AIR) continue;

        const r = hash2D(x * 5.3, z * 7.1);
        if (r > 0.72) {
          const kind: FoliageSpot['kind'] =
            topBlock === BlockType.ENCHANTED_GRASS
              ? r > 0.85
                ? 'enchanted'
                : 'azure'
              : r > 0.94
              ? 'azure'
              : r > 0.89
              ? 'marigold'
              : 'grass';
          spots.push({
            x: x + 0.2 + hash2D(x, z + 3) * 0.6,
            y: topY + 1,
            z: z + 0.2 + hash2D(x + 5, z) * 0.6,
            kind,
            scale: 0.78 + hash2D(x + 9, z + 9) * 0.44,
            rotY: hash2D(x * 2, z * 3) * Math.PI * 2,
          });
        }
      }
    }
    this.chunkFoliage.set(key, spots);
  }

  public getLoadedFoliage(): FoliageSpot[] {
    const all: FoliageSpot[] = [];
    for (const key of this.chunkMap.keys()) {
      const list = this.chunkFoliage.get(key);
      if (list) {
        for (let i = 0; i < list.length; i++) {
          all.push(list[i]);
        }
      }
    }
    return all;
  }

  public updateChunksAround(px: number, pz: number): boolean {
    const pcx = chunkCoord(px);
    const pcz = chunkCoord(pz);
    if (pcx === this.lastCenterCx && pcz === this.lastCenterCz && this.chunkMap.size > 0) {
      return false;
    }
    this.lastCenterCx = pcx;
    this.lastCenterCz = pcz;

    let changed = false;

    // Ensure data for active ring + 1 neighbor halo so edge AO & face culling are seamless
    for (let cx = pcx - RENDER_RADIUS - 1; cx <= pcx + RENDER_RADIUS + 1; cx++) {
      for (let cz = pcz - RENDER_RADIUS - 1; cz <= pcz + RENDER_RADIUS + 1; cz++) {
        const key = chunkKey(cx, cz);
        if (!this.chunkData.has(key)) {
          this.generateWildChunk(cx, cz);
        }
      }
    }

    // Mesh chunks within render radius
    for (let cx = pcx - RENDER_RADIUS; cx <= pcx + RENDER_RADIUS; cx++) {
      for (let cz = pcz - RENDER_RADIUS; cz <= pcz + RENDER_RADIUS; cz++) {
        const key = chunkKey(cx, cz);
        if (!this.chunkMap.has(key)) {
          this.rebuildChunk(cx, cz);
          changed = true;
        }
      }
    }

    // Unload distant chunks to keep memory & draw calls bounded in infinite terrain
    for (const [key, meshes] of this.chunkMap.entries()) {
      const [cx, cz] = key.split(',').map(Number);
      if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > UNLOAD_RADIUS) {
        if (meshes.solid) {
          this.chunkGroup.remove(meshes.solid);
          meshes.solid.geometry.dispose();
        }
        if (meshes.water) {
          this.chunkGroup.remove(meshes.water);
          meshes.water.geometry.dispose();
        }
        if (meshes.emissive) {
          this.chunkGroup.remove(meshes.emissive);
          meshes.emissive.geometry.dispose();
        }
        this.chunkMap.delete(key);
        if (!this.isStarterChunk(cx, cz) && !this.dirtyChunks.has(key)) {
          this.chunkData.delete(key);
          this.chunkFoliage.delete(key);
        }
        changed = true;
      }
    }

    return changed;
  }

  private findSolidTop(x: number, z: number): number {
    for (let y = WORLD_Y - 1; y >= 0; y--) {
      if (isBlockSolid(this.getBlock(x, y, z))) return y;
    }
    return 1;
  }

  private isVoxelOccluding(x: number, y: number, z: number): boolean {
    if (y < 0 || y >= WORLD_Y) return false;
    return isBlockOpaque(this.getBlock(x, y, z));
  }

  private computeVertexAO(
    bx: number,
    by: number,
    bz: number,
    dir: [number, number, number],
    corner: [number, number, number]
  ): number {
    const nx = dir[0];
    const ny = dir[1];
    const nz = dir[2];
    const cx = bx + nx;
    const cy = by + ny;
    const cz = bz + nz;

    const sx = corner[0] === 1 ? 1 : -1;
    const sy = corner[1] === 1 ? 1 : -1;
    const sz = corner[2] === 1 ? 1 : -1;

    let side1 = false;
    let side2 = false;
    let diag = false;

    if (ny !== 0) {
      side1 = this.isVoxelOccluding(cx + sx, cy, cz);
      side2 = this.isVoxelOccluding(cx, cy, cz + sz);
      diag = this.isVoxelOccluding(cx + sx, cy, cz + sz);
    } else if (nx !== 0) {
      side1 = this.isVoxelOccluding(cx, cy + sy, cz);
      side2 = this.isVoxelOccluding(cx, cy, cz + sz);
      diag = this.isVoxelOccluding(cx, cy + sy, cz + sz);
    } else {
      side1 = this.isVoxelOccluding(cx + sx, cy, cz);
      side2 = this.isVoxelOccluding(cx, cy + sy, cz);
      diag = this.isVoxelOccluding(cx + sx, cy + sy, cz);
    }

    const occ = side1 && side2 ? 3 : Number(side1) + Number(side2) + Number(diag);
    return 1.0 - occ * 0.14;
  }

  public rebuildChunk(cx: number, cz: number) {
    const key = chunkKey(cx, cz);
    const existing = this.chunkMap.get(key);
    if (existing) {
      if (existing.solid) {
        this.chunkGroup.remove(existing.solid);
        existing.solid.geometry.dispose();
      }
      if (existing.water) {
        this.chunkGroup.remove(existing.water);
        existing.water.geometry.dispose();
      }
      if (existing.emissive) {
        this.chunkGroup.remove(existing.emissive);
        existing.emissive.geometry.dispose();
      }
    }

    const solidBuf = createBuffers();
    const waterBuf = createBuffers();
    const emissiveBuf = createBuffers();

    const startX = cx * CHUNK_SIZE;
    const endX = startX + CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const endZ = startZ + CHUNK_SIZE;

    const tileUnit = 1 / ATLAS_GRID;
    const uvPad = 0.004;

    for (let x = startX; x < endX; x++) {
      for (let z = startZ; z < endZ; z++) {
        for (let y = 0; y < WORLD_Y; y++) {
          const block = this.getBlock(x, y, z);
          if (block === BlockType.AIR) continue;

          const isWater = block === BlockType.WATER;
          const isEmissive =
            block === BlockType.MANA_CRYSTAL ||
            block === BlockType.TORCH_BLOCK ||
            block === BlockType.GLOW_SHROOM;
          const targetBuf = isWater ? waterBuf : isEmissive ? emissiveBuf : solidBuf;

          for (const face of FACES) {
            const nx = x + face.dir[0];
            const ny = y + face.dir[1];
            const nz = z + face.dir[2];
            const neighbor = this.getBlock(nx, ny, nz);

            if (isWater) {
              if (neighbor !== BlockType.AIR) continue;
            } else {
              if (isBlockOpaque(neighbor)) continue;
            }

            const tileIdx = getBlockTile(block, face.dir[1]);
            const tCol = tileIdx % ATLAS_GRID;
            const tRow = Math.floor(tileIdx / ATLAS_GRID);
            const u0 = tCol * tileUnit + uvPad;
            const u1 = (tCol + 1) * tileUnit - uvPad;
            const v1 = 1 - tRow * tileUnit - uvPad;
            const v0 = 1 - (tRow + 1) * tileUnit + uvPad;

            const baseVertex = targetBuf.positions.length / 3;
            const aoVals: number[] = [];

            for (let i = 0; i < 4; i++) {
              const c = face.corners[i];
              const py = isWater && c[1] === 1 ? y + 0.84 : y + c[1];
              targetBuf.positions.push(x + c[0], py, z + c[2]);
              targetBuf.normals.push(face.dir[0], face.dir[1], face.dir[2]);

              const fu = face.uvs[i][0] === 0 ? u0 : u1;
              const fv = face.uvs[i][1] === 0 ? v0 : v1;
              targetBuf.uvs.push(fu, fv);

              const ao = isWater || isEmissive ? 1.0 : this.computeVertexAO(x, y, z, face.dir, c);
              aoVals.push(ao);
              const light = Math.min(1.0, face.shade * ao);
              targetBuf.colors.push(light, light, light);
            }

            if (aoVals[0] + aoVals[2] > aoVals[1] + aoVals[3]) {
              targetBuf.indices.push(
                baseVertex,
                baseVertex + 1,
                baseVertex + 2,
                baseVertex,
                baseVertex + 2,
                baseVertex + 3
              );
            } else {
              targetBuf.indices.push(
                baseVertex + 1,
                baseVertex + 2,
                baseVertex + 3,
                baseVertex + 1,
                baseVertex + 3,
                baseVertex
              );
            }
          }
        }
      }
    }

    const solidMesh = buildMeshFromBuffers(solidBuf, this.solidMat, true, true);
    const waterMesh = buildMeshFromBuffers(waterBuf, this.waterMat, false, true);
    const emissiveMesh = buildMeshFromBuffers(emissiveBuf, this.emissiveMat, false, false);

    if (solidMesh) this.chunkGroup.add(solidMesh);
    if (waterMesh) this.chunkGroup.add(waterMesh);
    if (emissiveMesh) this.chunkGroup.add(emissiveMesh);

    this.chunkMap.set(key, { solid: solidMesh, water: waterMesh, emissive: emissiveMesh });
  }

  public raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 6): RaycastHit | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

    let tMaxX = dir.x !== 0 ? (dir.x > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX : 1e9;
    let tMaxY = dir.y !== 0 ? (dir.y > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY : 1e9;
    let tMaxZ = dir.z !== 0 ? (dir.z > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ : 1e9;

    let nx = 0;
    let ny = 0;
    let nz = 0;
    let dist = 0;

    for (let i = 0; i < 48; i++) {
      const b = this.getBlock(x, y, z);
      if (isBlockSolid(b)) {
        return { x, y, z, nx, ny, nz, block: b, distance: dist };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX;
          x += stepX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY;
          y += stepY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }

      if (dist > maxDist) break;
    }

    return null;
  }

  public dispose() {
    for (const chunk of this.chunkMap.values()) {
      chunk.solid?.geometry.dispose();
      chunk.water?.geometry.dispose();
      chunk.emissive?.geometry.dispose();
    }
    this.chunkMap.clear();
    this.chunkData.clear();
    this.chunkFoliage.clear();
    this.solidMat.dispose();
    this.waterMat.dispose();
    this.emissiveMat.dispose();
  }
}

interface MeshBuffers {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

function createBuffers(): MeshBuffers {
  return { positions: [], normals: [], uvs: [], colors: [], indices: [] };
}

function buildMeshFromBuffers(
  buf: MeshBuffers,
  material: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean
): THREE.Mesh | null {
  if (buf.positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
  geo.setIndex(buf.indices);
  geo.computeBoundingSphere();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}
