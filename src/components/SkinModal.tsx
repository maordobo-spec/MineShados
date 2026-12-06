import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, Dices, RotateCw, Shirt, Sparkles, Wind, X } from 'lucide-react';
import {
  CHARACTER_PALETTES,
  CharacterConfig,
  CLOAK_STYLE_OPTIONS,
  EYE_STYLE_OPTIONS,
  FACIAL_DETAIL_OPTIONS,
  HEADGEAR_OPTIONS,
  presetToCharacterConfig,
  SkinDef,
  SkinId,
  SKINS,
  TORSO_STYLE_OPTIONS,
} from '../game/types';
import { applyCharacterCustomization, createPlayerModel } from '../game/models';
import { createDynamicCharacterTextures } from '../game/textures';

export const SkinAvatarPreview: React.FC<{ skin: SkinDef; size?: number }> = ({
  skin,
  size = 56,
}) => {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M14 34L50 34L54 60H10L14 34Z" fill={skin.cloakColor} />
      <rect x="18" y="34" width="28" height="24" rx="3" fill={skin.primaryColor} />
      <rect x="12" y="33" width="10" height="9" rx="2" fill={skin.metalColor} />
      <rect x="42" y="33" width="10" height="9" rx="2" fill={skin.metalColor} />
      <rect x="18" y="48" width="28" height="5" fill={skin.secondaryColor} />
      <rect x="28" y="47" width="8" height="7" rx="1" fill={skin.accentColor} />
      <rect x="20" y="14" width="24" height="22" rx="3" fill={skin.skinTone} />

      {skin.id === 'creeper_hero' ? (
        <>
          <rect x="23" y="21" width="6" height="6" fill="#090d08" />
          <rect x="35" y="21" width="6" height="6" fill="#090d08" />
          <rect x="29" y="27" width="6" height="3" fill="#090d08" />
          <rect x="26" y="30" width="12" height="5" fill="#090d08" />
        </>
      ) : (
        <>
          <rect x="23" y="22" width="6" height="5" fill="#ffffff" />
          <rect x="35" y="22" width="6" height="5" fill="#ffffff" />
          <rect x="25" y="22" width="4" height="5" fill={skin.eyeColor} />
          <rect x="36" y="22" width="4" height="5" fill={skin.eyeColor} />
          <rect x="25" y="23" width="2" height="2" fill="#ffffff" />
          <rect x="36" y="23" width="2" height="2" fill="#ffffff" />
        </>
      )}

      {skin.id === 'classic_builder' && (
        <rect x="26" y="31" width="12" height="4" fill="#4a2a18" />
      )}

      {(skin.headgear === 'hair' || skin.headgear === 'steve' || skin.headgear === 'alex' || skin.headgear === 'spiky') && (
        <>
          <rect x="19" y="12" width="26" height="7" rx="2" fill={skin.hairColor} />
          {skin.headgear === 'alex' && (
            <rect x="15" y="18" width="5" height="16" rx="2" fill={skin.hairColor} />
          )}
        </>
      )}
      {skin.headgear === 'helm' && (
        <>
          <rect x="18" y="11" width="28" height="10" rx="2" fill={skin.metalColor} />
          <rect x="29" y="4" width="6" height="9" rx="1" fill={skin.cloakColor} />
          <rect x="20" y="19" width="24" height="4" fill={skin.accentColor} />
        </>
      )}
      {skin.headgear === 'hood' && (
        <>
          <path d="M17 18L32 5L47 18V22H17V18Z" fill={skin.cloakColor} />
          <rect x="19" y="18" width="26" height="3" fill={skin.accentColor} />
        </>
      )}
      {skin.headgear === 'creeper' && (
        <rect x="18" y="12" width="28" height="6" rx="2" fill={skin.cloakColor} />
      )}
      {skin.headgear === 'mask' && (
        <>
          <rect x="18" y="11" width="28" height="10" rx="2" fill={skin.cloakColor} />
          <rect x="21" y="28" width="22" height="8" rx="1" fill="#e7d8b9" />
        </>
      )}
      {skin.headgear === 'sprout' && (
        <>
          <rect x="18" y="12" width="28" height="8" rx="2" fill="#4ca647" />
          <path d="M32 3L37 12H27L32 3Z" fill="#86efac" />
        </>
      )}
    </svg>
  );
};

