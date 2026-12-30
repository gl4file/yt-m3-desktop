'use strict';

function fmtN(v) {
  return Number(v.toFixed(4)).toString();
}

function roundedPolyPath(points, radiusFrac = 0.22) {
  const n = points.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const off = Math.min(l1, l2) * radiusFrac;
    const p1x = curr[0] + (v1x / l1) * off;
    const p1y = curr[1] + (v1y / l1) * off;
    const p2x = curr[0] + (v2x / l2) * off;
    const p2y = curr[1] + (v2y / l2) * off;
    d += i === 0 ? `M${fmtN(p1x)} ${fmtN(p1y)}` : `L${fmtN(p1x)} ${fmtN(p1y)}`;
    d += `Q${fmtN(curr[0])} ${fmtN(curr[1])} ${fmtN(p2x)} ${fmtN(p2y)}`;
  }
  return d + 'Z';
}

function regularPolyPoints(sides, r, rotDeg = -90, sy = 1) {
  const pts = [];
  const rot = (rotDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    pts.push([0.5 + r * Math.cos(a), 0.5 + r * sy * Math.sin(a)]);
  }
  return pts;
}

function radialWavePath(lobes, rMid, rAmp, rotDeg = -90, samplesPerLobe = 12) {
  const total = lobes * samplesPerLobe;
  const rot = (rotDeg * Math.PI) / 180;
  let d = '';
  for (let i = 0; i < total; i++) {
    const a = (i * Math.PI * 2) / total;
    const r = rMid + rAmp * Math.cos(lobes * (a - rot));
    const x = 0.5 + r * Math.cos(a);
    const y = 0.5 + r * Math.sin(a);
    d += i === 0 ? `M${fmtN(x)} ${fmtN(y)}` : `L${fmtN(x)} ${fmtN(y)}`;
  }
  return d + 'Z';
}

function rotatedSuperellipsePath(rx, ry, rotDeg = 0, exp = 2, steps = 64) {
  const rot = (rotDeg * Math.PI) / 180;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const pow = 2 / exp;
  let d = '';
  for (let i = 0; i < steps; i++) {
    const t = (i * Math.PI * 2) / steps;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const lx = Math.sign(ct) * Math.pow(Math.abs(ct), pow) * rx;
    const ly = Math.sign(st) * Math.pow(Math.abs(st), pow) * ry;
    const x = 0.5 + lx * cosR - ly * sinR;
    const y = 0.5 + lx * sinR + ly * cosR;
    d += i === 0 ? `M${fmtN(x)} ${fmtN(y)}` : `L${fmtN(x)} ${fmtN(y)}`;
  }
  return d + 'Z';
}

