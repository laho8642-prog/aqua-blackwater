// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Môi trường bể Blackwater nằm đúng trong vùng nước mở phía trên thẻ thông tin cá.
 * Tầng: src/render/ — Chỉ dựng visual, bọt nước, gỗ lũa, lá bàng, mồi ăn.
 */

export function setupTankScene(scene) {
  scene.background = new THREE.Color('#141b13');
  scene.fog = new THREE.FogExp2('#151b13', 0.065);

  const ambientLight = new THREE.AmbientLight('#8f7a5a', 0.9);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight('#ffe8bc', 1.25);
  sunLight.position.set(1.8, 5.5, 4);
  scene.add(sunLight);

  // Nền cát đặt ngay phía trên mép thẻ cá (y ≈ -0.55)
  const floorGroup = new THREE.Group();
  const sandGeo = new THREE.PlaneGeometry(7.5, 4.0);
  const sandMat = new THREE.MeshLambertMaterial({ color: '#5c4932' });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.rotation.x = -Math.PI * 0.42;
  sand.position.set(0, -0.55, -0.7);
  floorGroup.add(sand);

  // Gỗ lũa sậm màu & nhánh phụ (30% hardscape)
  const woodDarkMat = new THREE.MeshLambertMaterial({ color: '#2f2116' });
  const woodMidMat = new THREE.MeshLambertMaterial({ color: '#4a321f' });

  const mainLog = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 3.8, 7), woodDarkMat);
  mainLog.position.set(-0.95, 0.05, -1.2);
  mainLog.rotation.z = -1.08;
  mainLog.rotation.y = 0.22;
  floorGroup.add(mainLog);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 2.3, 6), woodMidMat);
  branch.position.set(0.9, 0.15, -1.45);
  branch.rotation.z = 0.85;
  floorGroup.add(branch);

  // Lá bàng khô rải đáy
  const leafMat = new THREE.MeshLambertMaterial({
    color: '#6e4724',
    side: THREE.DoubleSide,
  });
  const leafGeo = new THREE.CircleGeometry(0.32, 7);
  const leafSpots = [
    { x: -1.1, y: -0.25, z: -0.35, rx: -1.2, rz: 0.4, sx: 1.4 },
    { x: 0.65, y: -0.32, z: -0.25, rx: -1.25, rz: -0.6, sx: 1.3 },
    { x: -0.1, y: -0.28, z: -0.5, rx: -1.3, rz: 0.1, sx: 1.15 },
  ];
  for (const s of leafSpots) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(s.x, s.y, s.z);
    leaf.rotation.set(s.rx, 0, s.rz);
    leaf.scale.set(s.sx, 0.62, 1);
    floorGroup.add(leaf);
  }
  scene.add(floorGroup);

  // Tia nắng God Rays (mỗi tia dùng material riêng để đổi opacity độc lập)
  /** @type {THREE.Mesh[]} */
  const rays = [];
  const rayGeo = new THREE.PlaneGeometry(0.95, 7.2);
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffe5ab',
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ray = new THREE.Mesh(rayGeo, mat);
    ray.position.set(-1.5 + i * 1.0, 2.0, -1.6 + (i % 2) * 0.25);
    ray.rotation.z = -0.18 - i * 0.02;
    scene.add(ray);
    rays.push(ray);
  }

  // Bọt khí nằm gọn trong màn hình dọc
  const bubbleCount = 30;
  const bubbleGeo = new THREE.BufferGeometry();
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);

  for (let i = 0; i < bubbleCount; i++) {
    bubblePos[i * 3] = (Math.random() - 0.5) * 3.6;
    bubblePos[i * 3 + 1] = -0.3 + Math.random() * 4.4;
    bubblePos[i * 3 + 2] = -0.5 + (Math.random() - 0.5) * 1.2;
    bubbleSpeeds[i] = 0.55 + Math.random() * 0.9;
  }

  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: '#a8f0e9',
    size: 0.075,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  // Thức ăn đang chìm (tái sử dụng geometry/material tránh rò VRAM)
  /** @type {Array<{ mesh: THREE.Mesh, vy: number }>} */
  const foodItems = [];
  const foodGeo = new THREE.SphereGeometry(0.065, 6, 6);
  const foodMat = new THREE.MeshBasicMaterial({ color: '#e68c2e' });

  /** @param {number} x */
  function spawnFood(x) {
    const safeX = Math.max(-1.3, Math.min(1.3, x));
    const foodMesh = new THREE.Mesh(foodGeo, foodMat);
    foodMesh.position.set(safeX, 3.8, 1);
    scene.add(foodMesh);
    foodItems.push({ mesh: foodMesh, vy: -0.75 - Math.random() * 0.35 });
  }

  /**
   * Xóa viên mồi khi cá đớp trúng.
   * @param {THREE.Vector3} fishPos
   * @param {number} eatRadius
   * @returns {boolean}
   */
  function consumeFoodNear(fishPos, eatRadius = 0.9) {
    let ate = false;
    for (let i = foodItems.length - 1; i >= 0; i--) {
      if (foodItems[i].mesh.position.distanceTo(fishPos) <= eatRadius) {
        scene.remove(foodItems[i].mesh);
        foodItems.splice(i, 1);
        ate = true;
      }
    }
    return ate;
  }

  /**
   * @param {number} dt
   * @param {number} time
   */
  function update(dt, time) {
    for (let i = 0; i < rays.length; i++) {
      const mat = /** @type {THREE.MeshBasicMaterial} */ (rays[i].material);
      mat.opacity = 0.06 + Math.sin(time * 1.4 + i * 1.1) * 0.035;
    }

    const pos = bubbles.geometry.attributes.position.array;
    for (let i = 0; i < bubbleCount; i++) {
      pos[i * 3 + 1] += bubbleSpeeds[i] * dt;
      pos[i * 3] += Math.sin(time * 2.0 + i) * 0.08 * dt;
      if (pos[i * 3 + 1] > 4.2) {
        pos[i * 3 + 1] = -0.35;
        pos[i * 3] = (Math.random() - 0.5) * 3.6;
      }
    }
    bubbles.geometry.attributes.position.needsUpdate = true;

    for (let i = foodItems.length - 1; i >= 0; i--) {
      const f = foodItems[i];
      f.mesh.position.y += f.vy * dt;
      if (f.mesh.position.y <= -0.35) {
        scene.remove(f.mesh);
        foodItems.splice(i, 1);
      }
    }
  }

  return { update, spawnFood, consumeFoodNear, foodItems };
}
