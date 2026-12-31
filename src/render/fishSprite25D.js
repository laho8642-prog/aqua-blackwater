// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Mesh 2.5D của cá với custom shader uốn sóng hình sin tự nhiên.
 * Tầng: src/render/ — Chỉ quản lý hiển thị, không tính Save.
 */

const vertexShader = `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uWaveFreq;
  uniform float uFlipX;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Uốn sóng dọc trục X, yếu ở đầu (X > 0) và mạnh dần về phía đuôi (X < 0)
    float tailFactor = clamp((0.5 - pos.x) * 1.2, 0.0, 1.0);
    float wave = sin(uTime * uWaveFreq - pos.x * 3.5) * uWaveAmp * tailFactor;
    pos.y += wave;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  varying vec2 vUv;

  void main() {
    vec4 texColor = texture2D(uTexture, vUv);
    if (texColor.a < 0.05) discard;
    gl_FragColor = texColor;
  }
`;

export function createFishSprite25D(scene, speciesData) {
  const textureLoader = new THREE.TextureLoader();

  // Tạo vật liệu Shader uốn sóng
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTexture: { value: null },
      uTime: { value: 0 },
      uWaveAmp: { value: speciesData.waveAmp || 0.08 },
      uWaveFreq: { value: 12.0 },
      uFlipX: { value: 1.0 },
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Tải ảnh side profile, nếu lỗi dùng fallback màu cá
  textureLoader.load(
    speciesData.sideAsset,
    (tex) => {
      tex.minFilter = THREE.LinearFilter;
      material.uniforms.uTexture.value = tex;
    },
    undefined,
    () => {
      // Fallback khi chưa nạp xong ảnh
      const canvas = document.createElement('canvas');
      canvas.width = 64; canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = speciesData.accentHex || '#e8532a';
        ctx.fillRect(0, 16, 64, 32);
      }
      const tex = new THREE.CanvasTexture(canvas);
      material.uniforms.uTexture.value = tex;
    }
  );

  // Tỉ lệ cá lóc thon dài
  const width = 3.5 * (speciesData.scale || 1.0);
  const height = 1.3 * (speciesData.scale || 1.0);
  const geometry = new THREE.PlaneGeometry(width, height, 20, 4);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, -1, 1);
  scene.add(mesh);

  // Trạng thái bơi
  let targetX = 0;
  let targetY = -1;
  let currentSpeed = speciesData.swimSpeed || 1.0;
  let isChasingFood = false;
  let isFlaring = false;
  let flareTimer = 0;

  function setTarget(x, y, fast = false) {
    targetX = Math.max(-3.8, Math.min(3.8, x));
    targetY = Math.max(-3.5, Math.min(2.5, y));
    currentSpeed = (speciesData.swimSpeed || 1.0) * (fast ? 2.2 : 1.0);
  }

  function flare() {
    isFlaring = true;
    flareTimer = 1.8;
    material.uniforms.uWaveFreq.value = 24.0;
    material.uniforms.uWaveAmp.value = (speciesData.waveAmp || 0.08) * 1.5;
  }

  function update(dt, time, foods) {
    material.uniforms.uTime.value = time;

    // Xử lý nộ/kè mang
    if (isFlaring) {
      flareTimer -= dt;
      if (flareTimer <= 0) {
        isFlaring = false;
        material.uniforms.uWaveFreq.value = 12.0;
        material.uniforms.uWaveAmp.value = speciesData.waveAmp || 0.08;
      }
    }

    // Ưu tiên rượt mồi nếu có thức ăn gần
    if (foods && foods.length > 0 && !isFlaring) {
      let closest = foods[0];
      let minDist = mesh.position.distanceTo(closest.mesh.position);
      for (const f of foods) {
        const d = mesh.position.distanceTo(f.mesh.position);
        if (d < minDist) { minDist = d; closest = f; }
      }
      if (minDist < 3.5) {
        setTarget(closest.mesh.position.x, closest.mesh.position.y, true);
        isChasingFood = true;
      }
    } else {
      isChasingFood = false;
      // Tự bơi tuần tra ngẫu nhiên
      if (Math.abs(mesh.position.x - targetX) < 0.2 && Math.abs(mesh.position.y - targetY) < 0.2) {
        setTarget((Math.random() - 0.5) * 6.5, -2.5 + Math.random() * 3.5, false);
      }
    }

    // Di chuyển mượt về target
    const dx = targetX - mesh.position.x;
    const dy = targetY - mesh.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0.05) {
      const step = currentSpeed * dt;
      mesh.position.x += (dx / dist) * Math.min(step, dist);
      mesh.position.y += (dy / dist) * Math.min(step, dist);

      // Quay đầu lật ảnh
      if (dx > 0.05) {
        mesh.scale.x = 1; // Đầu quay sang phải (+X)
        material.uniforms.uFlipX.value = 1.0;
      } else if (dx < -0.05) {
        mesh.scale.x = -1; // Đầu quay sang trái (-X)
        material.uniforms.uFlipX.value = -1.0;
      }
    }
  }

  return {
    mesh,
    setTarget,
    flare,
    update,
    getPosition: () => mesh.position,
    dispose: () => {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
