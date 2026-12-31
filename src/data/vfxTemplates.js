// @ts-check

/**
 * Template camera và particle cho VFX (tái sử dụng chung cho mọi loài cá).
 * Tầng: src/data/ — KHÔNG import tầng khác.
 */

/** @typedef {import('./types.js').VfxTemplate} VfxTemplate */

/** @type {Readonly<Record<string, VfxTemplate>>} */
export const VFX_TEMPLATES = Object.freeze({
  vfx_fire_strike: {
    id: 'vfx_fire_strike',
    element: 'fire',
    colorHex: '#ff7b3b',
    particleCount: 12,
    hitStopMs: 65,
    shakePower: 0.25,
    zoomIn: false,
  },
  vfx_fire_flare: {
    id: 'vfx_fire_flare',
    element: 'fire',
    colorHex: '#e8532a',
    particleCount: 22,
    hitStopMs: 80,
    shakePower: 0.4,
    zoomIn: false,
  },
  vfx_fire_ult: {
    id: 'vfx_fire_ult',
    element: 'fire',
    colorHex: '#e8532a',
    particleCount: 38,
    hitStopMs: 105,
    shakePower: 0.75,
    zoomIn: true,
  },
  vfx_earth_strike: {
    id: 'vfx_earth_strike',
    element: 'earth',
    colorHex: '#f2b938',
    particleCount: 12,
    hitStopMs: 65,
    shakePower: 0.25,
    zoomIn: false,
  },
  vfx_earth_shield: {
    id: 'vfx_earth_shield',
    element: 'earth',
    colorHex: '#f2b938',
    particleCount: 18,
    hitStopMs: 60,
    shakePower: 0.15,
    zoomIn: false,
  },
  vfx_earth_ult: {
    id: 'vfx_earth_ult',
    element: 'earth',
    colorHex: '#f2b938',
    particleCount: 34,
    hitStopMs: 100,
    shakePower: 0.7,
    zoomIn: true,
  },
  vfx_water_strike: {
    id: 'vfx_water_strike',
    element: 'water',
    colorHex: '#3fb8af',
    particleCount: 14,
    hitStopMs: 65,
    shakePower: 0.3,
    zoomIn: false,
  },
  vfx_water_wave: {
    id: 'vfx_water_wave',
    element: 'water',
    colorHex: '#3fb8af',
    particleCount: 26,
    hitStopMs: 85,
    shakePower: 0.5,
    zoomIn: false,
  },
  vfx_shadow_ult: {
    id: 'vfx_shadow_ult',
    element: 'shadow',
    colorHex: '#5c2015',
    particleCount: 40,
    hitStopMs: 110,
    shakePower: 0.85,
    zoomIn: true,
  },
});

/**
 * Lấy template VFX theo id.
 * @param {string} id
 * @returns {VfxTemplate | null}
 */
export function getVfxTemplate(id) {
  return VFX_TEMPLATES[id] ?? null;
}
