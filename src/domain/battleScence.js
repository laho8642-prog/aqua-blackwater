// @ts-check

import * as THREE from 'https://unpkg.com/three@0.147.0/build/three.module.js';
import { buildCleanSpriteCanvas } from './imageCleaner.js';

/**
 * Sân khấu Đấu trường 2.5D (Boss đối diện chếch trên phải + cá nhà góc 3/4 sau lưng dưới trái).
 * Tầng: src/render/ — Chỉ hiển thị, dùng chung 1 pool VFX particle (< 12 Draw Calls).
 */

const spriteVS = `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(uTime * 4.0 + uv.x * 3.8) * uWaveAmp;
    pos.y += wave * 0.35;
    pos.z += wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const spriteFS = `
  uniform float uHasTex;
  uniform sampler2D uTexture;
  uniform float uFlash;
  uniform vec3 uTint;
  varying vec2 vUv;

  void main() {
    if (uHasTex < 0.5) discard;
    vec4 c = texture2D(uTexture, vUv);
    if (c.a < 0.08) discard;
    vec3 rgb = mix(c.rgb * uTint, vec3(1.0, 0.94, 0.85), uFlash);
    gl_FragColor = vec4(rgb, c.a);
  }
`;

const BOSS_BASE_POS = new THREE.Vector3(0.24, 1.85, -1.8);
const PLAYER_BASE_POS = new THREE.Vector3(-0.68, -0.15, 1.0);
const BASE_FOV = 50;

/**
 * @param {THREE.Scene} scene
 * @param {THREE.PerspectiveCamera} camera
 */
export function createBattleScene(scene, camera) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const textureLoader = new THREE.TextureLoader();

  // Ánh sáng đấu trường (pha 1 u ám xanh rêu -> pha 2 đỏ nâu #5c2015)
  const ambient = new THREE.AmbientLight('#7a705d', 0.9);
  group.add(ambient);

  const keyLight = new THREE.DirectionalLight('#ffdfaa', 1.1);
  keyLight.position.set(1.5, 5, 4);
  group.add(keyLight);

  const phaseLight = new THREE.PointLight('#2b3b2f', 2.4, 16);
  phaseLight.position.set(0.3, 2.2, -0.4);
  group.add(phaseLight);

  const targetBgColor = new THREE.Color('#131b15');
  const currentBgColor = new THREE.Color('#131b15');
  const targetLightColor = new THREE.Color('#3b6e52');

  // Nền cát & trụ gỗ lũa 2 bên tạo chiều sâu đấu trường
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(9.0, 6.0),
    new THREE.MeshLambertMaterial({ color: '#3b2e1f' })
  );
  floor.rotation.x = -Math.PI * 0.43;
  floor.position.set(0, -1.35, -1.0);
  group.add(floor);

  const pillarMat = new THREE.MeshLambertMaterial({ color: '#241a12' });
  const leftLog = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 6.5, 7), pillarMat);
  leftLog.position.set(-2.25, 1.2, -2.5);
  leftLog.rotation.z = -0.18;
  group.add(leftLog);

  const rightLog = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 7.2, 7), pillarMat);
  rightLog.position.set(2.35, 1.3, -2.9);
  rightLog.rotation.z = 0.22;
  group.add(rightLog);

  // Hạt bụi nước / bọt nhỏ nền
  const dustCount = 26;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 4.5;
    dustPos[i * 3 + 1] = -1.5 + Math.random() * 5.8;
    dustPos[i * 3 + 2] = -2.2 + Math.random() * 3.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: '#d9c496',
    size: 0.055,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  group.add(dust);

  // Pool VFX nổ hạt dùng chung cho mọi chiêu (tối đa 45 hạt, 0 cấp phát rác)
  const MAX_PARTICLES = 45;
  const vfxPos = new Float32Array(MAX_PARTICLES * 3);
  const vfxVel = new Float32Array(MAX_PARTICLES * 3);
  const vfxLife = new Float32Array(MAX_PARTICLES);
  const vfxGeo = new THREE.BufferGeometry();
  vfxGeo.setAttribute('position', new THREE.BufferAttribute(vfxPos, 3));
  const vfxMat = new THREE.PointsMaterial({
    color: '#ff7b3b',
    size: 0.19,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const vfxPoints = new THREE.Points(vfxGeo, vfxMat);
  group.add(vfxPoints);
  let vfxTimer = 0;
  let vfxDuration = 0.45;

  // Vật liệu & Mesh cho Boss + Cá nhà
  function makeSpriteMat(waveAmp) {
    return new THREE.ShaderMaterial({
      vertexShader: spriteVS,
      fragmentShader: spriteFS,
      uniforms: {
        uHasTex: { value: 0.0 },
        uTexture: { value: null },
        uTime: { value: 0.0 },
        uWaveAmp: { value: waveAmp },
        uFlash: { value: 0.0 },
        uTint: { value: new THREE.Color('#ffffff') },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }

  const bossMat = makeSpriteMat(0.055);
  const bossGeo = new THREE.PlaneGeometry(3.25, 3.25, 10, 4);
  const bossMesh = new THREE.Mesh(bossGeo, bossMat);
  bossMesh.position.copy(BOSS_BASE_POS);
  bossMesh.scale.x = -1; // Lật ảnh Boss mặt hướng xuống trái nhìn thẳng vào cá nhà
  group.add(bossMesh);

  const playerMat = makeSpriteMat(0.045);
  const playerGeo = new THREE.PlaneGeometry(2.25, 2.25, 10, 4);
  const playerMesh = new THREE.Mesh(playerGeo, playerMat);
  playerMesh.position.copy(PLAYER_BASE_POS);
  group.add(playerMesh);

  /** @type {THREE.Texture | null} */
  let bossTex = null;
  /** @type {THREE.Texture | null} */
  let playerTex = null;
  let currentBossUrl = '';
  let currentPlayerUrl = '';

  let shakePower = 0;
  let targetFov = BASE_FOV;
  let hitStopRemaining = 0;

  /**
   * @type {null | {
   *   side: 'player' | 'boss',
   *   elapsed: number,
   *   duration: number,
   *   impacted: boolean,
   *   vfx: import('../data/types.js').VfxTemplate | null,
   *   onImpact?: () => void,
   *   onDone?: () => void,
   * }}
   */
  let activeAnim = null;

  /**
   * @param {string} url
   * @param {number} maxDim
   * @param {THREE.ShaderMaterial} mat
   * @param {(tex: THREE.Texture) => void} storeTex
   */
  function loadCleanedTexture(url, maxDim, mat, storeTex) {
    mat.uniforms.uHasTex.value = 0.0;
    textureLoader.load(
      `${url}?v=1`,
      (loaded) => {
        const img = /** @type {HTMLImageElement} */ (loaded.image);
        const cleanCanvas = buildCleanSpriteCanvas(img, maxDim);
        if (cleanCanvas) {
          const tex = new THREE.CanvasTexture(cleanCanvas);
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          loaded.dispose();
          storeTex(tex);
          mat.uniforms.uTexture.value = tex;
        } else {
          loaded.minFilter = THREE.LinearFilter;
          storeTex(loaded);
          mat.uniforms.uTexture.value = loaded;
        }
        mat.uniforms.uHasTex.value = 1.0;
      },
      undefined,
      () => {
        // Fallback tối giản nếu thiếu ảnh
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#4f6d63';
          ctx.beginPath();
          ctx.ellipse(64, 64, 48, 28, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        storeTex(tex);
        mat.uniforms.uTexture.value = tex;
        mat.uniforms.uHasTex.value = 1.0;
      }
    );
  }

  /** @param {import('../data/types.js').BossDef} bossDef */
  function loadBoss(bossDef) {
    if (currentBossUrl === bossDef.frontAsset && bossTex) return;
    currentBossUrl = bossDef.frontAsset;
    if (bossTex) {
      bossTex.dispose();
      bossTex = null;
    }
    loadCleanedTexture(bossDef.frontAsset, 512, bossMat, (t) => {
      bossTex = t;
    });
  }

  /** @param {import('../data/types.js').FishSpecies} speciesDef */
  function loadPlayerFish(speciesDef) {
    if (currentPlayerUrl === speciesDef.backAsset && playerTex) return;
    currentPlayerUrl = speciesDef.backAsset;
    if (playerTex) {
      playerTex.dispose();
      playerTex = null;
    }
    loadCleanedTexture(speciesDef.backAsset, 512, playerMat, (t) => {
      playerTex = t;
    });
  }

  /** @param {string} hexColor */
  function setBossPhaseTint(hexColor) {
    const isPhase2 = hexColor.toLowerCase() === '#5c2015';
    if (isPhase2) {
      targetBgColor.set('#26110e');
      targetLightColor.set('#cf4a27');
      bossMat.uniforms.uTint.value.set('#ffcdc0');
    } else {
      targetBgColor.set('#131b15');
      targetLightColor.set('#3b6e52');
      bossMat.uniforms.uTint.value.set('#ffffff');
    }
  }

  /**
   * @param {THREE.Vector3} origin
   * @param {import('../data/types.js').VfxTemplate | null} vfx
   */
  function spawnBurst(origin, vfx) {
    const count = Math.min(MAX_PARTICLES, vfx?.particleCount || 18);
    vfxMat.color.set(vfx?.colorHex || '#f2b938');
    vfxMat.opacity = 0.95;
    vfxDuration = vfx?.zoomIn ? 0.62 : 0.44;
    vfxTimer = vfxDuration;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (i < count) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (vfx?.zoomIn ? 2.4 : 1.6) + Math.random() * 2.2;
        vfxPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.3;
        vfxPos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.3;
        vfxPos[i * 3 + 2] = origin.z + 0.3;
        vfxVel[i * 3] = Math.cos(ang) * spd;
        vfxVel[i * 3 + 1] = Math.sin(ang) * spd;
        vfxVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
        vfxLife[i] = 1.0;
      } else {
        vfxPos[i * 3] = 999;
        vfxLife[i] = 0;
      }
    }
    vfxGeo.attributes.position.needsUpdate = true;
  }

  /**
   * @param {{
   *   side: 'player' | 'boss',
   *   vfx: import('../data/types.js').VfxTemplate | null,
   *   onImpact?: () => void,
   *   onDone?: () => void,
   * }} cfg
   */
  function playAttackAnim(cfg) {
    activeAnim = {
      side: cfg.side,
      elapsed: 0,
      duration: cfg.vfx?.zoomIn ? 0.68 : 0.48,
      impacted: false,
      vfx: cfg.vfx,
      onImpact: cfg.onImpact,
      onDone: cfg.onDone,
    };
    if (cfg.vfx?.zoomIn) {
      targetFov = 43.5;
    }
  }

  function resetCamera() {
    camera.position.set(0, 0, 10);
    targetFov = BASE_FOV;
    if (camera.fov !== BASE_FOV) {
      camera.fov = BASE_FOV;
      camera.updateProjectionMatrix();
    }
  }

  /** @param {boolean} active */
  function setActive(active) {
    group.visible = active;
    if (active) {
      scene.background = currentBgColor.clone();
      scene.fog = new THREE.FogExp2(currentBgColor.getHex(), 0.055);
      bossMesh.position.copy(BOSS_BASE_POS);
      playerMesh.position.copy(PLAYER_BASE_POS);
      bossMat.uniforms.uFlash.value = 0;
      playerMat.uniforms.uFlash.value = 0;
      activeAnim = null;
      shakePower = 0;
      hitStopRemaining = 0;
      vfxTimer = 0;
      vfxMat.opacity = 0;
      resetCamera();
    } else {
      resetCamera();
    }
  }

  /**
   * @param {number} dt
   * @param {number} time
   */
  function update(dt, time) {
    if (!group.visible) return;

    // Hit-stop ngắn tạo cảm giác đòn đánh nặng tay
    if (hitStopRemaining > 0) {
      hitStopRemaining -= dt;
      return;
    }

    // Chuyển màu nền & đèn pha mượt
    currentBgColor.lerp(targetBgColor, Math.min(1, dt * 2.2));
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(currentBgColor);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(currentBgColor);
    }
    phaseLight.color.lerp(targetLightColor, Math.min(1, dt * 2.4));

    bossMat.uniforms.uTime.value = time;
    playerMat.uniforms.uTime.value = time * 1.15;
    bossMat.uniforms.uFlash.value = Math.max(0, bossMat.uniforms.uFlash.value - dt * 5.2);
    playerMat.uniforms.uFlash.value = Math.max(0, playerMat.uniforms.uFlash.value - dt * 5.2);

    // Chuyển động chờ (thở/lơ lửng)
    let bX = BOSS_BASE_POS.x + Math.sin(time * 0.9) * 0.1;
    let bY = BOSS_BASE_POS.y + Math.sin(time * 1.35) * 0.08;
    let bZ = BOSS_BASE_POS.z;

    let pX = PLAYER_BASE_POS.x + Math.sin(time * 1.1) * 0.06;
    let pY = PLAYER_BASE_POS.y + Math.cos(time * 1.55) * 0.07;
    let pZ = PLAYER_BASE_POS.z;

    if (activeAnim) {
      activeAnim.elapsed += dt;
      const t = Math.min(1, activeAnim.elapsed / activeAnim.duration);
      const lunge = Math.sin(t * Math.PI);

      if (activeAnim.side === 'player') {
        pX += lunge * 0.95;
        pY += lunge * 1.15;
        pZ -= lunge * 0.9;
      } else {
        bX -= lunge * 0.72;
        bY -= lunge * 1.25;
        bZ += lunge * 1.1;
      }

      if (!activeAnim.impacted && t >= 0.45) {
        activeAnim.impacted = true;
        const targetPos = activeAnim.side === 'player' ? BOSS_BASE_POS : PLAYER_BASE_POS;
        spawnBurst(targetPos, activeAnim.vfx);

        if (activeAnim.side === 'player') {
          bossMat.uniforms.uFlash.value = 0.9;
        } else {
          playerMat.uniforms.uFlash.value = 0.9;
        }

        shakePower = activeAnim.vfx?.shakePower ?? 0.35;
        hitStopRemaining = (activeAnim.vfx?.hitStopMs ?? 60) / 1000;
        if (activeAnim.onImpact) activeAnim.onImpact();
      }

      if (t >= 1) {
        const doneCb = activeAnim.onDone;
        activeAnim = null;
        targetFov = BASE_FOV;
        if (doneCb) doneCb();
      }
    }

    bossMesh.position.set(bX, bY, bZ);
    playerMesh.position.set(pX, pY, pZ);

    // Camera rung nhẹ & zoom Ultimate
    if (shakePower > 0.01) {
      camera.position.x = (Math.random() - 0.5) * shakePower * 0.35;
      camera.position.y = (Math.random() - 0.5) * shakePower * 0.35;
      shakePower = Math.max(0, shakePower - dt * 2.8);
    } else {
      camera.position.x = 0;
      camera.position.y = 0;
    }

    if (Math.abs(camera.fov - targetFov) > 0.03) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    }

    // Bụi nước trôi
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      dArr[i * 3 + 1] += 0.22 * dt;
      dArr[i * 3] += Math.sin(time + i) * 0.06 * dt;
      if (dArr[i * 3 + 1] > 4.4) {
        dArr[i * 3 + 1] = -1.6;
        dArr[i * 3] = (Math.random() - 0.5) * 4.5;
      }
    }
    dustGeo.attributes.position.needsUpdate = true;

    // VFX burst
    if (vfxTimer > 0) {
      vfxTimer = Math.max(0, vfxTimer - dt);
      vfxMat.opacity = vfxTimer / vfxDuration;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (vfxLife[i] <= 0) continue;
        vfxPos[i * 3] += vfxVel[i * 3] * dt;
        vfxPos[i * 3 + 1] += vfxVel[i * 3 + 1] * dt;
        vfxPos[i * 3 + 2] += vfxVel[i * 3 + 2] * dt;
      }
      vfxGeo.attributes.position.needsUpdate = true;
    } else if (vfxMat.opacity > 0) {
      vfxMat.opacity = 0;
    }
  }

  function dispose() {
    if (bossTex) bossTex.dispose();
    if (playerTex) playerTex.dispose();
    bossGeo.dispose();
    bossMat.dispose();
    playerGeo.dispose();
    playerMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    vfxGeo.dispose();
    vfxMat.dispose();
    scene.remove(group);
  }

  return {
    setActive,
    loadBoss,
    loadPlayerFish,
    setBossPhaseTint,
    playAttackAnim,
    update,
    dispose,
  };
}
