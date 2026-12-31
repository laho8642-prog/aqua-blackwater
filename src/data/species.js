// @ts-check

/**
 * Danh mục loài cá thuần dữ liệu (thêm loài mới ở v0.3+ chỉ thêm entry tại đây).
 * Tầng: src/data/ — KHÔNG import tầng khác.
 */

/** @typedef {import('./types.js').FishSpecies} FishSpecies */

/** @type {ReadonlyArray<string>} */
export const STARTER_SPECIES_IDS = Object.freeze(['red_barito', 'yellow_sentarum']);

/** @type {Readonly<Record<string, FishSpecies>>} */
export const FISH_SPECIES = Object.freeze({
  red_barito: {
    id: 'red_barito',
    name: 'Red Barito',
    scientific: 'Channa marulioides',
    element: 'fire',
    rarity: 'rare',
    role: 'attacker',
    baseStats: {
      hp: 320,
      atk: 58,
      def: 24,
      spd: 108,
      critRate: 0.16,
      critDmg: 1.6,
    },
    skillIds: ['rb_basic', 'rb_skill', 'rb_ult'],
    sideAsset: './assets/fish/red_barito_side.png',
    backAsset: './assets/fish/red_barito_back.png',
    accentHex: '#e8532a',
    swimSpeed: 1.15,
    waveAmp: 0.085,
    scale: 1.0,
  },

  yellow_sentarum: {
    id: 'yellow_sentarum',
    name: 'Yellow Sentarum',
    scientific: 'Channa marulioides',
    element: 'earth',
    rarity: 'rare',
    role: 'balanced',
    baseStats: {
      hp: 380,
      atk: 46,
      def: 34,
      spd: 96,
      critRate: 0.1,
      critDmg: 1.5,
    },
    skillIds: ['ys_basic', 'ys_skill', 'ys_ult'],
    sideAsset: './assets/fish/yellow_sentarum_side.png',
    backAsset: './assets/fish/yellow_sentarum_back.png',
    accentHex: '#f2b938',
    swimSpeed: 0.95,
    waveAmp: 0.075,
    scale: 1.02,
  },
});

/**
 * Lấy thông tin loài cá theo id.
 * @param {string} id
 * @returns {FishSpecies | null}
 */
export function getSpeciesById(id) {
  return FISH_SPECIES[id] ?? null;
}
