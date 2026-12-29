const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const version = require('../package.json').version;
const distDir = path.join(root, 'dist');
const payloadDir = path.join(distDir, 'win-unpacked');
const setupOutDir = path.join(distDir, 'setup');
const finalExe = path.join(distDir, `YT Mod M3 Installer ${version}.exe`);
const builtExe = path.join(setupOutDir, `YT Mod M3 Setup ${version}.exe`);

function run(cmd, args, cwd) {
  console.log(`\n> ${cwd}: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: process.env, shell: process.platform === 'win32' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed with code ${r.status}`);
}

// Keep payload source and installer output in separate directories so the
// payload is never copied into itself recursively.
fs.rmSync(payloadDir, { recursive: true, force: true });
fs.rmSync(setupOutDir, { recursive: true, force: true });

const sleepSync = (ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {}
};
let cleaned = false;
for (let i = 0; i < 12 && !cleaned; i++) {
  try {
    fs.rmSync(path.join(distDir, 'YT Mod M3 Setup 1.0.0.exe'), { force: true });
    fs.rmSync(path.join(distDir, 'YT Mod M3 Setup 1.0.0.exe.blockmap'), { force: true });
    fs.rmSync(path.join(distDir, '__uninstaller-nsis-yt-m3-desktop.exe'), { force: true });
    fs.rmSync(path.join(distDir, 'builder-debug.yml'), { force: true });
    cleaned = true;
  } catch {
    sleepSync(400);
  }
}

// 1. Package the app itself (with the Material You icon) into dist/win-unpacked
run(npmCmd, ['run', 'dist:payload'], root);

// 2. Package the custom Material You installer wizard (portable single exe)
//    with win-unpacked as its payload.
run(npmCmd, ['run', 'build'], path.join(root, 'installer'));

if (!fs.existsSync(builtExe)) throw new Error(`Installer not found: ${builtExe}`);
// Move instead of copying the 120+ MB installer: the build disk may be nearly
// full, and a second identical copy would only waste space.
try { fs.unlinkSync(finalExe); } catch {}
try { fs.unlinkSync(path.join(distDir, 'YT-Mod-M3-Setup.exe')); } catch {}
fs.linkSync(builtExe, finalExe);
fs.unlinkSync(builtExe);
const finalName = `YT-Mod-M3-Setup.exe`;
const finalReleaseExe = path.join(distDir, finalName);
fs.linkSync(finalExe, finalReleaseExe);
console.log(`\nREADY: ${finalExe} (${Math.round(fs.statSync(finalExe).size / 1024 / 1024)} MB)`);
