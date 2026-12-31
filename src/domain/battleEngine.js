// @ts-check

/**
 * Bộ máy chiến đấu ATB theo lượt + Boss 2 pha + Break Bar + AUTO.
 * Tầng: src/domain/ — KHÔNG import core/render/ui/DOM/Three.js.
 */

import { getSpeciesById } from '../data/species.js';
import { getSkillById } from '../data/skills.js';
import { FIRST_STAGE_BOSS_ID, getBossById } from '../data/bosses.js';
import { calcBreakDamage, calcDamage, calcFishBattleStats } from './combatMath.js';

/** @typedef {import('../data/types.js').SaveData} SaveData */
/** @typedef {import('../data/types.js').SkillDef} SkillDef */

const ATB_MAX = 100;
const ATB_BASE_RATE = 24; // Đầy thanh sau ~3.8s ở tốc độ ~100
const MAX_SP = 5;
const START_SP = 2;

/**
 * @param {{ save: SaveData, activeFishUid?: string, bossId?: string }} options
 */
export function createBattleEngine(options) {
  const bossDef = getBossById(options.bossId || FIRST_STAGE_BOSS_ID);
  if (!bossDef) {
    throw new Error(`Không tìm thấy Boss id: ${options.bossId || FIRST_STAGE_BOSS_ID}`);
  }

  const squad = options.save.roster
    .map((owned) => {
      const species = getSpeciesById(owned.speciesId);
      if (!species) return null;
      const stats = calcFishBattleStats(species, owned);
      return {
        uid: owned.uid,
        nickname: owned.nickname || species.name,
        level: owned.level || 1,
        stars: owned.stars || 1,
        species,
        ...stats,
        hp: stats.maxHp,
        fury: 25,
        shield: 0,
        shieldTurns: 0,
        slowTurns: 0,
        slowValue: 0,
        atb: 65, // Vào trận cá đi trước một nhịp cho đã tay
      };
    })
    .filter((m) => m !== null);

  if (squad.length === 0) {
    throw new Error('Đội hình chưa có cá hợp lệ để chiến đấu.');
  }

  let activeIndex = Math.max(
    0,
    squad.findIndex((m) => m.uid === (options.activeFishUid || options.save.activeTankFishUid))
  );

  const boss = {
    def: bossDef,
    id: bossDef.id,
    name: bossDef.name,
    element: bossDef.element,
    maxHp: bossDef.baseStats.hp,
    hp: bossDef.baseStats.hp,
    atk: bossDef.baseStats.atk,
    defStat: bossDef.baseStats.def,
    spd: bossDef.baseStats.spd,
    critRate: bossDef.baseStats.critRate,
    critDmg: bossDef.baseStats.critDmg,
    maxBreak: bossDef.maxBreak,
    breakGauge: bossDef.maxBreak,
    broken: false,
    fury: 15,
    phase: 1,
    atkMultiplier: bossDef.phases[0].atkMultiplier,
    lightTintHex: bossDef.phases[0].lightTintHex,
    burnDamage: 0,
    burnTurns: 0,
    stunTurns: 0,
    atb: 25,
    nextSkillId: bossDef.phases[0].skillPool[0],
  };

  /** @type {'RUNNING' | 'PLAYER_TURN' | 'BOSS_TURN' | 'WIN' | 'LOSE'} */
  let state = 'RUNNING';
  let sp = START_SP;
  let turnCount = 1;
  let auto = false;
  let lastLog = `${boss.name} chắn lối! Chọn chiêu khi đầy thanh ATB.`;
  let swappedThisTurn = false;
  let hasBossPhase2Triggered = false;

  function getActiveMember() {
    return squad[activeIndex];
  }

  /** @returns {SkillDef[]} */
  function getActiveSkills() {
    const member = getActiveMember();
    return member.species.skillIds
      .map((id) => getSkillById(id))
      .filter((s) => s !== null);
  }

  function pickNextBossSkill() {
    const phaseDef = boss.def.phases.find((p) => p.phase === boss.phase) || boss.def.phases[0];
    if (boss.phase >= 2 && boss.fury >= 100 && phaseDef.skillPool.includes('bt_abyss_crush')) {
      boss.nextSkillId = 'bt_abyss_crush';
      return;
    }
    const nonUltPool = phaseDef.skillPool.filter((id) => id !== 'bt_abyss_crush');
    const pool = nonUltPool.length > 0 ? nonUltPool : phaseDef.skillPool;
    boss.nextSkillId = pool[Math.floor(Math.random() * pool.length)];
  }

  function getTelegraphText() {
    const nextSkill = getSkillById(boss.nextSkillId);
    if (boss.broken) return 'BOSS ĐANG PHÁ GIÁP — Sát thương nhận vào +40%!';
    if (boss.stunTurns > 0) return 'BOSS BỊ CHOÁNG — Sắp mất lượt!';
    if (nextSkill && nextSkill.slot === 'ultimate') {
      return `CẢNH BÁO: Boss sắp tung ${nextSkill.name}!`;
    }
    const phaseDef = boss.def.phases.find((p) => p.phase === boss.phase) || boss.def.phases[0];
    return nextSkill ? `Boss chuẩn bị: ${nextSkill.name}` : phaseDef.telegraphNote;
  }

  /**
   * Tiến thanh ATB khi không chờ quyết định.
   * @param {number} dt
   * @returns {'PLAYER_TURN' | 'BOSS_TURN' | null}
   */
  function step(dt) {
    if (state !== 'RUNNING') return null;

    const member = getActiveMember();
    const playerSpd = Math.max(40, member.spd - (member.slowTurns > 0 ? member.slowValue : 0));
    member.atb = Math.min(ATB_MAX, member.atb + (playerSpd / 100) * ATB_BASE_RATE * dt);
    boss.atb = Math.min(ATB_MAX, boss.atb + (boss.spd / 100) * ATB_BASE_RATE * dt);

    if (member.atb >= ATB_MAX) {
      state = 'PLAYER_TURN';
      swappedThisTurn = false;
      return 'PLAYER_TURN';
    }
    if (boss.atb >= ATB_MAX) {
      state = 'BOSS_TURN';
      return 'BOSS_TURN';
    }
    return null;
  }

  /**
   * @param {number} targetIndex
   */
  function switchMember(targetIndex) {
    if (state !== 'PLAYER_TURN') return { ok: false, reason: 'Chưa đến lượt.' };
    if (targetIndex === activeIndex || !squad[targetIndex] || squad[targetIndex].hp <= 0) {
      return { ok: false, reason: 'Không thể đổi sang cá này.' };
    }
    if (swappedThisTurn) {
      return { ok: false, reason: 'Mỗi lượt chỉ đổi cá 1 lần.' };
    }

    const oldAtb = squad[activeIndex].atb;
    activeIndex = targetIndex;
    squad[activeIndex].atb = oldAtb;
    swappedThisTurn = true;
    lastLog = `Đổi sang ${squad[activeIndex].nickname} vào thế tấn công!`;
    return { ok: true, member: squad[activeIndex] };
  }

  /**
   * Kiểm tra chuyển Pha 2 của Boss.
   */
  function checkBossPhaseTransition() {
    if (hasBossPhase2Triggered || boss.hp <= 0) return null;
    const p2 = boss.def.phases.find((p) => p.phase === 2);
    if (!p2) return null;
    if (boss.hp / boss.maxHp <= p2.hpThreshold) {
      hasBossPhase2Triggered = true;
      boss.phase = 2;
      boss.atkMultiplier = p2.atkMultiplier;
      boss.lightTintHex = p2.lightTintHex;
      boss.fury = Math.max(boss.fury, 100); // Đẩy nộ để cảnh báo Xoáy Nước Hắc Thủy ngay!
      pickNextBossSkill();
      return {
        phase: 2,
        lightTintHex: p2.lightTintHex,
        note: p2.telegraphNote,
      };
    }
    return null;
  }

  /**
   * Thực thi chiêu thức của người chơi.
   * @param {'basic' | 'skill' | 'ultimate'} slot
   * @param {number} [timingMult=1.0]
   */
  function usePlayerSkill(slot, timingMult = 1.0) {
    if (state !== 'PLAYER_TURN') return { ok: false, reason: 'Chưa đến lượt bạn.' };
    const member = getActiveMember();
    const skills = getActiveSkills();
    const skill = skills.find((s) => s.slot === slot);
    if (!skill) return { ok: false, reason: 'Không tìm thấy chiêu thức.' };

    if (slot === 'skill' && sp < 1) {
      return { ok: false, reason: 'Cần 1 SP (hãy đánh thường để tích).' };
    }
    if (slot === 'ultimate' && member.fury < 100) {
      return { ok: false, reason: 'Chưa đủ 100% Nộ.' };
    }

    // Tiêu / cộng tài nguyên
    if (slot === 'basic') sp = Math.min(MAX_SP, sp + 1);
    if (slot === 'skill') sp = Math.max(0, sp - 1);
    member.fury = Math.max(0, Math.min(100, member.fury + skill.furyDelta));

    // Giảm buff/debuff theo lượt hành động của cá
    if (member.slowTurns > 0) member.slowTurns--;
    if (member.shieldTurns > 0) {
      member.shieldTurns--;
      if (member.shieldTurns === 0) member.shield = 0;
    }

    // Tính sát thương & phá giáp
    const hit = calcDamage({
      atk: member.atk,
      critRate: member.critRate,
      critDmg: member.critDmg,
      defenderDef: boss.defStat,
      skill,
      defenderElement: boss.element,
      timingMult,
      targetBroken: boss.broken,
    });
    boss.hp = Math.max(0, boss.hp - hit.damage);

    let justBroken = false;
    const breakDmg = calcBreakDamage(skill, boss.element, timingMult);
    if (!boss.broken && breakDmg > 0 && boss.hp > 0) {
      boss.breakGauge = Math.max(0, boss.breakGauge - breakDmg);
      if (boss.breakGauge === 0) {
        boss.broken = true;
        boss.atb = 0;
        justBroken = true;
      }
    }

    // Hiệu ứng phụ
    /** @type {string[]} */
    const tags = [];
    if (hit.isCrit) tags.push('CHÍ MẠNG');
    if (hit.elemMult > 1.05) tags.push('KHẮC HỆ');
    if (timingMult >= 1.2) tags.push('PERFECT');
    else if (timingMult >= 1.1) tags.push('GOOD');

    if (skill.effect === 'burn' && boss.hp > 0) {
      boss.burnDamage = skill.effectValue;
      boss.burnTurns = skill.effectTurns;
      tags.push(`BỎNG ${skill.effectTurns}L`);
    } else if (skill.effect === 'shield') {
      member.shield = skill.effectValue;
      member.shieldTurns = skill.effectTurns;
      tags.push(`KHIÊN +${skill.effectValue}`);
    } else if (skill.effect === 'stun' && boss.hp > 0) {
      boss.stunTurns = Math.max(boss.stunTurns, skill.effectTurns);
      tags.push('CHOÁNG!');
    }
    if (justBroken) tags.push('PHÁ GIÁP!');

    const phaseChanged = checkBossPhaseTransition();

    member.atb = 0;
    turnCount++;

    if (boss.hp <= 0) {
      state = 'WIN';
      lastLog = `${member.nickname} kết liễu ${boss.name}! (+${boss.def.rewardCoins} xu)`;
    } else {
      state = 'RUNNING';
      const extra = tags.length > 0 ? ` [${tags.join(' · ')}]` : '';
      lastLog = `${member.nickname} dùng ${skill.name}: ${hit.damage} ST${extra}`;
      if (phaseChanged) {
        lastLog += ` — PHA 2: ${phaseChanged.note}`;
      }
    }

    return {
      ok: true,
      side: 'player',
      skill,
      damage: hit.damage,
      isCrit: hit.isCrit,
      breakDmg,
      justBroken,
      shieldGained: skill.effect === 'shield' ? skill.effectValue : 0,
      phaseChanged,
      timingMult,
      victory: state === 'WIN',
    };
  }

  /**
   * Thực thi lượt của Boss.
   */
  function executeBossTurn() {
    if (state !== 'BOSS_TURN') return { ok: false };

    // Thiêu đốt đầu lượt Boss
    let burnTickDmg = 0;
    if (boss.burnTurns > 0) {
      burnTickDmg = boss.burnDamage;
      boss.hp = Math.max(0, boss.hp - burnTickDmg);
      boss.burnTurns--;
      if (boss.hp <= 0) {
        state = 'WIN';
        lastLog = `${boss.name} gục ngã vì vết bỏng! (+${boss.def.rewardCoins} xu)`;
        return { ok: true, side: 'boss', skipped: true, burnTickDmg, victory: true };
      }
    }

    // Mất lượt nếu bị Phá Giáp hoặc Choáng
    if (boss.broken || boss.stunTurns > 0) {
      const wasBroken = boss.broken;
      if (boss.broken) {
        boss.broken = false;
        boss.breakGauge = boss.maxBreak;
      }
      if (boss.stunTurns > 0) boss.stunTurns--;
      boss.atb = 0;
      state = 'RUNNING';
      lastLog = wasBroken
        ? `${boss.name} choáng vì vỡ giáp, mất lượt và hồi khiên!`
        : `${boss.name} bị choáng cứng, không thể ra đòn!`;
      if (burnTickDmg > 0) lastLog += ` (Bỏng -${burnTickDmg})`;
      return { ok: true, side: 'boss', skipped: true, burnTickDmg, victory: false };
    }

    const skill = getSkillById(boss.nextSkillId) || getSkillById('bt_bite');
    if (!skill) {
      boss.atb = 0;
      state = 'RUNNING';
      return { ok: true, side: 'boss', skipped: true };
    }

    const member = getActiveMember();
    boss.fury = Math.max(0, Math.min(100, boss.fury + skill.furyDelta));

    const hit = calcDamage({
      atk: boss.atk,
      atkMultiplier: boss.atkMultiplier,
      critRate: boss.critRate,
      critDmg: boss.critDmg,
      defenderDef: member.def,
      skill,
      defenderElement: member.species.element,
      timingMult: 1.0,
    });

    let remainDmg = hit.damage;
    let absorbed = 0;
    if (member.shield > 0) {
      absorbed = Math.min(member.shield, remainDmg);
      member.shield -= absorbed;
      remainDmg -= absorbed;
    }

    member.hp = Math.max(0, member.hp - remainDmg);
    member.fury = Math.min(100, member.fury + 12); // Trúng đòn tích thêm nộ

    if (skill.effect === 'slow' && member.hp > 0) {
      member.slowValue = skill.effectValue;
      member.slowTurns = skill.effectTurns;
    }

    let autoSwitchedTo = null;
    if (member.hp <= 0) {
      const nextAliveIdx = squad.findIndex((m) => m.hp > 0);
      if (nextAliveIdx === -1) {
        state = 'LOSE';
        lastLog = `${boss.name} tung ${skill.name}: ${hit.damage} ST. Đội hình đã gục ngã!`;
      } else {
        activeIndex = nextAliveIdx;
        squad[activeIndex].atb = Math.max(squad[activeIndex].atb, 75);
        autoSwitchedTo = squad[activeIndex];
        state = 'RUNNING';
        lastLog = `${member.nickname} kiệt sức! ${autoSwitchedTo.nickname} lao vào ứng cứu!`;
      }
    } else {
      state = 'RUNNING';
      const absorbNote = absorbed > 0 ? ` (Khiên chặn ${absorbed})` : '';
      const burnNote = burnTickDmg > 0 ? ` · Bỏng -${burnTickDmg}` : '';
      lastLog = `${boss.name} dùng ${skill.name}: ${remainDmg} ST${absorbNote}${burnNote}`;
    }

    boss.atb = 0;
    pickNextBossSkill();

    return {
      ok: true,
      side: 'boss',
      skipped: false,
      skill,
      damage: remainDmg,
      absorbed,
      isCrit: hit.isCrit,
      burnTickDmg,
      autoSwitchedTo,
      defeat: state === 'LOSE',
    };
  }

  /**
   * Quyết định thông minh khi bật AUTO.
   * @returns {'basic' | 'skill' | 'ultimate'}
   */
  function pickAutoSkillSlot() {
    const member = getActiveMember();
    if (member.fury >= 100) return 'ultimate';
    if (sp >= 1) return 'skill';
    return 'basic';
  }

  function toggleAuto() {
    auto = !auto;
    return auto;
  }

  function getSnapshot() {
    const member = getActiveMember();
    return {
      state,
      turnCount,
      sp,
      maxSp: MAX_SP,
      auto,
      lastLog,
      swappedThisTurn,
      telegraphText: getTelegraphText(),
      rewardCoins: boss.def.rewardCoins,
      activeIndex,
      activeMember: {
        uid: member.uid,
        nickname: member.nickname,
        level: member.level,
        stars: member.stars,
        speciesId: member.species.id,
        accentHex: member.species.accentHex,
        hp: member.hp,
        maxHp: member.maxHp,
        fury: member.fury,
        shield: member.shield,
        slowTurns: member.slowTurns,
        atb: member.atb,
      },
      squadSummary: squad.map((m, idx) => ({
        index: idx,
        uid: m.uid,
        nickname: m.nickname,
        hp: m.hp,
        maxHp: m.maxHp,
        speciesId: m.species.id,
        accentHex: m.species.accentHex,
        isActive: idx === activeIndex,
      })),
      activeSkills: getActiveSkills(),
      boss: {
        id: boss.id,
        name: boss.name,
        hp: boss.hp,
        maxHp: boss.maxHp,
        breakGauge: boss.breakGauge,
        maxBreak: boss.maxBreak,
        broken: boss.broken,
        fury: boss.fury,
        phase: boss.phase,
        lightTintHex: boss.lightTintHex,
        burnTurns: boss.burnTurns,
        stunTurns: boss.stunTurns,
        atb: boss.atb,
        nextSkillId: boss.nextSkillId,
      },
    };
  }

  return {
    step,
    switchMember,
    usePlayerSkill,
    executeBossTurn,
    pickAutoSkillSlot,
    toggleAuto,
    getSnapshot,
    getBossDef: () => boss.def,
    getActiveSpecies: () => getActiveMember().species,
  };
}
