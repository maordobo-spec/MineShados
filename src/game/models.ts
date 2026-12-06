import * as THREE from 'three';
import { CharacterConfig, ItemId, ITEMS } from './types';
import {
  createWeaponTextures,
  MobTextureSet,
  repaintCharacterTextures,
  WeaponTextureSet,
} from './textures';

let fallbackWeaponTextures: WeaponTextureSet | null = null;
function resolveWeaponTextures(wt?: WeaponTextureSet): WeaponTextureSet {
  if (wt) return wt;
  if (!fallbackWeaponTextures) {
    fallbackWeaponTextures = createWeaponTextures(4);
  }
  return fallbackWeaponTextures;
}

export interface PlayerSkinMaterials {
  skinMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshBasicMaterial;
  torsoMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  cloakMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  faceTex: THREE.CanvasTexture;
  torsoTex: THREE.CanvasTexture;
  faceCanvas: HTMLCanvasElement;
  torsoCanvas: HTMLCanvasElement;
  cloakMesh: THREE.Mesh;
  scarfMesh: THREE.Mesh;
  furMantleGroup: THREE.Group;
  pauldrons: THREE.Mesh[];
  headgearGroups: {
    hair: THREE.Group;
    spiky: THREE.Group;
    steve: THREE.Group;
    alex: THREE.Group;
    helm: THREE.Group;
    hood: THREE.Group;
    creeper: THREE.Group;
    mask: THREE.Group;
    sprout: THREE.Group;
  };
}

export interface ArticulatedCharacter {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak?: THREE.Mesh;
  jaw?: THREE.Group;
  tail?: THREE.Group;
  weaponMount: THREE.Group;
  swordMesh?: THREE.Group;
  daggersMesh?: THREE.Group;
  battleaxeMesh?: THREE.Group;
  maceMesh?: THREE.Group;
  bowMesh?: THREE.Group;
  staffMesh?: THREE.Group;
  pickaxeMesh?: THREE.Group;
  lanternMesh?: THREE.Group;
  blockMesh?: THREE.Mesh;
  coreMesh?: THREE.Mesh;
  gliderMesh?: THREE.Group;
  skinMats?: PlayerSkinMaterials;
}

function addShadowDisc(group: THREE.Group, texture: THREE.CanvasTexture, radius = 0.55) {
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  group.add(disc);
}

export function createRuneSword(tier = 1, wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const sword = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    map: tex.sunMithrilMap,
    bumpMap: tex.sunMithrilBump,
    bumpScale: 0.02,
    color: tier > 1 ? 0xfbbf24 : 0xe5a93b,
    metalness: 0.88,
    roughness: 0.22,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    map: tex.runeSteelMap,
    bumpMap: tex.runeSteelBump,
    bumpScale: 0.032,
    color: tier > 1 ? 0xffffff : 0xdbeafe,
    metalness: 0.84,
    roughness: 0.24,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    map: tex.runeSteelMap,
    color: 0xf8fafc,
    metalness: 0.9,
    roughness: 0.16,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: tier > 1 ? 0x22d3ee : 0x38bdf8,
    emissive: tier > 1 ? 0x06b6d4 : 0x0284c7,
    emissiveIntensity: tier > 1 ? 1.75 : 1.05,
    roughness: 0.2,
    metalness: 0.3,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.035,
    roughness: 0.85,
    metalness: 0.05,
  });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.25, 0.085), gripMat);
  grip.position.y = 0.08;
  sword.add(grip);

  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.14), goldMat);
  pommel.position.y = -0.05;
  const pommelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), runeMat);
  pommelGem.position.set(0, -0.05, 0.075);
  sword.add(pommel, pommelGem);

  // Swept Hytale crossguard wings
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.12), goldMat);
  guard.position.y = 0.22;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.1), goldMat);
  wingL.position.set(-0.2, 0.26, 0);
  wingL.rotation.z = -0.42;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.1), goldMat);
  wingR.position.set(0.2, 0.26, 0);
  wingR.rotation.z = 0.42;
  sword.add(guard, wingL, wingR);

  // Beveled Damascus blade + tip + fuller gem inlay
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.68, 0.055), steelMat);
  blade.position.y = 0.59;
  blade.castShadow = true;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), edgeMat);
  tip.position.y = 1.03;
  tip.rotation.y = Math.PI / 4;
  sword.add(blade, tip);

  const rune = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.54, 0.072), runeMat);
  rune.name = 'runeCore';
  rune.position.y = 0.57;
  sword.add(rune);

  return sword;
}

export function createShadowDaggers(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const pair = new THREE.Group();
  const obsidianMat = new THREE.MeshStandardMaterial({
    map: tex.shadowObsidianMap,
    bumpMap: tex.shadowObsidianBump,
    bumpScale: 0.036,
    metalness: 0.72,
    roughness: 0.24,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    map: tex.runeSteelMap,
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.22,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.03,
    color: 0x7e22ce,
    roughness: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });

  const buildDagger = (xOff: number, zOff: number, tiltZ: number) => {
    const d = new THREE.Group();
    d.position.set(xOff, 0, zOff);
    d.rotation.z = tiltZ;

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.19, 0.065), gripMat);
    grip.position.y = 0.06;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.05, 0.085), silverMat);
    guard.position.y = 0.16;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.43, 0.042), obsidianMat);
    blade.position.y = 0.39;
    blade.castShadow = true;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.38, 0.054), glowMat);
    edge.position.set(0.042, 0.38, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.17, 4), obsidianMat);
    tip.position.y = 0.68;
    tip.rotation.y = Math.PI / 4;

    d.add(grip, guard, blade, edge, tip);
    return d;
  };

  pair.add(buildDagger(-0.07, 0.04, 0.16), buildDagger(0.09, -0.04, -0.22));
  return pair;
}

export function createThoriumBattleaxe(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const axe = new THREE.Group();
  const haftMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.035,
    roughness: 0.84,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: tex.ironPickMap,
    metalness: 0.82,
    roughness: 0.26,
  });
  const thoriumMat = new THREE.MeshStandardMaterial({
    map: tex.thoriumBladeMap,
    bumpMap: tex.thoriumBladeBump,
    bumpScale: 0.038,
    metalness: 0.68,
    roughness: 0.24,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x10b981,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const haft = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.98, 0.095), haftMat);
  haft.position.y = 0.42;
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.15), ironMat);
  pommel.position.y = -0.05;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.23, 0.18), ironMat);
  collar.position.y = 0.78;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), ironMat);
  spike.position.y = 1.0;
  spike.rotation.y = Math.PI / 4;

  // Twin Hytale crescent thorium axe wings
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.42, 0.062), thoriumMat);
  wingL.position.set(-0.18, 0.78, 0);
  wingL.rotation.z = 0.14;
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.42, 0.062), thoriumMat);
  wingR.position.set(0.18, 0.78, 0);
  wingR.rotation.z = -0.14;
  wingR.castShadow = true;

  const runeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.076), runeMat);
  runeL.position.set(-0.17, 0.78, 0);
  const runeR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.076), runeMat);
  runeR.position.set(0.17, 0.78, 0);

  axe.add(haft, pommel, collar, spike, wingL, wingR, runeL, runeR);
  return axe;
}

export function createSunMace(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const mace = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.035,
    roughness: 0.82,
  });
  const mithrilMat = new THREE.MeshStandardMaterial({
    map: tex.runeSteelMap,
    bumpMap: tex.runeSteelBump,
    bumpScale: 0.025,
    color: 0xf1f5f9,
    metalness: 0.88,
    roughness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: tex.sunMithrilMap,
    bumpMap: tex.sunMithrilBump,
    bumpScale: 0.034,
    metalness: 0.9,
    roughness: 0.2,
  });
  const sunCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.75,
    roughness: 0.18,
  });

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.09), shaftMat);
  shaft.position.y = 0.34;
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.15), goldMat);
  pommel.position.y = -0.05;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.19), mithrilMat);
  collar.position.y = 0.68;

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sunCoreMat);
  core.position.y = 0.85;

  // 4 flanged mithril & gold sun blades
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.31, 0.165),
      i % 2 === 0 ? goldMat : mithrilMat
    );
    flange.position.set(Math.sin(a) * 0.145, 0.85, Math.cos(a) * 0.145);
    flange.rotation.y = a;
    flange.castShadow = true;
    mace.add(flange);
  }
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.19, 4), goldMat);
  crown.position.y = 1.07;
  crown.rotation.y = Math.PI / 4;

  mace.add(shaft, pommel, collar, core, crown);
  return mace;
}