/** Interactive 3D Orbitable Hytale Dressing-Room Pedestal Stage */
const Character3DViewport: React.FC<{
  config: CharacterConfig;
  showGlider: boolean;
}> = ({ config, showGlider }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modelRef = useRef<ReturnType<typeof createPlayerModel> | null>(null);
  const gliderRef = useRef(showGlider);
  gliderRef.current = showGlider;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 280;
    const h = mount.clientHeight || 320;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 30);
    camera.position.set(0, 1.32, 3.65);
    camera.lookAt(0, 1.0, 0);

    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x3a4a35, 1.15);
    const key = new THREE.DirectionalLight(0xfff1d6, 1.55);
    key.position.set(2.5, 4.5, 3.5);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rim.position.set(-2.5, 2.0, -3.0);
    scene.add(hemi, key, rim);

    // Pedestal rune disc
    const pedGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.14, 18);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.45,
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.07;
    const ringGeo = new THREE.TorusGeometry(0.97, 0.025, 6, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
    });
    const pedRing = new THREE.Mesh(ringGeo, ringMat);
    pedRing.position.y = 0.01;
    scene.add(pedestal, pedRing);

    const dynTextures = createDynamicCharacterTextures(config);
    const model = createPlayerModel(null, dynTextures);
    applyCharacterCustomization(model, config);
    if (model.swordMesh) model.swordMesh.visible = true;
    if (model.daggersMesh) model.daggersMesh.visible = false;
    if (model.battleaxeMesh) model.battleaxeMesh.visible = false;
    if (model.maceMesh) model.maceMesh.visible = false;
    if (model.pickaxeMesh) model.pickaxeMesh.visible = false;
    if (model.lanternMesh) model.lanternMesh.visible = false;
    if (model.blockMesh) model.blockMesh.visible = false;
    if (model.bowMesh) model.bowMesh.visible = false;
    if (model.staffMesh) model.staffMesh.visible = false;
    scene.add(model.group);
    modelRef.current = model;

    let yaw = 0.35;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.014;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf = 0;
    const start = performance.now();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = (performance.now() - start) / 1000;
      if (!dragging) yaw += 0.0065;
      model.group.rotation.y = yaw;
      model.leftArm.rotation.x = Math.sin(t * 2) * 0.08;
      model.rightArm.rotation.x = -0.25 + Math.cos(t * 2) * 0.06;
      if (model.cloak) model.cloak.rotation.x = 0.14 + Math.sin(t * 3) * 0.04;
      if (model.gliderMesh) model.gliderMesh.visible = gliderRef.current;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dynTextures.face.dispose();
      dynTextures.torso.dispose();
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
    // Intentionally mount WebGL preview once; config updates happen smoothly via ref below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (modelRef.current) {
      applyCharacterCustomization(modelRef.current, config);
    }
  }, [config]);

  return (
    <div
      ref={mountRef}
      className="relative h-64 w-full cursor-grab overflow-hidden rounded-xl bg-gradient-to-b from-[#172633] via-[#101a24] to-[#0b1218] active:cursor-grabbing sm:h-72"
      title="גררו לסיבוב 360°"
    />
  );
};

interface SkinModalProps {
  characterConfig: CharacterConfig;
  onUpdateConfig: (cfg: CharacterConfig) => void;
  onSelectPreset: (skinId: SkinId) => void;
  onClose: () => void;
}

type StudioTab = 'presets' | 'head' | 'face' | 'outfit' | 'cloak';

