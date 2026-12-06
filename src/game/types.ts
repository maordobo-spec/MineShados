export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  MOSSY_STONE = 4,
  OAK_LOG = 5,
  OAK_LEAVES = 6,
  AUTUMN_LEAVES = 7,
  SAND = 8,
  WATER = 9,
  PLANKS = 10,
  RUNE_BRICK = 11,
  MANA_CRYSTAL = 12,
  GOLD_ORE = 13,
  TORCH_BLOCK = 14,
  SNOW = 15,
  ICE = 16,
  PINE_LEAVES = 17,
  DEEPSLATE = 18,
  IRON_ORE = 19,
  THORIUM_ORE = 20,
  COBALT_ORE = 21,
  ENCHANTED_GRASS = 22,
  ENCHANTED_LOG = 23,
  ENCHANTED_LEAVES = 24,
  GLOW_SHROOM = 25,
}

export type ItemId =
  | 'sword_rune'
  | 'daggers_shadow'
  | 'battleaxe_thorium'
  | 'mace_sun'
  | 'bow_hunter'
  | 'staff_flame'
  | 'pickaxe_iron'
  | 'elixir_heal'
  | 'block_torch'
  | 'block_planks'
  | 'block_stone'
  | 'block_mossy'
  | 'block_rune'
  | 'block_crystal'
  | 'block_log'
  | 'block_grass'
  | 'block_dirt'
  | 'block_sand'
  | 'block_gold'
  | 'block_leaves'
  | 'block_snow'
  | 'block_ice'
  | 'block_deepslate'
  | 'ore_iron'
  | 'ore_thorium'
  | 'ore_cobalt'
  | 'block_enchanted_log'
  | 'block_enchanted_leaves'
  | 'block_glow_shroom';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: 'weapon' | 'tool' | 'consumable' | 'block';
  blockType?: BlockType;
  color: string;
  accentColor: string;
  description: string;
}

export interface HotbarSlot {
  itemId: ItemId;
  count: number;
}

export type CraftingCategory = 'anvil' | 'arcanist' | 'alchemy' | 'builder';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export interface CraftingRecipe {
  id: string;
  title: string;
  subtitle: string;
  category: CraftingCategory;
  rarity: ItemRarity;
  stationLabel: string;
  statLabel: string;
  requiredBenchTier: number;
  resultItem: ItemId;
  resultCount: number;
  isSwordUpgrade?: boolean;
  isPickaxeUpgrade?: boolean;
  ingredients: { itemId: ItemId; count: number }[];
}

export const BENCH_UPGRADE_COSTS: Record<number, { itemId: ItemId; count: number }[]> = {
  2: [
    { itemId: 'block_stone', count: 4 },
    { itemId: 'ore_iron', count: 2 },
    { itemId: 'block_gold', count: 1 },
  ],
  3: [
    { itemId: 'ore_thorium', count: 2 },
    { itemId: 'ore_cobalt', count: 2 },
    { itemId: 'block_crystal', count: 2 },
  ],
};

export type MobKind =
  | 'trork'
  | 'trork_chieftain'
  | 'skeleton'
  | 'frost_wolf'
  | 'kweebec'
  | 'golem'
  | 'sheep'
  | 'cave_goblin'
  | 'cave_crawler'
  | 'forest_spirit';

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  xp: number;
  xpToNext: number;
  level: number;
  swordTier: number;
  pickaxeTier: number;
  benchTier: number;
  score: number;
  trorksDefeated: number;
  crystalsCollected: number;
  biomeName: string;
  timeOfDayLabel: string;
  dayProgress: number; // 0..1
  cameraMode: 'third' | 'first';
  selectedSlot: number;
  hotbar: (HotbarSlot | null)[];
  inventory: Record<ItemId, number>;
  isPointerLocked: boolean;
  isDead: boolean;
  miningProgress: number; // 0..1
  targetBlockName: string | null;
  targetMobInfo: { name: string; hp: number; maxHp: number; hostile: boolean } | null;
  bossInfo: { name: string; title: string; hp: number; maxHp: number } | null;
  nearChestPrompt: string | null;
  nearPortalPrompt: string | null;
  nearElderPrompt: string | null;
  nearCampfirePrompt: string | null;
  isGliding: boolean;
  questInfo: { title: string; progressLabel: string; completed: boolean } | null;
  minimapMobs: { x: number; z: number; hostile: boolean; isBoss: boolean }[];
  toastMessage: string | null;
  playerCoords: { x: number; y: number; z: number };
  playerYaw: number;
  skinId: SkinId;
  characterConfig: CharacterConfig;
}

export type SkinId =
  | 'ranger'
  | 'classic_builder'
  | 'alex_explorer'
  | 'paladin'
  | 'mage'
  | 'creeper_hero'
  | 'outlander'
  | 'warden';

export type HeadgearStyle =
  | 'hair'
  | 'spiky'
  | 'steve'
  | 'alex'
  | 'helm'
  | 'hood'
  | 'creeper'
  | 'mask'
  | 'sprout';

export type EyeStyle = 'hytale' | 'determined' | 'arcane' | 'creeper';
export type FacialDetail = 'none' | 'stubble' | 'beard' | 'warpaint';
export type TorsoStyle = 'ranger_tunic' | 'knight_plate' | 'arcane_robe' | 'bedrock_tee' | 'trapper_fur' | 'creeper_hoodie';
export type CloakStyle = 'long_cape' | 'ranger_scarf' | 'fur_mantle' | 'none';

