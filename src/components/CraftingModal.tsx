import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Anvil,
  ArrowUpCircle,
  Check,
  Flame,
  FlaskConical,
  Hammer,
  Layers,
  Lock,
  Minus,
  Plus,
  RotateCw,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  BENCH_UPGRADE_COSTS,
  CRAFTING_RECIPES,
  CraftingCategory,
  CraftingRecipe,
  HudSnapshot,
  ItemId,
  ItemRarity,
  ITEMS,
} from '../game/types';
import { createItemShowcaseMesh } from '../game/models';
import { ItemIcon } from './ItemIcon';

interface CraftingModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onCraft: (recipeId: string, quantity: number) => void;
  onUpgradeBench: () => void;
  onEquipItem: (itemId: ItemId) => void;
}

const STATION_TABS: { id: 'all' | CraftingCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'כל העמדות', icon: <Anvil className="h-3.5 w-3.5" /> },
  { id: 'anvil', label: 'סדן הנפח', icon: <Swords className="h-3.5 w-3.5" /> },
  { id: 'arcanist', label: 'הארקאניסט', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'alchemy', label: 'האלכימאי', icon: <FlaskConical className="h-3.5 w-3.5" /> },
  { id: 'builder', label: 'סדנת הבנאי', icon: <Layers className="h-3.5 w-3.5" /> },
];

const RARITY_STYLES: Record<
  ItemRarity,
  { border: string; ring: string; badge: string; label: string; glow: string }
> = {
  common: {
    border: 'border-stone-500/45',
    ring: 'ring-stone-400/40',
    badge: 'bg-stone-700/80 text-stone-200',
    label: 'נפוץ',
    glow: 'bg-stone-500/10',
  },
  uncommon: {
    border: 'border-emerald-400/50',
    ring: 'ring-emerald-400/45',
    badge: 'bg-emerald-500/20 text-emerald-300',
    label: 'משופר',
    glow: 'bg-emerald-500/12',
  },
  rare: {
    border: 'border-cyan-400/55',
    ring: 'ring-cyan-400/50',
    badge: 'bg-cyan-500/20 text-cyan-300',
    label: 'נדיר',
    glow: 'bg-cyan-500/15',
  },
  epic: {
    border: 'border-amber-400/65',
    ring: 'ring-amber-400/60',
    badge: 'bg-amber-500/25 text-amber-200',
    label: 'אפי',
    glow: 'bg-amber-500/15',
  },
};

function getMaxCraftable(recipe: CraftingRecipe, inventory: Record<ItemId, number>): number {
  if (recipe.isSwordUpgrade || recipe.isPickaxeUpgrade) {
    return recipe.ingredients.every((i) => (inventory[i.itemId] || 0) >= i.count) ? 1 : 0;
  }
  let maxTimes = 20;
  for (const ing of recipe.ingredients) {
    const have = inventory[ing.itemId] || 0;
    maxTimes = Math.min(maxTimes, Math.floor(have / ing.count));
  }
  return Math.max(0, maxTimes);
}

/** Interactive 3D Rotating Showcase Stage for Workbench Recipes */
const ItemShowcase3D: React.FC<{ itemId: ItemId; swordTier: number }> = ({ itemId, swordTier }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const holderRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 180;
    const h = mount.clientHeight || 160;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 20);
    camera.position.set(0, 0.25, 2.55);
    camera.lookAt(0, 0.05, 0);

    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x2f3b30, 1.25);
    const key = new THREE.DirectionalLight(0xfff1d6, 1.75);
    key.position.set(2.2, 3.6, 3.2);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-2.4, 1.2, -2.5);
    scene.add(hemi, key, rim);

    // Subtle anvil rune pedestal ring
    const ringGeo = new THREE.TorusGeometry(0.62, 0.02, 6, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd4a24c,
      emissive: 0xb45309,
      emissiveIntensity: 0.65,
    });
    const pedRing = new THREE.Mesh(ringGeo, ringMat);
    pedRing.position.y = -0.62;
    scene.add(pedRing);

    const holder = new THREE.Group();
    scene.add(holder);
    holderRef.current = holder;

    let yaw = 0.45;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.018;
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
    let t = 0;
    const animate = () => {
      t += 0.016;
      if (!dragging) yaw += 0.014;
      holder.rotation.y = yaw;
      holder.position.y = Math.sin(t * 2.2) * 0.04;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
      if (el.parentNode === mount) mount.removeChild(el);
    };
  }, []);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) {
      const child = holder.children[0];
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      holder.remove(child);
    }
    const showcase = createItemShowcaseMesh(itemId, swordTier);
    holder.add(showcase);
  }, [itemId, swordTier]);

  return (
    <div className="relative h-40 w-full overflow-hidden rounded-xl border border-[#c89640]/35 bg-[#091016] sm:h-44">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <span className="pointer-events-none absolute bottom-1.5 left-2 flex items-center gap-1 text-[10px] text-stone-400">
        <RotateCw className="h-2.5 w-2.5" />
        גרור לסיבוב
      </span>
    </div>
  );
};

