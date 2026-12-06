import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  applyCharacterCustomization,
  ArticulatedCharacter,
  createCampfireProp,
  createCaveCrawlerModel,
  createCaveGoblinModel,
  createFirstPersonViewmodel,
  createForestSpiritModel,
  createFrostWolfModel,
  createGolemModel,
  createGrassTuftGeometry,
  createKweebecModel,
  createPlayerModel,
  createPortalVortexProp,
  createQuestMarkerProp,
  createSheepModel,
  createSkeletonModel,
  createSlashArcMesh,
  createTempleBeaconProp,
  createTreasureChest,
  createTrorkChieftainModel,
  createTrorkModel,
  updateHeldItemVisual,
} from './models';
import {
  createDynamicCharacterTextures,
  createVoxelAtlasTexture,
  createWeaponTextures,
  MobTextureSet,
  WeaponTextureSet,
} from './textures';
import {
  BENCH_UPGRADE_COSTS,
  BLOCK_HARDNESS,
  BLOCK_NAMES,
  blockToDropItem,
  BlockType,
  CharacterConfig,
  CRAFTING_RECIPES,
  FloatingText,
  HotbarSlot,
  HudSnapshot,
  ItemId,
  ITEMS,
  MobKind,
  presetToCharacterConfig,
  SkinId,
  SKINS,
} from './types';
import { isBlockSolid, VoxelWorld } from './world';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _skyDay = new THREE.Color(0x69c0f8);
const _skySunset = new THREE.Color(0xf4905c);
const _skyNight = new THREE.Color(0x0c1728);
const _skyCurrent = new THREE.Color();
const _fogDay = new THREE.Color(0x9bd7f8);
const _fogSunset = new THREE.Color(0xdc8264);
const _fogNight = new THREE.Color(0x0d192b);
const _dummy = new THREE.Object3D();
const _pColor = new THREE.Color();

const PARTICLE_POOL_SIZE = 160;

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface LootDrop {
  mesh: THREE.Mesh;
  itemId: ItemId;
  count: number;
  pos: THREE.Vector3;
  velY: number;
  age: number;
}

interface ProjectileEntity {
  kind: 'arrow' | 'fireball';
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
}

interface MobEntity {
  id: number;
  kind: MobKind;
  name: string;
  hostile: boolean;
  model: ArticulatedCharacter;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackDamage: number;
  attackRange: number;
  aggroRange: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlash: number;
  wanderTimer: number;
  wanderAngle: number;
  homePos: THREE.Vector3;
  walkPhase: number;
  dead: boolean;
  respawnTimer: number;
  isDynamic?: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFloatingText: (ft: FloatingText) => void;
  onContextLost: (lost: boolean) => void;
}