export function createIronPickaxe(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const pick = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.032,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    map: tex.ironPickMap,
    bumpMap: tex.runeSteelBump,
    bumpScale: 0.025,
    metalness: 0.84,
    roughness: 0.25,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    map: tex.sunMithrilMap,
    metalness: 0.82,
    roughness: 0.25,
  });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.74, 0.085), woodMat);
  handle.position.y = 0.32;
  pick.add(handle);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.15), collarMat);
  collar.position.y = 0.64;
  pick.add(collar);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.115, 0.115), ironMat);
  head.position.y = 0.64;
  pick.add(head);

  const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.08), ironMat);
  tipL.position.set(-0.27, 0.59, 0);
  tipL.rotation.z = 0.42;
  pick.add(tipL);

  const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.08), ironMat);
  tipR.position.set(0.27, 0.59, 0);
  tipR.rotation.z = -0.42;
  pick.add(tipR);

  return pick;
}

export function createLanternTool(): THREE.Group {
  const lantern = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), frameMat);
  base.position.y = 0.12;
  lantern.add(base);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), glowMat);
  core.position.y = 0.25;
  lantern.add(core);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.24), frameMat);
  cap.position.y = 0.38;
  lantern.add(cap);

  return lantern;
}

export function createHunterBow(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const bow = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodGripMap,
    bumpMap: tex.woodGripBump,
    bumpScale: 0.032,
    roughness: 0.8,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    map: tex.sunMithrilMap,
    color: 0xfde68a,
    metalness: 0.55,
    roughness: 0.35,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    map: tex.thoriumBladeMap,
    color: 0x34d399,
    emissive: 0x15803d,
    emissiveIntensity: 0.72,
    roughness: 0.28,
  });
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.095), emeraldMat);
  grip.position.y = 0.25;
  const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.075), woodMat);
  upperLimb.position.set(0, 0.5, -0.07);
  upperLimb.rotation.x = 0.38;
  const upperTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.06), hornMat);
  upperTip.position.set(0, 0.67, -0.15);
  upperTip.rotation.x = -0.2;

  const lowerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.075), woodMat);
  lowerLimb.position.set(0, 0.0, -0.07);
  lowerLimb.rotation.x = -0.38;
  const lowerTip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.06), hornMat);
  lowerTip.position.set(0, -0.17, -0.15);
  lowerTip.rotation.x = 0.2;

  const bowString = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.82, 0.02), stringMat);
  bowString.position.set(0, 0.25, -0.16);

  const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.54), woodMat);
  arrowShaft.position.set(0.04, 0.25, 0.06);
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 4), emeraldMat);
  arrowHead.rotation.x = Math.PI / 2;
  arrowHead.position.set(0.04, 0.25, 0.34);

  bow.add(grip, upperLimb, upperTip, lowerLimb, lowerTip, bowString, arrowShaft, arrowHead);
  return bow;
}

export function createFlameStaff(wt?: WeaponTextureSet): THREE.Group {
  const tex = resolveWeaponTextures(wt);
  const staff = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.flameStaffMap,
    bumpMap: tex.flameStaffBump,
    bumpScale: 0.036,
    roughness: 0.78,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: tex.sunMithrilMap,
    bumpMap: tex.sunMithrilBump,
    bumpScale: 0.028,
    metalness: 0.85,
    roughness: 0.22,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.96, 0.085), woodMat);
  shaft.position.y = 0.38;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.17), goldMat);
  collar.position.y = 0.86;
  const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.21, 0.055), goldMat);
  prongL.position.set(-0.09, 0.99, 0);
  prongL.rotation.z = -0.18;
  const prongR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.21, 0.055), goldMat);
  prongR.position.set(0.09, 0.99, 0);
  prongR.rotation.z = 0.18;
  const prongF = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.19, 0.055), goldMat);
  prongF.position.set(0, 0.98, 0.09);
  prongF.rotation.x = -0.18;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), emberMat);
  gem.position.y = 1.04;

  staff.add(shaft, collar, prongL, prongR, prongF, gem);
  return staff;
}

/**
 * Creates a centered 3D showcase model for any craftable item in the Hytale Workbench UI.
 */
export function createItemShowcaseMesh(itemId: ItemId, swordTier = 1): THREE.Group {
  const wrap = new THREE.Group();
  let inner: THREE.Object3D;

  if (itemId === 'sword_rune') {
    inner = createRuneSword(swordTier);
    inner.position.y = -0.48;
    wrap.rotation.z = -0.35;
  } else if (itemId === 'daggers_shadow') {
    inner = createShadowDaggers();
    inner.scale.setScalar(1.35);
    inner.position.y = -0.34;
    wrap.rotation.z = -0.25;
  } else if (itemId === 'battleaxe_thorium') {
    inner = createThoriumBattleaxe();
    inner.position.y = -0.48;
    wrap.rotation.z = -0.3;
  } else if (itemId === 'mace_sun') {
    inner = createSunMace();
    inner.position.y = -0.46;
    wrap.rotation.z = -0.32;
  } else if (itemId === 'bow_hunter') {
    inner = createHunterBow();
    inner.scale.setScalar(1.15);
    inner.position.y = -0.28;
    wrap.rotation.y = 0.55;
  } else if (itemId === 'staff_flame') {
    inner = createFlameStaff();
    inner.position.y = -0.5;
    wrap.rotation.z = -0.28;
  } else if (itemId === 'pickaxe_iron') {
    inner = createIronPickaxe();
    inner.scale.setScalar(1.2);
    inner.position.y = -0.36;
    wrap.rotation.z = -0.32;
  } else if (itemId === 'block_torch') {
    inner = createLanternTool();
    inner.scale.setScalar(2.1);
    inner.position.y = -0.52;
  } else if (itemId === 'elixir_heal') {
    const flask = new THREE.Group();
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
    const potionMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const corkMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), glassMat);
    const liquid = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 1), potionMat);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 8), glassMat);
    neck.position.y = 0.36;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.12, 8), corkMat);
    cork.position.y = 0.48;
    flask.add(body, liquid, neck, cork);
    inner = flask;
  } else {
    const def = ITEMS[itemId];
    const blockGrp = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.65,
      metalness: itemId === 'block_gold' || itemId === 'block_rune' ? 0.45 : 0.08,
      emissive: itemId === 'block_crystal' ? def.color : '#000000',
      emissiveIntensity: itemId === 'block_crystal' ? 0.55 : 0,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: def.accentColor,
      roughness: 0.55,
      emissive: itemId === 'block_rune' || itemId === 'block_crystal' ? def.accentColor : '#000000',
      emissiveIntensity: itemId === 'block_rune' ? 0.9 : itemId === 'block_crystal' ? 0.5 : 0,
    });
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.58, 0.66), baseMat);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.68), capMat);
    topCap.position.y = 0.29;
    blockGrp.add(cube, topCap);
    inner = blockGrp;
  }

  wrap.add(inner);
  return wrap;
}