// Material 3 Expressive avatar shapes normalized to objectBoundingBox [0..1]
const AVATAR_SHAPES = [
  { id: 'circle', label: 'Circle', path: 'M0.5 0.04 A0.46 0.46 0 1 1 0.4999 0.04 Z' },
  {
    id: 'square',
    label: 'Square',
    path: 'M0.28 0.04 H0.72 Q0.96 0.04 0.96 0.28 V0.72 Q0.96 0.96 0.72 0.96 H0.28 Q0.04 0.96 0.04 0.72 V0.28 Q0.04 0.04 0.28 0.04 Z'
  },
  {
    id: 'slanted',
    label: 'Slanted',
    path: roundedPolyPath(
      [
        [0.22, 0.06],
        [0.94, 0.06],
        [0.78, 0.94],
        [0.06, 0.94]
      ],
      0.22
    )
  },
  {
    id: 'arch',
    label: 'Arch',
    path: 'M0.08 0.46 A0.42 0.42 0 0 1 0.92 0.46 V0.78 Q0.92 0.94 0.76 0.94 H0.24 Q0.08 0.94 0.08 0.78 Z'
  },
  {
    id: 'semicircle',
    label: 'Semicircle',
    path: 'M0.04 0.68 A0.46 0.46 0 0 1 0.96 0.68 Q0.96 0.80 0.84 0.80 H0.16 Q0.04 0.80 0.04 0.68 Z'
  },
  { id: 'oval', label: 'Oval', path: rotatedSuperellipsePath(0.49, 0.31, -40, 2) },
  { id: 'pill', label: 'Pill', path: rotatedSuperellipsePath(0.45, 0.37, -38, 2.7) },
  {
    id: 'triangle',
    label: 'Triangle',
    path: roundedPolyPath(
      [
        [0.5, 0.06],
        [0.95, 0.87],
        [0.05, 0.87]
      ],
      0.22
    )
  },
  {
    id: 'arrow',
    label: 'Arrow',
    path: 'M0.50 0.08 C0.56 0.08 0.61 0.12 0.64 0.18 L0.91 0.69 C0.97 0.81 0.88 0.93 0.75 0.90 C0.65 0.88 0.57 0.82 0.50 0.82 C0.43 0.82 0.35 0.88 0.25 0.90 C0.12 0.93 0.03 0.81 0.09 0.69 L0.36 0.18 C0.39 0.12 0.44 0.08 0.50 0.08 Z'
  },
  {
    id: 'fan',
    label: 'Fan',
    path: 'M0.20 0.06 H0.28 A0.66 0.66 0 0 1 0.94 0.72 V0.80 Q0.94 0.94 0.80 0.94 H0.20 Q0.06 0.94 0.06 0.80 V0.20 Q0.06 0.06 0.20 0.06 Z'
  },
  {
    id: 'diamond',
    label: 'Diamond',
    path: roundedPolyPath(
      [
        [0.5, 0.04],
        [0.87, 0.5],
        [0.5, 0.96],
        [0.13, 0.5]
      ],
      0.24
    )
  },
  {
    id: 'clamshell',
    label: 'Clamshell',
    path: roundedPolyPath(
      [
        [0.27, 0.15],
        [0.73, 0.15],
        [0.96, 0.5],
        [0.73, 0.85],
        [0.27, 0.85],
        [0.04, 0.5]
      ],
      0.28
    )
  },
  { id: 'pentagon', label: 'Pentagon', path: roundedPolyPath(regularPolyPoints(5, 0.47, -90), 0.24) },
  { id: 'gem', label: 'Gem', path: roundedPolyPath(regularPolyPoints(6, 0.46, -90, 1.03), 0.28) },
  { id: 'very-sunny', label: 'Very sunny', path: radialWavePath(12, 0.415, 0.062, -90, 10) },
  { id: 'sunny', label: 'Sunny', path: radialWavePath(8, 0.42, 0.062, -90, 12) },
  { id: 'cookie-4', label: '4-sided cookie', path: radialWavePath(4, 0.405, 0.075, 45, 16) },
  { id: 'cookie-6', label: '6-sided cookie', path: radialWavePath(6, 0.44, 0.042, -90, 14) },
  { id: 'cookie-7', label: '7-sided cookie', path: radialWavePath(7, 0.442, 0.04, -90, 14) },
  { id: 'cookie-9', label: '9-sided cookie', path: radialWavePath(9, 0.448, 0.036, -90, 12) }
];

function getCornerRadii(cfg) {
  const raw = Number(cfg.cornerRadiusPct);
  const pct = Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 70;
  return {
    pct,
    rThumb: Math.round(pct * 0.24),
    rPlayer: Math.round(pct * 0.24),
    rCard: Math.round(pct * 0.32),
    rPopup: Math.round(pct * 0.32),
    rDrawer: Math.round(pct * 0.4),
    rCtrl: Math.round(pct * 0.3),
    rChip: Math.round(pct * 0.2),
    rRail: Math.round(pct * 0.26),
    rPivot: Math.round(pct * 0.18)
  };
}

function getValidAvatarShapeId(shapeId) {
  return AVATAR_SHAPES.some((s) => s.id === shapeId) ? shapeId : 'circle';
}

function hexToRgb(hex) {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex.slice(1) : 'a8c7fa';
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const PALETTES = [
  { id: 'sky', label: 'Sky', hex: '#a8c7fa' },
  { id: 'rose', label: 'Rose', hex: '#f2b8b5' },
  { id: 'emerald', label: 'Emerald', hex: '#6dd58c' },
  { id: 'amber', label: 'Amber', hex: '#f6be4f' },
  { id: 'lavender', label: 'Lavender', hex: '#d0bcff' }
];

function getToneAdjustment(cfg) {
  const clamp = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(60, Math.min(140, Math.round(n))) : fallback;
  };
  return { sat: clamp(cfg?.saturation, 100), bri: clamp(cfg?.brightness, 100) };
}

