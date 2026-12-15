import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;
let cachedWebGlAvailable: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedSoftwareGl = false;
      return false;
    }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    cachedSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(renderer);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export function isWebGlAvailable(): boolean {
  if (cachedWebGlAvailable !== null) return cachedWebGlAvailable;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const ok = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    cachedWebGlAvailable = ok;
    return ok;
  } catch {
    cachedWebGlAvailable = false;
    return false;
  }
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const textureCache = new Map<string, THREE.CanvasTexture>();
const geoCache = new Map<string, THREE.BufferGeometry>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function getMarbleChequerTexture(): THREE.CanvasTexture {
  const key = 'marble-chequer';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);
  const half = 256;

  ctx.fillStyle = '#f2ede1';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);

  ctx.fillStyle = '#525b4b';
  ctx.fillRect(half, 0, half, half);
  ctx.fillRect(0, half, half, half);

  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(205, 194, 174, 0.28)' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.7 + rand() * 2.1;
    ctx.beginPath();
    let x = rand() * 512;
    let y = rand() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 92;
      y += (rand() - 0.5) * 92;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(53, 52, 42, 0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 510, 510);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, 512);
  ctx.moveTo(0, half);
  ctx.lineTo(512, half);
  ctx.stroke();

  const tex = finalizeColorTexture(c, 5, 9);
  textureCache.set(key, tex);
  return tex;
}