export interface CharacterConfig {
  presetId: SkinId | 'custom';
  skinTone: string;
  hairColor: string;
  eyeColor: string;
  eyeStyle: EyeStyle;
  facialDetail: FacialDetail;
  headgear: HeadgearStyle;
  torsoStyle: TorsoStyle;
  primaryColor: string;
  secondaryColor: string;
  cloakStyle: CloakStyle;
  cloakColor: string;
  metalColor: string;
  accentColor: string;
}

export const CHARACTER_PALETTES = {
  skinTones: [
    { label: 'שנהב חם', hex: '#f2c29b' },
    { label: 'שזוף זהוב', hex: '#d9a47e' },
    { label: 'בהיר צפוני', hex: '#f7d8c4' },
    { label: 'אגוז עמוק', hex: '#8f6243' },
    { label: 'אפר ארקאני', hex: '#cbd5e1' },
    { label: 'ירוק קריפר', hex: '#4cc43d' },
  ],
  hairColors: [
    { label: 'ערמוני', hex: '#4e2f1a' },
    { label: 'נחושת', hex: '#d96b27' },
    { label: 'בלונד שמש', hex: '#eab308' },
    { label: 'עורב שחור', hex: '#18181b' },
    { label: 'שלג כסוף', hex: '#e2e8f0' },
    { label: 'יער ירוק', hex: '#3b7a33' },
    { label: 'אמתיסט', hex: '#7e22ce' },
  ],
  eyeColors: [
    { label: 'תכלת אורביס', hex: '#38bdf8' },
    { label: 'אזמרגד', hex: '#22c55e' },
    { label: 'זהב ענבר', hex: '#fbbf24' },
    { label: 'אודם', hex: '#ef4444' },
    { label: 'סגול אנד', hex: '#e879f9' },
    { label: 'כחול עמוק', hex: '#4f46e5' },
  ],
  outfitColors: [
    { label: 'ירוק אזמרגד', hex: '#257054' },
    { label: 'טורקיז סטיב', hex: '#14a3b8' },
    { label: 'פלדה מלכותית', hex: '#cbd5e1' },
    { label: 'סגול אנד', hex: '#3b2478' },
    { label: 'ארגמן לוהט', hex: '#b91c1c' },
    { label: 'ירוק דשא', hex: '#4d9b3b' },
    { label: 'פחם צללים', hex: '#27272a' },
    { label: 'זהב שמש', hex: '#d97706' },
  ],
  cloakColors: [
    { label: 'ארגמן מלכותי', hex: '#b91c1c' },
    { label: 'כחול אבירים', hex: '#1d4ed8' },
    { label: 'סגול קסם', hex: '#6d28d9' },
    { label: 'ירוק סיירים', hex: '#2d6a2e' },
    { label: 'פחם לילה', hex: '#1f2937' },
    { label: 'זהב ענבר', hex: '#b45309' },
  ],
};

export const HEADGEAR_OPTIONS: { id: HeadgearStyle; label: string }[] = [
  { id: 'hair', label: 'שיער הייטל' },
  { id: 'spiky', label: 'שיער קוצים' },
  { id: 'alex', label: 'צמת צד' },
  { id: 'steve', label: 'שיער בדרוק' },
  { id: 'helm', label: 'קסדת אביר' },
  { id: 'hood', label: 'ברדס קוסם' },
  { id: 'mask', label: 'מסכת עצם' },
  { id: 'sprout', label: 'כתר קוויבק' },
  { id: 'creeper', label: 'ברדס קריפר' },
];

export const EYE_STYLE_OPTIONS: { id: EyeStyle; label: string }[] = [
  { id: 'hytale', label: 'הייטל חי' },
  { id: 'determined', label: 'לוחם נחוש' },
  { id: 'arcane', label: 'עיני מאנה' },
  { id: 'creeper', label: 'הדפס קריפר' },
];

export const FACIAL_DETAIL_OPTIONS: { id: FacialDetail; label: string }[] = [
  { id: 'none', label: 'חלק' },
  { id: 'stubble', label: 'זקן קל' },
  { id: 'beard', label: 'זקן הרפתקן' },
  { id: 'warpaint', label: 'צבעי מלחמה' },
];

export const TORSO_STYLE_OPTIONS: { id: TorsoStyle; label: string }[] = [
  { id: 'ranger_tunic', label: 'טוניקת סייר' },
  { id: 'knight_plate', label: 'שריון לוחות' },
  { id: 'arcane_robe', label: 'גלימת רונות' },
  { id: 'trapper_fur', label: 'פרוות בוראה' },
  { id: 'bedrock_tee', label: 'חולצת בדרוק' },
  { id: 'creeper_hoodie', label: 'קפוצ׳ון קריפר' },
];

export const CLOAK_STYLE_OPTIONS: { id: CloakStyle; label: string }[] = [
  { id: 'long_cape', label: 'גלימה מלאה' },
  { id: 'ranger_scarf', label: 'צעיף וכתפיות' },
  { id: 'fur_mantle', label: 'אדרת פרווה' },
  { id: 'none', label: 'ללא גלימה' },
];

export interface SkinDef {
  id: SkinId;
  name: string;
  title: string;
  packLabel: string;
  rarity: ItemRarity;
  primaryColor: string;
  secondaryColor: string;
  cloakColor: string;
  metalColor: string;
  accentColor: string;
  skinTone: string;
  hairColor: string;
  eyeColor: string;
  headgear: HeadgearStyle;
  eyeStyle: EyeStyle;
  facialDetail: FacialDetail;
  torsoStyle: TorsoStyle;
  cloakStyle: CloakStyle;
}

