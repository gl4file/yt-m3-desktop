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
  'installer/main.js',
  'installer/preload.js',
  'installer/renderer.js',
  'scripts/build-installer.js',
  'scripts/check.js',
  'plugins/hello-m3.example.js',
  'plugins/no-scrollbar.example.js',
  'plugins/accent-badge.example.js'
];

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
// Plugin loader is the single allowed dynamic-code site: it must go through
// node:vm with a timeout, never bare new Function/eval.
const pluginLoaderOk =
  preload.includes("require('node:vm')") &&
  preload.includes('new vm.Script') &&
  preload.includes('strings: false') &&
  preload.includes('timeout: 2000');
if (!pluginLoaderOk) {
  console.error('PLUGIN LOADER must use node:vm with codeGeneration.strings=false and timeout');
  failed = true;
}
if (preload.includes('new Function')) {
  console.error('BANNED in preload.js: new Function (use node:vm sandbox)');
  failed = true;
}

const installerPreload = fs.readFileSync(path.join(root, 'installer', 'preload.js'), 'utf8');
for (const needle of banned) {
  if (installerPreload.includes(needle)) {
    console.error(`BANNED in installer/preload.js: ${needle}`);
    failed = true;
  }
}

for (const rel of ['lib/pure.js', 'lib/adblock.js']) {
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
