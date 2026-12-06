import React from 'react';
import {
  Backpack,
  Camera,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  Shirt,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FloatingText, HudSnapshot, ITEMS, SKINS } from '../game/types';
import { ItemIcon } from './ItemIcon';
import { SkinAvatarPreview } from './SkinModal';

interface GameHUDProps {
  hud: HudSnapshot;
  floatingTexts: FloatingText[];
  isMuted: boolean;
  hudCollapsed: boolean;
  onSelectSlot: (index: number) => void;
  onOpenCrafting: () => void;
  onOpenSkins: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onToggleHudCollapsed: () => void;
}

function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  floatingTexts,
  isMuted,
  hudCollapsed,
  onSelectSlot,
  onOpenCrafting,
  onOpenSkins,
  onToggleCamera,
  onToggleMute,
  onOpenMenu,
  onToggleHudCollapsed,
}) => {
  const activeSlot = hud.hotbar[hud.selectedSlot];
  const activeItemDef = activeSlot ? ITEMS[activeSlot.itemId] : null;
  const activeSkin = SKINS[hud.skinId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / hud.maxMana) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / hud.xpToNext) * 100));

  // Compass bearing markers (-90..+90 deg visible window)
  const lookYaw = hud.playerYaw;
  const templeAngle = Math.atan2(-(48.5 - hud.playerCoords.x), -(44.5 - hud.playerCoords.z));
  const campAngle = Math.atan2(-(26.5 - hud.playerCoords.x), -(30.5 - hud.playerCoords.z));
  const desertAngle = Math.atan2(-(57.5 - hud.playerCoords.x), -(12.5 - hud.playerCoords.z));
  const boreaAngle = Math.atan2(-(14.5 - hud.playerCoords.x), -(13.5 - hud.playerCoords.z));
  const enchantedAngle = Math.atan2(-(70.5 - hud.playerCoords.x), -(68.5 - hud.playerCoords.z));
  const caveAngle = Math.atan2(-(28.5 - hud.playerCoords.x), -(37.5 - hud.playerCoords.z));

  const compassPoints = [
    { label: 'צ', angle: 0, color: 'text-amber-300 font-bold' },
    { label: 'מז', angle: -Math.PI / 2, color: 'text-stone-300' },
    { label: 'ד', angle: Math.PI, color: 'text-stone-300' },
    { label: 'מע', angle: Math.PI / 2, color: 'text-stone-300' },
    { label: 'מקדש', angle: templeAngle, color: 'text-cyan-300 font-semibold' },
    { label: 'דיונות', angle: desertAngle, color: 'text-orange-300 font-semibold' },
    { label: 'בוראה', angle: boreaAngle, color: 'text-sky-200 font-semibold' },
    { label: 'יער קסום', angle: enchantedAngle, color: 'text-fuchsia-300 font-semibold' },
    { label: 'מערות', angle: caveAngle, color: 'text-stone-200 font-semibold' },
    { label: 'מחנה', angle: campAngle, color: 'text-emerald-300 font-semibold' },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Floating Damage / Heal Numbers */}
      {floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="damage-float pointer-events-none absolute font-mono-num text-base font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
          style={{ left: `${ft.x}px`, top: `${ft.y}px`, color: ft.color }}
        >
          {ft.text}
        </div>
      ))}

      {/* Top Row: Hero Vitals (Start/Right), Compass (Center), Action Toolbar (End/Left) */}
      {!hudCollapsed && (
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="flex flex-col items-start gap-2">
            {/* Ornate Hytale Hero Vitals Card */}
            <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#d4a24c]/35 bg-[#0c1318]/92 px-3.5 py-2.5 shadow-xl">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#d4a24c]/40 bg-[#142029]">
                <SkinAvatarPreview skin={activeSkin} size={42} />
                <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded bg-[#d4a24c] px-1 font-mono-num text-[11px] font-bold text-stone-950">
                  {hud.level}
                </span>
              </div>

              <div className="flex w-52 flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-100 truncate">{activeSkin.name}</span>
                  <span className="font-mono-num text-amber-300">ניקוד {hud.score}</span>
                </div>

                {/* HP */}
                <div className="flex items-center gap-2">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-sm bg-stone-900 ring-1 ring-white/10">
                    <div
                      className="h-full bg-gradient-to-l from-rose-500 to-red-600 transition-all duration-150"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <span className="w-11 text-left font-mono-num text-[10px] text-rose-200">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>

                {/* Stamina + Mana split */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="h-1.5 overflow-hidden rounded-sm bg-stone-900 ring-1 ring-white/10">
                    <div
                      className="h-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all duration-100"
                      style={{ width: `${stamPct}%` }}
                    />
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-sm bg-stone-900 ring-1 ring-white/10">
                    <div
                      className="h-full bg-gradient-to-l from-cyan-400 to-sky-500 transition-all duration-100"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                </div>

                {/* XP bar */}
                <div className="h-1 w-full overflow-hidden rounded-sm bg-stone-900/90">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>

            {hud.questInfo && (
              <div className="pointer-events-none hidden w-64 flex-col gap-0.5 rounded-xl border border-[#d4a24c]/30 bg-[#0c1318]/86 px-3 py-2 shadow-lg sm:flex">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  משימת אורביס
                </span>
                <span className="text-xs font-semibold text-stone-100">{hud.questInfo.title}</span>
                <span
                  className={`text-[11px] ${
                    hud.questInfo.completed ? 'text-emerald-300' : 'text-stone-400'
                  }`}
                >
                  {hud.questInfo.progressLabel}
                </span>
              </div>
            )}
          </div>

          {/* Top-Center Hytale Compass & Biome Strip */}
          <div className="hidden flex-col items-center gap-1.5 md:flex">
            <div
              dir="ltr"
              className="relative flex h-8 w-80 items-center justify-center overflow-hidden rounded-lg border border-[#d4a24c]/30 bg-[#0c1318]/90 px-3 shadow-lg"
            >
              <div className="absolute top-0 h-1.5 w-0.5 bg-amber-400" />
              {compassPoints.map((pt) => {
                const diff = normalizeAngle(pt.angle - lookYaw);
                if (Math.abs(diff) > Math.PI * 0.55) return null;
                const pct = 50 - (diff / (Math.PI * 0.55)) * 46;
                return (
                  <span
                    key={pt.label}
                    className={`absolute text-[11px] whitespace-nowrap ${pt.color}`}
                    style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
                  >
                    {pt.label}
                  </span>
                );
              })}
            </div>
            <div className="flex items-center gap-2 rounded-md bg-[#0c1318]/85 px-3 py-0.5 text-[11px] text-stone-300">
              <Compass className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-medium text-amber-100">{hud.biomeName}</span>
              <span className="text-stone-500">·</span>
              <span>{hud.timeOfDayLabel}</span>
            </div>

            {hud.bossInfo && (
              <div className="mt-1 flex w-80 flex-col gap-1 rounded-xl border border-rose-500/45 bg-[#120b0e]/92 px-3.5 py-2 shadow-xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-rose-200">{hud.bossInfo.name}</span>
                  <span className="font-mono-num text-[11px] text-rose-300">
                    {hud.bossInfo.hp}/{hud.bossInfo.maxHp}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-stone-950 ring-1 ring-rose-500/30">
                  <div
                    className="h-full bg-gradient-to-l from-amber-500 via-rose-500 to-red-600 transition-all duration-150"
                    style={{ width: `${Math.max(0, Math.min(100, (hud.bossInfo.hp / hud.bossInfo.maxHp) * 100))}%` }}
                  />
                </div>
                <span className="text-center text-[10px] text-amber-200/80">{hud.bossInfo.title}</span>
              </div>
            )}
          </div>

          {/* Top-Left Action Bar */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSkins}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-[#d4a24c]/35 bg-[#0c1318]/92 px-3 text-xs font-semibold text-amber-200 transition hover:border-[#d4a24c]/70 hover:bg-[#16222b] whitespace-nowrap shrink-0"
              title="בחירת סקין (K)"
            >
              <Shirt className="h-4 w-4 text-amber-300" />
              <span>סקינים (K)</span>
            </button>
            <button
              type="button"
              onClick={onOpenCrafting}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0c1318]/92 px-3 text-xs font-medium text-stone-100 transition hover:border-white/30 hover:bg-[#16222b] whitespace-nowrap shrink-0"
              title="שולחן יצירה (E)"
            >
              <Backpack className="h-4 w-4 text-emerald-300" />
              <span>יצירה (E)</span>
            </button>
            <button
              type="button"
              onClick={onToggleCamera}
              className="flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0c1318]/92 px-3 text-xs font-medium text-stone-200 transition hover:bg-[#16222b] whitespace-nowrap shrink-0"
              title="החלף מצלמה (V)"
            >
              <Camera className="h-4 w-4 text-sky-300" />
              <span>{hud.cameraMode === 'third' ? 'גוף 3' : 'גוף 1'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#0c1318]/92 text-stone-200 transition hover:bg-[#16222b]"
              aria-label={isMuted ? 'בטל השתקה' : 'השתק צליל'}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-300" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleHudCollapsed}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#0c1318]/92 text-stone-200 transition hover:bg-[#16222b]"
              title="מצב נקי (H)"
              aria-label="הסתר ממשק"
            >
              <EyeOff className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#0c1318]/92 text-stone-200 transition hover:bg-[#16222b]"
              title="פקדים ותפריט"
              aria-label="פקדים ותפריט"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {hudCollapsed && (
        <div className="pointer-events-auto fixed left-4 top-4">
          <button
            type="button"
            onClick={onToggleHudCollapsed}
            className="flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#0c1318]/90 px-3 text-xs font-medium text-stone-200 hover:bg-[#16222b]"
          >
            <Eye className="h-4 w-4" />
            <span>הצג ממשק (H)</span>
          </button>
        </div>
      )}

      {/* Center Crosshair & Target Readout */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center">
        <div className="relative flex items-center justify-center">
          <div className="h-1.5 w-1.5 rotate-45 bg-amber-200 shadow-[0_0_5px_rgba(0,0,0,0.95)]" />
          <div className="absolute h-4 w-[1.5px] bg-white/45" />
          <div className="absolute h-[1.5px] w-4 bg-white/45" />
        </div>

        {hud.miningProgress > 0 && (
          <div className="mt-4 h-1.5 w-24 overflow-hidden rounded-full bg-black/75 ring-1 ring-amber-300/35">
            <div
              className="h-full bg-amber-400 transition-all duration-75"
              style={{ width: `${Math.round(hud.miningProgress * 100)}%` }}
            />
          </div>
        )}

        {hud.targetMobInfo ? (
          <div className="mt-4 flex flex-col items-center gap-1 rounded-lg border border-white/12 bg-[#0c1318]/90 px-3 py-1.5 shadow">
            <span
              className={`text-xs font-semibold ${
                hud.targetMobInfo.hostile ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {hud.targetMobInfo.name}
            </span>
            <div className="h-1.5 w-28 overflow-hidden rounded bg-stone-900">
              <div
                className={`h-full ${hud.targetMobInfo.hostile ? 'bg-rose-500' : 'bg-emerald-400'}`}
                style={{ width: `${(hud.targetMobInfo.hp / hud.targetMobInfo.maxHp) * 100}%` }}
              />
            </div>
          </div>
        ) : hud.targetBlockName && !hudCollapsed ? (
          <div className="mt-4 rounded bg-[#0c1318]/80 px-2.5 py-0.5 text-[11px] font-medium text-stone-200">
            {hud.targetBlockName}
          </div>
        ) : null}

        {hud.nearChestPrompt && (
          <div className="mt-2 rounded-lg border border-[#d4a24c]/50 bg-[#0c1318]/92 px-3 py-1 text-xs font-semibold text-amber-200 shadow">
            {hud.nearChestPrompt}
          </div>
        )}

        {hud.nearPortalPrompt && (
          <div className="mt-2 rounded-lg border border-cyan-400/55 bg-[#0a1822]/94 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 shadow-lg">
            {hud.nearPortalPrompt}
          </div>
        )}

        {hud.nearElderPrompt && (
          <div className="mt-2 rounded-lg border border-emerald-400/55 bg-[#0b1a14]/94 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 shadow-lg">
            {hud.nearElderPrompt}
          </div>
        )}

        {hud.nearCampfirePrompt && (
          <div className="mt-2 rounded-lg border border-amber-400/50 bg-[#1a110a]/92 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-lg">
            {hud.nearCampfirePrompt}
          </div>
        )}

        {hud.isGliding && (
          <div className="mt-3 rounded-lg border border-sky-400/50 bg-[#0b1620]/90 px-3 py-1 text-xs font-semibold text-sky-200 shadow">
            דאון הכנפיים פעיל · דואים מעל אורביס
          </div>
        )}
      </div>

      {/* Hytale Infinite Player-Centered Minimap */}
      {!hudCollapsed && (() => {
        const px = hud.playerCoords.x;
        const pz = hud.playerCoords.z;
        const cell = 10;
        const baseX = Math.floor(px / cell) * cell;
        const baseZ = Math.floor(pz / cell) * cell;
        const cells: { x: number; z: number; fill: string }[] = [];
        for (let gx = -5; gx <= 5; gx++) {
          for (let gz = -5; gz <= 5; gz++) {
            const wx = baseX + gx * cell;
            const wz = baseZ + gz * cell;
            let fill = '#2f6b3c';
            if (wx >= -6 && wx <= 96 && wz >= -6 && wz <= 96) {
              if (wx <= 24 && wz <= 23) fill = '#cbd5e1';
              else if (wx >= 47 && wz <= 31) fill = '#d9b26f';
              else if (wx >= 56 && wz >= 46) fill = '#5b21b6';
              else if (wx > 39 && wz < 34) fill = '#b45309';
            } else {
              const t = (Math.sin(wx * 0.022 + 1.3) + Math.cos(wz * 0.022 - 0.9)) * 0.25 + 0.5;
              const m = (Math.sin(wx * 0.019 - 2.1) + Math.cos(wz * 0.021 + 1.7)) * 0.25 + 0.5;
              if (t < 0.34) fill = '#cbd5e1';
              else if (t > 0.66) fill = '#d9b26f';
              else if (m > 0.62) fill = '#5b21b6';
              else if (m > 0.48) fill = '#b45309';
            }
            cells.push({ x: wx - px, z: wz - pz, fill });
          }
        }
        return (
          <div className="pointer-events-none fixed bottom-4 right-4 hidden flex-col items-center gap-1 rounded-xl border border-[#d4a24c]/35 bg-[#0c1318]/92 p-2 shadow-2xl sm:flex">
            <div className="relative h-28 w-28 overflow-hidden rounded-lg border border-white/10 bg-[#275734]">
              <svg viewBox="-45 -45 90 90" className="h-full w-full">
                {cells.map((c, idx) => (
                  <rect key={idx} x={c.x} y={c.z} width={cell + 0.4} height={cell + 0.4} fill={c.fill} />
                ))}
                {/* Starter Orbis Landmarks relative to player */}
                <g transform={`translate(${-px}, ${-pz})`}>
                  <circle cx="19" cy="17" r="3.6" fill="#38bdf8" opacity="0.85" />
                  <circle cx="70.5" cy="68.5" r="2.8" fill="#e879f9" />
                  <circle cx="35" cy="24" r="9.5" fill="#0284c7" opacity="0.85" />
                  <rect x="43" y="39" width="11" height="11" fill="#64748b" />
                  <circle cx="48.5" cy="44.5" r="2.2" fill="#22d3ee" />
                  <circle cx="28.5" cy="37.5" r="2.2" fill="#334155" stroke="#fbbf24" strokeWidth="0.7" />
                  <circle cx="26.5" cy="30.5" r="2" fill="#fb923c" />
                </g>
                {/* Mob Dots relative to player */}
                {hud.minimapMobs.map((m, idx) => (
                  <circle
                    key={idx}
                    cx={m.x - px}
                    cy={m.z - pz}
                    r={m.isBoss ? 2.6 : 1.4}
                    fill={m.isBoss ? '#fbbf24' : m.hostile ? '#f43f5e' : '#86efac'}
                  />
                ))}
                {/* Centered Player Pointer */}
                <g transform={`rotate(${(-hud.playerYaw * 180) / Math.PI})`}>
                  <polygon points="0,-3.8 2.6,2.6 0,1.2 -2.6,2.6" fill="#ffffff" stroke="#0f172a" strokeWidth="0.7" />
                </g>
              </svg>
            </div>
            <span className="font-mono-num text-[10px] text-stone-400">
              X:{px} Z:{pz}
            </span>
          </div>
        );
      })()}

      {/* Toast Banner */}
      {hud.toastMessage && (
        <div className="pointer-events-none fixed left-1/2 top-24 -translate-x-1/2 rounded-lg border border-[#d4a24c]/45 bg-[#0c1318]/94 px-4 py-2 text-sm font-medium text-amber-200 shadow-xl">
          {hud.toastMessage}
        </div>
      )}

      {/* Bottom Center Hytale Hotbar Dock */}
      {!hudCollapsed && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
          {activeItemDef && (
            <div className="rounded-md border border-white/10 bg-[#0c1318]/88 px-3 py-1 text-xs font-medium text-stone-200">
              <span className="text-amber-300">{activeItemDef.name}</span>
              <span className="mx-1.5 text-stone-500">·</span>
              <span className="text-stone-400">{activeItemDef.description}</span>
            </div>
          )}

          <div
            dir="ltr"
            className="flex items-center gap-1.5 rounded-xl border border-[#d4a24c]/35 bg-[#0c1318]/94 p-2 shadow-2xl"
          >
            {hud.hotbar.map((slot, idx) => {
              const isSelected = hud.selectedSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  className={`relative flex h-12 w-12 items-center justify-center rounded-lg border transition ${
                    isSelected
                      ? 'border-[#f5c451] bg-amber-500/20 shadow-[0_0_14px_rgba(245,196,81,0.28)]'
                      : 'border-white/10 bg-[#131e26] hover:border-white/25'
                  }`}
                >
                  <span className="absolute left-1 top-0.5 font-mono-num text-[10px] text-stone-400">
                    {idx + 1}
                  </span>
                  {slot && <ItemIcon itemId={slot.itemId} size={28} />}
                  {slot && slot.count > 1 && (
                    <span className="absolute bottom-0.5 right-1 font-mono-num text-[11px] font-bold text-stone-100 drop-shadow">
                      {slot.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
