// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';

/**
 * Tạo môi trường bể Blackwater tự nhiên theo ART_BIBLE.md.
 * Tầng: src/render/ — Chỉ dựng visual, bọt nước, ánh sáng, mồi ăn.
 */

export function setupTankScene(scene) {
  scene.background = new THREE.Color('#0f120e');
  scene.fog = new THREE.FogExp2('#151b13', 0.08);

  // Ánh sáng Blackwater ấm tự nhiên
  const ambientLight = new THREE.AmbientLight('#2a231b', 1.2);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight('#ffe8bc', 2.0);
  sunLight.position.set(2, 6, 4);
  scene.add(sunLight);

  const spotlight = new THREE.SpotLight('#ffd58a', 4.5, 20, Math.PI / 4, 0.5, 1);
  spotlight.position.set(0, 5, 2);
  scene.add(spotlight);

  // Cát nền
  const groundGeo = new THREE.PlaneGeometry(16, 6);
  const groundMat = new THREE.MeshBasicMaterial({ color: '#3d2e1f' });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -4.5, 0);
  scene.add(ground);

  // Tia nắng (God Rays)
  const rayGroup = new THREE.Group();
  const rayGeo = new THREE.PlaneGeometry(1.2, 12);
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#ffe5ab',
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set(-3 + i * 2.2, 1, -2 + Math.sin(i) * 0.5);
    ray.rotation.z = -0.15 - Math.random() * 0.1;
    rayGroup.add(ray);
  }
  scene.add(rayGroup);

  // Sủi bọt khí (Bubble Particles)
  const bubbleCount = 40;
  const bubbleGeo = new THREE.BufferGeometry();
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);

  for (let i = 0; i < bubbleCount; i++) {
    bubblePos[i * 3] = (Math.random() - 0.5) * 8;     // X
    bubblePos[i * 3 + 1] = -4.5 + Math.random() * 8;  // Y
    bubblePos[i * 3 + 2] = -1 + (Math.random() - 0.5) * 2; // Z
    bubbleSpeeds[i] = 0.8 + Math.random() * 1.2;
  }

  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: '#a8f0e9',
    size: 0.08,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
  });

  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  scene.add(bubbles);

  // Nhóm thức ăn đang chìm
  /** @type {Array<{ mesh: THREE.Mesh, vy: number }>} */
  const foodItems = [];

  function spawnFood(x) {
    const foodGeo = new THREE.SphereGeometry(0.09, 6, 6);
    const foodMat = new THREE.MeshBasicMaterial({ color: '#d97d24' });
    const foodMesh = new THREE.Mesh(foodGeo, foodMat);
    foodMesh.position.set(x, 4, 1);
    scene.add(foodMesh);
    foodItems.push({ mesh: foodMesh, vy: -1.5 - Math.random() * 0.8 });
  }

  function update(dt, time) {
    // Tia nắng dao động nhẹ
    rayGroup.children.forEach((ray, i) => {
      ray.opacity = 0.08 + Math.sin(time * 1.5 + i) * 0.04;
    });

    // Cập nhật bọt khí bay lên
    const pos = bubbles.geometry.attributes.position.array;
    for (let i = 0; i < bubbleCount; i++) {
      pos[i * 3 + 1] += bubbleSpeeds[i] * dt;
      pos[i * 3] += Math.sin(time * 2 + i) * 0.15 * dt; // lượn nhẹ
      if (pos[i * 3 + 1] > 3.8) {
        pos[i * 3 + 1] = -4.2;
        pos[i * 3] = (Math.random() - 0.5) * 8;
      }
    }
    bubbles.geometry.attributes.position.needsUpdate = true;

    // Cập nhật thức ăn chìm
    for (let i = foodItems.length - 1; i >= 0; i--) {
      const f = foodItems[i];
      f.mesh.position.y += f.vy * dt;
      if (f.mesh.position.y <= -4.3) {
        scene.remove(f.mesh);
        foodItems.splice(i, 1);
      }
    }
  }

  return { update, spawnFood, foodItems };
}
