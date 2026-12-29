'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const pure = require('../lib/pure.js');

test('getCornerRadii clamps percentage', () => {
  assert.equal(pure.getCornerRadii({ cornerRadiusPct: -5 }).pct, 0);
  assert.equal(pure.getCornerRadii({ cornerRadiusPct: 500 }).pct, 100);
  assert.equal(pure.getCornerRadii({ cornerRadiusPct: 'x' }).pct, 70);
  assert.equal(pure.getCornerRadii({ cornerRadiusPct: 80 }).rThumb, 19);
});

test('getValidAvatarShapeId falls back to circle', () => {
  assert.equal(pure.getValidAvatarShapeId('cookie-9'), 'cookie-9');
  assert.equal(pure.getValidAvatarShapeId('nope'), 'circle');
  assert.equal(pure.getValidAvatarShapeId(undefined), 'circle');
});

test('avatar shapes are unique and closed paths', () => {
  const ids = pure.AVATAR_SHAPES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const shape of pure.AVATAR_SHAPES) {
    assert.match(shape.path, /^M/, `${shape.id} must start with M`);
    assert.match(shape.path, /Z\s*$/, `${shape.id} must be closed`);
  }
});

test('hexToRgb and rgbToHsl handle fallbacks', () => {
  assert.deepEqual(pure.hexToRgb('#a8c7fa'), { r: 168, g: 199, b: 250 });
  assert.deepEqual(pure.hexToRgb('bad'), { r: 168, g: 199, b: 250 });
  const hsl = pure.rgbToHsl(168, 199, 250);
  assert.equal(hsl.h, 217);
});

test('getPaletteTokens validates accent against known palettes', () => {
  const sky = pure.getPaletteTokens({ theme: 'material-you', appearance: 'dark', amoled: true, accent: '#A8C7FA' });
  assert.equal(sky.validHex, '#A8C7FA');
  assert.equal(sky.isLight, false);
  const bad = pure.getPaletteTokens({ theme: 'material-you', appearance: 'dark', amoled: true, accent: '#123456' });
  assert.equal(bad.validHex, '#a8c7fa');
  const lightDefault = pure.getPaletteTokens({ theme: 'default', appearance: 'light', amoled: false, accent: '#a8c7fa' });
  assert.equal(lightDefault.bgTint, '#f9f9f9');
  assert.equal(lightDefault.onSurface, '#0f0f0f');
});

test('SVG path builders produce closed paths', () => {
  assert.match(pure.roundedPolyPath([[0, 0], [1, 0], [0.5, 1]]), /^M/);
  assert.match(pure.radialWavePath(4, 0.4, 0.05), /Z$/);
  assert.match(pure.rotatedSuperellipsePath(0.4, 0.3, -30, 2), /Z$/);
  assert.equal(pure.regularPolyPoints(5, 0.47, -90).length, 5);
});