export function createSlashArcMesh(): THREE.Mesh {
  const geo = new THREE.RingGeometry(1.15, 2.15, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return mesh;
}

/**
 * Modular Hytale Avatar Model with independent Hair, Headgear, Face/Eye/Torso Canvas Painters,
 * Cape / Fur Mantle / Scarf styles, and Wing Glider.
 */
export function createPlayerModel(
  shadowTex: THREE.CanvasTexture | null,
  dynTextures: {
    face: THREE.CanvasTexture;
    torso: THREE.CanvasTexture;
    faceCanvas: HTMLCanvasElement;
    torsoCanvas: HTMLCanvasElement;
  },
  weaponTextures?: WeaponTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  if (shadowTex) {
    addShadowDisc(group, shadowTex, 0.48);
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c29b, roughness: 0.78, metalness: 0.0 });
  const faceMat = new THREE.MeshBasicMaterial({ map: dynTextures.face });
  const torsoMat = new THREE.MeshStandardMaterial({ map: dynTextures.torso, roughness: 0.82, metalness: 0.05 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x257054, roughness: 0.8, metalness: 0.06 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85, metalness: 0.06 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85, metalness: 0.04 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x4e2f1a, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x000000,
    emissiveIntensity: 0.5,
    metalness: 0.75,
    roughness: 0.25,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.68, 0);
  const legGeo = new THREE.BoxGeometry(0.22, 0.48, 0.24);
  const bootGeo = new THREE.BoxGeometry(0.24, 0.22, 0.28);
  const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
  lLegMesh.position.y = -0.24;
  lLegMesh.castShadow = true;
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2d1e14, roughness: 0.85 });
  const lBoot = new THREE.Mesh(bootGeo, bootMat);
  lBoot.position.set(0, -0.57, 0.02);
  lBoot.castShadow = true;
  leftLeg.add(lLegMesh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.68, 0);
  const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rLegMesh.position.y = -0.24;
  rLegMesh.castShadow = true;
  const rBoot = new THREE.Mesh(bootGeo, bootMat);
  rBoot.position.set(0, -0.57, 0.02);
  rBoot.castShadow = true;
  rightLeg.add(rLegMesh, rBoot);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.32), tunicMat);
  torso.position.y = 1.01;
  torso.castShadow = true;
  group.add(torso);

  const torsoFront = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.64), torsoMat);
  torsoFront.position.set(0, 1.01, 0.163);
  group.add(torsoFront);

  const scarfMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.38), cloakMat);
  scarfMesh.position.y = 1.32;
  group.add(scarfMesh);

  // Modular Fur Mantle option
  const furMantleGroup = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 });
  const fCollar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.44), furMat);
  fCollar.position.set(0, 1.33, -0.02);
  const fTuftL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.34), furMat);
  fTuftL.position.set(-0.34, 1.24, 0);
  const fTuftR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.34), furMat);
  fTuftR.position.set(0.34, 1.24, 0);
  furMantleGroup.add(fCollar, fTuftL, fTuftR);
  furMantleGroup.visible = false;
  group.add(furMantleGroup);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.34), pantsMat);
  belt.position.y = 0.76;
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), accentMat);
  buckle.position.set(0, 0.76, 0.16);
  group.add(buckle);

  const cloakMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.06), cloakMat);
  cloakMesh.position.set(0, 0.92, -0.19);
  cloakMesh.rotation.x = 0.12;
  cloakMesh.castShadow = true;
  group.add(cloakMesh);

  // Head + Dynamic Face + 9 Modular Headgear Groups
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skinMat);
  skull.position.y = 0.23;
  skull.castShadow = true;
  head.add(skull);

  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), faceMat);
  facePlane.position.set(0, 0.23, 0.233);
  head.add(facePlane);

  // 1) Hytale Ranger Hair
  const hairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), hairMat);
  hairTop.position.set(0, 0.44, -0.02);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.14), hairMat);
  hairBack.position.set(0, 0.25, -0.2);
  const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), hairMat);
  hairSideL.position.set(-0.24, 0.28, 0.08);
  const hairSideR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), hairMat);
  hairSideR.position.set(0.24, 0.28, 0.08);
  hairGroup.add(hairTop, hairBack, hairSideL, hairSideR);

  // 2) Hytale Spiky Adventurer Hair
  const spikyGroup = new THREE.Group();
  const spBase = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.14, 0.49), hairMat);
  spBase.position.set(0, 0.43, -0.01);
  const spBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.12), hairMat);
  spBack.position.set(0, 0.26, -0.21);
  for (let i = -1; i <= 1; i++) {
    const spike = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.16), hairMat);
    spike.position.set(i * 0.14, 0.54, 0.04);
    spike.rotation.x = -0.3;
    spike.rotation.z = -i * 0.2;
    spikyGroup.add(spike);
  }
  spikyGroup.add(spBase, spBack);

  // 3) Bedrock Steve Hair
  const steveGroup = new THREE.Group();
  const steveTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), hairMat);
  steveTop.position.set(0, 0.43, 0);
  const steveBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.12), hairMat);
  steveBack.position.set(0, 0.26, -0.2);
  steveGroup.add(steveTop, steveBack);

  // 4) Bedrock Alex Swept Hair + Ponytail
  const alexGroup = new THREE.Group();
  const alexTop = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.14, 0.49), hairMat);
  alexTop.position.set(0, 0.43, 0);
  const alexBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.14), hairMat);
  alexBack.position.set(0, 0.22, -0.21);
  const alexTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.14), hairMat);
  alexTail.position.set(-0.26, 0.18, -0.08);
  alexGroup.add(alexTop, alexBack, alexTail);

  // 5) Paladin Knight Helm + Plume
  const helmGroup = new THREE.Group();
  const helmTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.52), metalMat);
  helmTop.position.set(0, 0.4, 0);
  const helmVisor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), accentMat);
  helmVisor.position.set(0, 0.31, 0.24);
  const helmCheekL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.36), metalMat);
  helmCheekL.position.set(-0.24, 0.19, 0.02);
  const helmCheekR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.36), metalMat);
  helmCheekR.position.set(0.24, 0.19, 0.02);
  const plume = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.38), cloakMat);
  plume.position.set(0, 0.56, -0.04);
  helmGroup.add(helmTop, helmVisor, helmCheekL, helmCheekR, plume);

  // 6) Arcane Mage Hood
  const hoodGroup = new THREE.Group();
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.56), cloakMat);
  hoodTop.position.set(0, 0.43, -0.03);
  const hoodTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 4), cloakMat);
  hoodTip.position.set(0, 0.62, -0.08);
  hoodTip.rotation.x = -0.35;
  const runeCrown = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), accentMat);
  runeCrown.position.set(0, 0.34, 0.02);
  hoodGroup.add(hoodTop, hoodTip, runeCrown);

  // 7) Creeper Hoodie
  const creeperGroup = new THREE.Group();
  const crHood = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.52), cloakMat);
  crHood.position.set(0, 0.43, -0.02);
  const crBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.14), cloakMat);
  crBack.position.set(0, 0.24, -0.22);
  creeperGroup.add(crHood, crBack);

  // 8) Outlander Bone Mask + Hood
  const maskGroup = new THREE.Group();
  const outHood = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.52), cloakMat);
  outHood.position.set(0, 0.4, -0.02);
  const boneMask = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xe7d8b9, roughness: 0.6 })
  );
  boneMask.position.set(0, 0.12, 0.22);
  maskGroup.add(outHood, boneMask);

  // 9) Kweebec Leaf Crown & Sprout
  const sproutGroup = new THREE.Group();
  const leafCrown = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.16, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x4ca647, roughness: 0.75 })
  );
  leafCrown.position.set(0, 0.44, 0);
  const sproutCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 5),
    new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.55 })
  );
  sproutCone.position.set(0, 0.62, 0);
  sproutGroup.add(leafCrown, sproutCone);

  head.add(
    hairGroup,
    spikyGroup,
    steveGroup,
    alexGroup,
    helmGroup,
    hoodGroup,
    creeperGroup,
    maskGroup,
    sproutGroup
  );
  group.add(head);

  // Arms + Pauldrons + Weapon Mount
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 1.28, 0);
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.28), metalMat);
  lPauldron.position.y = -0.02;
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.2), tunicMat);
  lSleeve.position.y = -0.24;
  lSleeve.castShadow = true;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.16, 0.18), skinMat);
  lHand.position.y = -0.5;
  leftArm.add(lPauldron, lSleeve, lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 1.28, 0);
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.28), metalMat);
  rPauldron.position.y = -0.02;
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.2), tunicMat);
  rSleeve.position.y = -0.24;
  rSleeve.castShadow = true;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.16, 0.18), skinMat);
  rHand.position.y = -0.5;
  rightArm.add(rPauldron, rSleeve, rHand);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.5, 0.12);
  weaponMount.rotation.x = Math.PI / 2.2;
  rightArm.add(weaponMount);

  const swordMesh = createRuneSword(1, weaponTextures);
  const daggersMesh = createShadowDaggers(weaponTextures);
  const battleaxeMesh = createThoriumBattleaxe(weaponTextures);
  const maceMesh = createSunMace(weaponTextures);
  const bowMesh = createHunterBow(weaponTextures);
  const staffMesh = createFlameStaff(weaponTextures);
  const pickaxeMesh = createIronPickaxe(weaponTextures);
  const lanternMesh = createLanternTool();
  const blockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.8 })
  );
  blockMesh.position.y = 0.14;

  weaponMount.add(
    swordMesh,
    daggersMesh,
    battleaxeMesh,
    maceMesh,
    bowMesh,
    staffMesh,
    pickaxeMesh,
    lanternMesh,
    blockMesh
  );
  group.add(leftArm, rightArm);

  // Hytale Wing Glider
  const gliderMesh = new THREE.Group();
  gliderMesh.position.set(0, 1.95, -0.05);
  const sparMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const spineBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.9), sparMat);
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.08), sparMat);
  crossBar.position.z = -0.1;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.66), wingMat);
  wingL.position.set(-0.56, 0.04, 0.02);
  wingL.rotation.z = -0.14;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.66), wingMat);
  wingR.position.set(0.56, 0.04, 0.02);
  wingR.rotation.z = 0.14;
  gliderMesh.add(spineBar, crossBar, wingL, wingR);
  gliderMesh.visible = false;
  group.add(gliderMesh);

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cloak: cloakMesh,
    weaponMount,
    swordMesh,
    daggersMesh,
    battleaxeMesh,
    maceMesh,
    bowMesh,
    staffMesh,
    pickaxeMesh,
    lanternMesh,
    blockMesh,
    gliderMesh,
    skinMats: {
      skinMat,
      faceMat,
      torsoMat,
      tunicMat,
      pantsMat,
      cloakMat,
      metalMat,
      accentMat,
      hairMat,
      faceTex: dynTextures.face,
      torsoTex: dynTextures.torso,
      faceCanvas: dynTextures.faceCanvas,
      torsoCanvas: dynTextures.torsoCanvas,
      cloakMesh,
      scarfMesh,
      furMantleGroup,
      pauldrons: [lPauldron, rPauldron],
      headgearGroups: {
        hair: hairGroup,
        spiky: spikyGroup,
        steve: steveGroup,
        alex: alexGroup,
        helm: helmGroup,
        hood: hoodGroup,
        creeper: creeperGroup,
        mask: maskGroup,
        sprout: sproutGroup,
      },
    },
  };
}

