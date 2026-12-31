'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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

function hasCertificateMaterial() {
  return Boolean(
    process.env.CSC_LINK ||
    process.env.WIN_CSC_LINK ||
    process.env.CERTIFICATE_PATH ||
    process.env.SIGN_SUBJECT_NAME ||
    process.env.SIGN_CERTIFICATE_FILE
  );
}

function signWithSigntool(file) {
  const signtool = findSigntool();
  if (!signtool) {
    console.log(`[sign-release] signtool not found, skipping signature for ${path.basename(file)}`);
    return;
  }

  const args = ['sign', '/sha1', String(process.env.CERTIFICATE_SHA1 || '')];
  // The default electron-builder hook normally supplies the cert through CSC_*.
  // This custom hook is only expected to be used when a real cert is present
  // in the Windows store or provided via CSC_LINK/CSC_KEY_PASSWORD by CI.
  // If no explicit material is configured, do not fail local unsigned builds.
  if (!hasCertificateMaterial() && !process.env.CERTIFICATE_SHA1 && !process.env.SIGN_SUBJECT_NAME) {
    console.log(`[sign-release] no signing certificate configured, skipping signature for ${path.basename(file)}`);
    return;
  }

  const subject = process.env.SIGN_SUBJECT_NAME || process.env.CERTIFICATE_SUBJECT_NAME || 'YT Mod M3';
  const finalArgs = [
    'sign',
    '/n',
    subject,
    '/fd',
    'SHA256',
    '/tr',
    process.env.RFC3161_TIMESTAMP_SERVER || 'http://timestamp.digicert.com',
    '/td',
    'SHA256',
    file
  ];
  if (process.env.CERTIFICATE_SHA1) {
    finalArgs.splice(1, 0, '/sha1', process.env.CERTIFICATE_SHA1);
  }
  void args;
  try {
    execFileSync(signtool, finalArgs, { stdio: 'inherit' });
    console.log(`[sign-release] signed ${path.basename(file)}`);
  } catch (err) {
    if (process.env.SIGNATURE_STRICT === '1') throw err;
    console.warn(`[sign-release] signing skipped/failed for ${path.basename(file)}: ${err.message}`);
  }
}

module.exports = async function signRelease(configuration) {
  const files = [];
  if (configuration && typeof configuration.path === 'string') files.push(configuration.path);
  if (configuration && Array.isArray(configuration.inputFiles)) files.push(...configuration.inputFiles);
  if (configuration && typeof configuration.file === 'string') files.push(configuration.file);
  for (const file of files) {
    if (file && fs.existsSync(file)) signWithSigntool(file);
  }
};