export class HytaleGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private sound = new SoundEngine();

  private world: VoxelWorld;
  private atlasTexture: THREE.CanvasTexture;
  private bumpTexture: THREE.CanvasTexture;
  private foliageTexture: THREE.CanvasTexture;
  private shadowTexture: THREE.CanvasTexture;
  private mobTextures: MobTextureSet;
  private weaponTextures: WeaponTextureSet;
  private playerDynTextures: ReturnType<typeof createDynamicCharacterTextures>;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private playerTorchLight: THREE.PointLight;
  private campfireLight: THREE.PointLight;
  private campfireProp: { group: THREE.Group; flame1: THREE.Mesh; flame2: THREE.Mesh };
  private chestProp: { group: THREE.Group; lid: THREE.Group; gem: THREE.Mesh };
  private templeBeaconProp: { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh };
  private portalTempleProp: { group: THREE.Group; plane: THREE.Mesh; ring: THREE.Mesh };
  private portalDesertProp: { group: THREE.Group; plane: THREE.Mesh; ring: THREE.Mesh };
  private elderQuestMarker: THREE.Mesh;
  private chestOpened = false;
  private chestLidAngle = 0;

  private sunDisc: THREE.Mesh;
  private moonDisc: THREE.Mesh;
  private cloudGroup: THREE.Group;
  private foliageMeshes: THREE.InstancedMesh[] = [];
  private foliageMat: THREE.MeshStandardMaterial | null = null;
  private foliageTimeUniform = { value: 0 };
  private mobStreamTimer = 0;
  private lastFireflyAnchorX = 24;
  private lastFireflyAnchorZ = 32;

  private playerModel: ArticulatedCharacter;
  private fpViewmodel: ReturnType<typeof createFirstPersonViewmodel>;
  private slashArc: THREE.Mesh;
  private slashTimer = 0;
  private blockHighlight: THREE.LineSegments;
  private placeGhost: THREE.Mesh;

  // Player state
  private playerPos = new THREE.Vector3();
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI * 0.85;
  private playerPitch = -0.18;
  private onGround = false;
  private inWater = false;
  private walkCycle = 0;
  private stepAccum = 0;
  private swingTimer = 0;
  private comboStep = 0;
  private spinTimer = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private attackCooldown = 0;

  // RPG stats
  private hp = 100;
  private maxHp = 100;
  private stamina = 100;
  private maxStamina = 100;
  private mana = 100;
  private maxMana = 100;
  private xp = 0;
  private xpToNext = 100;
  private level = 1;
  private swordTier = 1;
  private pickaxeTier = 1;
  private benchTier = 1;
  private score = 0;
  private trorksDefeated = 0;
  private crystalsCollected = 0;
  private isDead = false;
  private cameraMode: 'third' | 'first' = 'third';
  private dayTime = 0.24;
  private skinId: SkinId = 'ranger';
  private characterConfig: CharacterConfig = presetToCharacterConfig('ranger');
  private camDist = 4.6;
  private visualStepOffset = 0;
  private leafDropTimer = 0;
  private lastBiomeName = 'יער האזמרגד';
  private isGliding = false;
  private questStage = 0;
  private bossDefeated = false;
  private campfireBrewCooldown = 0;

  // Inventory & Hotbar
  private selectedSlot = 0;
  private hotbar: (HotbarSlot | null)[] = new Array(9).fill(null);
  private inventory: Record<ItemId, number> = {
    sword_rune: 1,
    daggers_shadow: 0,
    battleaxe_thorium: 0,
    mace_sun: 0,
    bow_hunter: 1,
    staff_flame: 1,
    pickaxe_iron: 1,
    elixir_heal: 2,
    block_torch: 4,
    block_planks: 16,
    block_stone: 10,
    block_mossy: 6,
    block_rune: 4,
    block_crystal: 2,
    block_log: 6,
    block_grass: 0,
    block_dirt: 8,
    block_sand: 0,
    block_gold: 1,
    block_leaves: 4,
    block_snow: 0,
    block_ice: 0,
    block_deepslate: 0,
    ore_iron: 2,
    ore_thorium: 0,
    ore_cobalt: 0,
    block_enchanted_log: 0,
    block_enchanted_leaves: 0,
    block_glow_shroom: 0,
  };

  // Mining & Combat targeting
  private isMiningHeld = false;
  private miningBlockKey = '';
  private miningElapsed = 0;
  private targetBlockPos: THREE.Vector3 | null = null;
  private targetBlockNormal: THREE.Vector3 | null = null;
  private targetBlockType: BlockType | null = null;
  private targetMob: MobEntity | null = null;

  // Pooled Instanced Particles + Entities + Projectiles
  private particleInstanced: THREE.InstancedMesh;
  private particlePool: ParticleSlot[] = [];
  private particleCursor = 0;
  private mobs: MobEntity[] = [];
  private lootDrops: LootDrop[] = [];
  private projectiles: ProjectileEntity[] = [];
  private fireflies: THREE.Points;
  private lootGeo = new THREE.OctahedronGeometry(0.24, 0);
  private arrowGeo = new THREE.BoxGeometry(0.08, 0.08, 0.56);
  private arrowMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x15803d,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  private fireballGeo = new THREE.OctahedronGeometry(0.22, 1);
  private fireballMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  private nextEntityId = 1;

  // Input state
  private keys: Record<string, boolean> = {};
  private isPlaying = false;
  private isPausedModal = false;
  private isPointerLocked = false;
  private isDraggingLook = false;
  private hasMouseBaseline = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Loop & timing
  private frameId = 0;
  private lastTime = performance.now();
  private hudSyncTimer = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.setClearColor(0x0e1518, 1);
    // Cap pixel ratio at 1.5 on GPU to prevent 4K Retina fill-rate lag while remaining sharp
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x69c0f8);
    this.scene.fog = new THREE.FogExp2(0x9bd7f8, 0.013);

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.25, 200);

    // Mandatory Studio Environment Reflection (subdued intensity to prevent white panel glare)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    // Warm/cool contrast lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xa3dcff, 0x3b4d2b, 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff0d1, 1.55);
    this.sunLight.position.set(48, 42, 22);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Load saved Hytale character config if available
    try {
      const saved = window.localStorage.getItem('orbis_character_config_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as CharacterConfig;
        if (parsed && parsed.skinTone && parsed.headgear) {
          this.characterConfig = parsed;
          if (parsed.presetId !== 'custom') this.skinId = parsed.presetId;
        }
      }
    } catch {
      // ignore storage errors
    }

    // Procedural 32px-art textures + bump map + Hytale foliage, monster & character textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const { atlasTexture, bumpTexture, foliageTexture, contactShadowTexture, mobTextures } =
      createVoxelAtlasTexture(maxAniso);
    this.atlasTexture = atlasTexture;
    this.bumpTexture = bumpTexture;
    this.foliageTexture = foliageTexture;
    this.shadowTexture = contactShadowTexture;
    this.mobTextures = mobTextures;
    this.weaponTextures = createWeaponTextures(maxAniso);
    this.playerDynTextures = createDynamicCharacterTextures(this.characterConfig);

    // Build Voxel World
    this.world = new VoxelWorld(this.atlasTexture, this.bumpTexture);
    this.scene.add(this.world.chunkGroup);

    // Build 1-draw-call swaying grass tufts & wildflowers
    this.buildInstancedFoliage();

    // Sky Sun, Twin Moon & Volumetric-look Drifting Voxel Clouds
    this.sunDisc = new THREE.Mesh(
      new THREE.BoxGeometry(5, 5, 1),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    this.moonDisc = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 1),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, fog: false })
    );
    this.scene.add(this.sunDisc, this.moonDisc);

    this.cloudGroup = this.createSkyClouds();
    this.scene.add(this.cloudGroup);

    // Campfire prop & warm light
    this.campfireProp = createCampfireProp();
    this.campfireProp.group.position.copy(this.world.campfirePos);
    this.scene.add(this.campfireProp.group);

    this.campfireLight = new THREE.PointLight(0xff8c2b, 3.0, 13, 1.6);
    this.campfireLight.position.set(
      this.world.campfirePos.x,
      this.world.campfirePos.y + 0.9,
      this.world.campfirePos.z
    );
    this.scene.add(this.campfireLight);

    // Ancient Rune Chest + Orbis Skyward Temple Beacon
    this.chestProp = createTreasureChest();
    this.chestProp.group.position.copy(this.world.chestPos);
    this.scene.add(this.chestProp.group);

    this.templeBeaconProp = createTempleBeaconProp();
    this.templeBeaconProp.group.position.copy(this.world.templeCenter);
    this.scene.add(this.templeBeaconProp.group);

    this.portalTempleProp = createPortalVortexProp(0x22d3ee);
    this.portalTempleProp.group.position.set(
      this.world.portalTemplePos.x,
      this.world.portalTemplePos.y,
      38.5
    );
    this.scene.add(this.portalTempleProp.group);

    this.portalDesertProp = createPortalVortexProp(0xf59e0b);
    this.portalDesertProp.group.position.set(
      this.world.portalDesertPos.x,
      this.world.portalDesertPos.y,
      20.5
    );
    this.scene.add(this.portalDesertProp.group);

    this.elderQuestMarker = createQuestMarkerProp();
    this.elderQuestMarker.position.set(
      this.world.kweebecElderPos.x,
      this.world.kweebecElderPos.y + 1.85,
      this.world.kweebecElderPos.z
    );
    this.scene.add(this.elderQuestMarker);

    // Player Torch dynamic light (keep always enabled with 0 intensity when off to avoid shader recompile flashes)
    this.playerTorchLight = new THREE.PointLight(0xffaa44, 0, 13, 1.5);
    this.scene.add(this.playerTorchLight);

    // Pooled InstancedMesh Particle System (1 draw call!)
    const pGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstanced.frustumCulled = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        color: new THREE.Color(0xffffff),
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      this.particleInstanced.setColorAt(i, _pColor);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) this.particleInstanced.instanceColor.needsUpdate = true;
    this.scene.add(this.particleInstanced);

    // Player 3D model + Slash Arc + First-Person Viewmodel
    this.playerPos.copy(this.world.spawnPos);
    this.playerModel = createPlayerModel(this.shadowTexture, this.playerDynTextures, this.weaponTextures);
    this.playerModel.group.position.copy(this.playerPos);
    this.scene.add(this.playerModel.group);

    this.slashArc = createSlashArcMesh();
    this.scene.add(this.slashArc);

    this.fpViewmodel = createFirstPersonViewmodel(this.weaponTextures);
    this.fpViewmodel.group.position.set(0.36, -0.34, -0.52);
    this.fpViewmodel.group.visible = false;
    this.camera.add(this.fpViewmodel.group);
    this.scene.add(this.camera);

    applyCharacterCustomization(this.playerModel, this.characterConfig, this.fpViewmodel);

    // Block target wireframe highlight + soft placement preview
    const hlGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015));
    const hlMat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
    this.blockHighlight = new THREE.LineSegments(hlGeo, hlMat);
    this.blockHighlight.visible = false;
    this.scene.add(this.blockHighlight);

    this.placeGhost = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.98, 0.98),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    this.placeGhost.visible = false;
    this.scene.add(this.placeGhost);

    this.fireflies = this.createFireflies();
    this.scene.add(this.fireflies);

    this.initHotbar();
    this.syncHeldVisuals();
    this.spawnInitialMobs();
    this.updateCameraTransform(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.syncHud(true);
    this.startLoop();
  }

  private buildInstancedFoliage() {
    for (const oldMesh of this.foliageMeshes) {
      this.scene.remove(oldMesh);
      oldMesh.geometry.dispose();
    }
    this.foliageMeshes = [];

    const spots = this.world.getLoadedFoliage();
    if (spots.length === 0) return;

    if (!this.foliageMat) {
      this.foliageMat = new THREE.MeshStandardMaterial({
        map: this.foliageTexture,
        alphaTest: 0.42,
        roughness: 0.85,
        metalness: 0.0,
        side: THREE.DoubleSide,
        envMapIntensity: 0.22,
      });

      this.foliageMat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = this.foliageTimeUniform;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform float uWindTime;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float hFactor = clamp(position.y * 1.65, 0.0, 1.0);
             #ifdef USE_INSTANCING
               float wx = instanceMatrix[3][0];
               float wz = instanceMatrix[3][2];
             #else
               float wx = 0.0;
               float wz = 0.0;
             #endif
             transformed.x += sin(uWindTime * 2.4 + wx * 0.6 + wz * 0.4) * 0.08 * hFactor;
             transformed.z += cos(uWindTime * 2.0 + wz * 0.5) * 0.06 * hFactor;`
          );
      };
    }

    const buckets: [number, typeof spots][] = [
      [0, []],
      [1, []],
      [2, []],
      [3, []],
    ];
    for (const s of spots) {
      const idx = s.kind === 'azure' ? 1 : s.kind === 'marigold' ? 2 : s.kind === 'enchanted' ? 3 : 0;
      buckets[idx][1].push(s);
    }

    for (const [tileIdx, list] of buckets) {
      if (list.length === 0) continue;
      const geo = createGrassTuftGeometry(tileIdx as 0 | 1 | 2 | 3);
      const mesh = new THREE.InstancedMesh(geo, this.foliageMat, list.length);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, s.rotY, 0);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);

        const shade = 0.9 + ((i * 17) % 10) * 0.018;
        _pColor.setRGB(shade, shade, shade);
        mesh.setColorAt(i, _pColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      this.foliageMeshes.push(mesh);
      this.scene.add(mesh);
    }
  }

  private createSkyClouds(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const cloudCount = 28;
    const inst = new THREE.InstancedMesh(geo, mat, cloudCount);

    for (let i = 0; i < cloudCount; i++) {
      const cx = (i * 19) % 140 - 35;
      const cz = ((i * 31) % 140) - 35;
      const cy = 28 + (i % 3) * 2.5;
      _dummy.position.set(cx, cy, cz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(6 + (i % 4) * 2.5, 1.4 + (i % 2) * 0.7, 4 + (i % 3) * 1.8);
      _dummy.updateMatrix();
      inst.setMatrixAt(i, _dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.frustumCulled = false;
    group.add(inst);
    return group;
  }

  private initHotbar() {
    this.hotbar = [
      { itemId: 'sword_rune', count: 1 },
      { itemId: 'bow_hunter', count: 1 },
      { itemId: 'staff_flame', count: 1 },
      { itemId: 'pickaxe_iron', count: 1 },
      { itemId: 'elixir_heal', count: this.inventory.elixir_heal },
      { itemId: 'block_torch', count: this.inventory.block_torch },
      { itemId: 'block_planks', count: this.inventory.block_planks },
      { itemId: 'block_stone', count: this.inventory.block_stone },
      { itemId: 'block_rune', count: this.inventory.block_rune },
    ];
  }

  private createFireflies(): THREE.Points {
    const count = 110;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const inEnchanted = i >= 75;
      const x = inEnchanted ? 57 + Math.random() * 27 : 12 + Math.random() * 70;
      const z = inEnchanted ? 47 + Math.random() * 37 : 12 + Math.random() * 70;
      const y = this.world.groundHeightAt(x, z) + 0.8 + Math.random() * 3.8;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa7f3d0,
      size: 0.13,
      transparent: true,
      opacity: 0.78,
    });
    return new THREE.Points(geo, mat);
  }

  private spawnInitialMobs() {
    const kweebecSpots: [number, number][] = [
      [18, 26],
      [28, 22],
      [21, 38],
      [34, 42],
    ];
    for (const [x, z] of kweebecSpots) {
      this.spawnMob('kweebec', x + 0.5, z + 0.5);
    }

    const sheepSpots: [number, number][] = [
      [29, 28],
      [32, 34],
      [20, 22],
      [42, 29],
    ];
    for (const [x, z] of sheepSpots) {
      this.spawnMob('sheep', x + 0.5, z + 0.5);
    }

    const trorkSpots: [number, number][] = [
      [38, 34],
      [44, 24],
      [17, 48],
      [52, 32],
      [30, 50],
    ];
    for (const [x, z] of trorkSpots) {
      this.spawnMob('trork', x + 0.5, z + 0.5);
    }

    const skeletonSpots: [number, number][] = [
      [51, 25],
      [61, 18],
      [53, 10],
    ];
    for (const [x, z] of skeletonSpots) {
      this.spawnMob('skeleton', x + 0.5, z + 0.5);
    }

    const wolfSpots: [number, number][] = [
      [14, 15],
      [10, 19],
      [18, 11],
    ];
    for (const [x, z] of wolfSpots) {
      this.spawnMob('frost_wolf', x + 0.5, z + 0.5);
    }

    // Subterranean Cave Mobs (Deep Stone & Deepslate Tunnels)
    this.world.caveSpawns.forEach((pos, idx) => {
      this.spawnMob(idx % 2 === 0 ? 'cave_goblin' : 'cave_crawler', pos.x, pos.z, false, pos.y);
    });

    // Enchanted Forest Spirit Guardians
    for (const pos of this.world.enchantedSpawns) {
      this.spawnMob('forest_spirit', pos.x, pos.z, false, pos.y);
    }

    // Kweebec Elder standing peacefully by the lantern arbor
    const elder = this.spawnMob(
      'kweebec',
      this.world.kweebecElderPos.x,
      this.world.kweebecElderPos.z,
      true
    );
    elder.name = 'זקן הקוויבקים';
    elder.speed = 0;

    this.spawnMob('golem', this.world.templeCenter.x - 2, this.world.templeCenter.z - 2);
    this.spawnMob('trork_chieftain', this.world.bossArenaPos.x, this.world.bossArenaPos.z);
  }

  private spawnMob(
    kind: MobKind,
    x: number,
    z: number,
    isElder = false,
    explicitY?: number
  ): MobEntity {
    const y =
      explicitY !== undefined
        ? this.world.groundHeightAtNear(x, z, explicitY)
        : this.world.groundHeightAt(x, z);
    const model =
      kind === 'trork'
        ? createTrorkModel(this.shadowTexture, this.mobTextures, false)
        : kind === 'trork_chieftain'
        ? createTrorkChieftainModel(this.shadowTexture, this.mobTextures)
        : kind === 'skeleton'
        ? createSkeletonModel(this.shadowTexture, this.mobTextures)
        : kind === 'frost_wolf'
        ? createFrostWolfModel(this.shadowTexture)
        : kind === 'golem'
        ? createGolemModel(this.shadowTexture, this.mobTextures)
        : kind === 'cave_goblin'
        ? createCaveGoblinModel(this.shadowTexture, this.mobTextures)
        : kind === 'cave_crawler'
        ? createCaveCrawlerModel(this.shadowTexture, this.mobTextures)
        : kind === 'forest_spirit'
        ? createForestSpiritModel(this.shadowTexture, this.mobTextures)
        : kind === 'sheep'
        ? createSheepModel(this.shadowTexture)
        : createKweebecModel(this.shadowTexture, this.mobTextures, isElder);

    model.group.position.set(x, y, z);
    this.scene.add(model.group);

    const mob: MobEntity = {
      id: this.nextEntityId++,
      kind,
      name:
        kind === 'trork_chieftain'
          ? 'מוקראק מנהיג הטרורקים'
          : kind === 'trork'
          ? 'לוחם טרורק'
          : kind === 'skeleton'
          ? 'לוחם שלד עתיק'
          : kind === 'frost_wolf'
          ? 'זאב הכפור'
          : kind === 'golem'
          ? 'גולם קריסטל עתיק'
          : kind === 'cave_goblin'
          ? 'גובלין המערות'
          : kind === 'cave_crawler'
          ? 'זוחל הקובלט העמוק'
          : kind === 'forest_spirit'
          ? 'רוח היער הקסום'
          : kind === 'sheep'
          ? 'כבשת האזמרגד'
          : 'קוויבק היער',
      hostile:
        kind === 'trork' ||
        kind === 'trork_chieftain' ||
        kind === 'skeleton' ||
        kind === 'frost_wolf' ||
        kind === 'golem' ||
        kind === 'cave_goblin' ||
        kind === 'cave_crawler' ||
        kind === 'forest_spirit',
      model,
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      yaw: Math.random() * Math.PI * 2,
      hp:
        kind === 'trork_chieftain'
          ? 320
          : kind === 'golem'
          ? 140
          : kind === 'forest_spirit'
          ? 95
          : kind === 'cave_crawler'
          ? 85
          : kind === 'skeleton'
          ? 75
          : kind === 'frost_wolf'
          ? 70
          : kind === 'trork'
          ? 65
          : kind === 'cave_goblin'
          ? 55
          : kind === 'sheep'
          ? 28
          : 40,
      maxHp:
        kind === 'trork_chieftain'
          ? 320
          : kind === 'golem'
          ? 140
          : kind === 'forest_spirit'
          ? 95
          : kind === 'cave_crawler'
          ? 85
          : kind === 'skeleton'
          ? 75
          : kind === 'frost_wolf'
          ? 70
          : kind === 'trork'
          ? 65
          : kind === 'cave_goblin'
          ? 55
          : kind === 'sheep'
          ? 28
          : 40,
      speed:
        kind === 'trork_chieftain'
          ? 3.1
          : kind === 'frost_wolf'
          ? 4.2
          : kind === 'cave_goblin'
          ? 3.8
          : kind === 'skeleton'
          ? 3.7
          : kind === 'forest_spirit'
          ? 3.5
          : kind === 'trork'
          ? 3.4
          : kind === 'cave_crawler'
          ? 3.1
          : kind === 'golem'
          ? 2.4
          : kind === 'sheep'
          ? 1.8
          : 2.1,
      attackDamage:
        kind === 'trork_chieftain'
          ? 22
          : kind === 'golem'
          ? 18
          : kind === 'forest_spirit'
          ? 16
          : kind === 'cave_crawler'
          ? 15
          : kind === 'skeleton' || kind === 'frost_wolf'
          ? 13
          : kind === 'trork' || kind === 'cave_goblin'
          ? 11
          : 0,
      attackRange: kind === 'trork_chieftain' ? 2.8 : kind === 'golem' ? 2.4 : 1.9,
      aggroRange:
        kind === 'trork_chieftain'
          ? 16
          : kind === 'golem' || kind === 'frost_wolf' || kind === 'forest_spirit'
          ? 12
          : 10,
      attackCooldown: 0,
      windupTimer: 0,
      hitFlash: 0,
      wanderTimer: Math.random() * 3,
      wanderAngle: Math.random() * Math.PI * 2,
      homePos: new THREE.Vector3(x, y, z),
      walkPhase: Math.random() * 6,
      dead: false,
      respawnTimer: 0,
    };
    this.mobs.push(mob);
    return mob;
  }

  public startGame() {
    this.sound.unlock();
    this.isPlaying = true;
    this.isPausedModal = false;
    this.hasMouseBaseline = false;
    this.requestLockSafe();
    this.syncHud(true);
  }

  public setModalPaused(paused: boolean) {
    this.isPausedModal = paused;
    this.hasMouseBaseline = false;
    this.isDraggingLook = false;
    if (paused && document.pointerLockElement) {
      document.exitPointerLock();
    } else if (!paused && this.isPlaying) {
      this.requestLockSafe();
    }
    this.syncHud(true);
  }

  public respawnPlayer() {
    this.isDead = false;
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.mana = this.maxMana;
    this.playerPos.copy(this.world.spawnPos);
    this.playerVel.set(0, 0, 0);
    this.showToast('התעוררת במחנה יער האזמרגד');
    this.startGame();
  }

  public selectHotbarSlot(index: number) {
    if (index < 0 || index >= 9) return;
    this.selectedSlot = index;
    this.syncHeldVisuals();
    this.syncHud(true);
  }

  public toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.playerModel.group.visible = this.cameraMode === 'third';
    this.fpViewmodel.group.visible = this.cameraMode === 'first';
    this.showToast(this.cameraMode === 'first' ? 'מצלמה: גוף ראשון' : 'מצלמה: גוף שלישי');
    this.syncHud(true);
  }

  public toggleMute(): boolean {
    this.sound.muted = !this.sound.muted;
    return this.sound.muted;
  }

  public setSkin(skinId: SkinId) {
    this.skinId = skinId;
    this.characterConfig = presetToCharacterConfig(skinId);
    this.persistCharacterConfig();
    applyCharacterCustomization(this.playerModel, this.characterConfig, this.fpViewmodel);
    this.sound.playChime([523.25, 659.25]);
    this.showToast(`נבחר סקין: ${SKINS[skinId].name}`);
    this.syncHud(true);
  }

  public setCharacterConfig(config: CharacterConfig) {
    this.characterConfig = { ...config };
    if (config.presetId !== 'custom') {
      this.skinId = config.presetId;
    }
    this.persistCharacterConfig();
    applyCharacterCustomization(this.playerModel, this.characterConfig, this.fpViewmodel);
    this.syncHud(true);
  }

  private persistCharacterConfig() {
    try {
      window.localStorage.setItem('orbis_character_config_v1', JSON.stringify(this.characterConfig));
    } catch {
      // ignore storage errors
    }
  }

  public upgradeBench(): boolean {
    if (this.benchTier >= 3) return false;
    const nextTier = this.benchTier + 1;
    const costs = BENCH_UPGRADE_COSTS[nextTier];
    if (!costs) return false;
    for (const c of costs) {
      if ((this.inventory[c.itemId] || 0) < c.count) {
        this.showToast('חסרים משאבים לשדרוג שולחן היצירה');
        return false;
      }
    }
    for (const c of costs) {
      this.inventory[c.itemId] -= c.count;
    }
    this.benchTier = nextTier;
    this.sound.playChime([523.25, 659.25, 783.99, 1046.5]);
    this.showToast(`סדן ושולחן היצירה שודרגו לרמה ${this.benchTier}!`);
    this.refreshHotbarCounts();
    this.syncHud(true);
    return true;
  }

  public craftRecipe(recipeId: string, quantity = 1): boolean {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    if (this.benchTier < recipe.requiredBenchTier) {
      this.showToast(`נדרש שולחן יצירה רמה ${recipe.requiredBenchTier}`);
      return false;
    }
    const isUpgrade = Boolean(recipe.isSwordUpgrade || recipe.isPickaxeUpgrade);
    const times = isUpgrade ? 1 : Math.max(1, Math.min(20, Math.floor(quantity)));

    for (const ing of recipe.ingredients) {
      if ((this.inventory[ing.itemId] || 0) < ing.count * times) {
        this.showToast('חסרים משאבים ליצירה זו');
        return false;
      }
    }
    for (const ing of recipe.ingredients) {
      this.inventory[ing.itemId] -= ing.count * times;
    }

    if (recipe.isSwordUpgrade) {
      this.swordTier += 1;
      this.sound.playChime([523.25, 659.25, 783.99, 1046.5]);
      this.showToast(`חרב הרונות שודרגה לרמה ${this.swordTier}!`);
      this.syncHeldVisuals();
    } else if (recipe.isPickaxeUpgrade) {
      this.pickaxeTier += 1;
      this.sound.playChime([493.88, 659.25, 783.99, 987.77]);
      this.showToast(`מכוש הקריסטל שודרג לרמה ${this.pickaxeTier}!`);
      this.syncHeldVisuals();
    } else {
      const totalOut = recipe.resultCount * times;
      this.addItemToInventory(recipe.resultItem, totalOut);
      if (ITEMS[recipe.resultItem].category === 'weapon') {
        this.assignHotbarItem(recipe.resultItem);
      }
      this.sound.playChime([440, 554.37, 659.25]);
      this.showToast(`נוצר: ${ITEMS[recipe.resultItem].name} ×${totalOut}`);
    }

    this.refreshHotbarCounts();
    this.syncHud(true);
    return true;
  }

  public assignHotbarItem(itemId: ItemId) {
    const existingIdx = this.hotbar.findIndex((s) => s?.itemId === itemId);
    if (existingIdx >= 0) {
      this.selectHotbarSlot(existingIdx);
      return;
    }
    const emptyIdx = this.hotbar.findIndex((s) => s === null);
    const targetIdx = emptyIdx >= 0 ? emptyIdx : Math.max(2, this.selectedSlot);
    this.hotbar[targetIdx] = { itemId, count: this.inventory[itemId] || 0 };
    this.selectHotbarSlot(targetIdx);
  }

  private addItemToInventory(itemId: ItemId, count: number) {
    this.inventory[itemId] = (this.inventory[itemId] || 0) + count;
    if (itemId === 'block_crystal') {
      this.crystalsCollected += count;
    }
    this.refreshHotbarCounts();
    const inHotbar = this.hotbar.some((s) => s?.itemId === itemId);
    if (!inHotbar) {
      const emptyIdx = this.hotbar.findIndex((s) => s === null);
      if (emptyIdx >= 0) {
        this.hotbar[emptyIdx] = { itemId, count: this.inventory[itemId] };
      }
    }
  }

  private isWeaponItem(itemId: ItemId | null): boolean {
    if (!itemId) return false;
    return ITEMS[itemId].category === 'weapon';
  }

  private refreshHotbarCounts() {
    for (let i = 0; i < this.hotbar.length; i++) {
      const slot = this.hotbar[i];
      if (!slot) continue;
      if (ITEMS[slot.itemId].category === 'weapon' || ITEMS[slot.itemId].category === 'tool') {
        slot.count = 1;
      } else {
        slot.count = this.inventory[slot.itemId] || 0;
        if (slot.count <= 0) {
          this.hotbar[i] = null;
        }
      }
    }
  }

  private getSelectedItem(): ItemId | null {
    return this.hotbar[this.selectedSlot]?.itemId ?? null;
  }

  private syncHeldVisuals() {
    const item = this.getSelectedItem();
    updateHeldItemVisual(this.playerModel, item, this.swordTier);
    updateHeldItemVisual(this.fpViewmodel, item, this.swordTier);
  }

  private showToast(msg: string) {
    this.toastMessage = msg;
    this.toastTimer = 2.8;
  }

  private requestLockSafe() {
    try {
      const el = this.renderer.domElement;
      if (el.requestPointerLock && document.pointerLockElement !== el) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Drag look fallback remains active
    }
  }

  private tryOpenAncientChest(): boolean {
    if (this.chestOpened) return false;
    if (this.playerPos.distanceTo(this.world.chestPos) > 3.5) return false;
    this.chestOpened = true;
    this.sound.playChime([523.25, 659.25, 783.99, 1046.5]);
    this.addItemToInventory('block_crystal', 3);
    this.addItemToInventory('block_gold', 2);
    this.addItemToInventory('elixir_heal', 2);
    this.gainXp(120);
    this.score += 300;
    this.spawnParticles(_vA.copy(this.world.chestPos).add(_vB.set(0, 0.7, 0)), 0xfbbf24, 24, 5.2);
    this.showToast('פתחת את תיבת האוצר העתיקה! +3 גבישי מאנה, +2 זהב, +2 שיקויים');
    this.syncHud(true);
    return true;
  }

  private tryUsePortal(): boolean {
    const distTemple = this.playerPos.distanceTo(this.world.portalTemplePos);
    const distDesert = this.playerPos.distanceTo(this.world.portalDesertPos);
    let dest: THREE.Vector3 | null = null;
    let msg = '';
    let color = 0x22d3ee;

    if (distTemple < 3.4) {
      dest = this.world.portalDesertPos;
      msg = 'עברת בשער האורביס אל דיונות החול השואג (אזור 2)!';
      color = 0xf59e0b;
    } else if (distDesert < 3.4) {
      dest = this.world.portalTemplePos;
      msg = 'שבת בשער האורביס אל מקדש האזמרגד!';
      color = 0x22d3ee;
    }

    if (!dest) return false;
    const safeY = this.world.groundHeightAt(dest.x, dest.z);
    this.playerPos.set(dest.x, safeY, dest.z);
    this.playerVel.set(0, 0, 0);
    this.lastBiomeName = this.world.getBiomeAt(dest.x, dest.z, safeY);
    this.sound.playPortalWarp();
    this.spawnParticles(_vA.set(dest.x, safeY + 1.2, dest.z), color, 26, 4.8);
    this.showToast(msg);
    this.syncHud(true);
    return true;
  }

  private tryTalkKweebecElder(): boolean {
    if (this.playerPos.distanceTo(this.world.kweebecElderPos) > 3.5) return false;

    if (this.questStage === 0) {
      this.questStage = 1;
      this.addItemToInventory('elixir_heal', 1);
      this.sound.playChime([523.25, 659.25, 783.99]);
      this.showToast('זקן הקוויבקים: הבס 2 אויבים או אסוף 3 גבישים! (+1 שיקוי מתנה)');
    } else if (this.questStage === 1) {
      if (this.trorksDefeated >= 2 || this.crystalsCollected >= 3) {
        this.questStage = 2;
        this.addItemToInventory('block_gold', 2);
        this.gainXp(100);
        this.sound.playChime([523.25, 659.25, 880, 1046.5]);
        this.showToast('המשימה הושלמה! כעת עבור בשער המקדש והבס את מנהיג הטרורקים! (+100 XP)');
      } else {
        this.showToast('זקן הקוויבקים: המשך להילחם באויבים או לחצוב גבישי מאנה!');
      }
    } else if (this.questStage === 2) {
      if (this.bossDefeated) {
        this.questStage = 3;
        this.gainXp(250);
        this.score += 500;
        this.sound.playPortalWarp();
        this.showToast('ניצחת! זקן הקוויבקים מכתיר אותך למגן אורביס! (+250 XP)');
      } else {
        this.showToast('זקן הקוויבקים: מוקראק שולט בדיונות החול השואג — חצה את השער!');
      }
    } else {
      this.hp = this.maxHp;
      this.mana = this.maxMana;
      this.sound.playChime([523.25, 783.99]);
      this.showToast('ברכת היער מילאה מחדש את כוחותיך!');
    }
    this.syncHud(true);
    return true;
  }

  private tryCampfireBrew(): boolean {
    if (this.playerPos.distanceTo(this.world.campfirePos) > 3.6) return false;
    if (this.campfireBrewCooldown > 0) {
      this.showToast(`המדורה מתחממת — המתן ${Math.ceil(this.campfireBrewCooldown)} שניות`);
      return true;
    }
    this.campfireBrewCooldown = 25;
    this.addItemToInventory('elixir_heal', 1);
    this.sound.playChime([440, 587.33, 783.99]);
    this.spawnParticles(_vA.copy(this.world.campfirePos).add(_vB.set(0, 0.7, 0)), 0xfbbf24, 16, 3.6);
    this.showToast('בישלת שיקוי מרפא חם במדורת המחנה! (+1)');
    this.syncHud(true);
    return true;
  }

  private bindEvents() {
    const canvas = this.renderer.domElement;

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      this.keys[e.code] = true;
      if (!this.isPlaying || this.isPausedModal || this.isDead) return;

      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        this.selectHotbarSlot(idx);
      } else if (e.code === 'KeyV') {
        this.toggleCameraMode();
      } else if (e.code === 'KeyQ' || e.code === 'AltLeft') {
        this.triggerDash();
      } else if (e.code === 'KeyF') {
        if (
          !this.tryOpenAncientChest() &&
          !this.tryUsePortal() &&
          !this.tryTalkKweebecElder() &&
          !this.tryCampfireBrew()
        ) {
          this.triggerWeaponSpecial();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === canvas;
      this.hasMouseBaseline = false;
      this.syncHud(true);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!this.isPlaying || this.isPausedModal || this.isDead) return;
      if (this.isPointerLocked) {
        const mx = THREE.MathUtils.clamp(e.movementX, -100, 100);
        const my = THREE.MathUtils.clamp(e.movementY, -100, 100);
        this.playerYaw -= mx * 0.0024;
        this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - my * 0.0022, -1.42, 1.42);
      } else if (this.isDraggingLook || e.target === canvas) {
        if (!this.hasMouseBaseline) {
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          this.hasMouseBaseline = true;
          return;
        }
        const rawDx = e.clientX - this.lastMouseX;
        const rawDy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        if (Math.abs(rawDx) > 120 || Math.abs(rawDy) > 120) return;
        const sens = this.isDraggingLook ? 0.0046 : 0.0038;
        this.playerYaw -= rawDx * sens;
        this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - rawDy * sens, -1.42, 1.42);
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (!this.isPlaying || this.isPausedModal || this.isDead) return;
      if (e.target !== canvas) return;
      this.sound.unlock();

      if (!this.isPointerLocked) {
        this.requestLockSafe();
      }

      if (e.button === 0) {
        this.isMiningHeld = true;
        this.handlePrimaryAction();
        this.isDraggingLook = !this.isPointerLocked;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.hasMouseBaseline = true;
      } else if (e.button === 2) {
        if (
          !this.tryOpenAncientChest() &&
          !this.tryUsePortal() &&
          !this.tryTalkKweebecElder() &&
          !this.tryCampfireBrew()
        ) {
          this.handleSecondaryAction();
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        this.isMiningHeld = false;
        this.isDraggingLook = false;
        this.miningElapsed = 0;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!this.isPlaying || this.isPausedModal) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = (this.selectedSlot + dir + 9) % 9;
      this.selectHotbarSlot(next);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };

    const onContextRestored = () => {
      this.callbacks.onContextLost(false);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }

  private cleanupListeners: () => void = () => {};

  private triggerDash() {
    if (this.dashCooldown > 0 || this.stamina < 22) return;
    this.stamina -= 22;
    this.dashTimer = 0.18;
    this.dashCooldown = 0.75;
    this.invulnTimer = 0.25;
    this.sound.playSwordSlash(false);

    this.spawnParticles(
      _vA.set(this.playerPos.x, this.playerPos.y + 0.7, this.playerPos.z),
      0x67e8f9,
      10,
      3.5
    );
  }

  private handlePrimaryAction() {
    const item = this.getSelectedItem();
    this.swingTimer =
      item === 'daggers_shadow' ? 0.18 : item === 'battleaxe_thorium' ? 0.38 : item === 'mace_sun' ? 0.34 : 0.28;

    if (item === 'bow_hunter') {
      this.fireBowArrow(false);
      return;
    }

    if (item === 'staff_flame') {
      this.castFlameOrb();
      return;
    }

    if (
      item === 'sword_rune' ||
      item === 'daggers_shadow' ||
      item === 'battleaxe_thorium' ||
      item === 'mace_sun' ||
      (this.targetMob && this.targetMob.hostile)
    ) {
      this.performMeleeStrike(false, item ?? 'sword_rune');
      return;
    }

    this.sound.playMineTick();
  }

  private handleSecondaryAction() {
    const item = this.getSelectedItem();
    if (!item) return;

    if (
      item === 'sword_rune' ||
      item === 'daggers_shadow' ||
      item === 'battleaxe_thorium' ||
      item === 'mace_sun'
    ) {
      this.triggerWeaponSpecial();
      return;
    }

    if (item === 'bow_hunter') {
      this.fireBowArrow(true);
      return;
    }

    if (item === 'staff_flame') {
      this.castFlameNova();
      return;
    }

    if (item === 'elixir_heal') {
      if ((this.inventory.elixir_heal || 0) <= 0 || this.hp >= this.maxHp) return;
      this.inventory.elixir_heal -= 1;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.refreshHotbarCounts();
      this.sound.playChime([523.25, 659.25, 880]);
      this.spawnParticles(
        _vA.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z),
        0x4ade80,
        14,
        3.2
      );
      this.emitFloatingText(
        _vA.set(this.playerPos.x, this.playerPos.y + 2.0, this.playerPos.z),
        '+45 חיים',
        '#4ade80'
      );
      this.syncHud(true);
      return;
    }

    const def = ITEMS[item];
    if (def.category === 'block' && def.blockType !== undefined && (this.inventory[item] || 0) > 0) {
      if (!this.targetBlockPos || !this.targetBlockNormal) return;
      const px = this.targetBlockPos.x + this.targetBlockNormal.x;
      const py = this.targetBlockPos.y + this.targetBlockNormal.y;
      const pz = this.targetBlockPos.z + this.targetBlockNormal.z;

      if (!this.world.inBounds(px, py, pz)) return;
      const pHalf = 0.34;
      const pMinX = Math.floor(this.playerPos.x - pHalf);
      const pMaxX = Math.floor(this.playerPos.x + pHalf);
      const pMinY = Math.floor(this.playerPos.y + 0.01);
      const pMaxY = Math.floor(this.playerPos.y + 1.78);
      const pMinZ = Math.floor(this.playerPos.z - pHalf);
      const pMaxZ = Math.floor(this.playerPos.z + pHalf);
      const overlapsPlayer =
        px >= pMinX && px <= pMaxX && py >= pMinY && py <= pMaxY && pz >= pMinZ && pz <= pMaxZ;
      if (overlapsPlayer) return;

      this.world.setBlockAndRebuild(px, py, pz, def.blockType);
      this.inventory[item] -= 1;
      this.refreshHotbarCounts();
      this.swingTimer = 0.22;
      this.sound.playBlockPlace();
      this.spawnParticles(_vA.set(px + 0.5, py + 0.5, pz + 0.5), 0xe2e8f0, 6, 2.0);
      this.syncHeldVisuals();
      this.syncHud(true);
    }
  }

  private triggerWeaponSpecial() {
    const item = this.getSelectedItem();
    if (item === 'daggers_shadow') {
      this.triggerShadowLunge();
    } else if (item === 'battleaxe_thorium') {
      this.triggerSeismicSlam();
    } else if (item === 'mace_sun') {
      this.triggerSunShockwave();
    } else if (item === 'bow_hunter') {
      this.fireBowArrow(true);
    } else if (item === 'staff_flame') {
      this.castFlameNova();
    } else {
      this.triggerSpinAttack();
    }
  }

  private triggerShadowLunge() {
    if (this.attackCooldown > 0 || this.stamina < 18) {
      if (this.stamina < 18) this.showToast('אין מספיק סיבולת לזינוק צל');
      return;
    }
    this.stamina -= 18;
    this.dashTimer = 0.16;
    this.invulnTimer = 0.38;
    this.attackCooldown = 0.42;
    this.swingTimer = 0.24;
    this.sound.playSwordSlash(true);

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      _vA.set(
        this.playerPos.x + Math.cos(a) * 1.2,
        this.playerPos.y + 0.9,
        this.playerPos.z + Math.sin(a) * 1.2
      );
      this.spawnParticles(_vA, 0xc084fc, 1, 4.2);
    }
    this.performMeleeStrike(true, 'daggers_shadow');
  }

  private triggerSeismicSlam() {
    if (this.attackCooldown > 0 || this.mana < 24) {
      if (this.mana < 24) this.showToast('אין מספיק מאנה למחץ סייסמי');
      return;
    }
    this.mana -= 24;
    this.attackCooldown = 0.62;
    this.swingTimer = 0.36;
    this.sound.playHitImpact(true);

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      _vA.set(
        this.playerPos.x + Math.cos(a) * 1.8,
        this.playerPos.y + 0.45,
        this.playerPos.z + Math.sin(a) * 1.8
      );
      this.spawnParticles(_vA, 0x10b981, 1, 5.2);
    }
    this.performMeleeStrike(true, 'battleaxe_thorium');
  }

  private triggerSunShockwave() {
    if (this.attackCooldown > 0 || this.mana < 26) {
      if (this.mana < 26) this.showToast('אין מספיק מאנה לגל שמש');
      return;
    }
    this.mana -= 26;
    this.attackCooldown = 0.58;
    this.swingTimer = 0.34;
    this.hp = Math.min(this.maxHp, this.hp + 10);
    this.sound.playChime([523.25, 659.25, 783.99]);

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      _vA.set(
        this.playerPos.x + Math.cos(a) * 1.6,
        this.playerPos.y + 0.9,
        this.playerPos.z + Math.sin(a) * 1.6
      );
      this.spawnParticles(_vA, 0xfbbf24, 1, 4.8);
    }
    this.performMeleeStrike(true, 'mace_sun');
  }

  private triggerSpinAttack() {
    if (this.attackCooldown > 0 || this.mana < 25) {
      if (this.mana < 25) this.showToast('אין מספיק מאנה למתקפת סערה');
      return;
    }
    this.mana -= 25;
    this.spinTimer = 0.36;
    this.attackCooldown = 0.45;
    this.sound.playSwordSlash(true);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      _vA.set(
        this.playerPos.x + Math.cos(a) * 1.4,
        this.playerPos.y + 1.0,
        this.playerPos.z + Math.sin(a) * 1.4
      );
      this.spawnParticles(_vA, 0x38bdf8, 1, 4.5);
    }

    this.performMeleeStrike(true, 'sword_rune');
  }

  private performMeleeStrike(isSpecial: boolean, weaponId: ItemId = 'sword_rune') {
    if (!isSpecial && this.attackCooldown > 0) return;
    if (!isSpecial) {
      this.attackCooldown =
        weaponId === 'daggers_shadow'
          ? 0.18
          : weaponId === 'battleaxe_thorium'
          ? 0.48
          : weaponId === 'mace_sun'
          ? 0.42
          : 0.32;
      this.comboStep = (this.comboStep + 1) % 3;
      this.sound.playSwordSlash(false);
    }

    // Trigger 3D glowing slash crescent arc tilted by combo direction & weapon identity
    this.slashTimer = weaponId === 'daggers_shadow' ? 0.16 : 0.22;
    this.slashArc.visible = true;
    this.slashArc.position.set(this.playerPos.x, this.playerPos.y + 1.05, this.playerPos.z);
    this.slashArc.rotation.y = this.playerYaw + Math.PI * 0.5;
    this.slashArc.rotation.z = isSpecial ? 0 : this.comboStep === 0 ? 0.22 : this.comboStep === 1 ? -0.22 : 0.45;
    const slashMat = this.slashArc.material as THREE.MeshBasicMaterial;
    const slashColor =
      weaponId === 'daggers_shadow'
        ? 0xc084fc
        : weaponId === 'battleaxe_thorium'
        ? 0x10b981
        : weaponId === 'mace_sun'
        ? 0xfbbf24
        : isSpecial || this.swordTier > 1
        ? 0x22d3ee
        : 0xfbbf24;
    slashMat.color.setHex(slashColor);

    const baseDmg = 18 + (this.swordTier - 1) * 12 + (this.level - 1) * 3;
    const weaponMult =
      weaponId === 'daggers_shadow'
        ? 0.78
        : weaponId === 'battleaxe_thorium'
        ? 1.48
        : weaponId === 'mace_sun'
        ? 1.25
        : 1.0;
    const damage = Math.round((isSpecial ? baseDmg * 1.7 : baseDmg) * weaponMult);
    const reach =
      weaponId === 'battleaxe_thorium'
        ? isSpecial
          ? 4.8
          : 4.1
        : weaponId === 'mace_sun'
        ? isSpecial
          ? 4.6
          : 3.7
        : weaponId === 'daggers_shadow'
        ? isSpecial
          ? 3.8
          : 3.1
        : isSpecial
        ? 3.8
        : 3.5;

    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);

    let hitAny = false;
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      const dx = mob.pos.x - this.playerPos.x;
      const dz = mob.pos.z - this.playerPos.z;
      const dy = Math.abs(mob.pos.y - this.playerPos.y);
      const dist = Math.hypot(dx, dz);
      if (dist > reach || dy > 2.4) continue;

      if (!isSpecial && dist > 0.2) {
        const dot = (dx / dist) * fwdX + (dz / dist) * fwdZ;
        if (dot < (weaponId === 'battleaxe_thorium' ? 0.05 : 0.22)) continue;
      }

      hitAny = true;
      mob.hp -= damage;
      mob.hitFlash = 0.22;
      if (weaponId === 'mace_sun') {
        mob.attackCooldown = Math.max(mob.attackCooldown, isSpecial ? 1.8 : 1.2);
        mob.windupTimer = 0;
      }
      const kb =
        weaponId === 'battleaxe_thorium'
          ? isSpecial
            ? 9.5
            : 7.2
          : isSpecial
          ? 7.5
          : 5.0;
      const nx = dist > 0.01 ? dx / dist : fwdX;
      const nz = dist > 0.01 ? dz / dist : fwdZ;
      mob.vel.x = nx * kb;
      mob.vel.z = nz * kb;
      mob.vel.y = weaponId === 'battleaxe_thorium' && isSpecial ? 5.0 : 3.8;

      this.spawnParticles(
        _vA.set(mob.pos.x, mob.pos.y + 1.1, mob.pos.z),
        weaponId === 'daggers_shadow' ? 0xc084fc : weaponId === 'battleaxe_thorium' ? 0x34d399 : 0xf87171,
        10,
        4.0
      );
      this.emitFloatingText(
        _vA.set(mob.pos.x, mob.pos.y + 2.0, mob.pos.z),
        weaponId === 'mace_sun' ? `-${damage} הלם!` : isSpecial ? `-${damage}!` : `-${damage}`,
        weaponId === 'daggers_shadow'
          ? '#c084fc'
          : weaponId === 'battleaxe_thorium'
          ? '#34d399'
          : isSpecial
          ? '#38bdf8'
          : '#fbbf24'
      );

      if (mob.hp <= 0) {
        this.onMobDefeated(mob);
      }
    }

    if (hitAny) {
      this.sound.playHitImpact(isSpecial || weaponId === 'battleaxe_thorium');
    }
  }

  private fireBowArrow(isVolley: boolean) {
    if (this.attackCooldown > 0) return;
    if (isVolley) {
      if (this.stamina < 18) {
        this.showToast('אין מספיק סיבולת למטח חצים');
        return;
      }
      this.stamina -= 18;
      this.attackCooldown = 0.55;
    } else {
      this.attackCooldown = 0.32;
    }

    this.sound.playBowShoot();
    this.camera.getWorldDirection(_rayDir);
    const origin = _vA.set(this.playerPos.x, this.playerPos.y + 1.48, this.playerPos.z);
    const angles = isVolley ? [-0.14, 0, 0.14] : [0];
    const dmg = 24 + (this.level - 1) * 3;

    for (const yawOffset of angles) {
      const cos = Math.cos(yawOffset);
      const sin = Math.sin(yawOffset);
      const vx = _rayDir.x * cos - _rayDir.z * sin;
      const vz = _rayDir.x * sin + _rayDir.z * cos;
      const dir = new THREE.Vector3(vx, _rayDir.y + 0.04, vz).normalize();

      const mesh = new THREE.Mesh(this.arrowGeo, this.arrowMat);
      mesh.position.copy(origin).addScaledVector(dir, 0.6);
      mesh.lookAt(mesh.position.clone().add(dir));
      this.scene.add(mesh);

      this.projectiles.push({
        kind: 'arrow',
        mesh,
        pos: mesh.position.clone(),
        vel: dir.multiplyScalar(28),
        damage: dmg,
        life: 1.8,
      });
    }
  }

  private castFlameOrb() {
    if (this.attackCooldown > 0) return;
    if (this.mana < 12) {
      this.showToast('אין מספיק מאנה לכדור אש');
      return;
    }
    this.mana -= 12;
    this.attackCooldown = 0.42;
    this.sound.playFireballCast();
    this.camera.getWorldDirection(_rayDir);

    const mesh = new THREE.Mesh(this.fireballGeo, this.fireballMat);
    mesh.position
      .set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z)
      .addScaledVector(_rayDir, 0.7);
    this.scene.add(mesh);

    this.projectiles.push({
      kind: 'fireball',
      mesh,
      pos: mesh.position.clone(),
      vel: _rayDir.clone().normalize().multiplyScalar(19),
      damage: 32 + (this.level - 1) * 4,
      life: 2.0,
    });
  }

  private castFlameNova() {
    if (this.attackCooldown > 0) return;
    if (this.mana < 28) {
      this.showToast('אין מספיק מאנה לגל פיצוץ');
      return;
    }
    this.mana -= 28;
    this.attackCooldown = 0.65;
    this.sound.playFireballCast();

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      _vA.set(
        this.playerPos.x + Math.cos(a) * 1.6,
        this.playerPos.y + 0.9,
        this.playerPos.z + Math.sin(a) * 1.6
      );
      this.spawnParticles(_vA, i % 2 === 0 ? 0xf97316 : 0xfef08a, 1, 5.5);
    }

    const novaDmg = 38 + (this.level - 1) * 4;
    let hitAny = false;
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      const dx = mob.pos.x - this.playerPos.x;
      const dz = mob.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 5.2 || Math.abs(mob.pos.y - this.playerPos.y) > 3.0) continue;

      hitAny = true;
      mob.hp -= novaDmg;
      mob.hitFlash = 0.25;
      const nx = dist > 0.01 ? dx / dist : 0;
      const nz = dist > 0.01 ? dz / dist : 1;
      mob.vel.x = nx * 9.0;
      mob.vel.z = nz * 9.0;
      mob.vel.y = 4.6;
      this.emitFloatingText(
        _vA.set(mob.pos.x, mob.pos.y + 2.0, mob.pos.z),
        `-${novaDmg}!`,
        '#fb923c'
      );
      if (mob.hp <= 0) this.onMobDefeated(mob);
    }
    if (hitAny) this.sound.playHitImpact(true);
  }

  private onMobDefeated(mob: MobEntity) {
    mob.dead = true;
    mob.respawnTimer = mob.kind === 'trork_chieftain' ? 45 : 26;
    mob.model.group.visible = false;
    this.sound.playChime([392, 523.25, 659.25]);

    this.spawnParticles(_vA.set(mob.pos.x, mob.pos.y + 1, mob.pos.z), 0x38bdf8, 18, 5.0);

    if (mob.kind === 'trork_chieftain') {
      this.bossDefeated = true;
      this.gainXp(220);
      this.score += 600;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, 'block_crystal', 4);
      this.spawnLootDrop(mob.pos, 'block_gold', 3);
      this.spawnLootDrop(mob.pos, 'elixir_heal', 2);
      this.showToast('הבסת את מוקראק מנהיג הטרורקים! +220 XP ושלל אגדי!');
    } else if (mob.kind === 'golem') {
      this.gainXp(85);
      this.score += 250;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, 'block_crystal', 3);
      this.spawnLootDrop(mob.pos, 'elixir_heal', 1);
      this.showToast('הבסת את גולם הקריסטל העתיק! +85 XP');
    } else if (mob.kind === 'forest_spirit') {
      this.gainXp(80);
      this.score += 220;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, 'block_glow_shroom', 2);
      this.spawnLootDrop(mob.pos, 'block_enchanted_leaves', 2);
      this.spawnLootDrop(mob.pos, 'block_crystal', 1);
    } else if (mob.kind === 'cave_crawler') {
      this.gainXp(70);
      this.score += 190;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, 'ore_cobalt', 1);
      this.spawnLootDrop(mob.pos, 'ore_thorium', 1);
      this.spawnLootDrop(mob.pos, 'block_glow_shroom', 1);
    } else if (mob.kind === 'cave_goblin') {
      this.gainXp(45);
      this.score += 120;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, Math.random() > 0.45 ? 'ore_iron' : 'ore_thorium', 1);
      this.spawnLootDrop(mob.pos, 'block_torch', 1);
    } else if (mob.kind === 'skeleton' || mob.kind === 'frost_wolf') {
      this.gainXp(55);
      this.score += 140;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, mob.kind === 'frost_wolf' ? 'block_ice' : 'block_gold', 1);
      this.spawnLootDrop(mob.pos, 'block_crystal', 1);
    } else if (mob.kind === 'trork') {
      this.gainXp(40);
      this.score += 100;
      this.trorksDefeated += 1;
      this.spawnLootDrop(mob.pos, Math.random() > 0.4 ? 'block_gold' : 'ore_iron', 1);
      if (Math.random() > 0.65) this.spawnLootDrop(mob.pos, 'elixir_heal', 1);
    } else {
      this.gainXp(10);
      this.spawnLootDrop(mob.pos, 'block_leaves', 2);
    }
  }

  private spawnLootDrop(origin: THREE.Vector3, itemId: ItemId, count: number) {
    const color = ITEMS[itemId].color;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.3,
    });
    const mesh = new THREE.Mesh(this.lootGeo, mat);
    mesh.position.set(
      origin.x + (Math.random() - 0.5) * 0.6,
      origin.y + 0.8,
      origin.z + (Math.random() - 0.5) * 0.6
    );
    this.scene.add(mesh);
    this.lootDrops.push({
      mesh,
      itemId,
      count,
      pos: mesh.position.clone(),
      velY: 3.5,
      age: 0,
    });
  }

  private gainXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(this.xpToNext * 1.35);
      this.maxHp += 15;
      this.hp = this.maxHp;
      this.mana = this.maxMana;
      this.sound.playChime([523.25, 659.25, 783.99, 1046.5]);
      this.showToast(`עלית לרמה ${this.level}! חיים מרביים וכוח התקפה גדלו`);
    }
  }

  private spawnParticles(origin: THREE.Vector3, colorHex: number, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const slot = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      slot.active = true;
      slot.pos.copy(origin);
      slot.vel.set(
        (Math.random() - 0.5) * speed,
        Math.random() * speed * 0.8 + 1.2,
        (Math.random() - 0.5) * speed
      );
      slot.life = 0.42 + Math.random() * 0.28;
      slot.maxLife = 0.7;
      slot.color.setHex(colorHex);
    }
  }

  private emitFloatingText(worldPos: THREE.Vector3, text: string, color: string) {
    _vB.copy(worldPos).project(this.camera);
    if (_vB.z > 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const sx = ((_vB.x + 1) / 2) * w;
    const sy = (-(_vB.y - 1) / 2) * h;
    this.callbacks.onFloatingText({
      id: Date.now() + Math.random(),
      text,
      x: sx,
      y: sy,
      color,
    });
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      this.update(dt, now * 0.001);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private update(dt: number, elapsedSec: number) {
    this.dayTime = (this.dayTime + dt / 240) % 1;
    this.world.waterTimeUniform.value = elapsedSec;
    this.foliageTimeUniform.value = elapsedSec;

    // Stream infinite voxel chunks & flora around the player
    if (this.world.updateChunksAround(this.playerPos.x, this.playerPos.z)) {
      this.buildInstancedFoliage();
    }
    this.recenterFirefliesIfNeeded();
    this.updateAtmosphere(elapsedSec);

    // Drift sky clouds endlessly around the player's region
    const cloudSnapX = Math.floor(this.playerPos.x / 40) * 40;
    const cloudSnapZ = Math.floor(this.playerPos.z / 40) * 40;
    this.cloudGroup.position.set(
      cloudSnapX + ((elapsedSec * 0.65) % 40) - 20,
      0,
      cloudSnapZ
    );

    // Campfire flicker, chest lid & Orbis floating temple beacon
    this.campfireLight.intensity = 2.6 + Math.sin(elapsedSec * 12) * 0.45;
    this.campfireProp.flame1.scale.y = 0.85 + Math.sin(elapsedSec * 14) * 0.2;
    this.campfireProp.flame2.scale.y = 0.85 + Math.cos(elapsedSec * 16) * 0.22;
    this.fireflies.position.y = Math.sin(elapsedSec * 1.4) * 0.35;

    this.templeBeaconProp.crystal.rotation.y = elapsedSec * 1.3;
    this.templeBeaconProp.crystal.position.y = 3.9 + Math.sin(elapsedSec * 2.2) * 0.22;
    this.templeBeaconProp.ring.rotation.z = elapsedSec * 0.9;
    this.templeBeaconProp.ring.position.y = this.templeBeaconProp.crystal.position.y;

    // Swirling Orbis Gateways
    this.portalTempleProp.ring.rotation.z = elapsedSec * 1.8;
    this.portalDesertProp.ring.rotation.z = -elapsedSec * 1.8;
    (this.portalTempleProp.plane.material as THREE.MeshBasicMaterial).opacity =
      0.34 + Math.sin(elapsedSec * 4) * 0.08;
    (this.portalDesertProp.plane.material as THREE.MeshBasicMaterial).opacity =
      0.34 + Math.cos(elapsedSec * 4) * 0.08;

    this.elderQuestMarker.rotation.y = elapsedSec * 2.4;
    this.elderQuestMarker.position.y =
      this.world.kweebecElderPos.y + 1.85 + Math.sin(elapsedSec * 3) * 0.14;
    this.elderQuestMarker.visible = this.questStage < 3;

    // Infinite biome-specific ambient weather particles
    this.leafDropTimer += dt;
    if (this.leafDropTimer > 0.28 && this.isPlaying) {
      this.leafDropTimer = 0;
      const inCave = this.world.isUndergroundAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const biome = this.world.sampleBiomeAt(this.playerPos.x, this.playerPos.z);
      _vA.set(
        this.playerPos.x + (Math.random() - 0.5) * 12,
        this.playerPos.y + (inCave ? 1.5 + Math.random() * 2.0 : 5 + Math.random() * 3),
        this.playerPos.z + (Math.random() - 0.5) * 12
      );
      const pHex = inCave
        ? Math.random() > 0.5
          ? 0x38bdf8
          : 0x10b981
        : biome === 'borea'
        ? 0xe0f2fe
        : biome === 'sands'
        ? 0xfde68a
        : biome === 'enchanted'
        ? Math.random() > 0.5
          ? 0xe879f9
          : 0x22d3ee
        : biome === 'autumn'
        ? 0xf59e0b
        : 0x65c452;
      this.spawnParticles(_vA, pHex, biome === 'borea' ? 2 : 1, 0.85);
    }

    if (this.chestOpened && this.chestLidAngle > -1.35) {
      this.chestLidAngle = THREE.MathUtils.damp(this.chestLidAngle, -1.35, 8, dt);
      this.chestProp.lid.rotation.x = this.chestLidAngle;
    }

    // Player Torch / Lantern dynamic light (always active with 0 intensity outdoors to avoid shader flashes)
    const held = this.getSelectedItem();
    const underground = this.world.isUndergroundAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    if (held === 'block_torch' || held === 'block_crystal' || held === 'block_glow_shroom') {
      this.playerTorchLight.intensity =
        held === 'block_torch' ? 2.6 : held === 'block_glow_shroom' ? 1.8 : 1.5;
      this.playerTorchLight.color.setHex(
        held === 'block_torch' ? 0xffa94d : held === 'block_glow_shroom' ? 0x22d3ee : 0x38bdf8
      );
      this.playerTorchLight.position.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
    } else if (underground) {
      this.playerTorchLight.intensity = 1.35;
      this.playerTorchLight.color.setHex(0xffe4b5);
      this.playerTorchLight.position.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
    } else {
      this.playerTorchLight.intensity = 0;
    }

    // Cooldowns, campfire warmth healing & regen
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.spinTimer = Math.max(0, this.spinTimer - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.campfireBrewCooldown = Math.max(0, this.campfireBrewCooldown - dt);

    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      const p = 1 - this.slashTimer / 0.22;
      this.slashArc.scale.setScalar(0.85 + p * 0.4);
      this.slashArc.rotation.y += dt * 14;
      (this.slashArc.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.85);
      if (this.slashTimer <= 0) this.slashArc.visible = false;
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    if (!this.isDead) {
      this.mana = Math.min(this.maxMana, this.mana + dt * 5.5);
      if (this.playerPos.distanceTo(this.world.campfirePos) < 3.6) {
        this.hp = Math.min(this.maxHp, this.hp + dt * 4.5);
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 18);
      }
    }

    if (this.isPlaying && !this.isPausedModal && !this.isDead) {
      this.updatePlayerMovement(dt);
      this.updateTargetingAndMining(dt);
    } else {
      this.blockHighlight.visible = false;
      this.placeGhost.visible = false;
    }

    this.updatePlayerModelAnimation(dt, elapsedSec);
    this.updateCameraTransform(dt);
    this.updateMobStreaming(dt);
    this.updateMobs(dt, elapsedSec);
    this.updateProjectiles(dt);
    this.updateLootDrops(dt, elapsedSec);
    this.updateParticles(dt);

    // 8Hz HUD sync reduces React re-render overhead
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.12) {
      this.hudSyncTimer = 0;
      this.syncHud(false);
    }
  }

  private recenterFirefliesIfNeeded() {
    const dist = Math.hypot(
      this.playerPos.x - this.lastFireflyAnchorX,
      this.playerPos.z - this.lastFireflyAnchorZ
    );
    if (dist < 22) return;
    this.lastFireflyAnchorX = this.playerPos.x;
    this.lastFireflyAnchorZ = this.playerPos.z;
    const attr = this.fireflies.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      const fx = this.playerPos.x + (Math.random() - 0.5) * 68;
      const fz = this.playerPos.z + (Math.random() - 0.5) * 68;
      const fy = this.world.groundHeightAt(fx, fz) + 0.8 + Math.random() * 3.8;
      attr.setXYZ(i, fx, fy, fz);
    }
    attr.needsUpdate = true;
  }

  private updateMobStreaming(dt: number) {
    if (!this.isPlaying) return;
    this.mobStreamTimer += dt;
    if (this.mobStreamTimer < 2.2) return;
    this.mobStreamTimer = 0;

    // Clean up far-away dynamic mobs
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (!m.isDynamic) continue;
      if (m.dead || m.pos.distanceTo(this.playerPos) > 64) {
        this.scene.remove(m.model.group);
        this.mobs.splice(i, 1);
      }
    }

    const nearbyCount = this.mobs.filter(
      (m) => !m.dead && m.pos.distanceTo(this.playerPos) < 44
    ).length;
    if (nearbyCount >= 12 || this.mobs.length >= 34) return;

    const ang = Math.random() * Math.PI * 2;
    const r = 20 + Math.random() * 18;
    const sx = this.playerPos.x + Math.cos(ang) * r;
    const sz = this.playerPos.z + Math.sin(ang) * r;
    const biome = this.world.sampleBiomeAt(sx, sz);

    let kind: MobKind = 'trork';
    let explicitY: number | undefined;
    if (this.world.isUndergroundAt(this.playerPos.x, this.playerPos.y, this.playerPos.z)) {
      kind = Math.random() > 0.45 ? 'cave_goblin' : 'cave_crawler';
      explicitY = 4;
    } else if (biome === 'borea') {
      kind = 'frost_wolf';
    } else if (biome === 'sands') {
      kind = 'skeleton';
    } else if (biome === 'enchanted') {
      kind = 'forest_spirit';
    } else {
      const roll = Math.random();
      kind = roll > 0.55 ? 'trork' : roll > 0.25 ? 'sheep' : 'kweebec';
    }

    const spawned = this.spawnMob(kind, sx, sz, false, explicitY);
    spawned.isDynamic = true;
  }

  private updateAtmosphere(elapsedSec: number) {
    const sunAngle = (this.dayTime - 0.25) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);

    // Snap shadow anchor to 1-voxel increments to avoid shadow shimmer
    const sx = Math.round(this.playerPos.x);
    const sz = Math.round(this.playerPos.z);
    this.sunLight.position.set(sx + sunX * 36, Math.max(16, sunY * 42 + 18), sz + 22);
    this.sunLight.target.position.set(sx, Math.max(8, Math.round(this.playerPos.y)), sz);

    this.sunDisc.position.set(sx + sunX * 85, sunY * 75 + 22, sz - 50);
    this.sunDisc.lookAt(this.camera.position);
    this.moonDisc.position.set(sx - sunX * 85, -sunY * 75 + 22, sz + 50);
    this.moonDisc.lookAt(this.camera.position);

    const daylight = THREE.MathUtils.clamp((sunY + 0.2) / 0.8, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(sunY) * 3.5, 0, 1);
    const inCave = this.world.isUndergroundAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const inEnchanted =
      !inCave && this.world.sampleBiomeAt(this.playerPos.x, this.playerPos.z) === 'enchanted';

    _skyCurrent.copy(_skyNight).lerp(_skyDay, daylight).lerp(_skySunset, sunsetFactor * 0.65);
    if (inEnchanted) {
      _skyCurrent.lerp(_pColor.setHex(0x4c1d95), 0.34);
    }
    if (inCave) {
      _skyCurrent.lerp(_pColor.setHex(0x090d18), 0.85);
    }
    (this.scene.background as THREE.Color).copy(_skyCurrent);

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(_fogNight).lerp(_fogDay, daylight).lerp(_fogSunset, sunsetFactor * 0.65);
    if (inEnchanted) {
      fog.color.lerp(_pColor.setHex(0x6d28d9), 0.32);
    }
    if (inCave) {
      fog.color.setHex(0x0b1120);
      fog.density = 0.022;
    } else {
      fog.density = THREE.MathUtils.lerp(0.02, 0.012, daylight);
    }

    this.sunLight.intensity = inCave ? 0.14 : 0.28 + daylight * 1.42;
    this.hemiLight.intensity = inCave ? 0.44 : 0.36 + daylight * 0.46;

    const fireflyMat = this.fireflies.material as THREE.PointsMaterial;
    fireflyMat.opacity = THREE.MathUtils.clamp(
      1.0 - daylight * 0.72 + Math.sin(elapsedSec * 3) * 0.14,
      inEnchanted ? 0.45 : 0.18,
      0.92
    );
  }

  private updatePlayerMovement(dt: number) {
    if (this.keys['KeyJ']) this.playerYaw += 2.2 * dt;
    if (this.keys['KeyL']) this.playerYaw -= 2.2 * dt;
    if (this.keys['KeyI'] || this.keys['PageUp']) {
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch + 1.8 * dt, -1.42, 1.42);
    }
    if (this.keys['KeyM'] || this.keys['PageDown']) {
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - 1.8 * dt, -1.42, 1.42);
    }

    let moveFwd = 0;
    let moveRight = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveFwd += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveFwd -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveRight += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveRight -= 1;

    const isMoving = moveFwd !== 0 || moveRight !== 0;
    const wantsSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && isMoving && this.stamina > 2;

    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    }

    // Keep FOV completely locked to prevent screen zoom pulsing/shake
    const baseSpeed = this.dashTimer > 0 ? 14.5 : this.isGliding ? 8.8 : wantsSprint ? 8.0 : 5.4;

    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const rightX = Math.cos(this.playerYaw);
    const rightZ = -Math.sin(this.playerYaw);

    let dirX = fwdX * moveFwd + rightX * moveRight;
    let dirZ = fwdZ * moveFwd + rightZ * moveRight;
    const len = Math.hypot(dirX, dirZ);
    if (len > 0.001) {
      dirX /= len;
      dirZ /= len;
    } else if (this.dashTimer > 0 || this.isGliding) {
      dirX = fwdX;
      dirZ = fwdZ;
    }

    const targetVx = dirX * baseSpeed;
    const targetVz = dirZ * baseSpeed;
    const accel = this.onGround ? 18 : 8;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, accel, dt);

    const feetBlock = this.world.getBlock(this.playerPos.x, this.playerPos.y + 0.3, this.playerPos.z);
    this.inWater = feetBlock === BlockType.WATER;

    if (this.inWater) {
      this.isGliding = false;
      this.playerVel.y -= 10 * dt;
      this.playerVel.y = Math.max(this.playerVel.y, -2.5);
      if (this.keys['Space']) this.playerVel.y = 4.8;
    } else {
      this.playerVel.y -= 23 * dt;
      if (this.keys['Space'] && this.onGround) {
        this.playerVel.y = 8.4;
        this.onGround = false;
        this.isGliding = false;
        this.sound.playFootstep('grass');
      } else if (!this.onGround && this.keys['Space'] && this.playerVel.y < -1.0) {
        this.isGliding = true;
        this.playerVel.y = Math.max(this.playerVel.y, -2.6);
      } else {
        this.isGliding = false;
      }
    }
    if (this.playerModel.gliderMesh) {
      this.playerModel.gliderMesh.visible = this.isGliding;
    }

    const halfW = 0.32;
    const height = 1.75;

    // Automatic depenetration guard: never remain stuck inside floor or block
    let guard = 0;
    while (
      this.collidesWorld(this.playerPos.x, this.playerPos.y, this.playerPos.z, halfW, height) &&
      guard < 5
    ) {
      this.playerPos.y = Math.floor(this.playerPos.y + 0.001) + 1.0;
      this.playerVel.y = Math.max(0, this.playerVel.y);
      this.onGround = true;
      guard++;
    }

    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesWorld(nextX, this.playerPos.y, this.playerPos.z, halfW, height)) {
      this.playerPos.x = nextX;
    } else if (
      this.onGround &&
      !this.collidesWorld(nextX, Math.floor(this.playerPos.y + 0.001) + 1.0, this.playerPos.z, halfW, height)
    ) {
      const targetY = Math.floor(this.playerPos.y + 0.001) + 1.0;
      this.visualStepOffset += this.playerPos.y - targetY;
      this.playerPos.x = nextX;
      this.playerPos.y = targetY;
    } else {
      this.playerVel.x = 0;
    }

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesWorld(this.playerPos.x, this.playerPos.y, nextZ, halfW, height)) {
      this.playerPos.z = nextZ;
    } else if (
      this.onGround &&
      !this.collidesWorld(this.playerPos.x, Math.floor(this.playerPos.y + 0.001) + 1.0, nextZ, halfW, height)
    ) {
      const targetY = Math.floor(this.playerPos.y + 0.001) + 1.0;
      this.visualStepOffset += this.playerPos.y - targetY;
      this.playerPos.z = nextZ;
      this.playerPos.y = targetY;
    } else {
      this.playerVel.z = 0;
    }

    this.visualStepOffset = THREE.MathUtils.damp(this.visualStepOffset, 0, 16, dt);
    if (Math.abs(this.visualStepOffset) < 0.002) this.visualStepOffset = 0;

    const nextY = this.playerPos.y + this.playerVel.y * dt;
    if (!this.collidesWorld(this.playerPos.x, nextY, this.playerPos.z, halfW, height)) {
      this.playerPos.y = nextY;
      this.onGround = false;
    } else {
      if (this.playerVel.y <= 0) {
        const landedTop = Math.floor(nextY + 0.001) + 1.0;
        if (!this.collidesWorld(this.playerPos.x, landedTop, this.playerPos.z, halfW, height)) {
          this.playerPos.y = landedTop;
        }
        this.onGround = true;
      }
      this.playerVel.y = 0;
    }

    // Biome discovery toast when stepping into a new Zone / Underground
    const currentBiome = this.world.getBiomeAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
    if (currentBiome !== this.lastBiomeName) {
      this.lastBiomeName = currentBiome;
      this.showToast(`נכנסת אל: ${currentBiome}`);
    }

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (horizSpeed > 0.6 && this.onGround) {
      this.walkCycle += dt * horizSpeed * 1.9;
      this.stepAccum += dt * horizSpeed;
      if (this.stepAccum > 2.2) {
        this.stepAccum = 0;
        const under = this.world.getBlock(this.playerPos.x, this.playerPos.y - 0.2, this.playerPos.z);
        const surf =
          under === BlockType.STONE ||
          under === BlockType.DEEPSLATE ||
          under === BlockType.RUNE_BRICK ||
          under === BlockType.MOSSY_STONE
            ? 'stone'
            : this.inWater
            ? 'water'
            : 'grass';
        this.sound.playFootstep(surf);
      }
    } else {
      this.walkCycle = 0;
    }
  }

  private collidesWorld(px: number, py: number, pz: number, halfW: number, height: number): boolean {
    const minX = Math.floor(px - halfW + 0.001);
    const maxX = Math.floor(px + halfW - 0.001);
    const minY = Math.floor(py + 0.001);
    const maxY = Math.floor(py + height - 0.001);
    const minZ = Math.floor(pz - halfW + 0.001);
    const maxZ = Math.floor(pz + halfW - 0.001);

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          if (isBlockSolid(this.world.getBlock(x, y, z))) return true;
        }
      }
    }
    return false;
  }

  private updateTargetingAndMining(dt: number) {
    _rayOrigin.copy(this.camera.position);
    this.camera.getWorldDirection(_rayDir);
    const maxReach = this.cameraMode === 'third' ? 7.8 : 5.5;
    const hit = this.world.raycast(_rayOrigin, _rayDir, maxReach);
    const item = this.getSelectedItem();
    const isHoldingBlock = item !== null && ITEMS[item].category === 'block';

    if (hit) {
      this.targetBlockPos = _vA.set(hit.x, hit.y, hit.z).clone();
      this.targetBlockNormal = _vB.set(hit.nx, hit.ny, hit.nz).clone();
      this.targetBlockType = hit.block;
      this.blockHighlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      this.blockHighlight.visible = true;

      if (isHoldingBlock) {
        this.placeGhost.position.set(hit.x + hit.nx + 0.5, hit.y + hit.ny + 0.5, hit.z + hit.nz + 0.5);
        this.placeGhost.visible = true;
      } else {
        this.placeGhost.visible = false;
      }
    } else {
      this.targetBlockPos = null;
      this.targetBlockNormal = null;
      this.targetBlockType = null;
      this.blockHighlight.visible = false;
      this.placeGhost.visible = false;
    }

    this.targetMob = null;
    let bestScore = 999;
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      _vC.set(mob.pos.x, mob.pos.y + 1.0, mob.pos.z).sub(_rayOrigin);
      const proj = _vC.dot(_rayDir);
      if (proj < 0 || proj > 7.5) continue;
      const perpSq = _vC.lengthSq() - proj * proj;
      if (perpSq < 0.85 && proj < bestScore) {
        bestScore = proj;
        this.targetMob = mob;
      }
    }

    const canMine =
      this.isMiningHeld &&
      this.targetBlockPos &&
      this.targetBlockType !== null &&
      !this.isWeaponItem(item);

    if (canMine && this.targetBlockPos && this.targetBlockType !== null) {
      const key = `${this.targetBlockPos.x},${this.targetBlockPos.y},${this.targetBlockPos.z}`;
      if (key !== this.miningBlockKey) {
        this.miningBlockKey = key;
        this.miningElapsed = 0;
      }
      const speedMult = item === 'pickaxe_iron' ? 2.0 + (this.pickaxeTier - 1) * 0.75 : 1.0;
      const hardness = BLOCK_HARDNESS[this.targetBlockType] ?? 0.6;
      this.miningElapsed += dt * speedMult;

      if (Math.floor(this.miningElapsed * 5) !== Math.floor((this.miningElapsed - dt * speedMult) * 5)) {
        this.swingTimer = 0.22;
        this.sound.playMineTick();
        this.spawnParticles(
          _vA.set(this.targetBlockPos.x + 0.5, this.targetBlockPos.y + 0.5, this.targetBlockPos.z + 0.5),
          0x94a3b8,
          3,
          2.2
        );
      }

      if (this.miningElapsed >= hardness) {
        const bx = this.targetBlockPos.x;
        const by = this.targetBlockPos.y;
        const bz = this.targetBlockPos.z;
        const brokenType = this.targetBlockType;
        if (by > 0) {
          this.world.setBlockAndRebuild(bx, by, bz, BlockType.AIR);
          const drop = blockToDropItem(brokenType);
          if (drop) {
            this.addItemToInventory(drop, 1);
            this.score +=
              brokenType === BlockType.COBALT_ORE
                ? 45
                : brokenType === BlockType.THORIUM_ORE || brokenType === BlockType.MANA_CRYSTAL
                ? 35
                : brokenType === BlockType.GOLD_ORE
                ? 25
                : brokenType === BlockType.IRON_ORE
                ? 20
                : brokenType === BlockType.GLOW_SHROOM
                ? 15
                : 5;
          }
          this.sound.playBlockBreak();
          this.spawnParticles(_vA.set(bx + 0.5, by + 0.5, bz + 0.5), 0x86efac, 10, 3.6);
        }
        this.miningElapsed = 0;
        this.miningBlockKey = '';
      }
    } else {
      this.miningElapsed = 0;
      this.miningBlockKey = '';
    }
  }

  private updatePlayerModelAnimation(dt: number, elapsedSec: number) {
    this.playerModel.group.position.set(
      this.playerPos.x,
      this.playerPos.y + this.visualStepOffset,
      this.playerPos.z
    );

    if (this.spinTimer > 0) {
      this.playerModel.group.rotation.y =
        this.playerYaw + Math.PI + (1 - this.spinTimer / 0.36) * Math.PI * 2;
    } else {
      this.playerModel.group.rotation.y = this.playerYaw + Math.PI;
    }

    const legSwing = Math.sin(this.walkCycle) * 0.65;
    this.playerModel.leftLeg.rotation.x = legSwing;
    this.playerModel.rightLeg.rotation.x = -legSwing;
    this.playerModel.leftArm.rotation.x = -legSwing * 0.7;

    if (this.swingTimer > 0) {
      const p = 1 - this.swingTimer / 0.28;
      const swingDir = this.comboStep === 1 ? 0.45 : -0.35;
      this.playerModel.rightArm.rotation.x = -1.65 + Math.sin(p * Math.PI) * 2.15;
      this.playerModel.rightArm.rotation.z = swingDir;
      this.fpViewmodel.group.position.set(
        0.36 - Math.sin(p * Math.PI) * (this.comboStep === 1 ? -0.14 : 0.16),
        -0.34 - Math.sin(p * Math.PI) * 0.08,
        -0.52 - Math.sin(p * Math.PI) * 0.14
      );
      this.fpViewmodel.group.rotation.x = -Math.sin(p * Math.PI) * 0.95;
      this.fpViewmodel.group.rotation.z = this.comboStep === 1 ? -0.3 : 0.2;
    } else {
      this.playerModel.rightArm.rotation.x = THREE.MathUtils.damp(
        this.playerModel.rightArm.rotation.x,
        legSwing * 0.6,
        14,
        dt
      );
      this.playerModel.rightArm.rotation.z = 0;
      this.fpViewmodel.group.position.set(0.36, -0.34, -0.52);
      this.fpViewmodel.group.rotation.x = 0;
      this.fpViewmodel.group.rotation.z = 0;
    }

    if (this.playerModel.cloak) {
      const speed = Math.hypot(this.playerVel.x, this.playerVel.z);
      this.playerModel.cloak.rotation.x =
        0.12 + Math.min(0.65, speed * 0.07) + Math.sin(elapsedSec * 4) * 0.04;
    }
  }

  private updateCameraTransform(dt: number) {
    const smoothY = this.playerPos.y + this.visualStepOffset;
    const eyeY = smoothY + 1.58;
    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);
    const fwdX = -Math.sin(this.playerYaw) * cosP;
    const fwdY = sinP;
    const fwdZ = -Math.cos(this.playerYaw) * cosP;

    if (this.cameraMode === 'first') {
      this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
      _lookTarget.set(this.playerPos.x + fwdX * 12, eyeY + fwdY * 12, this.playerPos.z + fwdZ * 12);
      this.camera.lookAt(_lookTarget);
      return;
    }

    const rightX = Math.cos(this.playerYaw);
    const rightZ = -Math.sin(this.playerYaw);
    const idealDist = 4.6;

    _vA.set(this.playerPos.x + rightX * 0.45, eyeY + 0.3, this.playerPos.z + rightZ * 0.45);
    _vB.set(-fwdX, -fwdY, -fwdZ).normalize();

    // Clamp goal Y above floor BEFORE raycast so looking upward never triggers a floor collision snap
    _camGoal.copy(_vA).addScaledVector(_vB, idealDist);
    const minCamY = smoothY + 0.42;
    if (_camGoal.y < minCamY) _camGoal.y = minCamY;

    _vC.copy(_camGoal).sub(_vA);
    const goalLen = Math.max(0.5, _vC.length());
    _vC.divideScalar(goalLen);

    const camHit = this.world.raycast(_vA, _vC, goalLen);
    const hitIgnoresLeaves =
      camHit &&
      (camHit.block === BlockType.OAK_LEAVES ||
        camHit.block === BlockType.AUTUMN_LEAVES ||
        camHit.block === BlockType.PINE_LEAVES ||
        camHit.block === BlockType.ENCHANTED_LEAVES ||
        (this.playerPitch > 0.08 && camHit.ny > 0.5 && camHit.y <= smoothY));
    const desiredDist = camHit && !hitIgnoresLeaves ? Math.max(1.15, camHit.distance - 0.32) : goalLen;

    if (dt >= 1) {
      this.camDist = desiredDist;
    } else {
      const distLambda = desiredDist < this.camDist ? 18 : 7;
      this.camDist = THREE.MathUtils.damp(this.camDist, desiredDist, distLambda, dt);
    }

    this.camera.position.copy(_vA).addScaledVector(_vC, this.camDist);
    if (this.camera.position.y < minCamY) this.camera.position.y = minCamY;

    _lookTarget.set(
      this.camera.position.x + fwdX * 12,
      this.camera.position.y + fwdY * 12,
      this.camera.position.z + fwdZ * 12
    );
    this.camera.lookAt(_lookTarget);
  }

  private updateMobs(dt: number, elapsedSec: number) {
    for (const mob of this.mobs) {
      if (mob.dead) {
        mob.respawnTimer -= dt;
        if (mob.respawnTimer <= 0) {
          mob.dead = false;
          mob.hp = mob.maxHp;
          mob.pos.copy(mob.homePos);
          mob.pos.y = this.world.groundHeightAtNear(mob.pos.x, mob.pos.z, mob.homePos.y);
          mob.vel.set(0, 0, 0);
          mob.model.group.visible = true;
        }
        continue;
      }

      mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);
      if (mob.hitFlash > 0) {
        mob.hitFlash -= dt;
        const scl = 1 + mob.hitFlash * 0.35;
        mob.model.group.scale.set(scl, scl, scl);
      } else {
        mob.model.group.scale.set(1, 1, 1);
      }

      const dx = this.playerPos.x - mob.pos.x;
      const dz = this.playerPos.z - mob.pos.z;
      const distPlayer = Math.hypot(dx, dz);
      const dyPlayer = Math.abs(this.playerPos.y - mob.pos.y);

      let moveSpeed = 0;
      if (mob.hostile && !this.isDead && distPlayer < mob.aggroRange && dyPlayer < 5.5) {
        mob.yaw = Math.atan2(dx, dz);
        if (distPlayer > mob.attackRange * 0.85) {
          moveSpeed = mob.speed;
        } else if (mob.attackCooldown <= 0) {
          mob.attackCooldown = mob.kind === 'golem' ? 1.7 : 1.3;
          mob.windupTimer = 0.28;
          if (this.invulnTimer <= 0) {
            this.hp = Math.max(0, this.hp - mob.attackDamage);
            this.invulnTimer = 0.4;
            this.sound.playHitImpact(false);
            this.emitFloatingText(
              _vA.set(this.playerPos.x, this.playerPos.y + 1.9, this.playerPos.z),
              `-${mob.attackDamage}`,
              '#ef4444'
            );
            if (this.hp <= 0) {
              this.isDead = true;
              if (document.pointerLockElement) document.exitPointerLock();
              this.syncHud(true);
            }
          }
        }
      } else {
        mob.wanderTimer -= dt;
        if (mob.wanderTimer <= 0) {
          mob.wanderTimer = 2.5 + Math.random() * 3.5;
          const distHome = Math.hypot(mob.pos.x - mob.homePos.x, mob.pos.z - mob.homePos.z);
          if (distHome > 6) {
            mob.wanderAngle = Math.atan2(mob.homePos.x - mob.pos.x, mob.homePos.z - mob.pos.z);
          } else {
            mob.wanderAngle = Math.random() * Math.PI * 2;
          }
        }
        mob.yaw = mob.wanderAngle;
        moveSpeed = mob.speed * 0.42;
      }

      const targetVx = Math.sin(mob.yaw) * moveSpeed;
      const targetVz = Math.cos(mob.yaw) * moveSpeed;
      mob.vel.x = THREE.MathUtils.damp(mob.vel.x, targetVx, 8, dt);
      mob.vel.z = THREE.MathUtils.damp(mob.vel.z, targetVz, 8, dt);

      const nx = mob.pos.x + mob.vel.x * dt;
      const nz = mob.pos.z + mob.vel.z * dt;
      const groundY = this.world.groundHeightAtNear(nx, nz, mob.pos.y);

      const blockAtFoot = this.world.getBlock(nx, groundY - 0.5, nz);
      if (blockAtFoot !== BlockType.WATER && Math.abs(groundY - mob.pos.y) <= 1.5) {
        mob.pos.x = nx;
        mob.pos.z = nz;
      } else {
        mob.wanderAngle += Math.PI * 0.7;
      }

      if (mob.vel.y !== 0 || mob.pos.y > groundY) {
        mob.vel.y -= 20 * dt;
        mob.pos.y += mob.vel.y * dt;
        if (mob.pos.y <= groundY) {
          mob.pos.y = groundY;
          mob.vel.y = 0;
        }
      } else {
        mob.pos.y = THREE.MathUtils.damp(mob.pos.y, groundY, 14, dt);
      }

      mob.model.group.position.copy(mob.pos);
      mob.model.group.rotation.y = mob.yaw;

      const spd = Math.hypot(mob.vel.x, mob.vel.z);
      if (spd > 0.3) {
        mob.walkPhase += dt * spd * 2.2;
        const sw = Math.sin(mob.walkPhase) * 0.55;
        mob.model.leftLeg.rotation.x = sw;
        mob.model.rightLeg.rotation.x = -sw;
        mob.model.leftArm.rotation.x = -sw * 0.6;
        if (mob.windupTimer <= 0) mob.model.rightArm.rotation.x = sw * 0.6;
      }

      if (mob.windupTimer > 0) {
        mob.windupTimer -= dt;
        mob.model.rightArm.rotation.x = -1.7;
        if (mob.kind === 'golem' || mob.kind === 'trork_chieftain') {
          mob.model.leftArm.rotation.x = -1.5;
        }
      }

      if (mob.model.jaw) {
        mob.model.jaw.rotation.x =
          mob.windupTimer > 0 ? 0.5 : Math.max(0, Math.sin(elapsedSec * 4 + mob.id) * 0.1);
      }
      if (mob.model.tail) {
        mob.model.tail.rotation.y = Math.sin(elapsedSec * 6.5 + mob.id) * 0.32;
      }
      if (mob.kind === 'kweebec' && spd < 0.2) {
        mob.model.head.rotation.z = Math.sin(elapsedSec * 2.1 + mob.id) * 0.06;
      }

      if (mob.model.coreMesh) {
        mob.model.coreMesh.rotation.y = elapsedSec * 2.2;
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.kind === 'arrow') {
        p.vel.y -= 9.5 * dt;
      }
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      if (p.kind === 'arrow') {
        p.mesh.lookAt(_vA.copy(p.pos).add(p.vel));
      } else {
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 9;
      }

      let hit = false;
      for (const mob of this.mobs) {
        if (mob.dead) continue;
        const hitRadius = mob.kind === 'trork_chieftain' ? 1.25 : 0.9;
        const dy = p.pos.y - (mob.pos.y + 1.0);
        if (Math.hypot(p.pos.x - mob.pos.x, p.pos.z - mob.pos.z) < hitRadius && Math.abs(dy) < 1.35) {
          hit = true;
          if (p.kind === 'fireball') {
            this.explodeFireball(p.pos, p.damage);
          } else {
            mob.hp -= p.damage;
            mob.hitFlash = 0.2;
            mob.vel.x = p.vel.x * 0.18;
            mob.vel.z = p.vel.z * 0.18;
            this.sound.playHitImpact(false);
            this.spawnParticles(p.pos, 0x86efac, 8, 3.4);
            this.emitFloatingText(
              _vA.set(mob.pos.x, mob.pos.y + 2.0, mob.pos.z),
              `-${p.damage}`,
              '#86efac'
            );
            if (mob.hp <= 0) this.onMobDefeated(mob);
          }
          break;
        }
      }

      if (!hit && isBlockSolid(this.world.getBlock(p.pos.x, p.pos.y, p.pos.z))) {
        hit = true;
        if (p.kind === 'fireball') {
          this.explodeFireball(p.pos, p.damage);
        } else {
          this.spawnParticles(p.pos, 0xe2e8f0, 5, 2.2);
        }
      }

      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private explodeFireball(pos: THREE.Vector3, damage: number) {
    this.spawnParticles(pos, 0xf97316, 18, 5.2);
    this.sound.playHitImpact(true);
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      if (mob.pos.distanceTo(pos) <= 3.0) {
        mob.hp -= damage;
        mob.hitFlash = 0.24;
        mob.vel.y = 3.8;
        this.emitFloatingText(
          _vA.set(mob.pos.x, mob.pos.y + 2.0, mob.pos.z),
          `-${damage}!`,
          '#fb923c'
        );
        if (mob.hp <= 0) this.onMobDefeated(mob);
      }
    }
  }

  private updateLootDrops(dt: number, elapsedSec: number) {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.age += dt;
      const gY = this.world.groundHeightAtNear(drop.pos.x, drop.pos.z, drop.pos.y) + 0.35;
      drop.velY -= 14 * dt;
      drop.pos.y += drop.velY * dt;
      if (drop.pos.y < gY) {
        drop.pos.y = gY;
        drop.velY = 0;
      }

      drop.mesh.position.set(
        drop.pos.x,
        drop.pos.y + Math.sin(elapsedSec * 4 + i) * 0.1,
        drop.pos.z
      );
      drop.mesh.rotation.y = elapsedSec * 2.4;

      const dist = drop.pos.distanceTo(this.playerPos);
      if (dist < 2.8) {
        drop.pos.lerp(
          _vA.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z),
          Math.min(1, dt * 8)
        );
      }
      if (dist < 1.15) {
        this.addItemToInventory(drop.itemId, drop.count);
        this.sound.playChime([659.25, 880]);
        this.showToast(`נאסף: ${ITEMS[drop.itemId].name} ×${drop.count}`);
        this.scene.remove(drop.mesh);
        (drop.mesh.material as THREE.Material).dispose();
        this.lootDrops.splice(i, 1);
        this.syncHud(true);
      }
    }
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const slot = this.particlePool[i];
      if (!slot.active) continue;
      anyActive = true;
      slot.life -= dt;
      if (slot.life <= 0) {
        slot.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleInstanced.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      slot.vel.y -= 12 * dt;
      slot.pos.addScaledVector(slot.vel, dt);
      const s = Math.max(0.05, slot.life / slot.maxLife);
      _dummy.position.copy(slot.pos);
      _dummy.rotation.set(slot.life * 6, slot.life * 4, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.particleInstanced.setMatrixAt(i, _dummy.matrix);
      this.particleInstanced.setColorAt(i, slot.color);
    }
    if (anyActive) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) this.particleInstanced.instanceColor.needsUpdate = true;
    }
  }

  private getTimeOfDayLabel(): string {
    if (this.dayTime < 0.2) return 'לילה זרוע כוכבים';
    if (this.dayTime < 0.35) return 'שחר באורביס';
    if (this.dayTime < 0.68) return 'צהריים בהירים';
    if (this.dayTime < 0.82) return 'שקיעה זהובה';
    return 'לילה זרוע כוכבים';
  }

  private syncHud(force: boolean) {
    if (this.disposed && !force) return;
    const hardness = this.targetBlockType ? BLOCK_HARDNESS[this.targetBlockType] : 1;
    const item = this.getSelectedItem();
    const speedMult = item === 'pickaxe_iron' ? 2.0 + (this.pickaxeTier - 1) * 0.75 : 1.0;
    const miningProgress =
      this.isMiningHeld && hardness > 0 && !this.isWeaponItem(item)
        ? THREE.MathUtils.clamp(this.miningElapsed / (hardness / speedMult), 0, 1)
        : 0;

    const nearChestPrompt =
      !this.chestOpened && this.playerPos.distanceTo(this.world.chestPos) < 3.5
        ? 'לחץ F או קליק ימני לפתיחת תיבת הרונות'
        : null;

    const nearTemplePortal = this.playerPos.distanceTo(this.world.portalTemplePos) < 3.4;
    const nearDesertPortal = this.playerPos.distanceTo(this.world.portalDesertPos) < 3.4;
    const nearPortalPrompt = nearTemplePortal
      ? 'לחץ F או קליק ימני למעבר בשער אל דיונות החול השואג (אזור 2)'
      : nearDesertPortal
      ? 'לחץ F או קליק ימני לחזרה אל מקדש האזמרגד'
      : null;

    const nearElderPrompt =
      this.playerPos.distanceTo(this.world.kweebecElderPos) < 3.5
        ? 'לחץ F או קליק ימני לשיחה עם זקן הקוויבקים'
        : null;

    const nearCampfirePrompt =
      this.playerPos.distanceTo(this.world.campfirePos) < 3.6
        ? this.campfireBrewCooldown <= 0
          ? 'חום מדורה (+חיים) · לחץ F לבישול שיקוי מרפא'
          : 'חום מדורה מרפא פצעים (+חיים וסיבולת)'
        : null;

    const questInfo =
      this.questStage === 0
        ? { title: 'פגוש את זקן הקוויבקים', progressLabel: 'ליד פנס היער (29, 22)', completed: false }
        : this.questStage === 1
        ? {
            title: 'מגן יער האזמרגד',
            progressLabel: `אויבים ${Math.min(2, this.trorksDefeated)}/2 או גבישים ${Math.min(3, this.crystalsCollected)}/3`,
            completed: this.trorksDefeated >= 2 || this.crystalsCollected >= 3,
          }
        : this.questStage === 2
        ? {
            title: 'הבס את מוקראק בדיונות',
            progressLabel: this.bossDefeated ? 'חזור לזקן הקוויבקים!' : 'חצה את שער המקדש (אזור 2)',
            completed: this.bossDefeated,
          }
        : { title: 'אלוף אורביס', progressLabel: 'כל משימות הממלכה הושלמו!', completed: true };

    const minimapMobs = this.mobs
      .filter((m) => !m.dead)
      .map((m) => ({
        x: Math.round(m.pos.x),
        z: Math.round(m.pos.z),
        hostile: m.hostile,
        isBoss: m.kind === 'trork_chieftain',
      }));

    const bossEntity = this.mobs.find(
      (m) => m.kind === 'trork_chieftain' && !m.dead && m.pos.distanceTo(this.playerPos) < 22
    );
    const bossInfo = bossEntity
      ? {
          name: bossEntity.name,
          title: 'שליט דיונות החול השואג · בוס אזור 2',
          hp: Math.max(0, Math.round(bossEntity.hp)),
          maxHp: bossEntity.maxHp,
        }
      : null;

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      mana: Math.round(this.mana),
      maxMana: this.maxMana,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      swordTier: this.swordTier,
      pickaxeTier: this.pickaxeTier,
      benchTier: this.benchTier,
      score: this.score,
      trorksDefeated: this.trorksDefeated,
      crystalsCollected: this.crystalsCollected,
      biomeName: this.world.getBiomeAt(this.playerPos.x, this.playerPos.z, this.playerPos.y),
      timeOfDayLabel: this.getTimeOfDayLabel(),
      dayProgress: this.dayTime,
      cameraMode: this.cameraMode,
      selectedSlot: this.selectedSlot,
      hotbar: this.hotbar.map((s) => (s ? { ...s } : null)),
      inventory: { ...this.inventory },
      isPointerLocked: this.isPointerLocked,
      isDead: this.isDead,
      miningProgress,
      targetBlockName: this.targetBlockType ? BLOCK_NAMES[this.targetBlockType] : null,
      targetMobInfo: this.targetMob
        ? {
            name: this.targetMob.name,
            hp: Math.max(0, Math.round(this.targetMob.hp)),
            maxHp: this.targetMob.maxHp,
            hostile: this.targetMob.hostile,
          }
        : null,
      bossInfo,
      nearChestPrompt,
      nearPortalPrompt,
      nearElderPrompt,
      nearCampfirePrompt,
      isGliding: this.isGliding,
      questInfo,
      minimapMobs,
      toastMessage: this.toastMessage,
      playerCoords: {
        x: Math.round(this.playerPos.x),
        y: Math.round(this.playerPos.y),
        z: Math.round(this.playerPos.z),
      },
      playerYaw: this.playerYaw,
      skinId: this.skinId,
      characterConfig: { ...this.characterConfig },
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.sound.dispose();
    this.world.dispose();
    this.atlasTexture.dispose();
    this.bumpTexture.dispose();
    this.foliageTexture.dispose();
    this.shadowTexture.dispose();
    this.mobTextures.trorkFace.dispose();
    this.mobTextures.trorkChest.dispose();
    this.mobTextures.chieftainFace.dispose();
    this.mobTextures.kweebecFace.dispose();
    this.mobTextures.kweebecElderFace.dispose();
    this.mobTextures.skeletonFace.dispose();
    this.mobTextures.golemChest.dispose();
    this.mobTextures.caveGoblinFace.dispose();
    this.mobTextures.caveCrawlerFace.dispose();
    this.mobTextures.forestSpiritFace.dispose();
    Object.values(this.weaponTextures).forEach((tex) => tex.dispose());
    this.playerDynTextures.face.dispose();
    this.playerDynTextures.torso.dispose();
    this.particleInstanced.geometry.dispose();
    (this.particleInstanced.material as THREE.Material).dispose();
    for (const fm of this.foliageMeshes) {
      fm.geometry.dispose();
    }
    this.foliageMeshes = [];
    this.foliageMat?.dispose();
    this.lootGeo.dispose();
    this.arrowGeo.dispose();
    this.arrowMat.dispose();
    this.fireballGeo.dispose();
    this.fireballMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