export function createFirstPersonViewmodel(weaponTextures?: WeaponTextureSet): {
  group: THREE.Group;
  sleeveMat: THREE.MeshStandardMaterial;
  gauntletMat: THREE.MeshStandardMaterial;
  swordMesh: THREE.Group;
  daggersMesh: THREE.Group;
  battleaxeMesh: THREE.Group;
  maceMesh: THREE.Group;
  bowMesh: THREE.Group;
  staffMesh: THREE.Group;
  pickaxeMesh: THREE.Group;
  lanternMesh: THREE.Group;
  blockMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1e6b52, roughness: 0.8 });
  const gauntletMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 });

  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.42), sleeveMat);
  sleeve.position.set(0, -0.04, 0.18);
  group.add(sleeve);

  const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.16), gauntletMat);
  gauntlet.position.set(0, -0.02, -0.06);
  group.add(gauntlet);

  const mount = new THREE.Group();
  mount.position.set(0, 0.04, -0.1);
  mount.rotation.set(-0.35, 0.18, 0.1);
  group.add(mount);

  const swordMesh = createRuneSword(1, weaponTextures);
  const daggersMesh = createShadowDaggers(weaponTextures);
  const battleaxeMesh = createThoriumBattleaxe(weaponTextures);
  const maceMesh = createSunMace(weaponTextures);
  const bowMesh = createHunterBow(weaponTextures);
  const staffMesh = createFlameStaff(weaponTextures);
  const pickaxeMesh = createIronPickaxe(weaponTextures);
  const lanternMesh = createLanternTool();
  const blockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.8 })
  );
  blockMesh.position.y = 0.14;
  mount.add(
    swordMesh,
    daggersMesh,
    battleaxeMesh,
    maceMesh,
    bowMesh,
    staffMesh,
    pickaxeMesh,
    lanternMesh,
    blockMesh
  );

  return {
    group,
    sleeveMat,
    gauntletMat,
    swordMesh,
    daggersMesh,
    battleaxeMesh,
    maceMesh,
    bowMesh,
    staffMesh,
    pickaxeMesh,
    lanternMesh,
    blockMesh,
  };
}

export function applyCharacterCustomization(
  playerModel: ArticulatedCharacter,
  cfg: CharacterConfig,
  fpViewmodel?: ReturnType<typeof createFirstPersonViewmodel>
) {
  const mats = playerModel.skinMats;
  if (!mats) return;

  mats.skinMat.color.set(cfg.skinTone);
  mats.tunicMat.color.set(cfg.primaryColor);
  mats.pantsMat.color.set(cfg.secondaryColor);
  mats.cloakMat.color.set(cfg.cloakColor);
  mats.metalMat.color.set(cfg.metalColor);
  mats.hairMat.color.set(cfg.hairColor);
  mats.accentMat.color.set(cfg.accentColor);
  mats.accentMat.emissive.set(cfg.eyeStyle === 'arcane' || cfg.torsoStyle === 'arcane_robe' ? cfg.accentColor : '#000000');

  repaintCharacterTextures(cfg, mats.faceTex, mats.torsoTex, mats.faceCanvas, mats.torsoCanvas);

  // Headgear visibility
  mats.headgearGroups.hair.visible = cfg.headgear === 'hair';
  mats.headgearGroups.spiky.visible = cfg.headgear === 'spiky';
  mats.headgearGroups.steve.visible = cfg.headgear === 'steve';
  mats.headgearGroups.alex.visible = cfg.headgear === 'alex';
  mats.headgearGroups.helm.visible = cfg.headgear === 'helm';
  mats.headgearGroups.hood.visible = cfg.headgear === 'hood';
  mats.headgearGroups.creeper.visible = cfg.headgear === 'creeper';
  mats.headgearGroups.mask.visible = cfg.headgear === 'mask';
  mats.headgearGroups.sprout.visible = cfg.headgear === 'sprout';

  // Cloak / Mantle / Pauldrons visibility
  mats.cloakMesh.visible = cfg.cloakStyle === 'long_cape';
  mats.scarfMesh.visible = cfg.cloakStyle === 'long_cape' || cfg.cloakStyle === 'ranger_scarf';
  mats.furMantleGroup.visible = cfg.cloakStyle === 'fur_mantle';
  const showPauldrons = cfg.torsoStyle !== 'bedrock_tee' && cfg.torsoStyle !== 'creeper_hoodie';
  for (const p of mats.pauldrons) {
    p.visible = showPauldrons;
  }

  if (fpViewmodel) {
    fpViewmodel.sleeveMat.color.set(cfg.primaryColor);
    fpViewmodel.gauntletMat.color.set(cfg.metalColor);
  }
}

export function updateHeldItemVisual(
  target: {
    swordMesh?: THREE.Group;
    daggersMesh?: THREE.Group;
    battleaxeMesh?: THREE.Group;
    maceMesh?: THREE.Group;
    bowMesh?: THREE.Group;
    staffMesh?: THREE.Group;
    pickaxeMesh?: THREE.Group;
    lanternMesh?: THREE.Group;
    blockMesh?: THREE.Mesh;
  },
  itemId: ItemId | null,
  swordTier: number
) {
  if (!target.swordMesh || !target.pickaxeMesh || !target.lanternMesh || !target.blockMesh) return;
  target.swordMesh.visible = itemId === 'sword_rune';
  if (target.daggersMesh) target.daggersMesh.visible = itemId === 'daggers_shadow';
  if (target.battleaxeMesh) target.battleaxeMesh.visible = itemId === 'battleaxe_thorium';
  if (target.maceMesh) target.maceMesh.visible = itemId === 'mace_sun';
  if (target.bowMesh) target.bowMesh.visible = itemId === 'bow_hunter';
  if (target.staffMesh) target.staffMesh.visible = itemId === 'staff_flame';
  target.pickaxeMesh.visible = itemId === 'pickaxe_iron';
  target.lanternMesh.visible = itemId === 'block_torch';

  const isOtherBlock =
    itemId !== null &&
    itemId !== 'sword_rune' &&
    itemId !== 'daggers_shadow' &&
    itemId !== 'battleaxe_thorium' &&
    itemId !== 'mace_sun' &&
    itemId !== 'bow_hunter' &&
    itemId !== 'staff_flame' &&
    itemId !== 'pickaxe_iron' &&
    itemId !== 'block_torch';
  target.blockMesh.visible = isOtherBlock;
  if (isOtherBlock && itemId) {
    const mat = target.blockMesh.material as THREE.MeshStandardMaterial;
    mat.color.set(ITEMS[itemId].color);
  }

  if (itemId === 'sword_rune') {
    const runeMesh = target.swordMesh.getObjectByName('runeCore') as THREE.Mesh | undefined;
    if (runeMesh) {
      const mat = runeMesh.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(swordTier > 1 ? 0x22d3ee : 0x0284c7);
      mat.emissiveIntensity = swordTier > 1 ? 1.85 : 0.95;
    }
  }
}

