'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ALLOWED_GLOBALS,
  PLUGIN_TIMEOUT_MS,
  createPluginSandbox,
  loadPluginSource,
  resolvePluginHandler
} = require('../lib/plugin-sandbox.js');

function fakePluginApi() {
  const styles = [];
  return {
    styles,
    addStyle(cssText) {
      styles.push(String(cssText));
      return () => {};
    },
    getConfig() {
      return { accent: '#a8c7fa', theme: 'material-you' };
    }
  };
}

test('sandbox exposes only the documented globals', () => {
  const { sandbox } = createPluginSandbox({ api: fakePluginApi() });
  const keys = Object.keys(sandbox).sort();
  assert.deepEqual(keys, [...ALLOWED_GLOBALS].sort());
  assert.equal('require' in sandbox, false);
  assert.equal('process' in sandbox, false);
  assert.equal('global' in sandbox, false);
});

test('plugin can export a register function via module.exports', () => {
  const source = `
    module.exports = function register(api) {
      api.addStyle('.x{color:red}');
      return () => {};
    };
  `;
  const api = fakePluginApi();
  const exported = loadPluginSource(source, { filename: 'demo.js', api });
  const handler = resolvePluginHandler(exported);
  assert.equal(typeof handler, 'function');
  const cleanup = handler(api);
  assert.equal(typeof cleanup, 'function');
  assert.deepEqual(api.styles, ['.x{color:red}']);
  cleanup();
});

test('plugin can export an object with register()', () => {
  const exported = loadPluginSource("module.exports = { register(api) { return () => 'ok'; } };", {
    api: fakePluginApi()
  });
  const handler = resolvePluginHandler(exported);
  assert.equal(typeof handler, 'function');
  assert.equal(handler(fakePluginApi())(), 'ok');
});

test('plugin code cannot use require or process', () => {
  assert.throws(
    () => loadPluginSource("require('fs');", { api: fakePluginApi() }),
    /require is not defined/
  );
  assert.throws(
    () => loadPluginSource("module.exports = process.pid;", { api: fakePluginApi() }),
    /process is not defined/
  );
});

test('plugin code cannot use eval or Function constructor', () => {
  assert.throws(
    () => loadPluginSource("eval('1+1');", { api: fakePluginApi() }),
    /Code generation from strings disallowed/
  );
  assert.throws(
    () => loadPluginSource("new Function('return 1')();", { api: fakePluginApi() }),
    /Code generation from strings disallowed/
  );
});

test('plugin execution is bounded by timeout', () => {
  assert.equal(PLUGIN_TIMEOUT_MS, 2000);
  assert.throws(
    () => loadPluginSource('while (true) {}', { api: fakePluginApi() }),
    /timed out|infinite loop/i
  );
});

test('resolvePluginHandler returns null for invalid exports', () => {
  assert.equal(resolvePluginHandler(null), null);
  assert.equal(resolvePluginHandler({}), null);
  assert.equal(resolvePluginHandler('register'), null);
});
