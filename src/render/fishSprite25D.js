// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Sprite 2.5D của cá với shader uốn sóng sin theo uv.x,
 * tách nền trắng an toàn và lọc bỏ các mảng rời nhỏ ngoài thân cá.
 * Tầng: src/render/ — Chỉ hiển thị, không tính Save.
 */

const vertexShader = `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uWaveFreq;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Đầu cá ở bên phải (uv.x = 1.0), đuôi ở bên trái (uv.x = 0.0)
    float tailWeight = pow(clamp(1.0 - uv.x, 0.0, 1.0), 1.65);
    float wave = sin(uTime * uWaveFreq - uv.x * 5.2) * uWaveAmp * tailWeight;

    pos.y += wave * 0.35;
    pos.z += wave * 1.15;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  uniform float uHasTex;
  uniform sampler2D uTexture;
  varying vec2 vUv;

  void main() {
    if (uHasTex < 0.5) discard;
    vec4 texColor = texture2D(uTexture, vUv);
    if (texColor.a < 0.08) discard;
    gl_FragColor = texColor;
  }
`;

// Vùng bơi gọn trong khoảng nước mở phía trên thẻ thông tin, chừa lề 2 bên màn dọc
const SWIM_BOUNDS = Object.freeze({
  minX: -0.75,
  maxX: 0.75,
  minY: 0.55,
  maxY: 2.65,
});

/**
 * 1) Xóa phần nền trắng nối từ 4 mép ảnh (dừng ở viền mực đen để giữ đốm trắng / viền vây trắng).
 * 2) Chỉ giữ các mảng hình chính (>= 15% diện tích thân cá) để loại sạch bụi nền / dấu góc ảnh rời.
 * @param {HTMLImageElement} img
 * @returns {HTMLCanvasElement | null}
 */
