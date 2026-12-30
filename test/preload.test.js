'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const EXPECTED_API_KEYS = [
  'getCfg',
  'setCfg',
  'getAvatarShapes',
  'getPluginApiVersion',
  'getSelectorHealth',
  'getI18n',
  'getRegions',
  'getPlugins',
  'setPluginEnabled',
  'grantPluginConsent',
  'openPluginsDir',
  'checkUpdate',
  'installUpdate',
  'onUpdateStatus',
  'onCfg',
  'onPlugins'
];

function extractExposedKeys(src) {
  const match = src.match(/exposeInMainWorld\('ytModApi',\s*\{([\s\S]*?)\n\}\);/);
  assert.ok(match, 'could not find ytModApi exposure block');
  const body = match[1];
  const keys = [];
  for (const line of body.split(/\r?\n/)) {
    const m = line.trim().match(/^([A-Za-z_$][\w$]*)\s*:/);
    if (m) keys.push(m[1]);
  }
  return keys;
}

test('preload exposes exactly the expected ytModApi surface', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  assert.deepEqual(extractExposedKeys(src).sort(), [...EXPECTED_API_KEYS].sort());
});

test('preload delegates drawer and settings UI to lib/renderer modules', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  assert.match(src, /lib\/renderer\/ui\/drawer\.js/);
  assert.match(src, /lib\/renderer\/ui\/settings-panel\.js/);
  assert.match(src, /lib\/renderer\/ui\/i18n-bindings\.js/);
  assert.match(src, /role.*dialog|createDrawerController/);
});

test('drawer controller marks dialogs and traps focus (source contract)', () => {
  const drawer = fs.readFileSync(path.join(__dirname, '..', 'lib', 'renderer', 'ui', 'drawer.js'), 'utf8');
  assert.match(drawer, /role', 'dialog'/);
  assert.match(drawer, /aria-modal', 'true'/);
  assert.match(drawer, /aria-label/);
  assert.match(drawer, /Tab/);
  assert.match(drawer, /restoreFocus/);
});

test('settings panel exposes radio/switch semantics', () => {
  const panel = fs.readFileSync(path.join(__dirname, '..', 'lib', 'renderer', 'ui', 'settings-panel.js'), 'utf8');
  assert.match(panel, /role', 'radio'/);
  assert.match(panel, /role', 'switch'/);
  assert.match(panel, /aria-checked/);
  assert.match(panel, /aria-label/);
});
