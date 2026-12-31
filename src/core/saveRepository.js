// @ts-check

import { createDefaultSave, sanitizeSave } from '../domain/saveSchema.js';

/** @typedef {import('../data/types.js').SaveData} SaveData */
/** @typedef {import('../data/types.js').SaveSlot} SaveSlot */

/**
 * @typedef {Object} StorageAdapter
 * @property {'localStorage' | 'memory'} mode
 * @property {(key: string) => string | null} getItem
 * @property {(key: string, value: string) => void} setItem
 */

/** Khóa lưu trữ riêng biệt, không dùng chung với bản Aqua-test cũ. */
const STORAGE_KEYS = Object.freeze({
  main: 'aqua_blackwater_main_v1',
  sandbox: 'aqua_blackwater_sandbox_v1',
});

/**
 * Tạo adapter mặc định dùng localStorage, tự rơi về RAM nếu trình duyệt chặn lưu.
 * Sau này v0.4 chỉ cần thay bằng CloudAdapter mà không sửa logic game.
 * @returns {StorageAdapter}
 */
function createBrowserStorageAdapter() {
  /** @type {Map<string, string>} */
  const memoryFallback = new Map();
  let useLocal = false;

  try {
    const probeKey = '__aqua_bw_probe__';
    globalThis.localStorage.setItem(probeKey, '1');
    globalThis.localStorage.removeItem(probeKey);
    useLocal = true;
  } catch {
    useLocal = false;
  }

  if (useLocal) {
    return {
      mode: 'localStorage',
      getItem: (key) => {
        try {
          return globalThis.localStorage.getItem(key);
        } catch {
          return memoryFallback.get(key) ?? null;
        }
      },
      setItem: (key, value) => {
        try {
          globalThis.localStorage.setItem(key, value);
        } catch {
          memoryFallback.set(key, value);
        }
      },
    };
  }

  return {
    mode: 'memory',
    getItem: (key) => memoryFallback.get(key) ?? null,
    setItem: (key, value) => {
      memoryFallback.set(key, value);
    },
  };
}

/**
 * @param {SaveData} data
 * @returns {SaveData}
 */
function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

/**
 * Repository tách cứng main_save và sandbox_save.
 * Không tồn tại hàm xóa/bán cá hay reset save chính.
 * @param {StorageAdapter} [adapter]
 */
export function createSaveRepository(adapter = createBrowserStorageAdapter()) {
  /**
   * @param {SaveSlot} slot
   * @returns {SaveData}
   */
  function readSlot(slot) {
    const rawText = adapter.getItem(STORAGE_KEYS[slot]);
    if (!rawText) {
      const fresh = createDefaultSave(slot);
      adapter.setItem(STORAGE_KEYS[slot], JSON.stringify(fresh));
      return cloneData(fresh);
    }
    try {
      const parsed = JSON.parse(rawText);
      return cloneData(sanitizeSave(parsed, slot));
    } catch {
      const fresh = createDefaultSave(slot);
      adapter.setItem(STORAGE_KEYS[slot], JSON.stringify(fresh));
      return cloneData(fresh);
    }
  }

  /**
   * @param {SaveSlot} expectedSlot
   * @param {SaveData} data
   * @returns {SaveData}
   */
  function writeSlot(expectedSlot, data) {
    if (!data || data.slot !== expectedSlot) {
      throw new Error(
        `Chặn ghi chéo slot: yêu cầu "${expectedSlot}" nhưng nhận "${data?.slot}".`
      );
    }
    const clean = sanitizeSave(
      { ...data, updatedAtIso: new Date().toISOString() },
      expectedSlot
    );
    adapter.setItem(STORAGE_KEYS[expectedSlot], JSON.stringify(clean));
    return cloneData(clean);
  }

  return {
    /** @returns {'localStorage' | 'memory'} */
    getStorageMode: () => adapter.mode,

    /** @returns {SaveData} */
    loadMain: () => readSlot('main'),

    /** @param {SaveData} data @returns {SaveData} */
    saveMain: (data) => writeSlot('main', data),

    /** @returns {SaveData} */
    loadSandbox: () => readSlot('sandbox'),

    /** @param {SaveData} data @returns {SaveData} */
    saveSandbox: (data) => writeSlot('sandbox', data),

    /** Chỉ reset riêng sandbox_save, tuyệt đối không chạm main_save. */
    resetSandbox: () => writeSlot('sandbox', createDefaultSave('sandbox')),
  };
}