export const SKINS: Record<SkinId, SkinDef> = {
  ranger: {
    id: 'ranger',
    name: 'סייר האזמרגד',
    title: 'שומר יערות אורביס הקלאסי',
    packLabel: 'הייטל אורביס',
    rarity: 'rare',
    primaryColor: '#257054',
    secondaryColor: '#5c3a21',
    cloakColor: '#b91c1c',
    metalColor: '#94a3b8',
    accentColor: '#fbbf24',
    skinTone: '#f2c29b',
    hairColor: '#4e2f1a',
    eyeColor: '#38bdf8',
    headgear: 'hair',
    eyeStyle: 'hytale',
    facialDetail: 'none',
    torsoStyle: 'ranger_tunic',
    cloakStyle: 'long_cape',
  },
  classic_builder: {
    id: 'classic_builder',
    name: 'סטיב הבנאי',
    title: 'גיבור הבדרוק בחולצת הטורקיז',
    packLabel: 'מיינקראפט בדרוק',
    rarity: 'common',
    primaryColor: '#14a3b8',
    secondaryColor: '#34469c',
    cloakColor: '#1e3a8a',
    metalColor: '#64748b',
    accentColor: '#38bdf8',
    skinTone: '#d9a47e',
    hairColor: '#3b2414',
    eyeColor: '#4f46e5',
    headgear: 'steve',
    eyeStyle: 'hytale',
    facialDetail: 'stubble',
    torsoStyle: 'bedrock_tee',
    cloakStyle: 'none',
  },
  alex_explorer: {
    id: 'alex_explorer',
    name: 'אלכס החוקרת',
    title: 'סיירת מכרות בטוניקה ירוקה',
    packLabel: 'מיינקראפט בדרוק',
    rarity: 'uncommon',
    primaryColor: '#4d9b3b',
    secondaryColor: '#6b4226',
    cloakColor: '#3a7a2e',
    metalColor: '#a8a29e',
    accentColor: '#fbbf24',
    skinTone: '#f6cbb0',
    hairColor: '#d96b27',
    eyeColor: '#22c55e',
    headgear: 'alex',
    eyeStyle: 'hytale',
    facialDetail: 'none',
    torsoStyle: 'ranger_tunic',
    cloakStyle: 'ranger_scarf',
  },
  paladin: {
    id: 'paladin',
    name: 'אביר השמש',
    title: 'מגן המצודה בשריון פלדה וזהב',
    packLabel: 'הייטל אורביס',
    rarity: 'epic',
    primaryColor: '#cbd5e1',
    secondaryColor: '#1e3a8a',
    cloakColor: '#1d4ed8',
    metalColor: '#f59e0b',
    accentColor: '#fef08a',
    skinTone: '#f2c29b',
    hairColor: '#4a2e1b',
    eyeColor: '#fbbf24',
    headgear: 'helm',
    eyeStyle: 'determined',
    facialDetail: 'beard',
    torsoStyle: 'knight_plate',
    cloakStyle: 'long_cape',
  },
  mage: {
    id: 'mage',
    name: 'מכשף האנד',
    title: 'אדון רונות היקום והמאנה',
    packLabel: 'שילוב בדרוק × הייטל',
    rarity: 'epic',
    primaryColor: '#27235c',
    secondaryColor: '#161336',
    cloakColor: '#6d28d9',
    metalColor: '#38bdf8',
    accentColor: '#e879f9',
    skinTone: '#1f1b2e',
    hairColor: '#3b0764',
    eyeColor: '#e879f9',
    headgear: 'hood',
    eyeStyle: 'arcane',
    facialDetail: 'none',
    torsoStyle: 'arcane_robe',
    cloakStyle: 'long_cape',
  },
  creeper_hero: {
    id: 'creeper_hero',
    name: 'קפוצ׳ון קריפר',
    title: 'סקין אספנים עם הדפס קריפר',
    packLabel: 'מיינקראפט בדרוק',
    rarity: 'rare',
    primaryColor: '#3ea832',
    secondaryColor: '#1f2937',
    cloakColor: '#23691c',
    metalColor: '#4ade80',
    accentColor: '#86efac',
    skinTone: '#4cc43d',
    hairColor: '#23691c',
    eyeColor: '#090d08',
    headgear: 'creeper',
    eyeStyle: 'creeper',
    facialDetail: 'none',
    torsoStyle: 'creeper_hoodie',
    cloakStyle: 'ranger_scarf',
  },
  outlander: {
    id: 'outlander',
    name: 'צייד הצללים',
    title: 'אאוטלנדר במסכת עצם עתיקה',
    packLabel: 'הייטל אורביס',
    rarity: 'rare',
    primaryColor: '#27272a',
    secondaryColor: '#18181b',
    cloakColor: '#7f1d1d',
    metalColor: '#64748b',
    accentColor: '#f87171',
    skinTone: '#cbd5e1',
    hairColor: '#18181b',
    eyeColor: '#f87171',
    headgear: 'mask',
    eyeStyle: 'determined',
    facialDetail: 'warpaint',
    torsoStyle: 'trapper_fur',
    cloakStyle: 'fur_mantle',
  },
  warden: {
    id: 'warden',
    name: 'רוח הקוויבק',
    title: 'שומר עצי האלון ונצר היער',
    packLabel: 'הייטל אורביס',
    rarity: 'uncommon',
    primaryColor: '#3f7d36',
    secondaryColor: '#6b4423',
    cloakColor: '#2d6a2e',
    metalColor: '#84cc16',
    accentColor: '#86efac',
    skinTone: '#8f6243',
    hairColor: '#3b7a33',
    eyeColor: '#fde047',
    headgear: 'sprout',
    eyeStyle: 'hytale',
    facialDetail: 'warpaint',
    torsoStyle: 'trapper_fur',
    cloakStyle: 'ranger_scarf',
  },
};