/**
 * Hytale Trork Brute: Hunched broad-shouldered torso, angled fur pauldrons, spiked bracers,
 * protruding jaw with twin ivory tusks, furrowed brow, goblin ears, and jagged war-cleaver.
 */
export function createTrorkModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet,
  isChieftain = false
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, isChieftain ? 0.82 : 0.62);

  const skinMat = new THREE.MeshStandardMaterial({ color: isChieftain ? 0x3f6832 : 0x4e7e3e, roughness: 0.78 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85, metalness: 0.1 });
  const chestFrontMat = new THREE.MeshStandardMaterial({ map: mobTextures.trorkChest, roughness: 0.8 });
  const furMat = new THREE.MeshStandardMaterial({ color: isChieftain ? 0x3f2d21 : 0x78563c, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.34, metalness: 0.84 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe7d8b9, roughness: 0.52 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.64, 0);
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), armorMat);
  lThigh.position.y = -0.21;
  lThigh.castShadow = true;
  const lGreave = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), ironMat);
  lGreave.position.set(0, -0.52, 0.02);
  leftLeg.add(lThigh, lGreave);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.64, 0);
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), armorMat);
  rThigh.position.y = -0.21;
  rThigh.castShadow = true;
  const rGreave = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), ironMat);
  rGreave.position.set(0, -0.52, 0.02);
  rightLeg.add(rThigh, rGreave);
  group.add(leftLeg, rightLeg);

  // Broad hunched Trork torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.52), armorMat);
  torso.position.set(0, 1.02, -0.02);
  torso.rotation.x = 0.08;
  torso.castShadow = true;
  group.add(torso);

  const chestFront = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.72), chestFrontMat);
  chestFront.position.set(0, 1.02, 0.245);
  chestFront.rotation.x = 0.08;
  group.add(chestFront);

  // Hunched fur back mantle
  const hump = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.56), furMat);
  hump.position.set(0, 1.34, -0.06);
  group.add(hump);

  // Head + Jaw + Tusks + Brow + Pointed Ears + Helm
  const head = new THREE.Group();
  head.position.set(0, 1.42, 0.12);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.48), skinMat);
  skull.position.y = 0.25;
  skull.castShadow = true;
  head.add(skull);

  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.4),
    new THREE.MeshStandardMaterial({
      map: isChieftain ? mobTextures.chieftainFace : mobTextures.trorkFace,
      roughness: 0.72,
    })
  );
  facePlane.position.set(0, 0.25, 0.243);
  head.add(facePlane);

  // Heavy furrowed brow ridge
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.14), skinMat);
  brow.position.set(0, 0.36, 0.22);
  head.add(brow);

  // Pointed Trork ears
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), skinMat);
  earL.position.set(-0.33, 0.28, 0);
  earL.rotation.z = 0.35;
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), skinMat);
  earR.position.set(0.33, 0.28, 0);
  earR.rotation.z = -0.35;
  head.add(earL, earR);

  // Articulated heavy lower jaw + upturned tusks
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.11, 0.06);
  const jawBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.46), skinMat);
  jawBox.position.set(0, -0.02, 0.04);
  const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 5), hornMat);
  tuskL.position.set(-0.18, 0.1, 0.24);
  tuskL.rotation.x = 0.15;
  const tuskR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 5), hornMat);
  tuskR.position.set(0.18, 0.1, 0.24);
  tuskR.rotation.x = 0.15;
  jaw.add(jawBox, tuskL, tuskR);
  head.add(jaw);

  // Spiked Iron War-Helm
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.52), ironMat);
  helm.position.y = 0.44;
  head.add(helm);

  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), hornMat);
  hornL.position.set(-0.32, 0.54, 0);
  hornL.rotation.z = 0.55;
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), hornMat);
  hornR.position.set(0.32, 0.54, 0);
  hornR.rotation.z = -0.55;
  head.add(hornL, hornR);
  group.add(head);

  // Muscular Arms + Angled Fur Pauldrons + Iron Gauntlets
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 1.32, 0.04);
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.38), isChieftain ? ironMat : furMat);
  lPauldron.position.y = 0.02;
  lPauldron.rotation.z = 0.2;
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), skinMat);
  lUpper.position.y = -0.24;
  lUpper.castShadow = true;
  const lBracer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), ironMat);
  lBracer.position.y = -0.52;
  leftArm.add(lPauldron, lUpper, lBracer);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 1.32, 0.04);
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.38), isChieftain ? ironMat : furMat);
  rPauldron.position.y = 0.02;
  rPauldron.rotation.z = -0.2;
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), skinMat);
  rUpper.position.y = -0.24;
  rUpper.castShadow = true;
  const rBracer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), ironMat);
  rBracer.position.y = -0.52;
  rightArm.add(rPauldron, rUpper, rBracer);

  // Jagged Hytale Trork War-Cleaver
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.56, 0.16);
  weaponMount.rotation.x = Math.PI / 2.2;
  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.78, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.88 })
  );
  shaft.position.y = 0.34;
  const cleaverBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.06), ironMat);
  cleaverBlade.position.set(0, 0.62, 0.12);
  cleaverBlade.castShadow = true;
  weaponMount.add(shaft, cleaverBlade);
  rightArm.add(weaponMount);
  group.add(leftArm, rightArm);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, jaw, weaponMount };
}

export function createTrorkChieftainModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const chieftain = createTrorkModel(shadowTex, mobTextures, true);
  chieftain.group.scale.setScalar(1.42);

  const warGold = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.25,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72 });

  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.15, 0.58), warGold);
  crown.position.y = 0.54;
  chieftain.head.add(crown);

  const warCape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.9, 0.08), crimsonMat);
  warCape.position.set(0, 0.98, -0.32);
  warCape.rotation.x = 0.14;
  chieftain.group.add(warCape);

  const doubleAxe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.09), warGold);
  doubleAxe.position.set(0, 0.72, 0);
  const axeRune = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), emberMat);
  axeRune.position.set(0, 0.72, 0);
  chieftain.weaponMount.add(doubleAxe, axeRune);

  return { ...chieftain, cloak: warCape };
}

/**
 * Hytale Kweebec Tree-Folk (and Kweebec Elder variant with mossy beard & lantern staff)
 */
