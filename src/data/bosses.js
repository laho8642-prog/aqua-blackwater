// @ts-check

/**
 * Danh sách Boss thuần dữ liệu (v0.1: 1 Boss 2 pha chuẩn Sông Rừng / Blackwater).
 * Tầng: src/data/ — KHÔNG import tầng khác.
 */

/** @typedef {import('./types.js').BossDef} BossDef */

export const FIRST_STAGE_BOSS_ID = 'boss_alpha_toman';

/** @type {Readonly<Record<string, BossDef>>} */
export const BOSSES = Object.freeze({
  boss_alpha_toman: {
    id: 'boss_alpha_toman',
    name: 'Lóc Bông Hắc Thủy',
    element: 'water',
    baseStats: {
      hp: 650,
      atk: 36,
      def: 25,
      spd: 88,
      critRate: 0.08,
      critDmg: 1.4,
    },
    maxBreak: 100,
    frontAsset: './assets/boss/boss_alpha_toman_front.png',
    scale: 1.35,
    phases: [
      {
        phase: 1,
        hpThreshold: 1.0,
        atkMultiplier: 1.0,
        lightTintHex: '#2b3b2f',
        skillPool: ['bt_bite', 'bt_tail_whip'],
        telegraphNote: 'Boss sắp quật đuôi tạo sóng.',
      },
      {
        phase: 2,
        hpThreshold: 0.5,
        atkMultiplier: 1.25,
        lightTintHex: '#5c2015',
        skillPool: ['bt_tail_whip', 'bt_abyss_crush'],
        telegraphNote: 'CẢNH BÁO: Boss đang tụ Xoáy Nước Hắc Thủy!',
      },
    ],
    rewardCoins: 60,
  },
});

/**
 * Lấy thông tin Boss theo id.
 * @param {string} id
 * @returns {BossDef | null}
 */
export function getBossById(id) {
  return BOSSES[id] ?? null;
}