export function presetToCharacterConfig(skinId: SkinId): CharacterConfig {
  const s = SKINS[skinId];
  return {
    presetId: s.id,
    skinTone: s.skinTone,
    hairColor: s.hairColor,
    eyeColor: s.eyeColor,
    eyeStyle: s.eyeStyle,
    facialDetail: s.facialDetail,
    headgear: s.headgear,
    torsoStyle: s.torsoStyle,
    primaryColor: s.primaryColor,
    secondaryColor: s.secondaryColor,
    cloakStyle: s.cloakStyle,
    cloakColor: s.cloakColor,
    metalColor: s.metalColor,
    accentColor: s.accentColor,
  };
}

export const ITEMS: Record<ItemId, ItemDef> = {
  sword_rune: {
    id: 'sword_rune',
    name: 'חרב רונות',
    category: 'weapon',
    color: '#38bdf8',
    accentColor: '#fbbf24',
    description: 'לחיצה שמאלית למתקפה משולשת, ימנית או F למתקפת סערה',
  },
  daggers_shadow: {
    id: 'daggers_shadow',
    name: 'פגיונות צל תוריום',
    category: 'weapon',
    color: '#a855f7',
    accentColor: '#38bdf8',
    description: 'לחיצה שמאלית לרצף מהיר, ימנית או F לזינוק צל ופגיעה כפולה',
  },
  battleaxe_thorium: {
    id: 'battleaxe_thorium',
    name: 'גרזן קרב תוריום',
    category: 'weapon',
    color: '#10b981',
    accentColor: '#a7f3d0',
    description: 'לחיצה שמאלית לחיתוך כבד רחב, ימנית או F למחץ סייסמי אזורי (24 מאנה)',
  },
  mace_sun: {
    id: 'mace_sun',
    name: 'אלת שמש מית׳ריל',
    category: 'weapon',
    color: '#f59e0b',
    accentColor: '#fef08a',
    description: 'מהממת אויבים בהתקפה שמאלית, ימנית או F לגל הדף זוהר (26 מאנה)',
  },
  bow_hunter: {
    id: 'bow_hunter',
    name: 'קשת ציידים',
    category: 'weapon',
    color: '#22c55e',
    accentColor: '#d97706',
    description: 'לחיצה שמאלית לירי חץ מדויק, ימנית למטח של 3 חצים',
  },
  staff_flame: {
    id: 'staff_flame',
    name: 'מטה להבה ארקאני',
    category: 'weapon',
    color: '#f97316',
    accentColor: '#fef08a',
    description: 'לחיצה שמאלית לכדור אש (12 מאנה), ימנית לגל פיצוץ (28 מאנה)',
  },
  pickaxe_iron: {
    id: 'pickaxe_iron',
    name: 'מכוש חוצבים',
    category: 'tool',
    color: '#94a3b8',
    accentColor: '#cbd5e1',
    description: 'חציבה מהירה של אבנים, עפרות וגבישי מאנה',
  },
  elixir_heal: {
    id: 'elixir_heal',
    name: 'שיקוי מרפא',
    category: 'consumable',
    color: '#ef4444',
    accentColor: '#fca5a5',
    description: 'לחיצה ימנית משיבה 45 נקודות חיים',
  },
  block_torch: {
    id: 'block_torch',
    name: 'פנס להבה',
    category: 'block',
    blockType: BlockType.TORCH_BLOCK,
    color: '#f59e0b',
    accentColor: '#fef08a',
    description: 'מאיר את הסביבה בלילה ומרחיק אפלה',
  },
  block_planks: {
    id: 'block_planks',
    name: 'קורות אלון',
    category: 'block',
    blockType: BlockType.PLANKS,
    color: '#b47b44',
    accentColor: '#d49a5d',
    description: 'קורות עץ מעוצבות לבניית בקתות ומגדלים',
  },
  block_stone: {
    id: 'block_stone',
    name: 'אבן צור',
    category: 'block',
    blockType: BlockType.STONE,
    color: '#737b84',
    accentColor: '#9ca3af',
    description: 'אבן חזקה לבניית חומות ומצודות',
  },
  block_mossy: {
    id: 'block_mossy',
    name: 'אבן טחב',
    category: 'block',
    blockType: BlockType.MOSSY_STONE,
    color: '#5b705a',
    accentColor: '#769a5c',
    description: 'אבן עתיקה מכוסה טחב של יער האזמרגד',
  },
  block_rune: {
    id: 'block_rune',
    name: 'לבנת רונה',
    category: 'block',
    blockType: BlockType.RUNE_BRICK,
    color: '#475569',
    accentColor: '#38bdf8',
    description: 'אבן מקדש חרוטה ברונות זוהרות',
  },
  block_crystal: {
    id: 'block_crystal',
    name: 'גביש מאנה',
    category: 'block',
    blockType: BlockType.MANA_CRYSTAL,
    color: '#06b6d4',
    accentColor: '#a5f3fc',
    description: 'קריסטל קסום הפולט אור תכלת מסתורי',
  },
  block_log: {
    id: 'block_log',
    name: 'גזע אלון',
    category: 'block',
    blockType: BlockType.OAK_LOG,
    color: '#6b4423',
    accentColor: '#926239',
    description: 'חומר גלם בסיסי מעצי היער',
  },
  block_grass: {
    id: 'block_grass',
    name: 'קוביית דשא',
    category: 'block',
    blockType: BlockType.GRASS,
    color: '#4f9d45',
    accentColor: '#76c455',
    description: 'אדמת דשא ירוקה',
  },
  block_dirt: {
    id: 'block_dirt',
    name: 'אדמה',
    category: 'block',
    blockType: BlockType.DIRT,
    color: '#7c5338',
    accentColor: '#9b6b49',
    description: 'אדמה פורייה',
  },
  block_sand: {
    id: 'block_sand',
    name: 'חול זהוב',
    category: 'block',
    blockType: BlockType.SAND,
    color: '#d9c287',
    accentColor: '#efe0b1',
    description: 'חול רך משפת האגם',
  },
  block_gold: {
    id: 'block_gold',
    name: 'עפרת זהב',
    category: 'block',
    blockType: BlockType.GOLD_ORE,
    color: '#d97706',
    accentColor: '#fde047',
    description: 'עפרת זהב יקרה לשדרוג נשקים ופנסים',
  },
  block_leaves: {
    id: 'block_leaves',
    name: 'עלוות יער',
    category: 'block',
    blockType: BlockType.OAK_LEAVES,
    color: '#3c8539',
    accentColor: '#66b557',
    description: 'ענפים ועלים רעננים',
  },
  block_snow: {
    id: 'block_snow',
    name: 'שלג פסגות',
    category: 'block',
    blockType: BlockType.SNOW,
    color: '#e2e8f0',
    accentColor: '#ffffff',
    description: 'שלג טרי מפסגות אזור בוראה הקפוא',
  },
  block_ice: {
    id: 'block_ice',
    name: 'קרחון בוראה',
    category: 'block',
    blockType: BlockType.ICE,
    color: '#38bdf8',
    accentColor: '#bae6fd',
    description: 'גושי קרח זוהרים לבנייה ומבצרי כפור',
  },
  block_deepslate: {
    id: 'block_deepslate',
    name: 'אבן תהום כהה',
    category: 'block',
    blockType: BlockType.DEEPSLATE,
    color: '#2b3445',
    accentColor: '#475569',
    description: 'סלע מערות עמוק ועתיק ממעמקי האדמה',
  },
  ore_iron: {
    id: 'ore_iron',
    name: 'עפרת ברזל',
    category: 'block',
    blockType: BlockType.IRON_ORE,
    color: '#9a5b3c',
    accentColor: '#e2955a',
    description: 'עפרת ברזל חצובה ממערות האבן לחישול נשקים ושדרוגים',
  },
  ore_thorium: {
    id: 'ore_thorium',
    name: 'עפרת תוריום',
    category: 'block',
    blockType: BlockType.THORIUM_ORE,
    color: '#047857',
    accentColor: '#34d399',
    description: 'מתכת אזמרגד נדירה מהמערות העמוקות ליצירת נשקי תוריום',
  },
  ore_cobalt: {
    id: 'ore_cobalt',
    name: 'עפרת קובלט',
    category: 'block',
    blockType: BlockType.COBALT_ORE,
    color: '#1d4ed8',
    accentColor: '#60a5fa',
    description: 'קריסטל מתכת כחול עמוק ממערות התהום לשדרוגים מתקדמים',
  },
  block_enchanted_log: {
    id: 'block_enchanted_log',
    name: 'עץ יער קסום',
    category: 'block',
    blockType: BlockType.ENCHANTED_LOG,
    color: '#5b4b7a',
    accentColor: '#67e8f9',
    description: 'גזע עתיק הספוג ברונות זוהרות מהיער הקסום',
  },
  block_enchanted_leaves: {
    id: 'block_enchanted_leaves',
    name: 'עלווה קסומה',
    category: 'block',
    blockType: BlockType.ENCHANTED_LEAVES,
    color: '#9333ea',
    accentColor: '#f0abfc',
    description: 'עלים סגולים וזוהרים מיער הקסם',
  },
  block_glow_shroom: {
    id: 'block_glow_shroom',
    name: 'פטריית אור קסומה',
    category: 'block',
    blockType: BlockType.GLOW_SHROOM,
    color: '#06b6d4',
    accentColor: '#f0abfc',
    description: 'פטרייה זוהרת להארת מערות ולרקיחת שיקויים מתקדמים',
  },
};

