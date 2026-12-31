// @ts-check

import { createEventBus } from './core/eventBus.js';
import { createSaveRepository } from './core/saveRepository.js';
import { getSpeciesById } from './data/species.js';
import { createSceneManager } from './render/sceneManager.js?v=3';
import { setupTankScene } from './render/tankScene.js?v=3';
import { createFishSprite25D } from './render/fishSprite25D.js?v=3';
import { createTankHud } from './ui/tankHud.js';

/** @typedef {import('./data/types.js').SaveData} SaveData */
/** @typedef {import('./data/types.js').SaveSlot} SaveSlot */

const bus = createEventBus();
const saveRepo = createSaveRepository();

const state = {
  slot: /** @type {SaveSlot} */ ('main'),
  save: saveRepo.loadMain(),
};

function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  const shell = document.createElement('main');
  shell.className = 'app-shell';
  root.replaceChildren(shell);

  const sm = createSceneManager();
  sm.start();

  const tankEnv = setupTankScene(sm.scene);
  /** @type {ReturnType<typeof createFishSprite25D> | null} */
  let activeFishSprite = null;

  function getActiveFish() {
    return (
      state.save.roster.find((f) => f.uid === state.save.activeTankFishUid) ||
      state.save.roster[0]
    );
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

  /** @param {string} speciesId */
  function refreshFishSprite(speciesId) {
    if (activeFishSprite) {
      activeFishSprite.dispose();
    }
    const spData = getSpeciesById(speciesId);
    if (!spData) return;

    activeFishSprite = createFishSprite25D(sm.scene, spData, {
      onAssetError: (path) => {
        hud.updateLog(`Chưa tìm thấy ảnh: ${path} (đang hiện bóng cá tạm)`);
      },
    });
  }

  sm.onUpdate((dt) => {
    const time = performance.now() * 0.001;
    tankEnv.update(dt, time);
    if (activeFishSprite) {
      activeFishSprite.update(dt, time, tankEnv.foodItems);
      const ate = tankEnv.consumeFoodNear(activeFishSprite.getPosition(), 0.9);
      if (ate) {
        activeFishSprite.flare();
        hud.updateLog(`${getActiveFish().nickname} đã đớp gọn mồi!`);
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
