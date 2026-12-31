// @ts-check

/**
 * Công thức chỉ số, khắc hệ, sát thương và phá giáp thuần logic.
 * Tầng: src/domain/ — KHÔNG import core/render/ui/DOM/Three.js.
 */

/** @typedef {import('../data/types.js').FishSpecies} FishSpecies */
/** @typedef {import('../data/types.js').OwnedFish} OwnedFish */
/** @typedef {import('../data/types.js').SkillDef} SkillDef */
/** @typedef {import('../data/types.js').ElementType} ElementType */

/** @type {Readonly<Record<string, Readonly<Record<string, number>>>>} */
const ELEMENT_TABLE = Object.freeze({
  fire: { water: 0.9, earth: 1.0, fire: 1.0, shadow: 1.0 },
  earth: { water: 1.2, fire: 1.0, earth: 1.0, shadow: 1.0 },
  water: { fire: 1.15, earth: 0.85, water: 1.0, shadow: 1.0 },
  shadow: { fire: 1.05, earth: 1.0, water: 1.0, shadow: 1.0 },
});

/**
 * Tính chỉ số chiến đấu thực tế từ dữ liệu loài + cấp/sao của cá đang nuôi.
 * @param {FishSpecies} species
 * @param {OwnedFish} owned
 */
export function calcFishBattleStats(species, owned) {
  const level = Math.max(1, Number(owned.level) || 1);
  const stars = Math.max(1, Number(owned.stars) || 1);
  const scale = (1 + (level - 1) * 0.08) * (1 + (stars - 1) * 0.06);

  return {
    maxHp: Math.round(species.baseStats.hp * scale),
    atk: Math.round(species.baseStats.atk * scale),
    def: Math.round(species.baseStats.def * scale),
    spd: Math.round(species.baseStats.spd * (1 + (level - 1) * 0.015)),
    critRate: species.baseStats.critRate,
    critDmg: species.baseStats.critDmg,
  };
}

/**
 * Hệ số khắc hệ.
 * @param {ElementType} atkElem
 * @param {ElementType} defElem
 */
export function getElementMultiplier(atkElem, defElem) {
  const row = ELEMENT_TABLE[atkElem];
  if (!row) return 1.0;
  return row[defElem] ?? 1.0;
}

/**
 * Tính sát thương đòn đánh.
 * @param {{
 *   atk: number,
 *   atkMultiplier?: number,
 *   critRate: number,
 *   critDmg: number,
 *   defenderDef: number,
 *   skill: SkillDef,
 *   defenderElement: ElementType,
 *   timingMult?: number,
 *   targetBroken?: boolean,
 *   rng?: () => number,
 * }} params
 */
export function calcDamage(params) {
  const rng = params.rng ?? Math.random;
  const atkMult = params.atkMultiplier ?? 1.0;
  const timingMult = params.timingMult ?? 1.0;
  const breakBonus = params.targetBroken ? 1.4 : 1.0;
  const elemMult = getElementMultiplier(params.skill.element, params.defenderElement);
  const defMit = 100 / (100 + Math.max(0, params.defenderDef));
  const variance = 0.94 + rng() * 0.12;
  const isCrit = rng() < params.critRate;
  const critMult = isCrit ? params.critDmg : 1.0;

  const raw =
    params.atk *
    atkMult *
    params.skill.power *
    defMit *
    elemMult *
    timingMult *
    breakBonus *
    critMult *
    variance;

  return {
    damage: Math.max(1, Math.round(raw)),
    isCrit,
    elemMult,
    breakBonusActive: Boolean(params.targetBroken),
  };
}

/**
 * Tính điểm phá giáp Break Bar lên Boss.
 * @param {SkillDef} skill
 * @param {ElementType} defenderElement
 * @param {number} [timingMult=1.0]
 */
export function calcBreakDamage(skill, defenderElement, timingMult = 1.0) {
  if (skill.breakDamage <= 0) return 0;
  const elemBonus = getElementMultiplier(skill.element, defenderElement) > 1.05 ? 1.15 : 1.0;
  const timingBonus = timingMult >= 1.2 ? 1.15 : 1.0;
  return Math.round(skill.breakDamage * elemBonus * timingBonus);
}