export const BLOCK_NAMES: Record<BlockType, string> = {
  [BlockType.AIR]: 'אוויר',
  [BlockType.GRASS]: 'דשא אזמרגד',
  [BlockType.DIRT]: 'אדמה',
  [BlockType.STONE]: 'אבן צור',
  [BlockType.MOSSY_STONE]: 'אבן טחב עתיקה',
  [BlockType.OAK_LOG]: 'גזע אלון',
  [BlockType.OAK_LEAVES]: 'עלוות אלון',
  [BlockType.AUTUMN_LEAVES]: 'עלוות שלכת זהובה',
  [BlockType.SAND]: 'חול זהוב',
  [BlockType.WATER]: 'מים צלולים',
  [BlockType.PLANKS]: 'קורות אלון',
  [BlockType.RUNE_BRICK]: 'לבנת רונה',
  [BlockType.MANA_CRYSTAL]: 'גביש מאנה',
  [BlockType.GOLD_ORE]: 'עפרת זהב',
  [BlockType.TORCH_BLOCK]: 'פנס להבה',
  [BlockType.SNOW]: 'שלג בוראה',
  [BlockType.ICE]: 'קרח קדום',
  [BlockType.PINE_LEAVES]: 'מחטי אורן מושלגים',
  [BlockType.DEEPSLATE]: 'אבן תהום כהה',
  [BlockType.IRON_ORE]: 'עפרת ברזל',
  [BlockType.THORIUM_ORE]: 'עפרת תוריום',
  [BlockType.COBALT_ORE]: 'עפרת קובלט',
  [BlockType.ENCHANTED_GRASS]: 'דשא היער הקסום',
  [BlockType.ENCHANTED_LOG]: 'עץ היער הקסום',
  [BlockType.ENCHANTED_LEAVES]: 'עלווה קסומה זוהרת',
  [BlockType.GLOW_SHROOM]: 'פטריית אור קסומה',
};

