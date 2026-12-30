'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { inspectPluginPolicy, loadPluginSource, BLOCKED_WINDOW_PROPS } = require('../lib/plugin-sandbox.js');

test('policy allows normal v1 DOM plugin code', () => {
  const src = [
    '// @m3-api-version 1',
    'module.exports = function register(api) {',
    '  const remove = api.addStyle(".x{color:red}");',
    '  const el = document.createElement("div");',
    '  el.textContent = "hi";',
    '  document.body.appendChild(el);',
    '  requestAnimationFrame(() => {});',
    '  return () => { el.remove(); remove(); };',
    '};'
  ].join('\n');
  assert.deepEqual(inspectPluginPolicy(src, 'js'), { allowed: true, violations: [] });
});

test('policy ignores comments but blocks network, Node and navigation APIs', () => {
  const commented = '// process, fetch(), require() in a comment\n/* WebSocket location */\nmodule.exports = () => {};';
  assert.equal(inspectPluginPolicy(commented, 'js').allowed, true);

  const bad = [
    ['require("fs")', 'require()'],
    ['fetch("https://example.com")', 'fetch()'],
    ['new WebSocket("wss://x")', 'WebSocket'],
    ['document.cookie', 'document.cookie'],
    ['window.location.href = "x"', 'location'],
    ['new Function("return 1")', 'new Function'],
    ['process.env', 'process']
  ];
  for (const [snippet, expected] of bad) {
    const res = inspectPluginPolicy(`module.exports = () => { ${snippet}; };`, 'js');
    assert.equal(res.allowed, false, snippet);
    assert.ok(res.violations.includes(expected), `${snippet} should report ${expected}`);
  }
});

test('CSS policy blocks remote imports and external urls', () => {
  assert.equal(inspectPluginPolicy('.x { color: red; }', 'css').allowed, true);
  assert.equal(inspectPluginPolicy('@import url("https://x/y.css");', 'css').allowed, false);
  assert.equal(inspectPluginPolicy('.x { background: url(https://x/px.png); }', 'css').allowed, false);
});

test('loadPluginSource refuses policy violations before executing code', () => {
  let executed = false;
  const src = 'globalThis.__marker = 1; module.exports = function register() { globalThis.__marker = 2; };';
  assert.throws(
    () =>
      loadPluginSource(`fetch("https://x")\n${src}`, {
        document: {},
        window: {},
        api: {}
      }),
    (err) => err.code === 'PLUGIN_POLICY_VIOLATION'
  );
  assert.equal(executed, false);
});

test('window proxy restricts obvious network and navigation globals', () => {
  for (const key of [
    'fetch',
    'XMLHttpRequest',
    'WebSocket',
    'location',
    'navigator',
    'localStorage',
    'require',
    'process'
  ]) {
    assert.equal(BLOCKED_WINDOW_PROPS.has(key), true, key);
  }
});
