'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isNewYearDate, createSnowField, stepSnow, garlandBulbs } = require('../lib/newyear.js');

test('isNewYearDate is true in late December only', () => {
  assert.equal(isNewYearDate(new Date(2026, 11, 25)), true);
  assert.equal(isNewYearDate(new Date(2026, 11, 20)), true);
  assert.equal(isNewYearDate(new Date(2026, 11, 19)), false);
  assert.equal(isNewYearDate(new Date(2026, 0, 5)), false);
});

test('snow field creates flakes within bounds with depth variance', () => {
  const flakes = createSnowField({ width: 800, height: 600, count: 20, random: () => 0.5 });
  assert.equal(flakes.length, 20);
  for (const f of flakes) {
    assert.ok(f.x >= 0 && f.x <= 800);
    assert.ok(f.y >= 0 && f.y <= 600);
    assert.ok(f.radius > 0);
    assert.ok(f.opacity > 0 && f.opacity <= 1);
  }
});

test('stepSnow moves flakes down and wraps at the bottom', () => {
  const flakes = [{ x: 10, y: 600, depth: 0.5, radius: 1, speed: 2, swayPhase: 0, swayAmp: 0, opacity: 1 }];
  stepSnow(flakes, { width: 800, height: 600, time: 0 });
  assert.equal(flakes[0].y, -1);
});

test('garlandBulbs form a sagging arc across the width', () => {
  const bulbs = garlandBulbs({ width: 1000, count: 11 });
  assert.equal(bulbs.length, 11);
  assert.ok(bulbs[0].y < bulbs[5].y);
  assert.ok(bulbs[10].y < bulbs[5].y);
  assert.equal(bulbs[0].x, 0);
  assert.equal(bulbs[10].x, 1000);
  // Midpoint must sit on the wire drawn with control (w/2, 12+2*sag).
  assert.ok(Math.abs(bulbs[5].y - 46) < 0.001);
});

test('snow drifts accumulate up to a soft cap and melt back toward their target', () => {
  const { createSnowDrifts, stepSnowDrifts, depositSnow } = require('../lib/newyear.js');
  const drifts = createSnowDrifts({ width: 240, segments: 4 });
  assert.equal(drifts.length, 4);
  for (let i = 0; i < 100; i++) depositSnow(drifts, 130, 1);
  assert.equal(drifts[2].target, 16);
  const before = drifts[2].height;
  stepSnowDrifts(drifts, { melt: 0 });
  assert.ok(drifts[2].height >= before);
});

test('clearSnowDrifts resets accumulated banks to their base level', () => {
  const { createSnowDrifts, stepSnowDrifts, depositSnow, clearSnowDrifts } = require('../lib/newyear.js');
  const drifts = createSnowDrifts({ width: 240, segments: 4 });
  depositSnow(drifts, 130, 10);
  stepSnowDrifts(drifts, { melt: 0 });
  assert.ok(drifts[2].height > 2);
  clearSnowDrifts(drifts);
  assert.equal(drifts[2].height, 2);
  assert.equal(drifts[2].target, 4);
});
