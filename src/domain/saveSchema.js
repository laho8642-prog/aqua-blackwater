// @ts-check

/** @typedef {import('../data/types.js').SaveData} SaveData */
/** @typedef {import('../data/types.js').SaveSlot} SaveSlot */
/** @typedef {import('../data/types.js').OwnedFish} OwnedFish */
/** @typedef {import('../data/types.js').FishPersonality} FishPersonality */

export const SAVE_SCHEMA_VERSION = 1;

/** @type {ReadonlyArray<FishPersonality>} */
const VALID_PERSONALITIES = ['aggressive', 'calm', 'shy', 'fierce'];

/**
 * Tạo cặp cá khởi đầu chuẩn v0.1 (Red Barito + Yellow Sentarum).
 * @param {SaveSlot} slot
 * @returns {OwnedFish[]}
 */
function createStarterRoster(slot) {
  const baseLevel = slot === 'sandbox' ? 5 : 1;
  const baseStars = slot === 'sandbox' ? 3 : 1;
  return [
    {
      uid: `${slot}_red_barito_01`,
      speciesId: 'red_barito',
      nickname: 'Red Barito',
      level: baseLevel,
      exp: 0,
      stars: baseStars,
      hunger: 85,
      bond: slot === 'sandbox' ? 60 : 20,
      personality: 'fierce',
      accessoryId: null,
      inGallery: false,
    },
    {
      uid: `${slot}_yellow_sentarum_01`,
      speciesId: 'yellow_sentarum',
      nickname: 'Yellow Sentarum',
      level: baseLevel,
      exp: 0,
      stars: baseStars,
      hunger: 85,
      bond: slot === 'sandbox' ? 60 : 20,
      personality: 'calm',
      accessoryId: null,
      inGallery: false,
    },
  ];
}

/**
 * Tạo dữ liệu save mặc định tách theo slot ('main' hoặc 'sandbox').
 * @param {SaveSlot} slot
 * @param {string} [nowIso]
 * @returns {SaveData}
 */
export function createDefaultSave(slot, nowIso = new Date().toISOString()) {
  const safeSlot = slot === 'sandbox' ? 'sandbox' : 'main';
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    slot: safeSlot,
    coins: safeSlot === 'sandbox' ? 9999 : 90,
    blindboxPity: 0,
    shards: {},
    roster: createStarterRoster(safeSlot),
    activeTankFishUid: `${safeSlot}_red_barito_01`,
    activeBattleFishUid: `${safeSlot}_red_barito_01`,
    clearedStage: 0,
    updatedAtIso: nowIso,
  };
}

/**
 * Chuẩn hóa 1 cá thể từ JSON lưu trữ, tránh crash khi dữ liệu cũ thiếu trường.
 * @param {any} item
 * @param {number} idx
 * @param {SaveSlot} slot
 * @returns {OwnedFish | null}
 */
function sanitizeFish(item, idx, slot) {
  if (!item || typeof item !== 'object' || typeof item.speciesId !== 'string') {
    return null;
  }
  const personality = VALID_PERSONALITIES.includes(item.personality)
    ? item.personality
    : 'calm';

  return {
    uid: typeof item.uid === 'string' && item.uid ? item.uid : `${slot}_fish_${idx}`,
    speciesId: item.speciesId,
    nickname: typeof item.nickname === 'string' && item.nickname ? item.nickname : item.speciesId,
    level: clampInt(item.level, 1, 99, 1),
    exp: clampInt(item.exp, 0, 999999, 0),
    stars: clampInt(item.stars, 1, 6, 1),
    hunger: clampInt(item.hunger, 0, 100, 80),
    bond: clampInt(item.bond, 0, 100, 0),
    personality,
    accessoryId: typeof item.accessoryId === 'string' ? item.accessoryId : null,
    inGallery: Boolean(item.inGallery),
  };
}

/**
 * Kiểm tra và làm sạch SaveData khi đọc; khóa cứng slot theo mong đợi.
 * @param {unknown} raw
 * @param {SaveSlot} expectedSlot
 * @param {string} [nowIso]
 * @returns {SaveData}
 */
export function sanitizeSave(raw, expectedSlot, nowIso = new Date().toISOString()) {
  const safeSlot = expectedSlot === 'sandbox' ? 'sandbox' : 'main';
  if (!raw || typeof raw !== 'object') {
    return createDefaultSave(safeSlot, nowIso);
  }

  /** @type {any} */
  const input = raw;
  const fallback = createDefaultSave(safeSlot, nowIso);

  const parsedRoster = Array.isArray(input.roster)
    ? input.roster
        .map((/** @type {any} */ item, /** @type {number} */ idx) => sanitizeFish(item, idx, safeSlot))
        .filter((/** @type {OwnedFish | null} */ fish) => fish !== null)
    : [];

  const roster = /** @type {OwnedFish[]} */ (parsedRoster.length > 0 ? parsedRoster : fallback.roster);

  /** @type {Record<string, number>} */
  const shards = {};
  if (input.shards && typeof input.shards === 'object' && !Array.isArray(input.shards)) {
    for (const [key, val] of Object.entries(input.shards)) {
      shards[key] = clampInt(val, 0, 99999, 0);
    }
  }

  const hasUid = (/** @type {unknown} */ uid) =>
    typeof uid === 'string' && roster.some((fish) => fish.uid === uid);

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    slot: safeSlot,
    coins: clampInt(input.coins, 0, 99999999, fallback.coins),
    blindboxPity: clampInt(input.blindboxPity, 0, 999, 0),
    shards,
    roster,
    activeTankFishUid: hasUid(input.activeTankFishUid) ? input.activeTankFishUid : roster[0].uid,
    activeBattleFishUid: hasUid(input.activeBattleFishUid) ? input.activeBattleFishUid : roster[0].uid,
    clearedStage: clampInt(input.clearedStage, 0, 9999, 0),
    updatedAtIso: typeof input.updatedAtIso === 'string' ? input.updatedAtIso : nowIso,
  };
}

/**
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 * @returns {number}
 */
function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(num)));
}
