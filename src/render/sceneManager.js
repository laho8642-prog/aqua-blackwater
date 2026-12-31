// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Quản lý vòng lặp WebGL, camera và resize.
 * Tầng: src/render/ — Chỉ nhận Event, không ghi Save/Data.
 */

export function createSceneManager() {
  const container = document.getElementById('app');
  if (!container) throw new Error('Không tìm thấy container #app');

  // Tạo canvas cố định bên trong app-shell
  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '1';
  canvas.style.pointerEvents = 'none'; // Để UI bắt chạm

  // Renderer tối ưu mobile
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    precision: 'mediump',
  });

  const MAX_DPR = 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101410');

  // Camera màn dọc 390x844
  const camera = new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 100);
  camera.position.set(0, 0, 10);

  const clock = new THREE.Clock();
  let animationFrameId = 0;
  /** @type {((dt: number) => void)[]} */
  const updateCallbacks = [];

  function resize() {
    const shell = container.querySelector('.app-shell');
    if (!shell) return;
    const rect = shell.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resize);
  setTimeout(resize, 100);

  function startLoop() {
    function tick() {
      animationFrameId = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.1); // Giới hạn giật lag

      for (const cb of updateCallbacks) {
        cb(dt);
      }

      renderer.render(scene, camera);
    }
    clock.getDelta(); // reset clock
    tick();
  }

  function stopLoop() {
    cancelAnimationFrame(animationFrameId);
  }

  return {
    scene,
    camera,
    canvas,
    /** @param {(dt: number) => void} cb */
    onUpdate: (cb) => updateCallbacks.push(cb),
    start: () => {
      const shell = container.querySelector('.app-shell');
      if (shell && !canvas.parentElement) {
        shell.insertBefore(canvas, shell.firstChild);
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