export const SkinModal: React.FC<SkinModalProps> = ({
  characterConfig,
  onUpdateConfig,
  onSelectPreset,
  onClose,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>('head');
  const [packFilter, setPackFilter] = useState<'all' | 'bedrock' | 'hytale'>('all');
  const [showGlider, setShowGlider] = useState(false);

  const allSkins = Object.values(SKINS);
  const filteredSkins = allSkins.filter((s) => {
    if (packFilter === 'bedrock') return s.packLabel.includes('בדרוק');
    if (packFilter === 'hytale') return s.packLabel.includes('הייטל');
    return true;
  });

  const patch = (partial: Partial<CharacterConfig>) => {
    onUpdateConfig({ ...characterConfig, ...partial, presetId: 'custom' });
  };

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    onUpdateConfig({
      presetId: 'custom',
      skinTone: pick(CHARACTER_PALETTES.skinTones.slice(0, 5)).hex,
      hairColor: pick(CHARACTER_PALETTES.hairColors).hex,
      eyeColor: pick(CHARACTER_PALETTES.eyeColors).hex,
      eyeStyle: pick(EYE_STYLE_OPTIONS.slice(0, 3)).id,
      facialDetail: pick(FACIAL_DETAIL_OPTIONS).id,
      headgear: pick(HEADGEAR_OPTIONS).id,
      torsoStyle: pick(TORSO_STYLE_OPTIONS).id,
      primaryColor: pick(CHARACTER_PALETTES.outfitColors).hex,
      secondaryColor: pick(['#5c3a21', '#1e293b', '#34469c', '#18181b', '#3b2414']),
      cloakStyle: pick(CLOAK_STYLE_OPTIONS).id,
      cloakColor: pick(CHARACTER_PALETTES.cloakColors).hex,
      metalColor: pick(['#94a3b8', '#f59e0b', '#64748b', '#38bdf8']),
      accentColor: pick(['#fbbf24', '#38bdf8', '#86efac', '#e879f9', '#f87171']),
    });
  };

  const activePresetName =
    characterConfig.presetId !== 'custom' ? SKINS[characterConfig.presetId].name : 'עיצוב אישי של אורביס';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#d4a24c]/40 bg-[#0e151b] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#131d26] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d4a24c]/40 bg-[#d4a24c]/15 text-amber-300">
              <Shirt className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-amber-100">
                מעצב הדמות של הייטל · אורביס
              </h2>
              <p className="text-xs text-stone-400">
                {activePresetName} · שילוב חופשי של שיער, קסדות, עיניים, שריון וגלימות בתלת-ממד
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 whitespace-nowrap"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>דמות אקראית</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-stone-300 transition hover:bg-white/10 hover:text-white"
              aria-label="סגור"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Live 3D Stage + Modular Hytale Slot Panels */}
        <div className="grid flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* 3D Rotating Character Stage */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#121c25] p-4 lg:col-span-4">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span className="flex items-center gap-1.5">
                <RotateCw className="h-3.5 w-3.5 text-amber-300" />
                <span>גררו לסיבוב 360°</span>
              </span>
              <button
                type="button"
                onClick={() => setShowGlider((g) => !g)}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                  showGlider
                    ? 'bg-amber-400 text-stone-950'
                    : 'bg-white/8 text-stone-300 hover:bg-white/15'
                }`}
              >
                <Wind className="h-3 w-3" />
                <span>דאון כנפיים</span>
              </button>
            </div>

            <Character3DViewport config={characterConfig} showGlider={showGlider} />

            <div className="text-center">
              <h3 className="text-base font-bold text-amber-100">{activePresetName}</h3>
              <p className="mt-0.5 text-xs text-stone-400">
                נשמר אוטומטית · מתעדכן מיד במשחק ובגוף ראשון
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#f0bd59] to-[#c98a2c] px-4 py-2.5 text-xs font-bold text-stone-950 shadow transition hover:brightness-105 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>שמור וחזור למשחק</span>
            </button>
          </div>

          {/* Right/Main Customization Tabs & Controls */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0b1116] p-1">
              {[
                { id: 'head', label: 'שיער וקסדות' },
                { id: 'face', label: 'פנים ועיניים' },
                { id: 'outfit', label: 'חולצה ושריון' },
                { id: 'cloak', label: 'גלימה ועיטור' },
                { id: 'presets', label: 'דמויות מוכנות (8)' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStudioTab(t.id as StudioTab)}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    studioTab === t.id
                      ? 'bg-[#d4a24c] text-stone-950 shadow-sm'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {studioTab === 'head' && (
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#121c25] p-4">
                <div>
                  <h4 className="mb-2.5 text-xs font-bold text-amber-200">סגנון שיער או כיסוי ראש</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {HEADGEAR_OPTIONS.map((opt) => {
                      const active = characterConfig.headgear === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patch({ headgear: opt.id })}
                          className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                            active
                              ? 'border-[#f5c451] bg-[#1e2e3d] text-amber-100'
                              : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2.5 text-xs font-bold text-amber-200">צבע שיער וגבות</h4>
                  <div className="flex flex-wrap gap-2.5">
                    {CHARACTER_PALETTES.hairColors.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ hairColor: sw.hex })}
                        title={sw.label}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                          characterConfig.hairColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {studioTab === 'face' && (
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#121c25] p-4">
                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">גוון עור</h4>
                  <div className="flex flex-wrap gap-2">
                    {CHARACTER_PALETTES.skinTones.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ skinTone: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                          characterConfig.skinTone === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-bold text-amber-200">סגנון עיניים</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {EYE_STYLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patch({ eyeStyle: opt.id })}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                            characterConfig.eyeStyle === opt.id
                              ? 'border-[#f5c451] bg-[#1e2e3d] text-amber-100'
                              : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-2 text-xs font-bold text-amber-200">זקן וצבעי מלחמה</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {FACIAL_DETAIL_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patch({ facialDetail: opt.id })}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                            characterConfig.facialDetail === opt.id
                              ? 'border-[#f5c451] bg-[#1e2e3d] text-amber-100'
                              : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">צבע עיניים</h4>
                  <div className="flex flex-wrap gap-2">
                    {CHARACTER_PALETTES.eyeColors.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ eyeColor: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                          characterConfig.eyeColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {studioTab === 'outfit' && (
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#121c25] p-4">
                <div>
                  <h4 className="mb-2.5 text-xs font-bold text-amber-200">דגם טוניקה / שריון</h4>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {TORSO_STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch({ torsoStyle: opt.id })}
                        className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                          characterConfig.torsoStyle === opt.id
                            ? 'border-[#f5c451] bg-[#1e2e3d] text-amber-100'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">צבע חולצה / שריון</h4>
                  <div className="flex flex-wrap gap-2">
                    {CHARACTER_PALETTES.outfitColors.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ primaryColor: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                          characterConfig.primaryColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">צבע מכנסיים וחגורה</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'עור חום', hex: '#5c3a21' },
                      { label: 'ג׳ינס בדרוק', hex: '#34469c' },
                      { label: 'צפחה כהה', hex: '#1f2937' },
                      { label: 'ירוק זית', hex: '#3f6212' },
                      { label: 'שחור אאוטלנדר', hex: '#18181b' },
                    ].map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ secondaryColor: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                          characterConfig.secondaryColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {studioTab === 'cloak' && (
              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#121c25] p-4">
                <div>
                  <h4 className="mb-2.5 text-xs font-bold text-amber-200">גלימה וצעיף כתפיים</h4>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {CLOAK_STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch({ cloakStyle: opt.id })}
                        className={`rounded-lg border px-3 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                          characterConfig.cloakStyle === opt.id
                            ? 'border-[#f5c451] bg-[#1e2e3d] text-amber-100'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">צבע גלימה ונוצה</h4>
                  <div className="flex flex-wrap gap-2">
                    {CHARACTER_PALETTES.cloakColors.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ cloakColor: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                          characterConfig.cloakColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold text-amber-200">מתכת כתפיות ואבזם</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'פלדה כסופה', hex: '#94a3b8' },
                      { label: 'זהב שמש', hex: '#f59e0b' },
                      { label: 'תכלת רונות', hex: '#38bdf8' },
                      { label: 'ירוק טבע', hex: '#84cc16' },
                    ].map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => patch({ metalColor: sw.hex, accentColor: sw.hex })}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                          characterConfig.metalColor === sw.hex
                            ? 'border-[#f5c451] bg-white/10 text-white'
                            : 'border-white/10 bg-[#0d151c] text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded border border-white/30"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span className="whitespace-nowrap">{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {studioTab === 'presets' && (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#121c25] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-300">
                    תבניות מוכנות (ניתן לערוך כל חלק אחרי הבחירה)
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#0b1116] p-1">
                    {[
                      { id: 'all', label: 'הכל' },
                      { id: 'hytale', label: 'הייטל' },
                      { id: 'bedrock', label: 'בדרוק' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPackFilter(f.id as 'all' | 'bedrock' | 'hytale')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                          packFilter === f.id
                            ? 'bg-[#d4a24c] text-stone-950'
                            : 'text-stone-400 hover:text-stone-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {filteredSkins.map((skin) => {
                    const active = characterConfig.presetId === skin.id;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => {
                          onSelectPreset(skin.id);
                          onUpdateConfig(presetToCharacterConfig(skin.id));
                        }}
                        className={`flex flex-col items-center justify-between gap-2 rounded-xl border p-3 text-center transition ${
                          active
                            ? 'border-[#f5c451] bg-[#1a2936]'
                            : 'border-white/10 bg-[#0d151c] hover:border-white/25'
                        }`}
                      >
                        <div className="relative flex h-16 w-16 items-center justify-center rounded-lg bg-[#0b1116]">
                          <SkinAvatarPreview skin={skin} size={56} />
                          {active && (
                            <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-stone-950">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <div className="w-full">
                          <div className="truncate text-xs font-bold text-stone-100">{skin.name}</div>
                          <div className="truncate text-[10px] text-stone-400">{skin.packLabel}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