export function createKweebecModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet,
  isElder = false
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, isElder ? 0.44 : 0.38);

  const barkMat = new THREE.MeshStandardMaterial({ color: isElder ? 0x6b472f : 0x85593b, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: isElder ? 0x3b7a33 : 0x4ca647,
    roughness: 0.75,
  });
  const petalMat = new THREE.MeshStandardMaterial({
    color: isElder ? 0xd97706 : 0x67b854,
    roughness: 0.72,
  });
  const sproutMat = new THREE.MeshStandardMaterial({
    color: isElder ? 0xfde047 : 0x86efac,
    emissive: isElder ? 0xca8a04 : 0x15803d,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.1, 0.34, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), barkMat);
  lLeg.position.y = -0.17;
  leftLeg.add(lLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.1, 0.34, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.16), barkMat);
  rLeg.position.y = -0.17;
  rightLeg.add(rLeg);
  group.add(leftLeg, rightLeg);

  // Leaf tunic + flared leaf petal skirt
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.28), leafMat);
  torso.position.y = 0.55;
  torso.castShadow = true;
  const petalSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.36), petalMat);
  petalSkirt.position.y = 0.38;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.34), petalMat);
  collar.position.y = 0.74;
  group.add(torso, petalSkirt, collar);

  // Expressive oversized Hytale Kweebec head + multi-tiered leaf canopy + wooden nose + ears
  const head = new THREE.Group();
  head.position.set(0, 0.8, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.42), barkMat);
  face.position.y = 0.2;
  face.castShadow = true;
  head.add(face);

  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.41, 0.37),
    new THREE.MeshStandardMaterial({
      map: isElder ? mobTextures.kweebecElderFace : mobTextures.kweebecFace,
      roughness: 0.78,
    })
  );
  facePlane.position.set(0, 0.2, 0.213);
  head.add(facePlane);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), barkMat);
  nose.position.set(0, 0.16, 0.24);
  const leafEarL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), petalMat);
  leafEarL.position.set(-0.26, 0.22, 0);
  leafEarL.rotation.z = 0.3;
  const leafEarR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), petalMat);
  leafEarR.position.set(0.26, 0.22, 0);
  leafEarR.rotation.z = -0.3;
  head.add(nose, leafEarL, leafEarR);

  const capLower = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.5), leafMat);
  capLower.position.y = 0.4;
  const capUpper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), petalMat);
  capUpper.position.y = 0.5;
  const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 5), sproutMat);
  sprout.position.y = 0.65;
  head.add(capLower, capUpper, sprout);

  if (isElder) {
    const beard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xecfccb, roughness: 0.85 })
    );
    beard.position.set(0, -0.02, 0.22);
    head.add(beard);
  }
  group.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 0.72, 0);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.13), barkMat);
  lArm.position.y = -0.15;
  leftArm.add(lArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 0.72, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 0.13), barkMat);
  rArm.position.y = -0.15;
  rightArm.add(rArm);

  const weaponMount = new THREE.Group();
  if (isElder) {
    weaponMount.position.set(0, -0.28, 0.12);
    const staff = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 0.07), barkMat);
    staff.position.y = 0.32;
    const berry = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5 })
    );
    berry.position.set(0, 0.88, 0.06);
    weaponMount.add(staff, berry);
  }
  rightArm.add(weaponMount);
  group.add(leftArm, rightArm);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, weaponMount };
}

/**
 * Hytale Ancient Rune Golem: Cracked basalt chest with glowing fissures, rotating crystal core,
 * floating mossy shoulder boulders, heavy stone fists, and glowing cyclops rune visor.
 */
export function createGolemModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.8);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, metalness: 0.15 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4ca647, roughness: 0.85 });
  const chestMat = new THREE.MeshStandardMaterial({ map: mobTextures.golemChest, roughness: 0.75 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.65,
    roughness: 0.2,
    metalness: 0.3,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.3, 0.78, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.78, 0.38), stoneMat);
  lLeg.position.y = -0.39;
  lLeg.castShadow = true;
  const lKnee = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.42), mossMat);
  lKnee.position.y = -0.32;
  leftLeg.add(lLeg, lKnee);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.3, 0.78, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.78, 0.38), stoneMat);
  rLeg.position.y = -0.39;
  rLeg.castShadow = true;
  const rKnee = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.42), mossMat);
  rKnee.position.y = -0.32;
  rightLeg.add(rLeg, rKnee);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.94, 0.6), stoneMat);
  torso.position.y = 1.28;
  torso.castShadow = true;
  group.add(torso);

  const torsoFront = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.86), chestMat);
  torsoFront.position.set(0, 1.28, 0.305);
  group.add(torsoFront);

  const coreCavity = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.14), darkStoneMat);
  coreCavity.position.set(0, 1.28, 0.26);
  group.add(coreCavity);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), runeMat);
  coreMesh.position.set(0, 1.28, 0.33);
  group.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 1.82, 0.04);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.46), stoneMat);
  skull.position.y = 0.22;
  skull.castShadow = true;
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.5), mossMat);
  brow.position.set(0, 0.4, 0.02);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.08), runeMat);
  visor.position.set(0, 0.22, 0.23);
  head.add(skull, brow, visor);
  group.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.74, 1.66, 0);
  const lShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.44), stoneMat);
  lShoulder.rotation.z = 0.12;
  const lRune = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), runeMat);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.34), stoneMat);
  lArm.position.y = -0.48;
  lArm.castShadow = true;
  const lFist = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.38), darkStoneMat);
  lFist.position.y = -0.84;
  leftArm.add(lShoulder, lRune, lArm, lFist);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.74, 1.66, 0);
  const rShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.44), stoneMat);
  rShoulder.rotation.z = -0.12;
  const rRune = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), runeMat);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.34), stoneMat);
  rArm.position.y = -0.48;
  rArm.castShadow = true;
  const rFist = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.38), darkStoneMat);
  rFist.position.y = -0.84;
  rightArm.add(rShoulder, rRune, rArm, rFist);

  const weaponMount = new THREE.Group();
  rightArm.add(weaponMount);
  group.add(leftArm, rightArm);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, weaponMount, coreMesh };
}

/**
 * Hytale Outlands Skeleton Warrior: Individual ribs + spine, chattering jaw,
 * cracked Viking iron helm, iron sword + round wooden shield.
 */
export function createSkeletonModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.46);

  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe7e2d3, roughness: 0.65 });
  const rustIronMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.38 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 });
  const shieldWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.85 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.66, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.66, 0.13), boneMat);
  lLeg.position.y = -0.33;
  leftLeg.add(lLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.66, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.66, 0.13), boneMat);
  rLeg.position.y = -0.33;
  rightLeg.add(rLeg);
  group.add(leftLeg, rightLeg);

  // Ribcage & tattered tabard
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.64, 0.15), boneMat);
  spine.position.y = 0.98;
  group.add(spine);
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.48 - i * 0.04, 0.08, 0.26), boneMat);
    rib.position.y = 1.2 - i * 0.14;
    group.add(rib);
  }
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.24), clothMat);
  tabard.position.set(0, 0.68, 0);
  group.add(tabard);

  // Skull + articulated Jaw + cracked Viking Iron Helm
  const head = new THREE.Group();
  head.position.set(0, 1.36, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), boneMat);
  skull.position.y = 0.23;
  skull.castShadow = true;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.39, 0.35),
    new THREE.MeshStandardMaterial({ map: mobTextures.skeletonFace, roughness: 0.65 })
  );
  facePlane.position.set(0, 0.23, 0.213);
  head.add(skull, facePlane);

  const jaw = new THREE.Group();
  jaw.position.set(0, 0.06, 0.02);
  const jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.36), boneMat);
  jaw.add(jawMesh);
  head.add(jaw);

  const helmCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.46), rustIronMat);
  helmCap.position.y = 0.39;
  const helmHorn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), boneMat);
  helmHorn.position.set(-0.26, 0.48, 0);
  helmHorn.rotation.z = 0.55;
  head.add(helmCap, helmHorn);
  group.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.26, 0);
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), rustIronMat);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.12), boneMat);
  lArm.position.y = -0.26;
  // Round wooden Outlands shield
  const shieldRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), rustIronMat);
  shieldRim.rotation.z = Math.PI / 2;
  shieldRim.position.set(-0.14, -0.34, 0.12);
  const shieldFace = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 10), shieldWoodMat);
  shieldFace.rotation.z = Math.PI / 2;
  shieldFace.position.set(-0.14, -0.34, 0.12);
  leftArm.add(lPauldron, lArm, shieldRim, shieldFace);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.26, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.12), boneMat);
  rArm.position.y = -0.26;
  rightArm.add(rArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.5, 0.12);
  weaponMount.rotation.x = Math.PI / 2.2;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.08), rustIronMat);
  guard.position.y = 0.12;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.04), rustIronMat);
  blade.position.y = 0.48;
  weaponMount.add(guard, blade);
  rightArm.add(weaponMount);
  group.add(leftArm, rightArm);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, jaw, weaponMount };
}

/**
 * Hytale Zone 3 Borea Frost Wolf: Layered icy mane, dorsal crystal spines, snapping jaw with fangs,
 * glowing frost eyes under fur brow tufts, tall ears, clawed paws & articulated tail.
 */
