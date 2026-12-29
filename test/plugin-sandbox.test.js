'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  ALLOWED_GLOBALS,
  PLUGIN_API_VERSION,
  SUPPORTED_API_VERSIONS,
  PLUGIN_TIMEOUT_MS,
  parseDeclaredApiVersion,
  checkPluginApiVersion,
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

test('plugin code cannot use require or process (vm-level guard)', () => {
  assert.throws(
    () => loadPluginSource("require('fs');", { api: fakePluginApi(), enforcePolicy: false }),
    /require is not defined/
  );
  assert.throws(
    () => loadPluginSource("module.exports = process.pid;", { api: fakePluginApi(), enforcePolicy: false }),
    /process is not defined/
  );
});

test('plugin code cannot use eval or Function constructor (vm-level guard)', () => {
  assert.throws(
    () => loadPluginSource("eval('1+1');", { api: fakePluginApi(), enforcePolicy: false }),
    /Code generation from strings disallowed/
  );
  assert.throws(
    () => loadPluginSource("new Function('return 1')();", { api: fakePluginApi(), enforcePolicy: false }),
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

test('versioned plugin API is exposed, frozen and enforceable', () => {
  assert.equal(PLUGIN_API_VERSION, 1);
  assert.deepEqual([...SUPPORTED_API_VERSIONS], [1]);
  const { sandbox } = createPluginSandbox({ api: fakePluginApi() });
  assert.equal(sandbox.api.version, 1);
  assert.equal(Object.isFrozen(sandbox.api), true);
  assert.equal(sandbox.api.requireVersion(1), true);
  assert.equal(sandbox.api.addStyle.constructor, undefined);
  assert.throws(
    () => sandbox.api.requireVersion(99),
    /Неподдерживаемая версия API/
  );
  const exported = loadPluginSource(
    '// @m3-api-version 1\nmodule.exports = (api) => { api.requireVersion(1); return () => {}; };',
    { api: fakePluginApi() }
  );
  assert.equal(resolvePluginHandler(exported)(sandbox.api)(), undefined);
});

test('declared API version mismatch is rejected before execution', () => {
  assert.equal(parseDeclaredApiVersion('// @m3-api-version 2\nlet x = 1;'), 2);
  assert.equal(parseDeclaredApiVersion('module.exports = () => {};'), null);
  const unsupported = checkPluginApiVersion('// @m3-api-version 2\nmodule.exports = () => {};');
  assert.equal(unsupported.supported, false);
  assert.equal(unsupported.declared, 2);
  assert.match(unsupported.reason, /поддерживает API v1/);
  assert.equal(checkPluginApiVersion('module.exports = () => {};').supported, true);
  assert.throws(
    () => loadPluginSource('// @m3-api-version 2\nthrow new Error("must not run");', { api: fakePluginApi() }),
    (err) => err.code === 'PLUGIN_API_VERSION_MISMATCH'
  );
});

test('restricted window/document proxies block obvious vm escapes', () => {
  const fakeDocument = {
    defaultView: { constructor: function HostFunction() {} },
    domain: 'example.com',
    createElement: () => ({ tag: 'div' })
  };
  const fakeWindow = {
    document: fakeDocument,
    parent: {},
    constructor: function HostFunction() {},
    eval: () => 'bad'
  };
  const { sandbox } = createPluginSandbox({
    api: fakePluginApi(),
    document: fakeDocument,
    window: fakeWindow
  });
  assert.equal(sandbox.window.constructor, undefined);
  assert.equal(sandbox.window.eval, undefined);
  assert.equal(sandbox.window.parent, undefined);
  assert.equal(sandbox.document.domain, undefined);
  assert.equal(sandbox.document.defaultView, sandbox.window);
  assert.equal(sandbox.document.defaultView.constructor, undefined);
  assert.equal(sandbox.window.document.defaultView, sandbox.window);
  assert.equal(sandbox.document.createElement('div').tag, 'div');
  assert.equal('constructor' in sandbox.window, false);
});
