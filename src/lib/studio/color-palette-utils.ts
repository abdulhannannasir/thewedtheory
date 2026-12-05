import type { MetalFinish } from './catalogue.ts';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [240, 237, 226];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 1) + 1) % 1;
  const ss = Math.max(0, Math.min(1, s));
  const ll = Math.max(0, Math.min(1, l));
  const hue2rgb = (p: number, q: number, t: number) => {
    const tt = (t + 1) % 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  if (ss === 0) {
    const v = Math.round(ll * 255);
    return rgbToHex(v, v, v);
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  return rgbToHex(
    hue2rgb(p, q, hh + 1 / 3) * 255,
    hue2rgb(p, q, hh) * 255,
    hue2rgb(p, q, hh - 1 / 3) * 255
  );
}

export type HarmonyScheme =
  | 'monochrome'
  | 'analogous'
  | 'complementary'
  | 'warm-editorial'
  | 'royal-jewel';

export function generateHarmonyPalette(
  seedHex: string,
  scheme: HarmonyScheme
): {
  swatches: [string, string, string, string, string];
  metal: MetalFinish;
  metalHex: string;
} {
  const [r, g, b] = hexToRgb(seedHex);
  const [h, s, l] = rgbToHsl(r, g, b);
  const sat = Math.max(0.18, Math.min(0.85, s));

  let swatches: [string, string, string, string, string];
  let metal: MetalFinish = 'champagne';
  let metalHex = '#c9a45c';

  switch (scheme) {
    case 'monochrome':
      swatches = [
        hslToHex(h, Math.min(0.25, sat), 0.94),
        hslToHex(h, sat * 0.65, 0.78),
        hslToHex(h, sat, Math.max(0.42, Math.min(0.62, l))),
        hslToHex(h, sat * 0.9, 0.36),
        hslToHex(h, sat * 0.75, 0.19),
      ];
      metal = h > 0.45 && h < 0.75 ? 'silver' : 'champagne';
      metalHex = metal === 'silver' ? '#c5cad1' : '#c9a45c';
      break;
    case 'analogous':
      swatches = [
        hslToHex(h, 0.22, 0.94),
        hslToHex(h + 0.06, sat * 0.8, 0.74),
        hslToHex(h, sat, 0.54),
        hslToHex(h - 0.07, sat * 0.9, 0.38),
        hslToHex(h - 0.04, sat * 0.65, 0.18),
      ];
      metal = 'brass';
      metalHex = '#c2a467';
      break;
    case 'complementary':
      swatches = [
        hslToHex(h, 0.18, 0.95),
        hslToHex(h, sat * 0.78, 0.72),
        hslToHex(h + 0.5, sat * 0.75, 0.52),
        hslToHex(h, sat * 0.85, 0.34),
        hslToHex(h + 0.5, sat * 0.6, 0.17),
      ];
      metal = 'gold';
      metalHex = '#cfa64e';
      break;
    case 'royal-jewel':
      swatches = [
        '#f4efe4',
        hslToHex(h + 0.08, Math.min(0.88, sat + 0.15), 0.56),
        hslToHex(h, Math.min(0.9, sat + 0.18), 0.38),
        '#c9a45c',
        hslToHex(h, 0.72, 0.16),
      ];
      metal = 'gold';
      metalHex = '#cfa64e';
      break;
    case 'warm-editorial':
    default:
      swatches = [
        '#f7f3e8',
        hslToHex(h, sat * 0.55, 0.8),
        hslToHex(h + 0.04, sat * 0.7, 0.56),
        '#c2a467',
        '#35342a',
      ];
      metal = 'champagne';
      metalHex = '#c9a45c';
      break;
  }

  return { swatches, metal, metalHex };
}

/**
 * Deterministic k-means color extraction from flat RGBA pixels (returns 5 swatches ordered lightest -> deepest).
 */
export function extractPaletteFromPixels(
  rgba: Uint8ClampedArray,
  k = 5
): [string, string, string, string, string] {
  const samples: Array<[number, number, number]> = [];
  const stride = Math.max(4, Math.floor(rgba.length / 4 / 800) * 4);
  for (let i = 0; i + 3 < rgba.length; i += stride) {
    const a = rgba[i + 3];
    if (a < 120) continue;
    samples.push([rgba[i], rgba[i + 1], rgba[i + 2]]);
  }
  if (samples.length === 0) {
    return ['#f8f5ec', '#e5dac3', '#c9a45c', '#6b675b', '#35342a'];
  }

  // Deterministic initial centroids spaced across brightness-sorted samples
  const sortedByLuma = [...samples].sort(
    (a, b) => a[0] * 0.299 + a[1] * 0.587 + a[2] * 0.114 - (b[0] * 0.299 + b[1] * 0.587 + b[2] * 0.114)
  );
  const centroids: Array<[number, number, number]> = [];
  for (let c = 0; c < k; c++) {
    const idx = Math.min(
      sortedByLuma.length - 1,
      Math.floor(((c + 0.5) / k) * sortedByLuma.length)
    );
    centroids.push([...sortedByLuma[idx]]);
  }

  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (const [r, g, b] of samples) {
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = r - centroids[c][0];
        const dg = g - centroids[c][1];
        const db = b - centroids[c][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      sums[best][0] += r;
      sums[best][1] += g;
      sums[best][2] += b;
      sums[best][3] += 1;
    }
    for (let c = 0; c < k; c++) {
      const cnt = sums[c][3];
      if (cnt > 0) {
        centroids[c] = [sums[c][0] / cnt, sums[c][1] / cnt, sums[c][2] / cnt];
      }
    }
  }

  // Sort extracted swatches brightest to deepest for cohesive studio mapping
  centroids.sort(
    (a, b) => b[0] * 0.299 + b[1] * 0.587 + b[2] * 0.114 - (a[0] * 0.299 + a[1] * 0.587 + a[2] * 0.114)
  );
  while (centroids.length < 5) centroids.push([53, 52, 42]);

  return [
    rgbToHex(centroids[0][0], centroids[0][1], centroids[0][2]),
    rgbToHex(centroids[1][0], centroids[1][1], centroids[1][2]),
    rgbToHex(centroids[2][0], centroids[2][1], centroids[2][2]),
    rgbToHex(centroids[3][0], centroids[3][1], centroids[3][2]),
    rgbToHex(centroids[4][0], centroids[4][1], centroids[4][2]),
  ];
}
