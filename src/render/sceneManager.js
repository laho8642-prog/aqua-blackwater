// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Quản lý vòng lặp WebGL, camera dọc 390x844 và giới hạn nhịp 60 FPS.
 * Tầng: src/render/ — Chỉ hiển thị, không ghi Save/Data.
 */

export function createSceneManager() {
  const container = document.getElementById('app');
  if (!container) throw new Error('Không tìm thấy container #app');

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '1';
  canvas.style.pointerEvents = 'none';

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    precision: 'mediump',
  });

  const MAX_DPR = 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0f120e');

  const camera = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 100);
  camera.position.set(0, 0, 10);

  const clock = new THREE.Clock();
  let animationFrameId = 0;
  let lastFrameMs = 0;
  const minFrameMs = 1000 / 65; // ~15.4ms: ghim ~60 FPS trên màn 120Hz, tránh rớt 30 FPS trên màn 60Hz
  /** @type {((dt: number) => void)[]} */
  const updateCallbacks = [];

  function resize() {
    const shell = container.querySelector('.app-shell');
    if (!shell) return;
    const rect = shell.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);

    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  /**
   * Tính chiều rộng / cao nhìn thấy thực tế tại mặt phẳng Z.
   * @param {number} [planeZ=1]
   */
  function getVisibleBounds(planeZ = 1) {
    const dist = Math.max(0.5, camera.position.z - planeZ);
    const halfH = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const halfW = halfH * camera.aspect;
    return { halfW, halfH };
  }

  window.addEventListener('resize', resize);

  function startLoop() {
    function tick(nowMs) {
      animationFrameId = requestAnimationFrame(tick);
      if (lastFrameMs && nowMs - lastFrameMs < minFrameMs) return;
      lastFrameMs = nowMs;

      const dt = Math.min(clock.getDelta(), 0.05);
      for (const cb of updateCallbacks) {
        cb(dt);
      }
      renderer.render(scene, camera);
    }
    clock.getDelta();
    animationFrameId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    cancelAnimationFrame(animationFrameId);
  }

  return {
    scene,
    camera,
    canvas,
    getVisibleBounds,
    /** @param {(dt: number) => void} cb */
    onUpdate: (cb) => updateCallbacks.push(cb),
    start: () => {
      const shell = /** @type {HTMLElement | null} */ (container.querySelector('.app-shell'));
      if (shell) {
        shell.style.position = 'relative';
        shell.style.overflow = 'hidden';
        if (!canvas.parentElement) {
          shell.insertBefore(canvas, shell.firstChild);
        }
      }
      resize();
      startLoop();
    },
    stop: stopLoop,
    dispose: () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      renderer.dispose();
      canvas.remove();
    },
  };
}
