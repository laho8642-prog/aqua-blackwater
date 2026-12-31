// @ts-check

/**
 * Tách nền trắng nối từ 4 mép ảnh và xóa các mảng rời nhỏ (dấu góc ảnh / bụi nền),
 * giữ nguyên đốm trắng & viền vây trắng bên trong viền mực đen của cá.
 * Tầng: src/render/ — Chỉ xử lý hình ảnh.
 */

/**
 * @param {HTMLImageElement} img
 * @param {number} [maxDim=512]
 * @returns {HTMLCanvasElement | null}
 */
export function buildCleanSpriteCanvas(img, maxDim = 512) {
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

  // Giữ lại các mảng hình chính (>= 15% diện tích thân cá) để bỏ sạch watermark / chấm thừa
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