export const CraftingModal: React.FC<CraftingModalProps> = ({
  hud,
  onClose,
  onCraft,
  onUpgradeBench,
  onEquipItem,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | CraftingCategory>('all');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(CRAFTING_RECIPES[0].id);
  const [quantity, setQuantity] = useState(1);
  const [forgeProgress, setForgeProgress] = useState<number | null>(null);
  const forgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (forgeTimerRef.current !== null) window.clearInterval(forgeTimerRef.current);
    };
  }, []);

  const filteredRecipes = useMemo(() => {
    return CRAFTING_RECIPES.filter((r) => {
      if (activeCategory !== 'all' && r.category !== activeCategory) return false;
      if (onlyCraftable) {
        if (hud.benchTier < r.requiredBenchTier) return false;
        if (getMaxCraftable(r, hud.inventory) <= 0) return false;
      }
      return true;
    });
  }, [activeCategory, onlyCraftable, hud.inventory, hud.benchTier]);

  const selectedRecipe =
    filteredRecipes.find((r) => r.id === selectedRecipeId) ||
    filteredRecipes[0] ||
    CRAFTING_RECIPES[0];

  const isUpgrade = Boolean(selectedRecipe.isSwordUpgrade || selectedRecipe.isPickaxeUpgrade);
  const tierMet = hud.benchTier >= selectedRecipe.requiredBenchTier;
  const maxCraftable = getMaxCraftable(selectedRecipe, hud.inventory);
  const effectiveQty = isUpgrade ? 1 : Math.max(1, Math.min(quantity, Math.max(1, maxCraftable)));
  const canCraftSelected = tierMet && maxCraftable >= (isUpgrade ? 1 : effectiveQty) && forgeProgress === null;
  const rarityStyle = RARITY_STYLES[selectedRecipe.rarity];

  const nextBenchTier = hud.benchTier < 3 ? hud.benchTier + 1 : null;
  const nextBenchCosts = nextBenchTier ? BENCH_UPGRADE_COSTS[nextBenchTier] : null;
  const canUpgradeBench =
    nextBenchCosts !== null &&
    nextBenchCosts.every((c) => (hud.inventory[c.itemId] || 0) >= c.count);

  const inventoryItems = (Object.keys(ITEMS) as ItemId[]).filter(
    (id) => (hud.inventory[id] || 0) > 0
  );

  const ownedCount = hud.inventory[selectedRecipe.resultItem] || 0;

  const handleSelectRecipe = (id: string) => {
    setSelectedRecipeId(id);
    setQuantity(1);
  };

  const triggerForgeWithAnimation = () => {
    if (!canCraftSelected || forgeTimerRef.current !== null) return;
    setForgeProgress(10);
    const start = performance.now();
    const duration = 260;
    forgeTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - start) / duration) * 100));
      setForgeProgress(pct);
      if (pct >= 100) {
        if (forgeTimerRef.current !== null) {
          window.clearInterval(forgeTimerRef.current);
          forgeTimerRef.current = null;
        }
        setForgeProgress(null);
        onCraft(selectedRecipe.id, effectiveQty);
      }
    }, 22);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-[#c89640]/50 bg-[#0d151c] shadow-2xl">
        {/* Top Hytale Workbench Header + Bench Tier Progression */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c89640]/25 bg-[#131f29] px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#c89640]/50 bg-[#1a2936] text-amber-300">
              <Anvil className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-amber-100">
                  סדן אורביס ושולחן היצירה
                </h2>
                <span className="rounded bg-[#d4a24c]/20 px-2 py-0.5 font-mono-num text-[11px] font-bold text-amber-300 ring-1 ring-[#d4a24c]/40">
                  רמה {hud.benchTier}/3
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {[1, 2, 3].map((t) => (
                  <span
                    key={t}
                    className={`h-1.5 w-8 rounded-full transition ${
                      hud.benchTier >= t ? 'bg-amber-400' : 'bg-stone-700'
                    }`}
                  />
                ))}
                <span className="mr-1 text-[11px] text-stone-400">
                  {hud.benchTier === 1
                    ? 'בסיסי · פתח גרזני תוריום ברמה 2'
                    : hud.benchTier === 2
                    ? 'מתקדם · פתח אלת שמש מית׳ריל ברמה 3'
                    : 'דרגת מאסטר · כל המתכונים פתוחים'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nextBenchTier && nextBenchCosts && (
              <button
                type="button"
                disabled={!canUpgradeBench}
                onClick={onUpgradeBench}
                title={nextBenchCosts
                  .map((c) => `${ITEMS[c.itemId].name} ×${c.count}`)
                  .join(' · ')}
                className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition whitespace-nowrap ${
                  canUpgradeBench
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                    : 'cursor-not-allowed border-white/10 bg-[#0e171f] text-stone-400'
                }`}
              >
                <ArrowUpCircle className="h-3.5 w-3.5" />
                <span>שדרג שולחן (רמה {nextBenchTier})</span>
                <span className="font-mono-num text-[10px] opacity-85">
                  ({nextBenchCosts
                    .map((c) => `${hud.inventory[c.itemId] || 0}/${c.count} ${ITEMS[c.itemId].name}`)
                    .join(' · ')})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOnlyCraftable((p) => !p)}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition whitespace-nowrap ${
                onlyCraftable
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>זמינים בלבד</span>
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

        {/* Hytale Station Tabs Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-[#0a1117] px-5 py-2.5">
          {STATION_TABS.map((tab) => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'border-[#d4a24c] bg-[#d4a24c]/20 text-amber-200'
                    : 'border-white/10 bg-[#121d26] text-stone-400 hover:border-white/25 hover:text-stone-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main 2-Pane Hytale Grid + 3D Inspector */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left/Start: Hytale Square Icon-Slot Recipe Catalog Grid */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>קטלוג יצירה ({filteredRecipes.length})</span>
              <span className="font-mono-num">
                חרב +{hud.swordTier} · מכוש +{hud.pickaxeTier}
              </span>
            </div>

            {filteredRecipes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#121c25] py-12 text-center text-xs text-stone-400">
                אין מתכונים זמינים כרגע בקטגוריה זו
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-3">
                {filteredRecipes.map((recipe) => {
                  const maxPossible = getMaxCraftable(recipe, hud.inventory);
                  const unlocked = hud.benchTier >= recipe.requiredBenchTier;
                  const craftable = unlocked && maxPossible > 0;
                  const isSelected = selectedRecipe.id === recipe.id;
                  const rStyle = RARITY_STYLES[recipe.rarity];
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => handleSelectRecipe(recipe.id)}
                      title={recipe.title}
                      className={`group relative flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border p-2 transition ${
                        isSelected
                          ? `border-[#f0bd59] bg-[#1a2936] ring-2 ring-[#f0bd59]/35`
                          : unlocked
                          ? `${rStyle.border} bg-[#111b24] hover:border-white/35 hover:bg-[#172430]`
                          : 'border-white/10 bg-[#0d141b] opacity-65 hover:opacity-90'
                      }`}
                    >
                      <ItemIcon itemId={recipe.resultItem} size={32} />
                      <span className="w-full truncate text-center text-[10px] font-semibold text-stone-200">
                        {ITEMS[recipe.resultItem].name}
                      </span>

                      {/* Tier Lock or Craftable Badge */}
                      {!unlocked ? (
                        <span className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded bg-stone-950/90 px-1 py-0.5 font-mono-num text-[9px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                          <Lock className="h-2.5 w-2.5" />
                          {recipe.requiredBenchTier}
                        </span>
                      ) : craftable ? (
                        <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                      ) : null}

                      {!recipe.isSwordUpgrade && !recipe.isPickaxeUpgrade && recipe.resultCount > 1 && (
                        <span className="absolute bottom-1 left-1 rounded bg-[#0a1015] px-1 font-mono-num text-[9px] font-bold text-amber-300 ring-1 ring-white/15">
                          ×{recipe.resultCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right/End: 3D Weapon/Item Showcase + Ingredients + Forge Progress */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex flex-col gap-3 rounded-xl border border-[#c89640]/35 bg-[#121d27] p-4 shadow-inner">
              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <ItemShowcase3D
                    itemId={selectedRecipe.resultItem}
                    swordTier={hud.swordTier}
                  />
                </div>

                <div className="flex flex-col justify-between gap-2 sm:col-span-7">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-amber-100">
                        {selectedRecipe.title}
                      </h3>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${rarityStyle.badge}`}
                      >
                        {rarityStyle.label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-300">
                      {selectedRecipe.subtitle}
                    </p>
                  </div>

                  {/* Clean Metadata Row */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded bg-white/5 px-2 py-1 text-amber-200">
                      <Flame className="h-3 w-3 text-amber-400" />
                      {selectedRecipe.statLabel}
                    </span>
                    <span className="rounded bg-white/5 px-2 py-1 text-stone-300">
                      {selectedRecipe.stationLabel}
                    </span>
                    {!tierMet && (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2 py-1 font-semibold text-rose-300">
                        <Lock className="h-3 w-3" />
                        דורש שולחן רמה {selectedRecipe.requiredBenchTier}
                      </span>
                    )}
                  </div>

                  {ownedCount > 0 && !isUpgrade && (
                    <button
                      type="button"
                      onClick={() => onEquipItem(selectedRecipe.resultItem)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      <span>ברשותך ×{ownedCount} · צייד בסרגל</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Ingredients Slots */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-stone-300">חומרי גלם נדרשים</span>
                <div className="grid gap-2 sm:grid-cols-3">
                  {selectedRecipe.ingredients.map((ing) => {
                    const needed = ing.count * effectiveQty;
                    const have = hud.inventory[ing.itemId] || 0;
                    const ok = have >= needed;
                    return (
                      <div
                        key={ing.itemId}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                          ok
                            ? 'border-emerald-500/30 bg-[#0e1a20]'
                            : 'border-rose-500/35 bg-rose-950/20'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ItemIcon itemId={ing.itemId} size={22} />
                          <span className="truncate text-xs font-medium text-stone-200">
                            {ITEMS[ing.itemId].name}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 font-mono-num text-xs font-bold ${
                            ok ? 'text-emerald-300' : 'text-rose-400'
                          }`}
                        >
                          {have}/{needed}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Forge Progress Bar (visible during creation) */}
              {forgeProgress !== null && (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-amber-200">
                    <span>מחשל בסדן...</span>
                    <span className="font-mono-num">{forgeProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-900 ring-1 ring-amber-400/30">
                    <div
                      className="h-full bg-gradient-to-l from-amber-300 via-amber-500 to-orange-500 transition-all duration-75"
                      style={{ width: `${forgeProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Quantity Stepper + Forge Action Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                {!isUpgrade ? (
                  <div className="flex items-center gap-1.5">
                    <span className="ml-1 text-xs text-stone-400">כמות:</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0c1318] text-stone-200 hover:bg-[#192734]"
                      aria-label="הפחת כמות"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono-num text-sm font-bold text-amber-200">
                      {effectiveQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(Math.max(1, maxCraftable), q + 1))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0c1318] text-stone-200 hover:bg-[#192734]"
                      aria-label="הגדל כמות"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={maxCraftable <= 1}
                      onClick={() => setQuantity(Math.max(1, maxCraftable))}
                      className="mr-1 rounded-md border border-white/10 bg-[#0c1318] px-2.5 py-1.5 text-[11px] font-semibold text-stone-300 hover:bg-[#192734] disabled:opacity-40"
                    >
                      מקס ({maxCraftable})
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-amber-200/90">שדרוג תמידי לציוד האישי שלך</div>
                )}

                <button
                  type="button"
                  disabled={!canCraftSelected}
                  onClick={triggerForgeWithAnimation}
                  className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold shadow-lg transition whitespace-nowrap ${
                    canCraftSelected
                      ? 'bg-gradient-to-b from-[#f0bd59] to-[#c98a2c] text-stone-950 hover:from-[#f7cd74] hover:to-[#d99834]'
                      : 'cursor-not-allowed bg-stone-800 text-stone-500'
                  }`}
                >
                  <Hammer className="h-4 w-4" />
                  <span>
                    {!tierMet
                      ? `נדרש שולחן רמה ${selectedRecipe.requiredBenchTier}`
                      : selectedRecipe.isSwordUpgrade
                      ? `חשל חרב רמה ${hud.swordTier + 1}`
                      : selectedRecipe.isPickaxeUpgrade
                      ? `שדרג מכוש רמה ${hud.pickaxeTier + 1}`
                      : `חשל וצור ×${selectedRecipe.resultCount * effectiveQty}`}
                  </span>
                </button>
              </div>
            </div>

            {/* Backpack Grid */}
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#101922] p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-sky-200">
                  תרמיל הציוד (לחץ להצבה מיידית בסרגל)
                </h4>
                <span className="font-mono-num text-[11px] text-stone-400">
                  {inventoryItems.length} סוגי פריטים
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {inventoryItems.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onEquipItem(id)}
                    title={ITEMS[id].description}
                    className="group relative flex flex-col items-center gap-1 rounded-lg border border-white/10 bg-[#15222d] p-2 text-center transition hover:border-[#d4a24c]/60 hover:bg-[#1b2c3a]"
                  >
                    <ItemIcon itemId={id} size={24} />
                    <span className="w-full truncate text-[10px] font-medium text-stone-200">
                      {ITEMS[id].name}
                    </span>
                    <span className="absolute left-1.5 top-1 font-mono-num text-[10px] font-bold text-amber-300">
                      {hud.inventory[id]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
