// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';
import { createEventBus } from './core/eventBus.js';
import { createSaveRepository } from './core/saveRepository.js';
import { getSpeciesById } from './data/species.js';
import { getVfxTemplate } from './data/vfxTemplates.js';
import { createBattleEngine } from './domain/battleEngine.js?v=1';
import { createSceneManager } from './render/sceneManager.js?v=3';
import { setupTankScene } from './render/tankScene.js?v=3';
import { createFishSprite25D } from './render/fishSprite25D.js?v=4';
import { createBattleScene } from './render/battleScene.js?v=1';
import { createTankHud } from './ui/tankHud.js';
import { createBattleHud } from './ui/battleHud.js?v=1';

/** @typedef {import('./data/types.js').SaveData} SaveData */
/** @typedef {import('./data/types.js').SaveSlot} SaveSlot */

const bus = createEventBus();
const saveRepo = createSaveRepository();

const state = {
  slot: /** @type {SaveSlot} */ ('main'),
  save: saveRepo.loadMain(),
  mode: /** @type {'TANK' | 'BATTLE'} */ ('TANK'),
};

function persistSave() {
  if (state.slot === 'sandbox') {
    saveRepo.saveSandbox(state.save);
  } else {
    saveRepo.saveMain(state.save);
  }
}

function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  const shell = document.createElement('main');
  shell.className = 'app-shell';
  root.replaceChildren(shell);

  const sm = createSceneManager();
  sm.start();

  // Tách riêng nhóm 3D bể cá để ẩn/hiện mượt mà không đụng tankScene.js / fishSprite25D.js
  const tankGroup = new THREE.Group();
  sm.scene.add(tankGroup);
  const tankEnv = setupTankScene(/** @type {any} */ (tankGroup));
  const battleScene = createBattleScene(sm.scene, sm.camera);

  function applyTankAtmosphere() {
    sm.scene.background = new THREE.Color('#141b13');
    sm.scene.fog = new THREE.FogExp2('#151b13', 0.065);
  }
  applyTankAtmosphere();

  /** @type {ReturnType<typeof createFishSprite25D> | null} */
  let activeFishSprite = null;

  /** @type {ReturnType<typeof createBattleEngine> | null} */
  let battleEngine = null;
  /** @type {ReturnType<typeof createBattleHud> | null} */
  let battleHud = null;

  let battleAnimLocked = false;
  let battleRewardClaimed = false;
  let autoThinkTimer = 0;

  /** @type {null | { slot: 'basic' | 'skill' | 'ultimate', elapsed: number, duration: number }} */
  let pendingTiming = null;

  function getActiveFish() {
    return (
      state.save.roster.find((f) => f.uid === state.save.activeTankFishUid) ||
      state.save.roster[0]
    );
  }

  /** @param {string} speciesId */
  function refreshFishSprite(speciesId) {
    if (activeFishSprite) {
      activeFishSprite.dispose();
    }
    const spData = getSpeciesById(speciesId);
    if (!spData) return;

    activeFishSprite = createFishSprite25D(/** @type {any} */ (tankGroup), spData, {
      onAssetError: (path) => {
        hud.updateLog(`Chưa tìm thấy ảnh: ${path} (đang hiện bóng cá tạm)`);
      },
    });
  }

  function renderBattle() {
    if (!battleEngine || !battleHud) return;
    battleHud.render(battleEngine.getSnapshot(), battleAnimLocked || Boolean(pendingTiming), state.slot === 'sandbox');
  }

  /**
   * @param {'basic' | 'skill' | 'ultimate'} slot
   * @param {number} timingMult
   */
  function executePlayerAction(slot, timingMult) {
    if (!battleEngine || !battleHud || battleAnimLocked) return;
    const res = battleEngine.usePlayerSkill(slot, timingMult);
    if (!res.ok) {
      battleHud.spawnFloatText(res.reason || 'Chưa dùng được', 'banner', '#ff9f7c');
      renderBattle();
      return;
    }

    battleAnimLocked = true;
    renderBattle();

    const vfx = res.skill ? getVfxTemplate(res.skill.vfxTemplateId) : null;
    if (timingMult >= 1.2) {
      battleHud.spawnFloatText('PERFECT 1.25×!', 'banner', '#7dffb2');
    } else if (timingMult >= 1.1) {
      battleHud.spawnFloatText('GOOD 1.12×', 'banner', '#ffe18d');
    }

    battleScene.playAttackAnim({
      side: 'player',
      vfx,
      onImpact: () => {
        if (!battleHud) return;
        const color = res.isCrit ? '#ffd166' : '#ff9f7c';
        const suffix = res.isCrit ? '!' : '';
        battleHud.spawnFloatText(`-${res.damage}${suffix}`, 'boss', color);
        if (res.justBroken) {
          battleHud.spawnFloatText('PHÁ GIÁP!', 'banner', '#ffe18d');
        }
        if (res.shieldGained > 0) {
          battleHud.spawnFloatText(`KHIÊN +${res.shieldGained}`, 'player', '#7ee2db');
        }
        if (res.phaseChanged) {
          battleScene.setBossPhaseTint(res.phaseChanged.lightTintHex);
          battleHud.spawnFloatText('PHA 2: CUỒNG NỘ!', 'banner', '#ff7b54');
        }
      },
      onDone: () => {
        battleAnimLocked = false;
        if (res.victory && battleEngine && !battleRewardClaimed) {
          battleRewardClaimed = true;
          const reward = battleEngine.getSnapshot().rewardCoins;
          state.save.coins = (state.save.coins || 0) + reward;
          persistSave();
          bus.emit('save:updated', state.save);
        }
        renderBattle();
      },
    });
  }

  function finishPendingTiming() {
    if (!pendingTiming || !battleHud) return;
    const p = Math.min(1, pendingTiming.elapsed / pendingTiming.duration);
    const chosenSlot = pendingTiming.slot;
    pendingTiming = null;
    battleHud.setTimingBar(false, 0);

    let mult = 1.0;
    if (p >= 0.69 && p <= 0.78) mult = 1.25;
    else if (p >= 0.6 && p <= 0.86) mult = 1.12;
    executePlayerAction(chosenSlot, mult);
  }

  function triggerBossAction() {
    if (!battleEngine || !battleHud || battleAnimLocked) return;
    const snapBefore = battleEngine.getSnapshot();
    const res = battleEngine.executeBossTurn();
    if (!res.ok) return;

    battleAnimLocked = true;
    renderBattle();

    if (res.skipped) {
      if (res.burnTickDmg && res.burnTickDmg > 0) {
        battleHud.spawnFloatText(`Bỏng -${res.burnTickDmg}`, 'boss', '#ff8c42');
      }
      battleHud.spawnFloatText(res.victory ? 'HẠ GỤC!' : 'MẤT LƯỢT', 'banner', '#ffe18d');
      setTimeout(() => {
        battleAnimLocked = false;
        if (res.victory && battleEngine && !battleRewardClaimed) {
          battleRewardClaimed = true;
          state.save.coins = (state.save.coins || 0) + battleEngine.getSnapshot().rewardCoins;
          persistSave();
          bus.emit('save:updated', state.save);
        }
        renderBattle();
      }, 650);
      return;
    }

    const vfx = res.skill ? getVfxTemplate(res.skill.vfxTemplateId) : null;
    battleScene.playAttackAnim({
      side: 'boss',
      vfx,
      onImpact: () => {
        if (!battleHud) return;
        if (res.burnTickDmg && res.burnTickDmg > 0) {
          battleHud.spawnFloatText(`Bỏng -${res.burnTickDmg}`, 'boss', '#ff8c42');
        }
        const dmgText = res.damage > 0 ? `-${res.damage}` : 'ĐỠ HẾT!';
        battleHud.spawnFloatText(dmgText, 'player', res.damage > 0 ? '#ff6f59' : '#7ee2db');
        if (res.autoSwitchedTo && battleEngine) {
          battleScene.loadPlayerFish(battleEngine.getActiveSpecies());
        }
        if (snapBefore.boss.phase >= 2 && res.skill?.slot === 'ultimate') {
          battleHud.spawnFloatText('XOÁY NƯỚC!', 'banner', '#ff7b54');
        }
      },
      onDone: () => {
        battleAnimLocked = false;
        renderBattle();
      },
    });
  }

  function startBattle() {
    if (battleHud) battleHud.destroy();
    pendingTiming = null;
    battleAnimLocked = false;
    battleRewardClaimed = false;
    autoThinkTimer = 0.45;

    battleEngine = createBattleEngine({
      save: state.save,
      activeFishUid: getActiveFish().uid,
    });

    tankGroup.visible = false;
    hud.dom.style.display = 'none';
    state.mode = 'BATTLE';

    battleScene.setBossPhaseTint(battleEngine.getSnapshot().boss.lightTintHex);
    battleScene.loadBoss(battleEngine.getBossDef());
    battleScene.loadPlayerFish(battleEngine.getActiveSpecies());
    battleScene.setActive(true);

    battleHud = createBattleHud(shell, {
      onSkill: (slot) => {
        if (!battleEngine || battleAnimLocked || pendingTiming) return;
        const snap = battleEngine.getSnapshot();
        if (snap.state !== 'PLAYER_TURN') return;
        if (slot === 'skill' && snap.sp < 1) return;
        if (slot === 'ultimate' && snap.activeMember.fury < 100) return;

        // Mở thanh Timing Bar để tăng sát thương chủ động
        pendingTiming = { slot, elapsed: 0, duration: 1.15 };
        battleHud?.setTimingBar(true, 0);
        renderBattle();
      },
      onSwap: (idx) => {
        if (!battleEngine || battleAnimLocked || pendingTiming) return;
        const res = battleEngine.switchMember(idx);
        if (res.ok) {
          battleScene.loadPlayerFish(battleEngine.getActiveSpecies());
          battleHud?.spawnFloatText(`XUẤT TRẬN: ${res.member.nickname}`, 'player', '#ffe18d');
        }
        renderBattle();
      },
      onToggleAuto: () => {
        if (!battleEngine) return;
        battleEngine.toggleAuto();
        autoThinkTimer = 0.35;
        renderBattle();
      },
      onTimingTap: () => finishPendingTiming(),
      onRetry: () => startBattle(),
      onExit: () => exitBattle(),
    });

    renderBattle();
  }

  function exitBattle() {
    pendingTiming = null;
    battleAnimLocked = false;
    if (battleHud) {
      battleHud.destroy();
      battleHud = null;
    }
    battleEngine = null;
    battleScene.setActive(false);

    tankGroup.visible = true;
    applyTankAtmosphere();
    hud.dom.style.display = '';
    state.mode = 'TANK';

    refreshFishSprite(getActiveFish().speciesId);
    bus.emit('save:updated', state.save);
    hud.updateLog('Đã trở về bể nuôi Blackwater.');
  }

  const commands = {
    feed: () => {
      tankEnv.spawnFood((Math.random() - 0.5) * 2.2);
      hud.updateLog('Đã thả mồi! Cá đang bơi lên đớp mồi...');
    },
    tapGlass: () => {
      if (activeFishSprite) {
        activeFishSprite.setTarget((Math.random() - 0.5) * 1.1, 1.35 + Math.random() * 0.8, true);
        activeFishSprite.flare();
        hud.updateLog('Chạm kính! Cá lao lại tò mò, kè mang gồng vây.');
      }
    },
    switchFish: () => {
      const roster = state.save.roster;
      const curIdx = roster.findIndex((f) => f.uid === state.save.activeTankFishUid);
      const nextFish = roster[(curIdx + 1) % roster.length];
      state.save.activeTankFishUid = nextFish.uid;
      persistSave();

      refreshFishSprite(nextFish.speciesId);
      bus.emit('save:updated', state.save);
      hud.updateLog(`Đổi sang ngắm cá: ${nextFish.nickname}`);
    },
    goToBattle: () => startBattle(),
    toggleSandbox: () => {
      if (state.slot === 'main') {
        state.slot = 'sandbox';
        state.save = saveRepo.loadSandbox();
      } else {
        state.slot = 'main';
        state.save = saveRepo.loadMain();
      }
      refreshFishSprite(getActiveFish().speciesId);
      bus.emit('save:updated', state.save);
      hud.updateLog(`Đã chuyển sang ${state.slot === 'sandbox' ? 'SANDBOX' : 'SAVE CHÍNH'}`);
    },
  };

  const hud = createTankHud(shell, bus, commands);
  shell.appendChild(hud.dom);

  sm.onUpdate((dt) => {
    const time = performance.now() * 0.001;

    if (state.mode === 'TANK') {
      tankEnv.update(dt, time);
      if (activeFishSprite) {
        activeFishSprite.update(dt, time, tankEnv.foodItems);
        const ate = tankEnv.consumeFoodNear(activeFishSprite.getPosition(), 0.9);
        if (ate) {
          activeFishSprite.flare();
          hud.updateLog(`${getActiveFish().nickname} đã đớp gọn mồi!`);
        }
      }
      return;
    }

    // Chế độ Đấu trường BATTLE
    battleScene.update(dt, time);
    if (!battleEngine || !battleHud || battleAnimLocked) return;

    if (pendingTiming) {
      pendingTiming.elapsed += dt;
      const progress = pendingTiming.elapsed / pendingTiming.duration;
      battleHud.setTimingBar(true, progress);
      if (progress >= 1) {
        pendingTiming = null;
        battleHud.setTimingBar(false, 0);
        executePlayerAction(battleEngine.pickAutoSkillSlot(), 1.0);
      }
      return;
    }

    const turnEvent = battleEngine.step(dt);
    const snap = battleEngine.getSnapshot();

    if (turnEvent === 'PLAYER_TURN' || turnEvent === 'BOSS_TURN') {
      autoThinkTimer = 0.45;
      renderBattle();
    } else if (snap.state === 'RUNNING') {
      renderBattle();
    }

    if (snap.state === 'BOSS_TURN') {
      autoThinkTimer -= dt;
      if (autoThinkTimer <= 0) triggerBossAction();
    } else if (snap.state === 'PLAYER_TURN' && snap.auto) {
      autoThinkTimer -= dt;
      if (autoThinkTimer <= 0) {
        executePlayerAction(battleEngine.pickAutoSkillSlot(), 1.12);
      }
    }
  });

  bus.on('save:updated', (/** @type {SaveData} */ nextSave) => {
    state.save = nextSave;
    hud.render(nextSave, getActiveFish(), state.slot === 'sandbox');
  });

  refreshFishSprite(getActiveFish().speciesId);
  bus.emit('save:updated', state.save);
  hud.updateLog('Chạm nhẹ kính hoặc thả mồi cho cá ăn!');
}

boot();
