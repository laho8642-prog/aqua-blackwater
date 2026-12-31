// @ts-check

import { createEventBus } from './core/eventBus.js';
import { createSaveRepository } from './core/saveRepository.js';

/** @typedef {import('./data/types.js').SaveData} SaveData */
/** @typedef {import('./data/types.js').SaveSlot} SaveSlot */

const APP_VERSION = 'v0.1.0-foundation';

const bus = createEventBus();
const saveRepo = createSaveRepository();

/** @type {{ slot: SaveSlot, save: SaveData }} */
const state = {
  slot: 'main',
  save: saveRepo.loadMain(),
};

/**
 * Tạo node HTML gọn và an toàn (không dùng innerHTML cho dữ liệu động).
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  const shell = el('main', 'app-shell');

  // Khu vực trên (2/3 màn hình)
  const stage = el('section', 'stage-area');
  const topBar = el('div', 'top-bar');
  const slotBadge = el('span', 'slot-badge');
  const storageChip = el('span', 'roster-meta', `Lưu: ${saveRepo.getStorageMode()}`);
  topBar.append(slotBadge, storageChip);

  const titleBlock = el('div', 'title-block');
  titleBlock.append(
    el('h1', '', 'Aqua Life: Blackwater'),
    el('p', '', 'Task #1 · Kiểm chứng khung dọc 390×844 & tách cứng Save')
  );

  const statsCard = el('div', 'glass-card');
  const statGrid = el('div', 'stat-grid');

  const coinBox = el('div', 'stat-box');
  coinBox.append(el('div', 'stat-label', 'Số xu hiện tại'));
  const coinValue = el('div', 'stat-value');
  coinBox.append(coinValue);

  const fishBox = el('div', 'stat-box');
  fishBox.append(el('div', 'stat-label', 'Số cá sở hữu'));
  const fishValue = el('div', 'stat-value');
  fishBox.append(fishValue);

  statGrid.append(coinBox, fishBox);
  const rosterList = el('div', 'roster-list');
  statsCard.append(statGrid, rosterList);

  const logCard = el('div', 'glass-card');
  const statusLog = el('p', 'status-log', 'Đã nạp hệ thống thành công.');
  logCard.append(statusLog);

  stage.append(topBar, titleBlock, statsCard, logCard);

  // Khu vực 1/3 dưới (Thumb Zone)
  const thumbZone = el('section', 'thumb-zone');
  const addCoinBtn = el('button', 'btn btn-primary', '+10 xu (Thử lưu ngay)');
  const switchSlotBtn = el('button', 'btn');
  const resetSandboxBtn = el('button', 'btn btn-danger', 'Reset riêng Sandbox (không đụng Main)');
  const metaFoot = el('div', 'meta-foot', `${APP_VERSION} · Không dùng sw.js khi dev`);

  thumbZone.append(addCoinBtn, switchSlotBtn, resetSandboxBtn, metaFoot);
  shell.append(stage, thumbZone);
  root.replaceChildren(shell);

  // Lắng nghe EventBus để cập nhật giao diện
  bus.on('save:updated', (/** @type {SaveData} */ nextSave) => {
    state.save = nextSave;
    const isSandbox = state.slot === 'sandbox';

    slotBadge.textContent = isSandbox ? 'SANDBOX · CÁCH LY' : 'SAVE CHÍNH (MAIN)';
    slotBadge.classList.toggle('is-sandbox', isSandbox);

    coinValue.textContent = String(nextSave.coins);
    fishValue.textContent = String(nextSave.roster.length);

    rosterList.replaceChildren();
    for (const fish of nextSave.roster) {
      const row = el('div', 'roster-item');
      row.append(
        el('span', '', fish.nickname),
        el('span', 'roster-meta', `Lv.${fish.level} · ${fish.stars}★`)
      );
      rosterList.append(row);
    }

    switchSlotBtn.textContent = isSandbox
      ? 'Quay về Save chính (Main)'
      : 'Mở Sandbox thử nghiệm';
    resetSandboxBtn.hidden = !isSandbox;
  });

  bus.on('log:info', (/** @type {string} */ msg) => {
    statusLog.textContent = msg;
  });

  // Các nút thao tác
  addCoinBtn.addEventListener('click', () => {
    const draft = { ...state.save, coins: state.save.coins + 10 };
    const saved = state.slot === 'sandbox'
      ? saveRepo.saveSandbox(draft)
      : saveRepo.saveMain(draft);
    bus.emit('save:updated', saved);
    bus.emit('log:info', `Đã cộng +10 xu vào [${state.slot.toUpperCase()}] (còn ${saved.coins} xu).`);
  });

  switchSlotBtn.addEventListener('click', () => {
    if (state.slot === 'main') {
      state.slot = 'sandbox';
      bus.emit('save:updated', saveRepo.loadSandbox());
      bus.emit('log:info', 'Đã chuyển sang SANDBOX. Mọi thay đổi bị cách ly khỏi Main.');
    } else {
      state.slot = 'main';
      bus.emit('save:updated', saveRepo.loadMain());
      bus.emit('log:info', 'Đã về SAVE CHÍNH. Số liệu được giữ nguyên độc lập.');
    }
  });

  resetSandboxBtn.addEventListener('click', () => {
    if (state.slot !== 'sandbox') return;
    const reset = saveRepo.resetSandbox();
    bus.emit('save:updated', reset);
    bus.emit('log:info', 'Đã reset riêng SANDBOX về 9999 xu. Save chính không bị ảnh hưởng.');
  });

  // Render lần đầu
  bus.emit('save:updated', state.save);
}

boot();