export function getTerrazzoTexture(baseHex = '#ece6d9'): THREE.CanvasTexture {
  const key = `terrazzo-${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(319);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const chipColors = ['#b7a68a', '#6b675b', '#c9a45c', '#d8cab4', '#8b5d47'];
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = chipColors[i % chipColors.length];
    ctx.beginPath();
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 2 + rand() * 6;
    ctx.moveTo(x, y);
    ctx.lineTo(x + r, y + rand() * r);
    ctx.lineTo(x + rand() * r * 0.4, y + r * 1.1);
    ctx.closePath();
    ctx.fill();
  }
  const tex = finalizeColorTexture(c, 6, 8);
  textureCache.set(key, tex);
  return tex;
}

export function getPersianRugTexture(primaryHex = '#6c2229', accentHex = '#c9a45c'): THREE.CanvasTexture {
  const key = `persian-${primaryHex}-${accentHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 1024);

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 1024);

  ctx.strokeStyle = '#efe5d6';
  ctx.lineWidth = 24;
  ctx.strokeRect(24, 24, 464, 976);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(46, 46, 420, 932);
  ctx.strokeStyle = '#2d1c1e';
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, 384, 896);

  for (let row = 0; row < 4; row++) {
    const cy = 170 + row * 228;
    ctx.save();
    ctx.translate(256, cy);
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(0, -82);
    ctx.lineTo(66, 0);
    ctx.lineTo(0, 82);
    ctx.lineTo(-66, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f3ebdc';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.lineTo(36, 0);
    ctx.lineTo(0, 44);
    ctx.lineTo(-36, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const rand = mulberry32(404);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 4500; i++) {
    ctx.fillRect(rand() * 512, rand() * 1024, 2, 1);
  }

  const tex = finalizeColorTexture(c, 1, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getFabricWeaveTexture(linenHex = '#f3efe4'): THREE.CanvasTexture {
  const key = `fabric-${linenHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = linenHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(53, 52, 42, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = finalizeColorTexture(c, 3, 3);
  textureCache.set(key, tex);
  return tex;
}

export function getFabricNormalMap(): THREE.CanvasTexture {
  const key = 'fabric-normal';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(128, 128);
  const img = ctx.createImageData(128, 128);
  const rand = mulberry32(211);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const idx = (y * 128 + x) * 4;
      const warp = Math.sin(x * 1.4) * 14;
      const weft = Math.cos(y * 1.4) * 14;
      const jitter = (rand() - 0.5) * 6;
      img.data[idx] = Math.max(0, Math.min(255, 128 + warp + jitter));
      img.data[idx + 1] = Math.max(0, Math.min(255, 128 + weft + jitter));
      img.data[idx + 2] = 248;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeDataTexture(c, 6, 6);
  textureCache.set(key, tex);
  return tex;
}

export function getGotaSparkleNormalMap(): THREE.CanvasTexture {
  const key = 'gota-normal';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(128, 128);
  const img = ctx.createImageData(128, 128);
  const rand = mulberry32(733);
  for (let i = 0; i < 128 * 128; i++) {
    const idx = i * 4;
    img.data[idx] = 128 + Math.round((rand() - 0.5) * 90);
    img.data[idx + 1] = 128 + Math.round((rand() - 0.5) * 90);
    img.data[idx + 2] = 220;
    img.data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = finalizeDataTexture(c, 4, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getWoodGrainTexture(tone: 'sheesham' | 'walnut' | 'oak' = 'sheesham'): THREE.CanvasTexture {
  const key = `wood-${tone}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(256, 256);
  const base = tone === 'walnut' ? '#4f3827' : tone === 'oak' ? '#cdbba3' : '#6f4a32';
  const streak = tone === 'walnut' ? 'rgba(28,18,10,0.28)' : tone === 'oak' ? 'rgba(130,112,88,0.2)' : 'rgba(42,24,14,0.24)';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(tone === 'walnut' ? 31 : tone === 'oak' ? 52 : 79);
  ctx.strokeStyle = streak;
  for (let i = 0; i < 80; i++) {
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.beginPath();
    const y0 = (i / 80) * 256;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(85, y0 + (rand() - 0.5) * 14, 170, y0 + (rand() - 0.5) * 14, 256, y0 + (rand() - 0.5) * 6);
    ctx.stroke();
  }
  const tex = finalizeColorTexture(c, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getMetalRoughnessMap(): THREE.CanvasTexture {
  const key = 'metal-rough';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(128, 128);
  const rand = mulberry32(811);
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const shade = 45 + Math.round(rand() * 35);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = finalizeDataTexture(c, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getLawnTexture(baseHex = '#4f6341'): THREE.CanvasTexture {
  const key = `lawn-${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(77);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(22,32,16,0.09)';
    ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 2, 4 + rand() * 5);
  }

  const tex = finalizeColorTexture(c, 8, 8);
  textureCache.set(key, tex);
  return tex;
}

export function getSandstoneTexture(baseHex = '#a86752'): THREE.CanvasTexture {
  const key = `sandstone-${baseHex}`;
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(909);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  ctx.strokeStyle = 'rgba(42, 24, 18, 0.28)';
  ctx.lineWidth = 2;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = r % 2 === 0 ? 'rgba(255,235,215,0.04)' : 'rgba(30,12,8,0.05)';
    ctx.fillRect(0, y, 512, rowH);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    const offset = (r % 2) * 64;
    for (let x = offset; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,240,220,0.05)' : 'rgba(35,18,12,0.06)';
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }

  const tex = finalizeColorTexture(c, 3, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getGlowSpriteTexture(): THREE.CanvasTexture {
  const key = 'glow-sprite';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 244, 208, 1)');
  grad.addColorStop(0.26, 'rgba(255, 204, 120, 0.72)');
  grad.addColorStop(0.62, 'rgba(240, 168, 78, 0.18)');
  grad.addColorStop(1, 'rgba(240, 168, 78, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getSpotlightCookieTexture(): THREE.CanvasTexture {
  const key = 'spot-cookie';
  if (textureCache.has(key)) return textureCache.get(key)!;
  const [c, ctx] = makeCanvas(128, 256);
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, 'rgba(255, 232, 188, 0.78)');
  grad.addColorStop(0.45, 'rgba(255, 214, 148, 0.34)');
  grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(64, 256);
  ctx.lineTo(6, 0);
  ctx.lineTo(122, 0);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates realistic sine-pleated fabric drapery geometry with catenary sag
 * and gathered tie-back pinch. Cached by dimension key.
 */
export function createDrapedCurtainGeometry(
  width = 2.0,
  height = 4.2,
  pleats = 6,
  sag = 0.22,
  pinch = 0.25
): THREE.BufferGeometry {
  const key = `drape-${width.toFixed(2)}-${height.toFixed(2)}-${pleats}-${sag.toFixed(2)}-${pinch.toFixed(2)}`;
  if (geoCache.has(key)) return geoCache.get(key)!;

  const geo = new THREE.PlaneGeometry(width, height, 24, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x / width) + 0.5; // 0..1 across width
    const v = 0.5 - (y / height); // 0 top .. 1 bottom

    // Tie-back pinch strongest around v = 0.65
    const pinchCurve = Math.exp(-Math.pow((v - 0.65) * 3.4, 2));
    const xPinched = x * (1 - pinch * pinchCurve);

    // Sine pleats deepen slightly toward hem
    const pleatDepth = (0.055 + v * 0.045) * Math.sin(u * Math.PI * pleats * 2);

    // Catenary sag along drape width + gentle drape forward belly
    const catenaryZ = Math.sin(v * Math.PI) * sag;

    pos.setX(i, xPinched);
    pos.setZ(i, pleatDepth + catenaryZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geoCache.set(key, geo);
  return geo;
}

export interface FlowerGeometries {
  rose: THREE.BufferGeometry;
  standardRose: THREE.BufferGeometry;
  babysBreath: THREE.BufferGeometry;
  marigold: THREE.BufferGeometry;
  peony: THREE.BufferGeometry;
  ranunculus: THREE.BufferGeometry;
  hydrangea: THREE.BufferGeometry;
  orchid: THREE.BufferGeometry;
  tulip: THREE.BufferGeometry;
  lily: THREE.BufferGeometry;
  callaLily: THREE.BufferGeometry;
  carnation: THREE.BufferGeometry;
  jasmine: THREE.BufferGeometry;
  gajra: THREE.BufferGeometry;
  lotus: THREE.BufferGeometry;
  sunflower: THREE.BufferGeometry;
  anthurium: THREE.BufferGeometry;
  protea: THREE.BufferGeometry;
  pampas: THREE.BufferGeometry;
  eucalyptus: THREE.BufferGeometry;
  ruscus: THREE.BufferGeometry;
  monstera: THREE.BufferGeometry;
  palm: THREE.BufferGeometry;
  fern: THREE.BufferGeometry;
  ivy: THREE.BufferGeometry;
  wisteria: THREE.BufferGeometry;
  cherryBlossom: THREE.BufferGeometry;
  leaf: THREE.BufferGeometry;
  farBillboard: THREE.BufferGeometry;
}

let cachedFlowerGeos: FlowerGeometries | null = null;

function makeLatheCup(pts: Array<[number, number]>, segs: number): THREE.BufferGeometry {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(vecs, segs);
  geo.computeVertexNormals();
  return geo;
}

export function getFlowerGeometries(): FlowerGeometries {
  if (cachedFlowerGeos) return cachedFlowerGeos;

  // Garden Rose (deep layered spiral cup with curled rim)
  const rose = makeLatheCup(
    [
      [0.0, 0.0],
      [0.028, 0.012],
      [0.056, 0.044],
      [0.06, 0.072],
      [0.044, 0.088],
      [0.022, 0.086],
      [0.012, 0.068],
      [0.0, 0.074],
    ],
    12
  );

  // Standard Rose (tight high-center spiral)
  const standardRose = makeLatheCup(
    [
      [0.0, 0.0],
      [0.025, 0.018],
      [0.044, 0.056],
      [0.036, 0.084],
      [0.018, 0.09],
      [0.0, 0.076],
    ],
    10
  );

  // Peony (broad lush layered bowl)
  const peony = makeLatheCup(
    [
      [0.0, 0.0],
      [0.052, 0.016],
      [0.078, 0.045],
      [0.07, 0.08],
      [0.036, 0.086],
      [0.0, 0.072],
    ],
    12
  );

  // Ranunculus (tight concentric dome)
  const ranunculus = makeLatheCup(
    [
      [0.0, 0.0],
      [0.042, 0.02],
      [0.054, 0.052],
      [0.034, 0.074],
      [0.01, 0.078],
      [0.0, 0.07],
    ],
    12
  );

  // Baby's breath (starlet puff)
  const babysBreath = new THREE.IcosahedronGeometry(0.024, 0);

  // Marigold (genda ruffled torus-dome)
  const marigold = makeLatheCup(
    [
      [0.0, 0.0],
      [0.048, 0.014],
      [0.066, 0.038],
      [0.056, 0.066],
      [0.028, 0.074],
      [0.0, 0.068],
    ],
    10
  );

  // Hydrangea cluster head
  const hydrangea = new THREE.DodecahedronGeometry(0.07, 1);

  // Orchid (winged spray silhouette)
  const orchid = new THREE.OctahedronGeometry(0.052, 0);
  orchid.scale(1.35, 0.72, 0.45);

  // Tulip (upright chalice)
  const tulip = makeLatheCup(
    [
      [0.0, 0.0],
      [0.028, 0.018],
      [0.042, 0.058],
      [0.034, 0.095],
      [0.02, 0.092],
      [0.0, 0.06],
    ],
    9
  );

  // Lily (open star trumpet)
  const lily = makeLatheCup(
    [
      [0.0, 0.0],
      [0.018, 0.024],
      [0.072, 0.076],
      [0.058, 0.082],
      [0.012, 0.032],
      [0.0, 0.024],
    ],
    6
  );

  // Calla Lily (tall asymmetric funnel)
  const callaLily = new THREE.ConeGeometry(0.038, 0.12, 8, 1, true);
  callaLily.rotateX(Math.PI);

  // Carnation (fringed dome)
  const carnation = makeLatheCup(
    [
      [0.0, 0.0],
      [0.045, 0.025],
      [0.058, 0.058],
      [0.038, 0.074],
      [0.0, 0.062],
    ],
    14
  );

  // Motia / Jasmine pendant string
  const jasmine = new THREE.CylinderGeometry(0.016, 0.012, 0.22, 6);

  // Gajra floral ring cuff
  const gajra = new THREE.TorusGeometry(0.052, 0.018, 6, 12);

  // Lotus chalice
  const lotus = makeLatheCup(
    [
      [0.0, 0.0],
      [0.055, 0.012],
      [0.076, 0.048],
      [0.052, 0.078],
      [0.022, 0.072],
      [0.0, 0.042],
    ],
    8
  );

  // Sunflower (broad radiant disc)
  const sunflower = new THREE.CylinderGeometry(0.082, 0.072, 0.026, 12);
  sunflower.rotateX(Math.PI / 3);

  // Anthurium (glossed spathe)
  const anthurium = new THREE.SphereGeometry(0.055, 8, 6);
  anthurium.scale(1.1, 0.22, 1.35);

  // Protea (sculptural crown)
  const protea = new THREE.CylinderGeometry(0.058, 0.035, 0.09, 10);

  // Pampas plume (tall feathery cone)
  const pampas = new THREE.ConeGeometry(0.042, 0.26, 7);

  // Eucalyptus (rounded coin leaf cluster)
  const eucalyptus = new THREE.CylinderGeometry(0.038, 0.038, 0.012, 8);

  // Ruscus & fern & ivy & palm & monstera
  const leaf = new THREE.SphereGeometry(0.044, 6, 4);
  leaf.scale(0.55, 0.16, 1.55);

  const ruscus = leaf.clone();
  const monstera = new THREE.SphereGeometry(0.085, 7, 5);
  monstera.scale(1.1, 0.12, 1.28);

  const palm = new THREE.ConeGeometry(0.09, 0.28, 5);
  palm.scale(1.4, 1.0, 0.18);

  const fern = new THREE.ConeGeometry(0.045, 0.22, 5);
  fern.scale(1.2, 1.0, 0.22);

  const ivy = leaf.clone();
  ivy.scale(1.2, 1.0, 1.3);

  const wisteria = new THREE.ConeGeometry(0.045, 0.28, 7);
  wisteria.rotateX(Math.PI);

  const cherryBlossom = new THREE.DodecahedronGeometry(0.036, 0);
  cherryBlossom.scale(1.2, 0.45, 1.2);

  const farBillboard = new THREE.OctahedronGeometry(0.058, 0);

  cachedFlowerGeos = {
    rose,
    standardRose,
    babysBreath,
    marigold,
    peony,
    ranunculus,
    hydrangea,
    orchid,
    tulip,
    lily,
    callaLily,
    carnation,
    jasmine,
    gajra,
    lotus,
    sunflower,
    anthurium,
    protea,
    pampas,
    eucalyptus,
    ruscus,
    monstera,
    palm,
    fern,
    ivy,
    wisteria,
    cherryBlossom,
    leaf,
    farBillboard,
  };
  return cachedFlowerGeos;
}
