'use strict';

const vm = require('node:vm');

const PLUGIN_TIMEOUT_MS = 2000;
const ALLOWED_GLOBALS = [
  'module',
  'exports',
  'api',
  'console',
  'document',
  'window',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'requestAnimationFrame',
  'cancelAnimationFrame'
];

function createPluginSandbox({ api, document, window, timers = {} } = {}) {
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    api,
    console,
    document,
    window,
    setTimeout: timers.setTimeout || setTimeout,
    clearTimeout: timers.clearTimeout || clearTimeout,
    setInterval: timers.setInterval || setInterval,
    clearInterval: timers.clearInterval || clearInterval,
    requestAnimationFrame: timers.requestAnimationFrame || globalThis.requestAnimationFrame,
    cancelAnimationFrame: timers.cancelAnimationFrame || globalThis.cancelAnimationFrame
  };
  return {
    sandbox,
    context: vm.createContext(sandbox, {
      codeGeneration: { strings: false, wasm: false }
    }),
    mod
  };
}

function loadPluginSource(source, { filename = 'plugin.js', api, document, window, timers } = {}) {
  const { context, mod } = createPluginSandbox({ api, document, window, timers });
  const script = new vm.Script(String(source || ''), { filename });
  script.runInContext(context, { timeout: PLUGIN_TIMEOUT_MS });
  return mod.exports;
}

function resolvePluginHandler(exportsValue) {
  if (typeof exportsValue === 'function') return exportsValue;
  if (exportsValue && typeof exportsValue.register === 'function') return exportsValue.register;
  return null;
}

module.exports = {
  PLUGIN_TIMEOUT_MS,
  ALLOWED_GLOBALS,
  createPluginSandbox,
  loadPluginSource,
  resolvePluginHandler
};
