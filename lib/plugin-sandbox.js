'use strict';

const vm = require('node:vm');

// Versioned plugin API. A declared `// @m3-api-version N` header lets the
// manager refuse incompatible plugins before executing a single line.
const PLUGIN_API_VERSION = 1;
const SUPPORTED_API_VERSIONS = Object.freeze([1]);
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

// Best-effort guardrails only — NOT a security boundary (see SECURITY.md).
// These block the most obvious accidental or trivial escapes from the vm
// context without breaking normal DOM plugin code.
const BLOCKED_WINDOW_PROPS = new Set([
  'eval', 'Function', 'constructor', '__proto__', 'prototype',
  'parent', 'top', 'opener', 'frames', 'process', 'require', 'chrome',
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'navigator',
  'location', 'localStorage', 'sessionStorage', 'indexedDB', 'Worker', 'postMessage'
]);
const BLOCKED_DOCUMENT_PROPS = new Set([
  'constructor', '__proto__', 'prototype', 'domain'
]);

function hardenHostFunction(fn) {
  try {
    Object.defineProperty(fn, 'constructor', { value: undefined, configurable: false });
  } catch {
    // Already non-configurable; the vm codeGeneration option still blocks eval.
  }
  return fn;
}

function createSafeConsole() {
  return Object.freeze({
    log: hardenHostFunction((...args) => console.log('[plugin]', ...args)),
    warn: hardenHostFunction((...args) => console.warn('[plugin]', ...args)),
    error: hardenHostFunction((...args) => console.error('[plugin]', ...args))
  });
}

function restrictDocument(doc, getWindow) {
  if (!doc || typeof doc !== 'object') return doc;
  return new Proxy(doc, {
    get(target, prop) {
      if (typeof prop === 'string' && BLOCKED_DOCUMENT_PROPS.has(prop)) return undefined;
      if (prop === 'defaultView') return getWindow ? getWindow() : undefined;
      const val = Reflect.get(target, prop, target);
      return typeof val === 'function' ? hardenHostFunction(val) : val;
    },
    set(target, prop, value) {
      if (typeof prop === 'string' && BLOCKED_DOCUMENT_PROPS.has(prop)) return false;
      return Reflect.set(target, prop, value, target);
    },
    has(target, prop) {
      return typeof prop === 'string' && BLOCKED_DOCUMENT_PROPS.has(prop)
        ? false
        : Reflect.has(target, prop);
    }
  });
}

function restrictWindow(win, getDocument) {
  if (!win || typeof win !== 'object') return win;
  return new Proxy(win, {
    get(target, prop) {
      if (typeof prop === 'string' && BLOCKED_WINDOW_PROPS.has(prop)) return undefined;
      if (prop === 'document' && getDocument) return getDocument();
      const val = Reflect.get(target, prop, target);
      return typeof val === 'function' ? hardenHostFunction(val) : val;
    },
    set(target, prop, value) {
      if (typeof prop === 'string' && BLOCKED_WINDOW_PROPS.has(prop)) return false;
      return Reflect.set(target, prop, value, target);
    },
    has(target, prop) {
      return typeof prop === 'string' && BLOCKED_WINDOW_PROPS.has(prop)
        ? false
        : Reflect.has(target, prop);
    }
  });
}

function createVersionedApi(api) {
  const base = api && typeof api === 'object' ? api : {};
  const frozen = Object.freeze({
    version: PLUGIN_API_VERSION,
    supportedVersions: SUPPORTED_API_VERSIONS,
    requireVersion(required) {
      if (!SUPPORTED_API_VERSIONS.includes(required)) {
        throw new Error(
          `Неподдерживаемая версия API плагина: ${required}. Мод поддерживает API v${PLUGIN_API_VERSION}.`
        );
      }
      return true;
    },
    addStyle: hardenHostFunction(
      typeof base.addStyle === 'function' ? base.addStyle : () => () => {}
    ),
    getConfig: hardenHostFunction(
      typeof base.getConfig === 'function' ? base.getConfig : () => ({})
    )
  });
  return frozen;
}

function parseDeclaredApiVersion(source) {
  const head = String(source || '').slice(0, 4096);
  const match = head.match(/@m3-api-version\s+(\d+)/i);
  return match ? Number(match[1]) : null;
}

function checkPluginApiVersion(source) {
  const declared = parseDeclaredApiVersion(source);
  const current = PLUGIN_API_VERSION;
  if (declared === null) {
    return { declared: null, current, supported: true, reason: null };
  }
  if (SUPPORTED_API_VERSIONS.includes(declared)) {
    return { declared, current, supported: true, reason: null };
  }
  return {
    declared,
    current,
    supported: false,
    reason: `Плагин требует API v${declared}, а мод поддерживает API v${current}.`
  };
}

