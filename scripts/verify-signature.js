'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function findSigntool() {
  if (process.env.SIGNTOOL_PATH && fs.existsSync(process.env.SIGNTOOL_PATH)) {
    return process.env.SIGNTOOL_PATH;
  }
  const candidates = [
    'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.26100.0\\x64\\signtool.exe',
    'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.22621.0\\x64\\signtool.exe',
    'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.22000.0\\x64\\signtool.exe'
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function main() {
  const root = path.join(__dirname, '..');
  const targets = process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : [
        path.join(root, 'dist', 'YT Mod M3 Installer 1.0.0.exe'),
        path.join(root, 'dist', 'YT-Mod-M3-Setup.exe')
      ];

  const signtool = findSigntool();
  if (!signtool) {
    console.log('SIGNATURE CHECK SKIPPED: signtool.exe not found (install Windows SDK or set SIGNTOOL_PATH)');
    return;
  }

  let failed = false;
  for (const file of targets) {
    if (!fs.existsSync(file)) {
      console.log(`SIGNATURE SKIP (missing): ${file}`);
      continue;
    }
    const r = spawnSync(signtool, ['verify', '/pa', '/v', file], { encoding: 'utf8' });
    const out = `${r.stdout || ''}\n${r.stderr || ''}`;
    const signed = /Successfully verified/i.test(out);
    console.log(`${signed ? 'SIGNED' : 'UNSIGNED/INVALID'} ${file}`);
    if (!signed) {
      console.log('  (unsigned local builds are expected without a code-signing certificate)');
    }
    if (r.status !== 0 && /No signature|A certificate chain/i.test(out)) {
      // Unsigned is a warning in local dev; strict mode can be enabled by CI
      // with a real certificate. Keep exit code 0 unless SIGNATURE_STRICT=1.
      if (process.env.SIGNATURE_STRICT === '1' && !signed) failed = true;
    }
  }

  if (failed) {
    console.error('SIGNATURE CHECK FAILED (strict)');
    process.exit(1);
  }
  console.log('SIGNATURE CHECK DONE');
}

main();
