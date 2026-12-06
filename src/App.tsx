/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CraftingModal } from './components/CraftingModal';
import { GameHUD } from './components/GameHUD';
import { SkinModal } from './components/SkinModal';
import { StartOverlay } from './components/StartOverlay';
import { HytaleGameEngine } from './game/engine';
import { CharacterConfig, FloatingText, HudSnapshot, ItemId, SkinId } from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HytaleGameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [overlayMode, setOverlayMode] = useState<'welcome' | 'paused' | 'none'>('welcome');
  const [craftingOpen, setCraftingOpen] = useState(false);
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HytaleGameEngine(mount, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFloatingText: (ft) => {
        setFloatingTexts((prev) => [...prev.slice(-10), ft]);
        window.setTimeout(() => {
          setFloatingTexts((prev) => prev.filter((item) => item.id !== ft.id));
        }, 850);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global E (Crafting), K (Skins), H (Clean HUD), Escape (Pause/Guide) shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE') {
        if (overlayMode !== 'none' || hud?.isDead) return;
        setSkinsOpen(false);
        setCraftingOpen((prev) => {
          const next = !prev;
          engineRef.current?.setModalPaused(next);
          return next;
        });
      } else if (e.code === 'KeyK') {
        if (overlayMode !== 'none' || hud?.isDead) return;
        setCraftingOpen(false);
        setSkinsOpen((prev) => {
          const next = !prev;
          engineRef.current?.setModalPaused(next);
          return next;
        });
      } else if (e.code === 'KeyH') {
        if (overlayMode !== 'none' || craftingOpen || skinsOpen) return;
        setHudCollapsed((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (craftingOpen || skinsOpen) {
          setCraftingOpen(false);
          setSkinsOpen(false);
          engineRef.current?.setModalPaused(false);
        } else if (overlayMode === 'none' && !hud?.isDead) {
          setOverlayMode('paused');
          engineRef.current?.setModalPaused(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [overlayMode, craftingOpen, skinsOpen, hud?.isDead]);

  const handleStart = () => {
    setOverlayMode('none');
    engineRef.current?.startGame();
  };

  const handleRespawn = () => {
    setOverlayMode('none');
    engineRef.current?.respawnPlayer();
  };

  const handleOpenCrafting = () => {
    setSkinsOpen(false);
    setCraftingOpen(true);
    engineRef.current?.setModalPaused(true);
  };

  const handleCloseCrafting = () => {
    setCraftingOpen(false);
    engineRef.current?.setModalPaused(false);
  };

  const handleOpenSkins = () => {
    setCraftingOpen(false);
    setSkinsOpen(true);
    engineRef.current?.setModalPaused(true);
  };

  const handleCloseSkins = () => {
    setSkinsOpen(false);
    if (overlayMode === 'none') {
      engineRef.current?.setModalPaused(false);
    }
  };

  const handleSelectSkin = (skinId: SkinId) => {
    engineRef.current?.setSkin(skinId);
  };

  const handleUpdateCharacterConfig = (cfg: CharacterConfig) => {
    engineRef.current?.setCharacterConfig(cfg);
  };

  const handleOpenMenu = () => {
    setOverlayMode('paused');
    engineRef.current?.setModalPaused(true);
  };

  const handleToggleMute = () => {
    if (!engineRef.current) return;
    setIsMuted(engineRef.current.toggleMute());
  };

  const handleEquipFromBag = (itemId: ItemId) => {
    engineRef.current?.assignHotbarItem(itemId);
    handleCloseCrafting();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1518]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={canvasMountRef} className="h-full w-full" />

      {/* Active HUD */}
      {hud && overlayMode === 'none' && !hud.isDead && (
        <GameHUD
          hud={hud}
          floatingTexts={floatingTexts}
          isMuted={isMuted}
          hudCollapsed={hudCollapsed}
          onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
          onOpenCrafting={handleOpenCrafting}
          onOpenSkins={handleOpenSkins}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onToggleMute={handleToggleMute}
          onOpenMenu={handleOpenMenu}
          onToggleHudCollapsed={() => setHudCollapsed((p) => !p)}
        />
      )}

      {/* Crafting & Inventory Modal */}
      {hud && craftingOpen && !hud.isDead && (
        <CraftingModal
          hud={hud}
          onClose={handleCloseCrafting}
          onCraft={(id, qty) => engineRef.current?.craftRecipe(id, qty)}
          onUpgradeBench={() => engineRef.current?.upgradeBench()}
          onEquipItem={handleEquipFromBag}
        />
      )}

      {/* Hytale 3D Character Studio Modal */}
      {hud && skinsOpen && !hud.isDead && (
        <SkinModal
          characterConfig={hud.characterConfig}
          onUpdateConfig={handleUpdateCharacterConfig}
          onSelectPreset={handleSelectSkin}
          onClose={handleCloseSkins}
        />
      )}

      {/* Welcome / Pause / Respawn Overlay */}
      {(overlayMode !== 'none' || hud?.isDead) && !skinsOpen && (
        <StartOverlay
          mode={hud?.isDead ? 'dead' : overlayMode === 'welcome' ? 'welcome' : 'paused'}
          score={hud?.score ?? 0}
          level={hud?.level ?? 1}
          trorksDefeated={hud?.trorksDefeated ?? 0}
          currentSkin={hud?.skinId ?? 'ranger'}
          onSelectSkin={handleSelectSkin}
          onOpenStudio={() => setSkinsOpen(true)}
          onStart={handleStart}
          onRespawn={handleRespawn}
        />
      )}

      {/* WebGL Context Loss Guard */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 text-center">
          <div className="rounded-xl border border-amber-300/30 bg-[#101920] p-6">
            <h2 className="text-lg font-bold text-amber-200">הקשר הגרפי (WebGL) הופסק זמנית</h2>
            <p className="mt-2 text-sm text-stone-300">
              אנא המתינו לשחזור או רעננו את הדף כדי להמשיך במשחק.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