// Static policy guardrail (NOT a security boundary): rejects plugins that
// obviously reach for Node/IPC, network exfiltration or browser navigation.
// Keeps v1 DOM plugins working while raising the bar for published plugins.
const BLOCKED_JS_PATTERNS = Object.freeze([
  [/\brequire\s*\(/, 'require()'],
  [/\bnode:/, 'node: modules'],
  [/\bprocess\b/, 'process'],
  [/\bipcRenderer\b/, 'ipcRenderer'],
  [/\bchild_process\b/, 'child_process'],
  [/\beval\s*\(/, 'eval()'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bimport\s*\(/, 'dynamic import()'],
  [/\bfetch\s*\(/, 'fetch()'],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'],
  [/\bsendBeacon\b/, 'sendBeacon'],
  [/\bnavigator\b/, 'navigator'],
  [/\blocation\b/, 'location'],
  [/\bdocument\.cookie\b/, 'document.cookie'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bsessionStorage\b/, 'sessionStorage'],
  [/\bindexedDB\b/, 'indexedDB'],
  [/\bnew\s+Image\b/, 'new Image()'],
  [/\bWorker\b/, 'Worker']
]);

function stripJsComments(source) {
  return String(source || '')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\r\n]*/g, '$1 ');
}

function inspectPluginPolicy(source, type = 'js') {
  const violations = [];
  const text = String(source || '');
  if (type === 'js') {
    const code = stripJsComments(text);
    for (const [re, label] of BLOCKED_JS_PATTERNS) {
      if (re.test(code)) violations.push(label);
    }
  } else if (type === 'css') {
    if (/@import\b/i.test(text)) violations.push('@import');
    if (/url\(\s*['"]?\s*(?:https?:|\/\/)/i.test(text)) violations.push('внешний url()');
  }
  return { allowed: violations.length === 0, violations };
}

function createPluginSandbox({ api, document, window, timers = {} } = {}) {
  const mod = { exports: {} };
  const safeApi = createVersionedApi(api);
  const safeConsole = createSafeConsole();
  const safeTimers = {
    setTimeout: hardenHostFunction(timers.setTimeout || setTimeout),
    clearTimeout: hardenHostFunction(timers.clearTimeout || clearTimeout),
    setInterval: hardenHostFunction(timers.setInterval || setInterval),
    clearInterval: hardenHostFunction(timers.clearInterval || clearInterval),
    requestAnimationFrame: hardenHostFunction(timers.requestAnimationFrame || globalThis.requestAnimationFrame),
    cancelAnimationFrame: hardenHostFunction(timers.cancelAnimationFrame || globalThis.cancelAnimationFrame)
  };
  // Create mutually referencing proxies for window/document so neither returns
  // the raw host global through `defaultView` or `window.document`.
  const link = { window: null, document: null };
  const safeWindow = restrictWindow(window, () => link.document);
  const docProxy = restrictDocument(document, () => link.window);
  link.window = safeWindow;
  link.document = docProxy;

  const sandbox = {
    module: mod,
    exports: mod.exports,
    api: safeApi,
    console: safeConsole,
    document: docProxy,
    window: safeWindow,
    ...safeTimers
  };
  return {
    sandbox,
    context: vm.createContext(sandbox, {
      name: 'yt-mod-m3-plugin',
      codeGeneration: { strings: false, wasm: false }
    }),
    mod,
    apiVersion: PLUGIN_API_VERSION
  };
}

function loadPluginSource(source, { filename = 'plugin.js', api, document, window, timers, enforceApiVersion = true, enforcePolicy = true } = {}) {
  if (enforcePolicy) {
    const policy = inspectPluginPolicy(source, 'js');
    if (!policy.allowed) {
      const err = new Error(`Плагин использует запрещённые API: ${policy.violations.join(', ')}.`);
      err.code = 'PLUGIN_POLICY_VIOLATION';
      throw err;
    }
  }
  const versionCheck = checkPluginApiVersion(source);
  if (enforceApiVersion && !versionCheck.supported) {
    const err = new Error(versionCheck.reason);
    err.code = 'PLUGIN_API_VERSION_MISMATCH';
    throw err;
  }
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
  PLUGIN_API_VERSION,
  SUPPORTED_API_VERSIONS,
  PLUGIN_TIMEOUT_MS,
  ALLOWED_GLOBALS,
  BLOCKED_WINDOW_PROPS,
  parseDeclaredApiVersion,
  checkPluginApiVersion,
  createVersionedApi,
  inspectPluginPolicy,
  createPluginSandbox,
  loadPluginSource,
  resolvePluginHandler
};