function adjustTone(color, sat, bri) {
  if (sat === 100 && bri === 100) return color;
  const str = String(color || '').trim();
  const hslMatch = str.match(/^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (hslMatch) {
    const [, h, s, l, a] = hslMatch;
    const ns = Math.max(0, Math.min(100, Number(s) * (sat / 100)));
    const nl = Math.max(2, Math.min(98, Number(l) * (bri / 100)));
    const fmt = (v) => Number(v.toFixed(2));
    return a === undefined ? `hsl(${h}, ${fmt(ns)}%, ${fmt(nl)}%)` : `hsla(${h}, ${fmt(ns)}%, ${fmt(nl)}%, ${a})`;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(str)) {
    const { r, g, b } = hexToRgb(str);
    const { h, s, l } = rgbToHsl(r, g, b);
    const ns = Math.max(0, Math.min(100, s * (sat / 100)));
    const nl = Math.max(2, Math.min(98, l * (bri / 100)));
    return `hsl(${h}, ${Number(ns.toFixed(2))}%, ${Number(nl.toFixed(2))}%)`;
  }
  return str;
}

function getPaletteTokens(cfg) {
  const validHex = PALETTES.some((p) => p.hex.toLowerCase() === (cfg.accent || '').toLowerCase())
    ? cfg.accent
    : '#a8c7fa';
  const { r, g, b } = hexToRgb(validHex);
  const { h } = rgbToHsl(r, g, b);
  const isLight = cfg.appearance === 'light';
  const isMy = cfg.theme === 'material-you' || cfg.theme === 'm3-expressive';
  const isExpressive = cfg.theme === 'm3-expressive';

  const bgTint = isLight
    ? isMy
      ? `hsl(${h}, 36%, 96%)`
      : '#f9f9f9'
    : cfg.amoled
      ? isMy
        ? `hsl(${h}, 32%, 3%)`
        : '#000000'
      : isMy
        ? `hsl(${h}, 28%, 9%)`
        : '#0f0f0f';

  const cardTint = isLight
    ? isMy
      ? `hsl(${h}, 42%, 90%)`
      : '#f1f1f1'
    : cfg.amoled
      ? isMy
        ? `hsl(${h}, 34%, 8%)`
        : '#141414'
      : isMy
        ? `hsl(${h}, 30%, 15%)`
        : '#1d1d1d';

  const cardHover = isLight ? (isMy ? `hsl(${h}, 46%, 84%)` : '#e5e5e5') : isMy ? `hsl(${h}, 38%, 20%)` : '#272727';

  const primaryContainer = isLight ? `hsla(${h}, 72%, 52%, 0.24)` : `hsla(${h}, 65%, 45%, 0.28)`;
  const secondaryContainer = isLight
    ? `hsla(${(h + 195) % 360}, 78%, 74%, 0.42)`
    : `hsla(${(h + 195) % 360}, 45%, 35%, 0.42)`;
  const tertiaryContainer = isLight
    ? `hsla(${(h + 42) % 360}, 88%, 72%, 0.48)`
    : `hsla(${(h + 42) % 360}, 52%, 36%, 0.45)`;

  const onSurface = isLight ? (isMy ? `hsl(${h}, 45%, 14%)` : '#0f0f0f') : isMy ? `hsl(${h}, 95%, 88%)` : '#f1f1f1';

  const onAccent = isLight ? '#ffffff' : `hsl(${h}, 50%, 10%)`;

  const { sat, bri } = getToneAdjustment(cfg);
  const tone = (c) => adjustTone(c, sat, bri);

  return {
    validHex: tone(validHex),
    h,
    sat,
    bri,
    isLight,
    isMy,
    isExpressive,
    bgTint: tone(bgTint),
    cardTint: tone(cardTint),
    cardHover: tone(cardHover),
    primaryContainer: tone(primaryContainer),
    secondaryContainer: tone(secondaryContainer),
    tertiaryContainer: tone(tertiaryContainer),
    onSurface: tone(onSurface),
    onAccent: tone(onAccent)
  };
}

module.exports = {
  AVATAR_SHAPES,
  PALETTES,
  fmtN,
  roundedPolyPath,
  regularPolyPoints,
  radialWavePath,
  rotatedSuperellipsePath,
  getCornerRadii,
  getValidAvatarShapeId,
  getToneAdjustment,
  adjustTone,
  hexToRgb,
  rgbToHsl,
  getPaletteTokens
};
