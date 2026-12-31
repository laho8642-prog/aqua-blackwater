// @ts-check

import { createEventBus } from './core/eventBus.js';
import { createSaveRepository } from './core/saveRepository.js';
import { getSpeciesById } from './data/species.js';
import { createSceneManager } from './render/sceneManager.js';
import { setupTankScene } from './render/tankScene.js';
import { createFishSprite25D } from './render/fishSprite25D.js';
import { createTankHud } from './ui/tankHud.js';

/** @typedef {import('./data/types.js').SaveData} SaveData */
/** @typedef {import('./data/types.js').SaveSlot} SaveSlot */

const bus = createEventBus();
const saveRepo = createSaveRepository();

const state = {
  slot: /** @type {SaveSlot} */ ('main'),
  save: saveRepo.loadMain(),
  sceneMode: 'TANK', // TANK | BATTLE
};

function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  // 1. Tạo container giao diện
  const shell = document.createElement('main');
  shell.className = 'app-shell';
  root.replaceChildren(shell);

  // 2. Khởi tạo WebGL 2.5D
  const sm = createSceneManager();
  sm.start();

  const tankEnv = setupTankScene(sm.scene);
  let activeFishSprite = null;

  function refreshFishSprite(speciesId) {
    if (activeFishSprite) {
      activeFishSprite.dispose();
    }
    const spData = getSpeciesById(speciesId);
    if (spData) {
      activeFishSprite = createFishSprite25D(sm.scene, spData);
    }
  }

  // Lấy cá đang hoạt động
  function getActiveFish() {
    return state.save.roster.find(f => f.uid === state.save.activeTankFishUid) || state.save.roster[0];
  }

  // 3. Khởi tạo HUD & Tập lệnh Command
  const commands = {
    feed: () => {
      tankEnv.spawnFood((Math.random() - 0.5) * 5);
      hud.updateLog('Đã thả mồi! Cá đang rượt mồi ăn...');
    },
    tapGlass: () => {
      if (activeFishSprite) {
        activeFishSprite.setTarget((Math.random() - 0.5) * 2, -1, true);
        activeFishSprite.flare();
        hud.updateLog('Chạm kính! Cá lao lại tò mò, kè mang gồng vây.');
      }
    },
    switchFish: () => {
      const roster = state.save.roster;
      const curIdx = roster.findIndex(f => f.uid === state.save.activeTankFishUid);
      const nextFish = roster[(curIdx + 1) % roster.length];
      state.save.activeTankFishUid = nextFish.uid;

      if (state.slot === 'sandbox') {
        saveRepo.saveSandbox(state.save);
      } else {
        saveRepo.saveMain(state.save);
      }

      refreshFishSprite(nextFish.speciesId);
      bus.emit('save:updated', state.save);
      hud.updateLog(`Đổi sang ngắm cá: ${nextFish.nickname}`);
    },
    goToBattle: () => {
      hud.updateLog('Đang chuẩn bị đấu trường... (Task #4 sắp kích hoạt)');
    },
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

  // Vòng lặp cập nhật WebGL
  sm.onUpdate((dt) => {
    const time = performance.now() * 0.001;
    tankEnv.update(dt, time);
    if (activeFishSprite) {
      activeFishSprite.update(dt, time, tankEnv.foodItems);
    }
  });

  bus.on('save:updated', (/** @type {SaveData} */ nextSave) => {
    state.save = nextSave;
    const fish = getActiveFish();
    hud.render(nextSave, fish, state.slot === 'sandbox');
  });

  // Khởi động con cá đầu tiên
  refreshFishSprite(getActiveFish().speciesId);
  bus.emit('save:updated', state.save);
  hud.updateLog('Chạm nhẹ kính hoặc thả mồi cho cá ăn!');
}

boot();
