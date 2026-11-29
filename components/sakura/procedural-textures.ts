import {
  CanvasTexture,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

export type PBRTextureSet = {
  map: CanvasTexture;
  normalMap: CanvasTexture;
  roughnessMap: CanvasTexture;
};

function makeSeeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(ix: number, iy: number, period: number, seed: number) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function tileNoise(u: number, v: number, freq: number, seed: number) {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, freq, seed);
  const b = hash2(x0 + 1, y0, freq, seed);
  const c = hash2(x0, y0 + 1, freq, seed);
  const d = hash2(x0 + 1, y0 + 1, freq, seed);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}

function tileFbm(u: number, v: number, baseFreq: number, octaves: number, seed: number) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += amp * tileNoise(u, v, freq, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function createCanvas(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): CanvasTexture {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1;
      const len = Math.hypot(dx, dy, dz);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function finalizePBRTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean) {
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

let barkCache: PBRTextureSet | null = null;
/**
 * Warm weathered natural cherry-wood bark (#5C4033 base with warm brown grain & subtle lenticels).
 */
export function getBarkTextures(): PBRTextureSet {
  if (barkCache) return barkCache;
  const size = 512;
  const albedo = createCanvas(size);
  const rough = createCanvas(size);
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = tileFbm(u, v, 4, 3, 101) * 0.12;
      const furrow = tileFbm(u + warp, v * 0.35, 10, 4, 211);
      const fineGrain = tileFbm(u * 1.4, v * 2.2, 24, 3, 307);
      const lenticel = Math.pow(Math.max(0, tileNoise(u * 0.45, v * 5.2, 16, 419) - 0.62) / 0.38, 1.3);

      const ridge = Math.pow(furrow, 1.2) * 0.72 + fineGrain * 0.28;
      const h = Math.max(0, Math.min(1, ridge - lenticel * 0.22));
      heights[y * size + x] = h;

      // Warm natural cherry-wood brown centered around #5C4033 (92, 64, 51) -> #7D5847 (125, 88, 71)
      const baseR = 84 + h * 52 + lenticel * 20;
      const baseG = 58 + h * 39 + lenticel * 14;
      const baseB = 47 + h * 32 + lenticel * 10;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.min(255, Math.round(baseR));
      aImg.data[i + 1] = Math.min(255, Math.round(baseG));
      aImg.data[i + 2] = Math.min(255, Math.round(baseB));
      aImg.data[i + 3] = 255;

      const roughVal = Math.round((0.89 - h * 0.10 + lenticel * 0.05) * 255);
      rImg.data[i] = roughVal;
      rImg.data[i + 1] = roughVal;
      rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = buildNormalFromHeight(heights, size, 1.45);
  normalMap.repeat.set(2, 5);
  barkCache = {
    map: finalizePBRTexture(albedo, 2, 5, true),
    normalMap,
    roughnessMap: finalizePBRTexture(rough, 2, 5, false),
  };
  return barkCache;
}

let sandCache: PBRTextureSet | null = null;
/**
 * Light-warm fine-grained mineral quartz sand for the zen garden courtyard.
 */
export function getSandTextures(): PBRTextureSet {
  if (sandCache) return sandCache;
  const size = 512;
  const albedo = createCanvas(size);
  const rough = createCanvas(size);
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  const rand = makeSeeded(9187);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileFbm(u, v, 6, 3, 601);
      const grit = tileFbm(u, v, 44, 2, 701);
      const speckle = rand();
      const pebble = speckle > 0.965 ? 0.22 : speckle < 0.03 ? -0.18 : (speckle - 0.5) * 0.2;
      const h = Math.max(0, Math.min(1, 0.5 + (macro - 0.5) * 0.24 + (grit - 0.5) * 0.5 + pebble));
      heights[y * size + x] = h;

      const micaDark = speckle < 0.035 ? -18 : 0;
      const quartzLight = speckle > 0.96 ? 14 : 0;
      const r = 237 + (macro - 0.5) * 11 + (grit - 0.5) * 10 + micaDark + quartzLight;
      const g = 226 + (macro - 0.5) * 10 + (grit - 0.5) * 9 + micaDark + quartzLight;
      const b = 214 + (macro - 0.5) * 10 + (grit - 0.5) * 9 + micaDark + quartzLight;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[i + 3] = 255;

      const roughVal = Math.round((0.88 + (1 - h) * 0.09) * 255);
      rImg.data[i] = roughVal;
      rImg.data[i + 1] = roughVal;
      rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = buildNormalFromHeight(heights, size, 1.3);
  normalMap.repeat.set(7, 7);
  sandCache = {
    map: finalizePBRTexture(albedo, 7, 7, true),
    normalMap,
    roughnessMap: finalizePBRTexture(rough, 7, 7, false),
  };
  return sandCache;
}

let stoneCache: PBRTextureSet | null = null;
export function getStoneTextures(): PBRTextureSet {
  if (stoneCache) return stoneCache;
  const size = 512;
  const albedo = createCanvas(size);
  const rough = createCanvas(size);
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const strata = tileFbm(u * 0.8, v * 2.0, 6, 4, 809);
      const grain = tileFbm(u, v, 32, 3, 911);
      const crack = Math.pow(Math.max(0, 1 - Math.abs(tileNoise(u, v, 9, 1013) - 0.5) * 14), 2);
      const h = Math.max(0, Math.min(1, strata * 0.65 + grain * 0.35 - crack * 0.32));
      heights[y * size + x] = h;

      const shade = 122 + h * 50 - crack * 24;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(shade * 1.03)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(shade * 0.99)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(shade * 0.96)));
      aImg.data[i + 3] = 255;

      const roughVal = Math.round((0.91 + (1 - h) * 0.08) * 255);
      rImg.data[i] = roughVal;
      rImg.data[i + 1] = roughVal;
      rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = buildNormalFromHeight(heights, size, 1.8);
  normalMap.repeat.set(2, 2);
  stoneCache = {
    map: finalizePBRTexture(albedo, 2, 2, true),
    normalMap,
    roughnessMap: finalizePBRTexture(rough, 2, 2, false),
  };
  return stoneCache;
}

let mossCache: PBRTextureSet | null = null;
export function getMossTextures(): PBRTextureSet {
  if (mossCache) return mossCache;
  const size = 512;
  const albedo = createCanvas(size);
  const rough = createCanvas(size);
  const aCtx = albedo.getContext('2d')!;
  const rCtx = rough.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const cushion = tileFbm(u, v, 8, 3, 1201);
      const tuft = tileFbm(u, v, 36, 3, 1303);
      const h = Math.max(0, Math.min(1, cushion * 0.55 + tuft * 0.45));
      heights[y * size + x] = h;

      // Fresh botanical Kyoto moss greens
      const r = 82 + h * 58 + (tuft - 0.5) * 18;
      const g = 112 + h * 68 + (tuft - 0.5) * 20;
      const b = 58 + h * 32 + (tuft - 0.5) * 12;
      const i = (y * size + x) * 4;
      aImg.data[i] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      aImg.data[i + 3] = 255;

      const roughVal = Math.round((0.91 + (1 - h) * 0.08) * 255);
      rImg.data[i] = roughVal;
      rImg.data[i + 1] = roughVal;
      rImg.data[i + 2] = roughVal;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normalMap = buildNormalFromHeight(heights, size, 1.9);
  normalMap.repeat.set(3, 3);
  mossCache = {
    map: finalizePBRTexture(albedo, 3, 3, true),
    normalMap,
    roughnessMap: finalizePBRTexture(rough, 3, 3, false),
  };
  return mossCache;
}
