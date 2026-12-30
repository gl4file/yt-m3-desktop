'use strict';

// Bundles preload-entry.js (+ lib/renderer/ui/* and other local requires) into
// a single sandboxed preload file so Electron sandbox:true can load it. The
// sanctioned entry for bundling is preload-entry.js; preload.js is kept as a
// readable reference copy and must stay in sync via `npm run bundle:preload`.
// Output: preload.bundle.js. Run: npm run bundle:preload (also run by CI).

const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const entry = path.join(root, 'preload-entry.js');
const outfile = path.join(root, 'preload.bundle.js');

async function main() {
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outfile,
    external: ['electron'],
    logLevel: 'info'
  });
  const built = fs.readFileSync(outfile, 'utf8');
  const checks = [
    ['ytModApi', built.includes('ytModApi')],
    ['contextBridge', built.includes('contextBridge')],
    ['createDrawerController', built.includes('createDrawerController')]
  ];
  for (const [name, ok] of checks) {
    if (!ok) throw new Error(`bundle check failed: ${name}`);
  }
  console.log(`BUNDLED preload.bundle.js (${built.length} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
