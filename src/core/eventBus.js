// @ts-check

/**
 * Event Bus dùng chung giữa các tầng (Publish / Subscribe).
 * Không import DOM hoặc Three.js.
 */

/** @typedef {(payload?: any) => void} EventHandler */

export function createEventBus() {
  /** @type {Map<string, Set<EventHandler>>} */
  const listeners = new Map();

  /**
   * Đăng ký nghe sự kiện; trả về hàm hủy đăng ký.
   * @param {string} event
   * @param {EventHandler} handler
   * @returns {() => void}
   */
  function on(event, handler) {
    let bucket = listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      listeners.set(event, bucket);
    }
    bucket.add(handler);
    return () => off(event, handler);
  }

  /**
   * Hủy đăng ký 1 handler.
   * @param {string} event
   * @param {EventHandler} handler
   */
  function off(event, handler) {
    const bucket = listeners.get(event);
    if (!bucket) return;
    bucket.delete(handler);
    if (bucket.size === 0) {
      listeners.delete(event);
    }
  }

  /**
   * Nghe sự kiện đúng 1 lần rồi tự hủy.
   * @param {string} event
   * @param {EventHandler} handler
   * @returns {() => void}
   */
  function once(event, handler) {
    const unsubscribe = on(event, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  /**
   * Phát sự kiện tới toàn bộ listener đang đăng ký.
   * @param {string} event
   * @param {any} [payload]
   */
  function emit(event, payload) {
    const bucket = listeners.get(event);
    if (!bucket) return;
    for (const handler of [...bucket]) {
      handler(payload);
    }
  }

  function clear() {
    listeners.clear();
  }

  return { on, off, once, emit, clear };
}