export const BLOCK_HARDNESS: Record<BlockType, number> = {
  [BlockType.AIR]: 0,
  [BlockType.GRASS]: 0.4,
  [BlockType.DIRT]: 0.35,
  [BlockType.STONE]: 0.9,
  [BlockType.MOSSY_STONE]: 0.85,
  [BlockType.OAK_LOG]: 0.65,
  [BlockType.OAK_LEAVES]: 0.2,
  [BlockType.AUTUMN_LEAVES]: 0.2,
  [BlockType.SAND]: 0.3,
  [BlockType.WATER]: 999,
  [BlockType.PLANKS]: 0.55,
  [BlockType.RUNE_BRICK]: 1.15,
  [BlockType.MANA_CRYSTAL]: 1.0,
  [BlockType.GOLD_ORE]: 1.1,
  [BlockType.TORCH_BLOCK]: 0.2,
  [BlockType.SNOW]: 0.25,
  [BlockType.ICE]: 0.55,
  [BlockType.PINE_LEAVES]: 0.22,
  [BlockType.DEEPSLATE]: 1.25,
  [BlockType.IRON_ORE]: 1.05,
  [BlockType.THORIUM_ORE]: 1.35,
  [BlockType.COBALT_ORE]: 1.45,
  [BlockType.ENCHANTED_GRASS]: 0.42,
  [BlockType.ENCHANTED_LOG]: 0.72,
  [BlockType.ENCHANTED_LEAVES]: 0.22,
  [BlockType.GLOW_SHROOM]: 0.28,
};