function buildCleanCanvas(img) {
  const maxDim = 512;
  const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round((img.width || 256) * ratio));
  const h = Math.max(1, Math.round((img.height || 256) * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);

  let imgData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    return canvas;
  }

  const d = imgData.data;
  const totalPixels = w * h;
  const queue = new Int32Array(totalPixels);
  const cornerIdx = [0, (w - 1) * 4, (h - 1) * w * 4, (totalPixels - 1) * 4];
  const hasOpaqueBg = cornerIdx.some((i) => d[i + 3] > 30);

  if (hasOpaqueBg) {
    const isBgWhite = (idx) => {
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return r >= 225 && g >= 225 && b >= 225 && maxC - minC <= 28;
    };

    const visited = new Uint8Array(totalPixels);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x, y) => {
      const p = y * w + x;
      if (visited[p]) return;
      if (!isBgWhite(p * 4)) return;
      visited[p] = 1;
      queue[tail++] = p;
    };

    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      d[p * 4 + 3] = 0;

      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < w - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < h - 1) pushIfBg(x, y + 1);
    }
  }

  // Lọc thành phần liên thông 8 hướng: giữ mảng thân cá chính, xóa mảng rời nhỏ
  const compId = new Int32Array(totalPixels);
  /** @type {number[]} */
  const compSizes = [0];
  let nextId = 1;
  let largestSize = 0;

  for (let p = 0; p < totalPixels; p++) {
    if (d[p * 4 + 3] <= 20 || compId[p] !== 0) continue;

    const id = nextId++;
    let size = 0;
    let qHead = 0;
    let qTail = 0;
    compId[p] = id;
    queue[qTail++] = p;

    while (qHead < qTail) {
      const cur = queue[qHead++];
      size++;
      const cx = cur % w;
      const cy = (cur - cx) / w;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          if (nx < 0 || nx >= w) continue;
          const np = ny * w + nx;
          if (compId[np] !== 0 || d[np * 4 + 3] <= 20) continue;
          compId[np] = id;
          queue[qTail++] = np;
        }
      }
    }

    compSizes.push(size);
    if (size > largestSize) largestSize = size;
  }

  const keepThreshold = largestSize * 0.15;
  for (let p = 0; p < totalPixels; p++) {
    const id = compId[p];
    if (id === 0 || compSizes[id] < keepThreshold) {
      d[p * 4 + 3] = 0;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Hình bóng cá dự phòng khi thiếu ảnh PNG đúng đường dẫn.
 * @param {string} hexColor
 */
function createFallbackTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hexColor || '#e8532a';
    ctx.beginPath();
    ctx.ellipse(142, 128, 72, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(82, 128);
    ctx.lineTo(38, 100);
    ctx.lineTo(38, 156);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d241b';
    ctx.beginPath();
    ctx.arc(192, 122, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * @param {THREE.Scene} scene
 * @param {import('../data/types.js').FishSpecies} speciesData
 * @param {{ onAssetError?: (path: string) => void, onAssetLoaded?: (path: string) => void }} [hooks]
 */
export function createFishSprite25D(scene, speciesData, hooks = {}) {
  const textureLoader = new THREE.TextureLoader();
  let disposed = false;
  /** @type {THREE.Texture | null} */
  let currentTexture = null;

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uHasTex: { value: 0.0 },
      uTexture: { value: null },
      uTime: { value: 0 },
      uWaveAmp: { value: speciesData.waveAmp || 0.085 },
      uWaveFreq: { value: 9.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Giữ khung vuông 1:1 khớp ảnh gốc, cỡ 2.1 để cá không sát 2 mép màn dọc
  const size = 2.1 * (speciesData.scale || 1.0);
  const geometry = new THREE.PlaneGeometry(size, size, 18, 4);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 1.45, 1);
  scene.add(mesh);

  const assetUrl = `${speciesData.sideAsset}?v=4`;
  textureLoader.load(
    assetUrl,
    (loadedTex) => {
      if (disposed) {
        loadedTex.dispose();
        return;
      }
      const img = /** @type {HTMLImageElement} */ (loadedTex.image);
      const cleanCanvas = buildCleanCanvas(img);
      if (cleanCanvas) {
        const cleanTex = new THREE.CanvasTexture(cleanCanvas);
        cleanTex.minFilter = THREE.LinearFilter;
        cleanTex.magFilter = THREE.LinearFilter;
        loadedTex.dispose();
        currentTexture = cleanTex;
      } else {
        loadedTex.minFilter = THREE.LinearFilter;
        currentTexture = loadedTex;
      }
      material.uniforms.uTexture.value = currentTexture;
      material.uniforms.uHasTex.value = 1.0;
      if (hooks.onAssetLoaded) hooks.onAssetLoaded(speciesData.sideAsset);
    },
    undefined,
    () => {
      if (disposed) return;
      currentTexture = createFallbackTexture(speciesData.accentHex);
      material.uniforms.uTexture.value = currentTexture;
      material.uniforms.uHasTex.value = 1.0;
      if (hooks.onAssetError) hooks.onAssetError(speciesData.sideAsset);
    }
  );

  let targetX = 0.25;
  let targetY = 1.5;
  let currentSpeed = (speciesData.swimSpeed || 1.0) * 0.72;
  let isFlaring = false;
  let flareTimer = 0;

  function setTarget(x, y, fast = false) {
    targetX = Math.max(SWIM_BOUNDS.minX, Math.min(SWIM_BOUNDS.maxX, x));
    targetY = Math.max(SWIM_BOUNDS.minY, Math.min(SWIM_BOUNDS.maxY, y));
    currentSpeed = (speciesData.swimSpeed || 1.0) * (fast ? 1.55 : 0.72);
  }

  function flare() {
    isFlaring = true;
    flareTimer = 1.6;
    material.uniforms.uWaveFreq.value = 18.0;
    material.uniforms.uWaveAmp.value = (speciesData.waveAmp || 0.085) * 1.45;
  }

  function update(dt, time, foods) {
    material.uniforms.uTime.value = time;

    if (isFlaring) {
      flareTimer -= dt;
      if (flareTimer <= 0) {
        isFlaring = false;
        material.uniforms.uWaveFreq.value = 9.0;
        material.uniforms.uWaveAmp.value = speciesData.waveAmp || 0.085;
      }
    }

    if (foods && foods.length > 0 && !isFlaring) {
      let closest = foods[0];
      let minDist = mesh.position.distanceTo(closest.mesh.position);
      for (const f of foods) {
        const d = mesh.position.distanceTo(f.mesh.position);
        if (d < minDist) {
          minDist = d;
          closest = f;
        }
      }
      setTarget(closest.mesh.position.x, closest.mesh.position.y, true);
    } else if (
      Math.abs(mesh.position.x - targetX) < 0.14 &&
      Math.abs(mesh.position.y - targetY) < 0.14
    ) {
      setTarget(
        SWIM_BOUNDS.minX + Math.random() * (SWIM_BOUNDS.maxX - SWIM_BOUNDS.minX),
        SWIM_BOUNDS.minY + Math.random() * (SWIM_BOUNDS.maxY - SWIM_BOUNDS.minY),
        false
      );
    }

    const dx = targetX - mesh.position.x;
    const dy = targetY - mesh.position.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.03) {
      const step = Math.min(currentSpeed * dt, dist);
      mesh.position.x += (dx / dist) * step;
      mesh.position.y += (dy / dist) * step;

      if (dx > 0.04) mesh.scale.x = 1;
      else if (dx < -0.04) mesh.scale.x = -1;
    }

    const pitch = THREE.MathUtils.clamp((dy / Math.max(dist, 0.25)) * 0.22, -0.22, 0.22);
    mesh.rotation.z = mesh.scale.x >= 0 ? pitch : -pitch;
  }

  return {
    mesh,
    setTarget,
    flare,
    update,
    getPosition: () => mesh.position,
    dispose: () => {
      disposed = true;
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      if (currentTexture) {
        currentTexture.dispose();
        currentTexture = null;
      }
    },
  };
}
