'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const jsFiles = [
  'main.js',
  'preload.js',
  'lib/pure.js',
  'lib/adblock.js',
  'lib/plugin-sandbox.js',
  'lib/selectors.js',
  'lib/i18n.js',
  'lib/discord-rpc.js',
  'lib/region.js',
  'installer/main.js',
  'installer/preload.js',
  'installer/renderer.js',
  'scripts/build-installer.js',
  'scripts/check.js',
  'scripts/e2e-live.js',
  'scripts/verify-signature.js',
  'plugins/hello-m3.example.js',
  'plugins/no-scrollbar.example.js',
  'plugins/accent-badge.example.js'
];

// Repository-wide static threat scan (scripts/check.js runs it in CI). The
// allowlisted sites are the project's own privileged code; everything else
// must stay free of the dangerous sinks listed in SECURITY.md.
const SCAN_SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);
const SCAN_AUTHENTICATED_FILES = new Set([
  'preload.js',
  'preload.bundle.js',
  'preload-entry.js',
  'main.js',
  'lib/plugin-sandbox.js',
  'lib/plugin-manager.js',
  'installer/main.js',
  'installer/preload.js',
  'scripts/check.js'
]);
// Test fixtures intentionally exercise dangerous sinks to prove guards work.
const SCAN_AUTHENTICATED_PATH_PREFIXES = ['test/'];
const SCAN_BANNED_PATTERNS = [
  [/\.innerHTML\b/, 'innerHTML'],
  [/\.outerHTML\b/, 'outerHTML'],
  [/document\.write\b/, 'document.write'],
  [/insertAdjacentHTML\b/, 'insertAdjacentHTML'],
  [/\beval\s*\(/, 'eval('],
  [/new\s+Function\b/, 'new Function']
];

function listRepoJsFiles() {
  const out = [];
  const walk = (dir, rel) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SCAN_SKIP_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name), rel ? `${rel}/${entry.name}` : entry.name);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        out.push(rel ? `${rel}/${entry.name}` : entry.name);
      }
    }
  };
  walk(root, '');
  return out.sort();
}

function scanForBannedSinks() {
  const findings = [];
  for (const rel of listRepoJsFiles()) {
    if (SCAN_AUTHENTICATED_FILES.has(rel)) continue;
    if (SCAN_AUTHENTICATED_PATH_PREFIXES.some((prefix) => rel.startsWith(prefix))) continue;
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const [re, label] of SCAN_BANNED_PATTERNS) {
      if (re.test(src)) findings.push(`${rel}: ${label}`);
    }
  }
  return findings;
}

let failed = false;

for (const rel of jsFiles) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    console.error(`MISSING ${rel}`);
    failed = true;
    continue;
  }
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`SYNTAX FAIL ${rel}`);
    console.error(r.stderr || r.stdout || '');
    failed = true;
  }
}

const preload = fs.readFileSync(path.join(root, 'preload.js'), 'utf8');
const banned = ['innerHTML', 'outerHTML', 'document.write', 'eval('];
for (const needle of banned) {
  if (preload.includes(needle)) {
    console.error(`BANNED in preload.js: ${needle}`);
    failed = true;
  }
}
// Sandboxed preload must stay VM-free: it bundles preload-entry.js WITHOUT
// lib/plugin-sandbox.js (node:vm is unavailable under sandbox:true). The
// sandbox module itself remains the only dynamic-code site and is covered
// by its own unit tests; the renderer refuses JS plugins honestly instead
// of executing them unsandboxed.
const pluginSandboxSrc = fs.readFileSync(path.join(root, 'lib', 'plugin-sandbox.js'), 'utf8');
const entrySrc = fs.readFileSync(path.join(root, 'preload-entry.js'), 'utf8');
const pluginLoaderOk =
  !entrySrc.includes("require('./lib/plugin-sandbox.js')") &&
  pluginSandboxSrc.includes("require('node:vm')") &&
  pluginSandboxSrc.includes('new vm.Script') &&
  pluginSandboxSrc.includes('strings: false') &&
  pluginSandboxSrc.includes('PLUGIN_TIMEOUT_MS = 2000');
if (!pluginLoaderOk) {
  console.error(
    'PLUGIN LOADER must stay out of the sandboxed bundle; lib/plugin-sandbox.js must keep node:vm guardrails'
  );
  failed = true;
}
if (preload.includes('new Function')) {
  console.error('BANNED in preload.js: new Function');
  failed = true;
}

const installerPreload = fs.readFileSync(path.join(root, 'installer', 'preload.js'), 'utf8');
for (const needle of banned) {
  if (installerPreload.includes(needle)) {
    console.error(`BANNED in installer/preload.js: ${needle}`);
    failed = true;
  }
}

// Whole-repo scan: dynamic-code sinks are forbidden outside the authenticated
// privileged files above (preload/main/installer/sandbox/check itself).
const repoFindings = scanForBannedSinks();
for (const finding of repoFindings) {
  console.error(`BANNED SINK: ${finding}`);
  failed = true;
}

for (const rel of [
  'lib/pure.js',
  'lib/adblock.js',
  'lib/plugin-sandbox.js',
  'lib/selectors.js',
  'lib/i18n.js',
  'lib/discord-rpc.js',
  'lib/region.js'
]) {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  if (!src.includes('module.exports')) {
    console.error(`NO EXPORTS ${rel}`);
    failed = true;
  }
}

if (failed) {
  console.error('CHECK FAILED');
  process.exit(1);
}
console.log(`CHECK OK (${jsFiles.length} files)`);