export function blockToDropItem(block: BlockType): ItemId | null {
  switch (block) {
    case BlockType.GRASS:
    case BlockType.ENCHANTED_GRASS:
      return 'block_dirt';
    case BlockType.DIRT:
      return 'block_dirt';
    case BlockType.STONE:
      return 'block_stone';
    case BlockType.MOSSY_STONE:
      return 'block_mossy';
    case BlockType.OAK_LOG:
      return 'block_log';
    case BlockType.OAK_LEAVES:
    case BlockType.AUTUMN_LEAVES:
    case BlockType.PINE_LEAVES:
      return 'block_leaves';
    case BlockType.SAND:
      return 'block_sand';
    case BlockType.PLANKS:
      return 'block_planks';
    case BlockType.RUNE_BRICK:
      return 'block_rune';
    case BlockType.MANA_CRYSTAL:
      return 'block_crystal';
    case BlockType.GOLD_ORE:
      return 'block_gold';
    case BlockType.TORCH_BLOCK:
      return 'block_torch';
    case BlockType.SNOW:
      return 'block_snow';
    case BlockType.ICE:
      return 'block_ice';
    case BlockType.DEEPSLATE:
      return 'block_deepslate';
    case BlockType.IRON_ORE:
      return 'ore_iron';
    case BlockType.THORIUM_ORE:
      return 'ore_thorium';
    case BlockType.COBALT_ORE:
      return 'ore_cobalt';
    case BlockType.ENCHANTED_LOG:
      return 'block_enchanted_log';
    case BlockType.ENCHANTED_LEAVES:
      return 'block_enchanted_leaves';
    case BlockType.GLOW_SHROOM:
      return 'block_glow_shroom';
    default:
      return null;
  }
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_daggers_shadow',
    title: 'פגיונות צל תוריום',
    subtitle: 'צמד להבים קלים ומהירים עם זינוק צל קטלני וחמקמק',
    category: 'anvil',
    rarity: 'rare',
    stationLabel: 'סדן הנפח',
    statLabel: 'מהירות ×2 · זינוק צל',
    requiredBenchTier: 1,
    resultItem: 'daggers_shadow',
    resultCount: 1,
    ingredients: [
      { itemId: 'ore_iron', count: 2 },
      { itemId: 'block_stone', count: 2 },
      { itemId: 'block_crystal', count: 1 },
    ],
  },
  {
    id: 'upgrade_sword',
    title: 'חישול להב רונות עליון',
    subtitle: 'מעצים את כוח ההתקפה של חרב הרונות ומוסיף הילה מאגית',
    category: 'anvil',
    rarity: 'epic',
    stationLabel: 'סדן הנפח',
    statLabel: '+12 נזק לחרב',
    requiredBenchTier: 1,
    resultItem: 'sword_rune',
    resultCount: 1,
    isSwordUpgrade: true,
    ingredients: [
      { itemId: 'block_gold', count: 2 },
      { itemId: 'block_crystal', count: 2 },
      { itemId: 'ore_iron', count: 2 },
    ],
  },
  {
    id: 'craft_battleaxe_thorium',
    title: 'גרזן קרב תוריום',
    subtitle: 'גרזן דו-צדדי אדיר בעל להב תוריום ירוק ומכת רעידה סייסמית',
    category: 'anvil',
    rarity: 'rare',
    stationLabel: 'סדן הנפח · רמה 2',
    statLabel: '148% נזק · מחץ סייסמי',
    requiredBenchTier: 2,
    resultItem: 'battleaxe_thorium',
    resultCount: 1,
    ingredients: [
      { itemId: 'ore_thorium', count: 2 },
      { itemId: 'ore_iron', count: 2 },
      { itemId: 'block_log', count: 2 },
    ],
  },
  {
    id: 'craft_mace_sun',
    title: 'אלת שמש מית׳ריל',
    subtitle: 'נשק קדוש המנפץ שריון, מהמם מפלצות ומשחרר גל אור מרפא',
    category: 'anvil',
    rarity: 'epic',
    stationLabel: 'סדן הנפח · רמה 3',
    statLabel: 'הלם אויבים + גל שמש',
    requiredBenchTier: 3,
    resultItem: 'mace_sun',
    resultCount: 1,
    ingredients: [
      { itemId: 'ore_cobalt', count: 2 },
      { itemId: 'block_gold', count: 3 },
      { itemId: 'block_crystal', count: 2 },
    ],
  },
  {
    id: 'craft_bow_hunter',
    title: 'קשת ציידי האזמרגד',
    subtitle: 'קשת עץ מחוזקת לירי חיצים מרחוק ומטח חיצים משולש',
    category: 'anvil',
    rarity: 'rare',
    stationLabel: 'סדן הנפח',
    statLabel: 'ירי חיצים מרחוק',
    requiredBenchTier: 1,
    resultItem: 'bow_hunter',
    resultCount: 1,
    ingredients: [
      { itemId: 'block_log', count: 2 },
      { itemId: 'block_leaves', count: 3 },
      { itemId: 'block_gold', count: 1 },
    ],
  },
  {
    id: 'upgrade_pickaxe',
    title: 'שדרוג מכוש קריסטל',
    subtitle: 'מגביר את מהירות החציבה של אבנים, עפרות וגבישים',
    category: 'anvil',
    rarity: 'rare',
    stationLabel: 'סדן הנפח',
    statLabel: '+35% מהירות חציבה',
    requiredBenchTier: 1,
    resultItem: 'pickaxe_iron',
    resultCount: 1,
    isPickaxeUpgrade: true,
    ingredients: [
      { itemId: 'ore_iron', count: 2 },
      { itemId: 'block_crystal', count: 1 },
      { itemId: 'block_log', count: 2 },
    ],
  },
  {
    id: 'upgrade_pickaxe_cobalt',
    title: 'שדרוג מכוש קובלט ממעמקים',
    subtitle: 'מכוש מחושל בעפרת קובלט כחולה לחציבה מהירה במיוחד במערות',
    category: 'anvil',
    rarity: 'epic',
    stationLabel: 'סדן הנפח · רמה 2',
    statLabel: '+45% מהירות חציבה',
    requiredBenchTier: 2,
    resultItem: 'pickaxe_iron',
    resultCount: 1,
    isPickaxeUpgrade: true,
    ingredients: [
      { itemId: 'ore_cobalt', count: 2 },
      { itemId: 'ore_thorium', count: 1 },
      { itemId: 'block_deepslate', count: 2 },
    ],
  },
  {
    id: 'craft_staff_flame',
    title: 'מטה להבה ארקאני',
    subtitle: 'מטה קוסמים היורה כדורי אש מתפוצצים וגל מאנה בוער',
    category: 'arcanist',
    rarity: 'epic',
    stationLabel: 'סדנת הארקאניסט · רמה 2',
    statLabel: 'קסם אש + נזק אזורי',
    requiredBenchTier: 2,
    resultItem: 'staff_flame',
    resultCount: 1,
    ingredients: [
      { itemId: 'block_crystal', count: 2 },
      { itemId: 'block_gold', count: 2 },
      { itemId: 'block_torch', count: 1 },
    ],
  },
  {
    id: 'craft_rune_brick',
    title: 'לבני רונה עתיקות',
    subtitle: 'לבנים קסומות בסגנון מקדשי אורביס המעוטרים בזהב ותכלת',
    category: 'arcanist',
    rarity: 'rare',
    stationLabel: 'סדנת הארקאניסט',
    statLabel: 'בלוק מקדש עמיד',
    requiredBenchTier: 1,
    resultItem: 'block_rune',
    resultCount: 6,
    ingredients: [
      { itemId: 'block_stone', count: 4 },
      { itemId: 'block_crystal', count: 1 },
    ],
  },
  {
    id: 'craft_deepslate_bricks',
    title: 'לבני תהום מחושלות',
    subtitle: 'מתיך אבן תהום עמוקה עם עפרת ברזל ללבני מקדש מחוזקות',
    category: 'arcanist',
    rarity: 'rare',
    stationLabel: 'סדנת הארקאניסט',
    statLabel: 'בניית מבצרים',
    requiredBenchTier: 1,
    resultItem: 'block_rune',
    resultCount: 6,
    ingredients: [
      { itemId: 'block_deepslate', count: 4 },
      { itemId: 'ore_iron', count: 1 },
    ],
  },
  {
    id: 'craft_elixir',
    title: 'שיקוי מרפא אזמרגד',
    subtitle: 'תמצית גבישים ועלי יער המשיבה 45 חיים מיידית בקרב',
    category: 'alchemy',
    rarity: 'rare',
    stationLabel: 'שולחן האלכימאי',
    statLabel: '+45 חיים מיידי',
    requiredBenchTier: 1,
    resultItem: 'elixir_heal',
    resultCount: 2,
    ingredients: [
      { itemId: 'block_crystal', count: 1 },
      { itemId: 'block_leaves', count: 3 },
    ],
  },
  {
    id: 'craft_elixir_shroom',
    title: 'תמצית היער הקסום',
    subtitle: 'שיקוי זוהר מפטריות אור ועלווה קסומה המרפא במהירות',
    category: 'alchemy',
    rarity: 'epic',
    stationLabel: 'שולחן האלכימאי',
    statLabel: '+45 חיים ×2',
    requiredBenchTier: 1,
    resultItem: 'elixir_heal',
    resultCount: 2,
    ingredients: [
      { itemId: 'block_glow_shroom', count: 2 },
      { itemId: 'block_enchanted_leaves', count: 2 },
    ],
  },
  {
    id: 'craft_elixir_herbal',
    title: 'חליטת עשבי מרפא',
    subtitle: 'שיקוי יער טבעי מעלים, אדמה ושרף אלון להישרדות מהירה',
    category: 'alchemy',
    rarity: 'uncommon',
    stationLabel: 'שולחן האלכימאי',
    statLabel: '+45 חיים מיידי',
    requiredBenchTier: 1,
    resultItem: 'elixir_heal',
    resultCount: 1,
    ingredients: [
      { itemId: 'block_leaves', count: 4 },
      { itemId: 'block_log', count: 1 },
    ],
  },
  {
    id: 'craft_torch',
    title: 'פנסי להבה בוערים',
    subtitle: 'פנס עץ וברזל המאיר בלילה, במערות ובמקדש הרונות',
    category: 'alchemy',
    rarity: 'uncommon',
    stationLabel: 'שולחן האלכימאי',
    statLabel: 'תאורה ניידת וקבועה',
    requiredBenchTier: 1,
    resultItem: 'block_torch',
    resultCount: 3,
    ingredients: [
      { itemId: 'block_log', count: 1 },
      { itemId: 'block_gold', count: 1 },
    ],
  },
  {
    id: 'craft_cave_torch',
    title: 'פנסי מעמקים זוהרים',
    subtitle: 'מנורת מערות חזקה מברזל ופטריית אור מהיער הקסום',
    category: 'alchemy',
    rarity: 'rare',
    stationLabel: 'שולחן האלכימאי',
    statLabel: '4 פנסי מערות',
    requiredBenchTier: 1,
    resultItem: 'block_torch',
    resultCount: 4,
    ingredients: [
      { itemId: 'ore_iron', count: 1 },
      { itemId: 'block_glow_shroom', count: 1 },
    ],
  },
  {
    id: 'craft_planks',
    title: 'קורות אלון מעובדות',
    subtitle: 'עיבוד גזעי אלון לקורות בנייה חזקות לבקתות ומגדלים',
    category: 'builder',
    rarity: 'common',
    stationLabel: 'סדנת הבנאי',
    statLabel: 'בנייה מהירה',
    requiredBenchTier: 1,
    resultItem: 'block_planks',
    resultCount: 4,
    ingredients: [{ itemId: 'block_log', count: 1 }],
  },
  {
    id: 'craft_mossy',
    title: 'אבן טחב עתיקה',
    subtitle: 'מכסה אבן חצובה בטחב ירוק של חורבות יער האזמרגד',
    category: 'builder',
    rarity: 'uncommon',
    stationLabel: 'סדנת הבנאי',
    statLabel: 'עיצוב טבעי',
    requiredBenchTier: 1,
    resultItem: 'block_mossy',
    resultCount: 4,
    ingredients: [
      { itemId: 'block_stone', count: 3 },
      { itemId: 'block_leaves', count: 2 },
    ],
  },
  {
    id: 'craft_stone_block',
    title: 'יציקת אבן צור',
    subtitle: 'דוחסת אדמה וחול לאבני בנייה חזקות לחומות וביצורים',
    category: 'builder',
    rarity: 'common',
    stationLabel: 'סדנת הבנאי',
    statLabel: 'חומר בנייה בסיסי',
    requiredBenchTier: 1,
    resultItem: 'block_stone',
    resultCount: 4,
    ingredients: [
      { itemId: 'block_dirt', count: 3 },
      { itemId: 'block_sand', count: 2 },
    ],
  },
  {
    id: 'craft_ice_fort',
    title: 'גושי קרחון בוראה',
    subtitle: 'מעצב שלג פסגות וקריסטל לגושי קרח צלולים למבצרי כפור',
    category: 'builder',
    rarity: 'rare',
    stationLabel: 'סדנת הבנאי · רמה 2',
    statLabel: 'אדריכלות בוראה',
    requiredBenchTier: 2,
    resultItem: 'block_ice',
    resultCount: 4,
    ingredients: [
      { itemId: 'block_snow', count: 3 },
      { itemId: 'block_crystal', count: 1 },
    ],
  },
];

