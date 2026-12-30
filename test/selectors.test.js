'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  SELECTORS,
  SELECTOR_FALLBACKS,
  SELECTOR_DEGRADATION,
  REQUIRED_SELECTOR_GROUPS,
  REQUIRED_WATCH_SELECTORS,
  REQUIRED_HOME_SELECTORS,
  listSelectorValues,
  selectorFor,
  degradationFor,
  queryAll,
  queryOne,
  selectorHealth
} = require('../lib/selectors.js');

test('selector registry has unique non-empty values', () => {
  const values = listSelectorValues();
  assert.ok(values.length > 20);
  assert.equal(new Set(values).size, values.length);
  for (const value of values) {
    assert.equal(typeof value, 'string');
    assert.ok(value.trim().length > 0);
  }
});

test('required selector lists reference the registry', () => {
  for (const required of [...REQUIRED_WATCH_SELECTORS, ...REQUIRED_HOME_SELECTORS]) {
    assert.ok(listSelectorValues().includes(required), `missing registry entry: ${required}`);
  }
  assert.ok(REQUIRED_WATCH_SELECTORS.includes(SELECTORS.player));
  assert.ok(REQUIRED_HOME_SELECTORS.includes(SELECTORS.masthead));
});

test('registry keys cover the main surfaces', () => {
  for (const key of ['player', 'searchInput', 'guideEntries', 'quickActions', 'chips', 'ironDropdown']) {
    assert.ok(SELECTORS[key], `missing selector key: ${key}`);
  }
});

test('required selectors have fallback alternatives', () => {
  const required = new Set([...REQUIRED_SELECTOR_GROUPS.home, ...REQUIRED_SELECTOR_GROUPS.watch]);
  for (const key of required) {
    assert.ok(SELECTORS[key], `missing primary: ${key}`);
    assert.ok((SELECTOR_FALLBACKS[key] || []).length > 0, `missing fallback: ${key}`);
    assert.ok(selectorFor(key).includes(SELECTORS[key]));
  }
  for (const key of Object.keys(SELECTOR_FALLBACKS)) {
    assert.ok(SELECTORS[key], `orphan fallback: ${key}`);
  }
});

test('queryAll/queryOne use primary and fallback selectors', () => {
  let lastSelector = '';
  const root = {
    querySelectorAll(sel) {
      lastSelector = sel;
      return sel.includes(SELECTORS.chips) ? [{ tag: 'primary-chip' }] : [{ tag: 'fallback-chip' }];
    }
  };
  assert.equal(queryOne(root, 'chips').tag, 'primary-chip');
  assert.ok(lastSelector.includes(SELECTORS.chips));
  assert.ok(lastSelector.includes('yt-chip-cloud-chip-view-model'));
  assert.deepEqual(queryAll(root, 'unknownKey'), []);
  assert.equal(queryOne(null, 'chips'), null);
});

test('selectorHealth reports drift and page type', () => {
  const makeRoot = (present) => ({
    querySelector(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      const tag = present.find((t) => parts.includes(t));
      return tag ? { tag, getClientRects: () => [1] } : null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(',').map((s) => s.trim());
      return present.filter((tag) => parts.includes(tag)).map((tag) => ({ tag, getClientRects: () => [1] }));
    }
  });
  const homeOk = makeRoot([SELECTORS.masthead, SELECTORS.searchInput, SELECTORS.chips]);
  assert.deepEqual(selectorHealth(homeOk), {
    ok: true,
    page: 'home',
    checked: 3,
    missing: []
  });
  const watchPartial = makeRoot(['ytd-watch-flexy', SELECTORS.player, SELECTORS.playProgress]);
  const health = selectorHealth(watchPartial);
  assert.equal(health.ok, false);
  assert.equal(health.page, 'watch');
  assert.equal(health.checked, 8);
  assert.ok(health.missing.some((m) => m.key === 'scrubber'));
  assert.equal(selectorHealth(null).ok, false);
});

test('exhausted fallbacks degrade gracefully with named loss', () => {
  const emptyRoot = {
    querySelector: () => null,
    querySelectorAll: () => []
  };
  const health = selectorHealth(emptyRoot);
  assert.equal(health.ok, false);
  assert.equal(health.page, 'unknown');
  for (const entry of health.missing) {
    assert.equal(typeof entry.key, 'string');
    assert.ok(entry.selectors.length > 0, `${entry.key} should list attempted selectors`);
    assert.ok(
      typeof entry.degrades === 'string' && entry.degrades.length > 0,
      `${entry.key} should name its degraded surface`
    );
  }
  assert.equal(degradationFor('player'), SELECTOR_DEGRADATION.player);
  assert.equal(degradationFor('unknownKey'), 'surface tinting only');
});

test('selectorFor caches by locale/version with bounded size', () => {
  const { selectorCacheStats, clearSelectorCache } = require('../lib/selectors.js');
  clearSelectorCache();
  assert.equal(selectorCacheStats().size, 0);
  const a = selectorFor('player', 'ru', '1');
  const b = selectorFor('player', 'ru', '1');
  assert.equal(a, b);
  assert.ok(selectorCacheStats().size >= 1);
  for (let i = 0; i < 200; i++) selectorFor('player', 'loc' + i, 'v' + i);
  assert.ok(selectorCacheStats().size <= selectorCacheStats().max);
  clearSelectorCache();
  assert.equal(selectorCacheStats().size, 0);
});
