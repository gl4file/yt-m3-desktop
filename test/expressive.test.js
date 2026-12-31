'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  EXPRESSIVE_THEME_ID,
  isExpressiveTheme,
  isMaterialTheme,
  validThemeId,
  getExpressiveTokens,
  buildExpressiveCss
} = require('../lib/expressive.js');
const { normalizeConfig } = require('../lib/config.js');
const { getPaletteTokens } = require('../lib/pure.js');

test('theme helpers classify Material You and Expressive as material themes', () => {
  assert.equal(EXPRESSIVE_THEME_ID, 'm3-expressive');
  assert.equal(isExpressiveTheme('m3-expressive'), true);
  assert.equal(isExpressiveTheme('material-you'), false);
  assert.equal(isMaterialTheme('material-you'), true);
  assert.equal(isMaterialTheme({ theme: 'm3-expressive' }), true);
  assert.equal(isMaterialTheme('default'), false);
  assert.equal(validThemeId('m3-expressive'), 'm3-expressive');
  assert.equal(validThemeId('bogus'), 'material-you');
  assert.equal(validThemeId(undefined), 'material-you');
});

test('core palette keeps material tints for Expressive and exposes the flag', () => {
  const expressive = getPaletteTokens({ theme: 'm3-expressive', appearance: 'dark', amoled: true, accent: '#a8c7fa' });
  const classic = getPaletteTokens({ theme: 'material-you', appearance: 'dark', amoled: true, accent: '#a8c7fa' });
  assert.equal(expressive.isMy, true);
  assert.equal(expressive.isExpressive, true);
  assert.equal(classic.isExpressive, false);
  assert.equal(expressive.bgTint, classic.bgTint);
});

test('expressive tokens derive surfaces from the accent hue', () => {
  const dark = getExpressiveTokens({ theme: 'm3-expressive', appearance: 'dark', amoled: false, accent: '#a8c7fa' });
  const light = getExpressiveTokens({ theme: 'm3-expressive', appearance: 'light', amoled: false, accent: '#a8c7fa' });
  assert.match(dark.surface, /^hsl\(/);
  assert.match(light.surface, /^hsl\(/);
  assert.notEqual(dark.surface, light.surface);
  assert.match(dark.radii.card, /26px 10px/);
  assert.match(dark.motion.spring, /cubic-bezier\(0\.34, 1\.56/);
});

test('expressive icon set covers the main controls with filled selected states', () => {
  const { EXP_ICONS } = require('../lib/expressive-icons.js');
  for (const key of [
    'menu',
    'search',
    'mic',
    'bell',
    'thumbUp',
    'thumbUpFilled',
    'thumbDown',
    'thumbDownFilled',
    'share',
    'moreVert',
    'play',
    'pause',
    'volumeUp',
    'volumeOff',
    'fullscreen',
    'home',
    'shorts',
    'account'
  ]) {
    assert.ok(EXP_ICONS[key], 'missing icon ' + key);
  }
  assert.notEqual(EXP_ICONS.thumbUp, EXP_ICONS.thumbUpFilled);
});

test('expressive shape library has 35 shapes and a loader sequence', () => {
  const { EXP_SHAPES, EXP_LOADER_SEQUENCE } = require('../lib/expressive-shapes.js');
  assert.equal(Object.keys(EXP_SHAPES).length, 35);
  assert.equal(EXP_LOADER_SEQUENCE.length, 7);
  for (const name of EXP_LOADER_SEQUENCE) assert.ok(EXP_SHAPES[name], 'missing shape ' + name);
});

test('expressive CSS is scoped to the style profile and respects reduced motion', () => {
  const tokens = getExpressiveTokens({ theme: 'm3-expressive', appearance: 'dark', accent: '#a8c7fa' });
  const css = buildExpressiveCss({
    tokens,
    accentSolid: '#a8c7fa',
    ids: {
      drawerMod: 'yt-mod-m3-drawer',
      drawerPlug: 'yt-mod-m3-plugins-drawer',
      backdrop: 'yt-mod-m3-backdrop',
      expLoader: 'yt-mod-m3-exp-loader',
      expToolbar: 'yt-mod-m3-exp-toolbar',
      expFab: 'yt-mod-m3-exp-fab'
    }
  });
  assert.match(css, /data-m3-style="expressive"/);
  assert.match(css, /#yt-mod-m3-drawer/);
  assert.match(css, /--m3-spring:/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /ytd-guide-entry-renderer/);
  assert.match(css, /ytd-masthead \.ytSpecButtonShapeNextHost/);
  assert.match(css, /ytd-watch-metadata #description/);
  assert.match(css, /ytd-menu-popup-renderer/);
  assert.match(css, /::-webkit-slider-thumb/);
  assert.match(css, /--m3-fill/);
  assert.match(css, /@keyframes m3ExpPop/);
  assert.match(css, /stroke-width: 2\.2/);
  assert.match(css, /data-m3-icon-set="expressive"/);
  assert.doesNotMatch(css, /m3ExpCardIn/);
  assert.doesNotMatch(css, /m3ExpMenuIn|m3ExpDialogIn|m3ExpPageIn/);
  // Mod dropdown animation is allowed only on our own body-level list.
  assert.match(css, /@keyframes m3ExpDropIn/);
  assert.match(css, /body > \.m3-menu-list/);
  assert.match(css, /@keyframes m3ExpMorph/);
  assert.match(css, /#yt-mod-m3-exp-loader/);
  assert.match(css, /segmented-like-dislike-button-view-model/);
  assert.match(css, /scrollbar-width: none/);
  assert.match(css, /#yt-mod-m3-exp-toolbar/);
  assert.doesNotMatch(css, /m3ExpCardIn/);
  assert.doesNotMatch(css, /html\[data-m3-theme="m3-expressive"\]/);
});

test('config normalization accepts expressive and falls back on unknown themes', () => {
  assert.equal(normalizeConfig({ theme: 'm3-expressive' }).theme, 'm3-expressive');
  assert.equal(normalizeConfig({ theme: 'nope' }).theme, 'material-you');
  assert.equal(normalizeConfig({}).theme, 'material-you');
});