export function createFrostWolfModel(shadowTex: THREE.CanvasTexture): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.52);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.85 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const fangMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.42, 0.26);
  const flLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), furMat);
  flLeg.position.y = -0.21;
  leftLeg.add(flLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.42, 0.26);
  const frLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), furMat);
  frLeg.position.y = -0.21;
  rightLeg.add(frLeg);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.16, 0.42, -0.28);
  const blLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), furMat);
  blLeg.position.y = -0.21;
  leftArm.add(blLeg);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.16, 0.42, -0.28);
  const brLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), furMat);
  brLeg.position.y = -0.21;
  rightArm.add(brLeg);
  group.add(leftLeg, rightLeg, leftArm, rightArm);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.86), furMat);
  torso.position.set(0, 0.58, 0);
  torso.castShadow = true;
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.36), maneMat);
  mane.position.set(0, 0.64, 0.22);
  // Ice crystal spines down the wolf's back
  const spine1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), iceMat);
  spine1.position.set(0, 0.88, 0.15);
  const spine2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), iceMat);
  spine2.position.set(0, 0.84, -0.15);
  group.add(torso, mane, spine1, spine2);

  // Articulated bushy tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.66, -0.44);
  const tailBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.44), maneMat);
  tailBody.position.set(0, -0.04, -0.2);
  tailBody.rotation.x = -0.42;
  tail.add(tailBody);
  group.add(tail);

  // Head + articulated Snapping Jaw + Fangs + Fierce Ice Eyes + Pointed Ears
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.46);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.36), furMat);
  skull.position.y = 0.06;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.24), snoutMat);
  snout.position.set(0, 0.02, 0.24);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.05), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  nose.position.set(0, 0.05, 0.36);

  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), maneMat);
  earL.position.set(-0.12, 0.3, -0.04);
  const earR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), maneMat);
  earR.position.set(0.12, 0.3, -0.04);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.12, 0.185);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.04), eyeMat);
  eyeR.position.set(0.1, 0.12, 0.185);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.04, 0.16);
  const jawBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.22), snoutMat);
  jawBox.position.set(0, -0.02, 0.08);
  const fangL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), fangMat);
  fangL.position.set(-0.07, 0.04, 0.16);
  const fangR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), fangMat);
  fangR.position.set(0.07, 0.04, 0.16);
  jaw.add(jawBox, fangL, fangR);

  head.add(skull, snout, nose, earL, earR, eyeL, eyeR, jaw);
  group.add(head);

  const weaponMount = new THREE.Group();
  group.add(weaponMount);
  return { group, head, leftArm, rightArm, leftLeg, rightLeg, jaw, tail, weaponMount };
}

/**
 * Hytale Wild Emerald Ram / Sheep: Layered wool fleece, curled segmented ram horns,
 * expressive eyes, hooves & wagging tail.
 */
export function createSheepModel(shadowTex: THREE.CanvasTexture): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.44);

  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf5f2e6, roughness: 0.92, metalness: 0.0 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x4a3b31, roughness: 0.85 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd6c7a5, roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.34, 0.18);
  const flLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), faceMat);
  flLeg.position.y = -0.17;
  leftLeg.add(flLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.34, 0.18);
  const frLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), faceMat);
  frLeg.position.y = -0.17;
  rightLeg.add(frLeg);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.16, 0.34, -0.22);
  const blLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), faceMat);
  blLeg.position.y = -0.17;
  leftArm.add(blLeg);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.16, 0.34, -0.22);
  const brLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), faceMat);
  brLeg.position.y = -0.17;
  rightArm.add(brLeg);
  group.add(leftLeg, rightLeg, leftArm, rightArm);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.5, 0.74), woolMat);
  torso.position.set(0, 0.56, -0.02);
  torso.castShadow = true;
  const woolRuff = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.36), woolMat);
  woolRuff.position.set(0, 0.6, 0.16);
  group.add(torso, woolRuff);

  const tail = new THREE.Group();
  tail.position.set(0, 0.64, -0.4);
  const tailWool = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), woolMat);
  tail.add(tailWool);
  group.add(tail);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0.38);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.38), faceMat);
  skull.position.y = 0.06;
  skull.castShadow = true;
  const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.36), woolMat);
  woolCap.position.set(0, 0.24, -0.03);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  eyeL.position.set(-0.1, 0.1, 0.19);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
  eyeR.position.set(0.1, 0.1, 0.19);

  // Curled Ram Horns
  const hornBaseL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.18), hornMat);
  hornBaseL.position.set(-0.22, 0.2, -0.04);
  const hornCurlL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.1), hornMat);
  hornCurlL.position.set(-0.25, 0.1, -0.1);
  const hornBaseR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.18), hornMat);
  hornBaseR.position.set(0.22, 0.2, -0.04);
  const hornCurlR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.1), hornMat);
  hornCurlR.position.set(0.25, 0.1, -0.1);

  head.add(skull, woolCap, eyeL, eyeR, hornBaseL, hornCurlL, hornBaseR, hornCurlR);
  group.add(head);

  const weaponMount = new THREE.Group();
  group.add(weaponMount);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg, tail, weaponMount };
}

/**
 * Hytale Deep-Stone Cave Goblin Miner: Compact hunched scavenger with pointed ears,
 * miner apron, brass headlamp helmet with glowing candle, and mining pickaxe.
 */
export function createCaveGoblinModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.46);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x476b5a, roughness: 0.8 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.86 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.32 });
  const candleGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.42, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.2), leatherMat);
  lLeg.position.y = -0.21;
  leftLeg.add(lLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.42, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.2), leatherMat);
  rLeg.position.y = -0.21;
  rightLeg.add(rLeg);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.54, 0.34), leatherMat);
  torso.position.set(0, 0.68, -0.02);
  torso.rotation.x = 0.14;
  torso.castShadow = true;
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.22), ironMat);
  pack.position.set(0, 0.72, -0.26);
  group.add(torso, pack);

  const head = new THREE.Group();
  head.position.set(0, 0.98, 0.08);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.42), skinMat);
  skull.position.y = 0.22;
  skull.castShadow = true;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.38),
    new THREE.MeshStandardMaterial({ map: mobTextures.caveGoblinFace, roughness: 0.72 })
  );
  facePlane.position.set(0, 0.22, 0.214);

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.08), skinMat);
  earL.position.set(-0.3, 0.24, 0);
  earL.rotation.z = 0.3;
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.08), skinMat);
  earR.position.set(0.3, 0.24, 0);
  earR.rotation.z = -0.3;

  // Brass miner helmet + glowing headlamp candle
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.48), ironMat);
  helm.position.y = 0.42;
  const lampRim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.1), ironMat);
  lampRim.position.set(0, 0.45, 0.24);
  const lampLight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.06), candleGlow);
  lampLight.position.set(0, 0.45, 0.28);

  head.add(skull, facePlane, earL, earR, helm, lampRim, lampLight);
  group.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.88, 0.04);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.16), skinMat);
  lArm.position.y = -0.22;
  leftArm.add(lArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.88, 0.04);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.16), skinMat);
  rArm.position.y = -0.22;
  rightArm.add(rArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.42, 0.1);
  weaponMount.rotation.x = Math.PI / 2.2;
  const pick = createIronPickaxe();
  pick.scale.setScalar(0.85);
  weaponMount.add(pick);
  rightArm.add(weaponMount);

  group.add(leftArm, rightArm);
  return { group, head, leftArm, rightArm, leftLeg, rightLeg, weaponMount };
}

/**
 * Hytale Abyssal Cave Crawler: Armored subterranean arachnid with 6 legs,
 * glowing cobalt crystal spikes on its carapace, and snapping mandibles.
 */
