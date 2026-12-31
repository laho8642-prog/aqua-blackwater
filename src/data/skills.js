// @ts-check

/**
 * Danh sách chiêu thức thuần dữ liệu cho v0.1 (Red Barito, Yellow Sentarum, Boss Alpha).
 * Tầng: src/data/ — KHÔNG import tầng khác.
 */

/** @typedef {import('./types.js').SkillDef} SkillDef */

/** @type {Readonly<Record<string, SkillDef>>} */
export const SKILLS = Object.freeze({
  // --- Red Barito (fire / attacker) ---
  rb_basic: {
    id: 'rb_basic',
    name: 'Táp Xích Hỏa',
    slot: 'basic',
    element: 'fire',
    power: 1.0,
    breakDamage: 15,
    furyDelta: 25,
    effect: 'none',
    effectValue: 0,
    effectTurns: 0,
    vfxTemplateId: 'vfx_fire_strike',
  },
  rb_skill: {
    id: 'rb_skill',
    name: 'Kè Mang Rực Lửa',
    slot: 'skill',
    element: 'fire',
    power: 1.65,
    breakDamage: 32,
    furyDelta: 15,
    effect: 'burn',
    effectValue: 18,
    effectTurns: 2,
    vfxTemplateId: 'vfx_fire_flare',
  },
  rb_ult: {
    id: 'rb_ult',
    name: 'Liệt Diễm Đớp Mồi',
    slot: 'ultimate',
    element: 'fire',
    power: 3.1,
    breakDamage: 55,
    furyDelta: -100,
    effect: 'burn',
    effectValue: 32,
    effectTurns: 3,
    vfxTemplateId: 'vfx_fire_ult',
  },

  // --- Yellow Sentarum (earth / balanced) ---
  ys_basic: {
    id: 'ys_basic',
    name: 'Đớp Trầm',
    slot: 'basic',
    element: 'earth',
    power: 1.0,
    breakDamage: 16,
    furyDelta: 25,
    effect: 'none',
    effectValue: 0,
    effectTurns: 0,
    vfxTemplateId: 'vfx_earth_strike',
  },
  ys_skill: {
    id: 'ys_skill',
    name: 'Vảy Vàng Hộ Thể',
    slot: 'skill',
    element: 'earth',
    power: 1.25,
    breakDamage: 26,
    furyDelta: 15,
    effect: 'shield',
    effectValue: 95,
    effectTurns: 2,
    vfxTemplateId: 'vfx_earth_shield',
  },
  ys_ult: {
    id: 'ys_ult',
    name: 'Kim Sa Trấn Thủy',
    slot: 'ultimate',
    element: 'earth',
    power: 2.6,
    breakDamage: 65,
    furyDelta: -100,
    effect: 'stun',
    effectValue: 1,
    effectTurns: 1,
    vfxTemplateId: 'vfx_earth_ult',
  },

  // --- Boss Stage 1: Lóc Bông Hắc Thủy (water / shadow) ---
  bt_bite: {
    id: 'bt_bite',
    name: 'Cắn Xé Đáy Sâu',
    slot: 'basic',
    element: 'water',
    power: 1.0,
    breakDamage: 0,
    furyDelta: 20,
    effect: 'none',
    effectValue: 0,
    effectTurns: 0,
    vfxTemplateId: 'vfx_water_strike',
  },
  bt_tail_whip: {
    id: 'bt_tail_whip',
    name: 'Quật Đuôi Tạo Sóng',
    slot: 'skill',
    element: 'water',
    power: 1.35,
    breakDamage: 0,
    furyDelta: 25,
    effect: 'slow',
    effectValue: 18,
    effectTurns: 2,
    vfxTemplateId: 'vfx_water_wave',
  },
  bt_abyss_crush: {
    id: 'bt_abyss_crush',
    name: 'Xoáy Nước Hắc Thủy',
    slot: 'ultimate',
    element: 'shadow',
    power: 1.95,
    breakDamage: 0,
    furyDelta: -100,
    effect: 'none',
    effectValue: 0,
    effectTurns: 0,
    vfxTemplateId: 'vfx_shadow_ult',
  },
});

/**
 * Lấy định nghĩa chiêu thức theo id.
 * @param {string} id
 * @returns {SkillDef | null}
 */
export function getSkillById(id) {
  return SKILLS[id] ?? null;
}
