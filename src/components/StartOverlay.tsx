import React from 'react';
import { Compass, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { SkinId, SKINS } from '../game/types';
import { SkinAvatarPreview } from './SkinModal';

interface StartOverlayProps {
  mode: 'welcome' | 'paused' | 'dead';
  score: number;
  level: number;
  trorksDefeated: number;
  currentSkin: SkinId;
  onSelectSkin: (skinId: SkinId) => void;
  onOpenStudio?: () => void;
  onStart: () => void;
  onRespawn: () => void;
}

export const StartOverlay: React.FC<StartOverlayProps> = ({
  mode,
  score,
  level,
  trorksDefeated,
  currentSkin,
  onSelectSkin,
  onOpenStudio,
  onStart,
  onRespawn,
}) => {
  const skinList = Object.values(SKINS);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#080e12]/74 p-4 sm:p-6">
      <div className="w-full max-w-3xl rounded-2xl border border-[#d4a24c]/35 bg-[#0d151c]/96 p-6 shadow-2xl sm:p-8">
        {mode === 'dead' ? (
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Shield className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-bold text-rose-200">נפלת בקרב באורביס</h1>
            <p className="mt-2 text-sm text-stone-400">
              רמה {level} · ניקוד {score} · לוחמי אויב שהובסו: {trorksDefeated}
            </p>
            <button
              type="button"
              onClick={onRespawn}
              className="mt-6 flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 transition hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>חזור למחנה והמשך</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-emerald-300">
                  עמק האזמרגד · הרפתקת ווקסל בסגנון הייטל
                </p>
                <h1 className="font-display mt-1 text-3xl font-extrabold tracking-wide text-amber-100 sm:text-4xl">
                  אורביס: ממלכת הווקסל
                </h1>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-stone-300">
                  חקרו 3 אזורים של אורביס — יער האזמרגד, דיונות החול השואג ופסגות בוראה הקפואות — דאו באוויר, השלימו משימות עבור זקן הקוויבקים והביסו את מוקראק.
                </p>
              </div>
              <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#d4a24c]/35 bg-[#d4a24c]/12 text-amber-300 sm:flex">
                <Compass className="h-7 w-7" />
              </div>
            </div>

            {/* Quick Bedrock & Hytale Skin Picker + Launch Full 3D Studio */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-amber-200">
                  דמות נבחרת ({SKINS[currentSkin].name})
                </span>
                {onOpenStudio ? (
                  <button
                    type="button"
                    onClick={onOpenStudio}
                    className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/25 whitespace-nowrap"
                  >
                    פתח מעצב דמות תלת-ממדי (K)
                  </button>
                ) : (
                  <span className="text-stone-400">{SKINS[currentSkin].packLabel}</span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {skinList.map((skin) => {
                  const active = currentSkin === skin.id;
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => onSelectSkin(skin.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition ${
                        active
                          ? 'border-[#f5c451] bg-[#1a2833]'
                          : 'border-white/10 bg-[#121c24] hover:border-white/25'
                      }`}
                    >
                      <SkinAvatarPreview skin={skin} size={38} />
                      <span className="w-full truncate text-center text-[10px] font-medium text-stone-200">
                        {skin.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Controls Grid */}
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-[#121c24] p-3.5 text-xs sm:grid-cols-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">WASD / חיצים</span>
                <span className="text-stone-400">תנועה במרחב</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">Space / Shift</span>
                <span className="text-stone-400">קפיצה, דאון כנפיים באוויר וריצה</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">עכבר שמאלי</span>
                <span className="text-stone-400">חציבה / חרב / קשת / כדור אש</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">עכבר ימני / F</span>
                <span className="text-stone-400">שער / שיחה / מדורה / בנייה</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">Q / 1–9</span>
                <span className="text-stone-400">זינוק מהיר / סרגל כלים</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-mono-num font-bold text-amber-300">E / K / V</span>
                <span className="text-stone-400">יצירה / סקינים / מצלמה</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-stone-400">
                טיפ: לחצו על המסך לסיבוב חופשי של המצלמה, או גררו עם העכבר
              </span>
              <button
                type="button"
                onClick={onStart}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-amber-400 to-amber-500 px-7 py-3 text-sm font-bold text-stone-950 shadow-lg transition hover:brightness-105"
              >
                <Sparkles className="h-4 w-4" />
                <span>{mode === 'welcome' ? 'היכנס לעולם של אורביס' : 'המשך במשחק'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