export function createCaveCrawlerModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.72);

  const chitinMat = new THREE.MeshStandardMaterial({ color: 0x1e1b3a, roughness: 0.42, metalness: 0.38 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x312e59, roughness: 0.52, metalness: 0.3 });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x2563eb,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const makeSpiderLeg = (xOff: number, zOff: number, side: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.34, zOff);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.12), legMat);
    upper.position.set(side * 0.22, 0.08, 0);
    upper.rotation.z = side * 0.35;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), chitinMat);
    lower.position.set(side * 0.42, -0.14, 0);
    lower.rotation.z = side * -0.18;
    leg.add(upper, lower);
    return leg;
  };

  const leftArm = makeSpiderLeg(-0.32, 0.26, -1);
  const rightArm = makeSpiderLeg(0.32, 0.26, 1);
  const leftLeg = makeSpiderLeg(-0.32, -0.22, -1);
  const rightLeg = makeSpiderLeg(0.32, -0.22, 1);
  const midL = makeSpiderLeg(-0.34, 0.02, -1);
  const midR = makeSpiderLeg(0.34, 0.02, 1);
  group.add(leftArm, rightArm, leftLeg, rightLeg, midL, midR);

  // Armored Thorax + Abdomen
  const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.56), chitinMat);
  thorax.position.set(0, 0.44, 0.06);
  thorax.castShadow = true;
  const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.42, 0.62), chitinMat);
  abdomen.position.set(0, 0.5, -0.44);
  abdomen.castShadow = true;

  // Glowing Cobalt Crystal Cluster on Back
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cobaltMat);
  coreMesh.position.set(0, 0.82, -0.42);
  const sideCrystalL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), cobaltMat);
  sideCrystalL.position.set(-0.2, 0.74, -0.38);
  sideCrystalL.rotation.z = 0.35;
  const sideCrystalR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), cobaltMat);
  sideCrystalR.position.set(0.2, 0.74, -0.38);
  sideCrystalR.rotation.z = -0.35;

  group.add(thorax, abdomen, coreMesh, sideCrystalL, sideCrystalR);

  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.42);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.34), chitinMat);
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.26),
    new THREE.MeshStandardMaterial({ map: mobTextures.caveCrawlerFace, roughness: 0.4 })
  );
  facePlane.position.set(0, 0.02, 0.174);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.1, 0.14);
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), cobaltMat);
  fangL.position.set(-0.14, 0, 0.12);
  fangL.rotation.x = Math.PI / 2;
  const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 4), cobaltMat);
  fangR.position.set(0.14, 0, 0.12);
  fangR.rotation.x = Math.PI / 2;
  jaw.add(fangL, fangR);

  head.add(skull, facePlane, jaw);
  group.add(head);

  const weaponMount = new THREE.Group();
  group.add(weaponMount);
  return { group, head, leftArm, rightArm, leftLeg, rightLeg, jaw, coreMesh, weaponMount };
}

/**
 * Hytale Enchanted Forest Spirit Warden: Luminous forest mystic with glowing cyan
 * stag antlers, amethyst leaf mantle, carved spirit mask, and orbiting arcane orb.
 */
export function createForestSpiritModel(
  shadowTex: THREE.CanvasTexture,
  mobTextures: MobTextureSet
): ArticulatedCharacter {
  const group = new THREE.Group();
  addShadowDisc(group, shadowTex, 0.48);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5b4b7a, roughness: 0.8 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.72 });
  const glowCyanMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xa855f7,
    emissiveIntensity: 0.7,
    roughness: 0.45,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.56, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.18), barkMat);
  lLeg.position.y = -0.28;
  leftLeg.add(lLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.56, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.18), barkMat);
  rLeg.position.y = -0.28;
  rightLeg.add(rLeg);
  group.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.68, 0.3), cloakMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.4), blossomMat);
  mantle.position.y = 1.24;
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowCyanMat);
  coreMesh.position.set(0, 0.98, 0.19);
  group.add(torso, mantle, coreMesh);

  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.76, 0.06), cloakMat);
  cloak.position.set(0, 0.88, -0.18);
  cloak.rotation.x = 0.14;
  group.add(cloak);

  const head = new THREE.Group();
  head.position.set(0, 1.36, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.4), barkMat);
  skull.position.y = 0.22;
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.4),
    new THREE.MeshStandardMaterial({ map: mobTextures.forestSpiritFace, roughness: 0.5 })
  );
  facePlane.position.set(0, 0.22, 0.205);

  // Glowing Crystal Stag Antlers
  const antlerL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), glowCyanMat);
  antlerL.position.set(-0.22, 0.56, 0);
  antlerL.rotation.z = 0.34;
  const branchL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.07), glowCyanMat);
  branchL.position.set(-0.32, 0.64, 0);
  const antlerR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), glowCyanMat);
  antlerR.position.set(0.22, 0.56, 0);
  antlerR.rotation.z = -0.34;
  const branchR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.07), glowCyanMat);
  branchR.position.set(0.32, 0.64, 0);
  head.add(skull, facePlane, antlerL, branchL, antlerR, branchR);
  group.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.2, 0);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), barkMat);
  lArm.position.y = -0.26;
  leftArm.add(lArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.2, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), barkMat);
  rArm.position.y = -0.26;
  rightArm.add(rArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.48, 0.1);
  weaponMount.rotation.x = Math.PI / 2.2;
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowCyanMat);
  orb.position.y = 0.4;
  weaponMount.add(orb);
  rightArm.add(weaponMount);

  group.add(leftArm, rightArm);
  return { group, head, leftArm, rightArm, leftLeg, rightLeg, cloak, coreMesh, weaponMount };
}

export function createCampfireProp(): { group: THREE.Group; flame1: THREE.Mesh; flame2: THREE.Mesh } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), stoneMat);
    stone.position.set(Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45);
    stone.rotation.y = a;
    group.add(stone);
  }

  const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.14), logMat);
  log1.position.y = 0.1;
  log1.rotation.y = 0.4;
  const log2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.14), logMat);
  log2.position.y = 0.14;
  log2.rotation.y = -0.8;
  group.add(log1, log2);

  const flame1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.56, 5),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf97316,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    })
  );
  flame1.position.y = 0.36;

  const flame2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.38, 5),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    })
  );
  flame2.position.set(0.05, 0.32, 0.04);

  group.add(flame1, flame2);
  return { group, flame1, flame2 };
}

export function createTreasureChest(): { group: THREE.Group; lid: THREE.Group; gem: THREE.Mesh } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e21, roughness: 0.8, metalness: 0.08 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.88 });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.48, 0.62), woodMat);
  base.position.y = 0.24;
  base.castShadow = true;
  group.add(base);

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.66), goldMat);
  band.position.y = 0.44;
  group.add(band);

  const lid = new THREE.Group();
  lid.position.set(0, 0.48, -0.31);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.64), woodMat);
  lidBox.position.set(0, 0.12, 0.31);
  lidBox.castShadow = true;
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.68), goldMat);
  lidTrim.position.set(0, 0.06, 0.31);
  const gem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), gemMat);
  gem.position.set(0, 0.02, 0.64);
  lid.add(lidBox, lidTrim, gem);
  group.add(lid);

  return { group, lid, gem };
}

export function createTempleBeaconProp(): {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.25,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.22,
  });

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  crystal.position.y = 3.9;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 20), ringMat);
  ring.position.y = 3.9;
  ring.rotation.x = Math.PI / 2.6;
  group.add(crystal, ring);
  return { group, crystal, ring };
}

export function createPortalVortexProp(colorHex: number): {
  group: THREE.Group;
  plane: THREE.Mesh;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const planeMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.8), planeMat);
  plane.position.y = 2.0;

  const ringMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.08, 6, 18), ringMat);
  ring.position.y = 2.0;
  group.add(plane, ring);
  return { group, plane, ring };
}

export function createQuestMarkerProp(): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  return new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
}

export function createGrassTuftGeometry(tileIndex: 0 | 1 | 2 | 3 = 0): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const w = 0.36;
  const h = 0.68;

  const col = tileIndex % 2;
  const row = Math.floor(tileIndex / 2);
  const pad = 0.015;
  const u0 = col * 0.5 + pad;
  const u1 = (col + 1) * 0.5 - pad;
  const v1 = 1 - row * 0.5 - pad;
  const v0 = 1 - (row + 1) * 0.5 + pad;

  const positions = new Float32Array([
    -w, 0, -w,   w, 0, w,    w, h, w,    -w, h, -w,
    -w, 0, w,    w, 0, -w,   w, h, -w,   -w, h, w,
    -w * 1.15, 0, 0,   w * 1.15, 0, 0,   w * 1.15, h * 0.94, 0,   -w * 1.15, h * 0.94, 0,
  ]);
  const normals = new Float32Array([
    0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
    0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
    0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
  ]);
  const uvs = new Float32Array([
    u0, v0,  u1, v0,  u1, v1,  u0, v1,
    u0, v0,  u1, v0,  u1, v1,  u0, v1,
    u0, v0,  u1, v0,  u1, v1,  u0, v1,
  ]);
  const indices = [
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 9, 10, 8, 10, 11,
  ];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}
