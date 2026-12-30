'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { validThemeId } = require('./expressive.js');

const DEFAULTS = Object.freeze({
  theme: 'material-you',
  appearance: 'dark',
  amoled: true,
  newYear: true,
  snowIntensity: 60,
  newYearGreeted: false,
  reduceMotion: false,
  hideAds: true,
  accent: '#a8c7fa',
  avatarShape: 'circle',
  cornerRadiusPct: 70,
  saturation: 100,
  brightness: 100,
  discordRpc: false,
  discordClientId: '',
  language: 'ru',
  fontStyle: 'sans',
  region: '',
  pluginConsent: false,
  pluginsEnabled: {}
});

function normalizeConfig(parsed) {
  const base = parsed && typeof parsed === 'object' ? parsed : {};
  const pluginsEnabled = { ...DEFAULTS.pluginsEnabled, ...(base.pluginsEnabled || {}) };
  return {
    ...DEFAULTS,
    ...base,
    theme: validThemeId(base.theme || DEFAULTS.theme),
    pluginsEnabled,
    // Existing configs with plugins already enabled imply prior consent.
    pluginConsent: base.pluginConsent === true || Object.values(pluginsEnabled).some(Boolean)
  };
}

function createConfigStore({ cfgPath, onChange } = {}) {
  if (!cfgPath) throw new Error('createConfigStore requires cfgPath');
  let cache = null;
  let cacheMtimeMs = null;

  const readFromDisk = () => {
    try {
      const stat = fs.statSync(cfgPath);
      if (cache && cacheMtimeMs === stat.mtimeMs) return cache;
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      cache = normalizeConfig(parsed);
      cacheMtimeMs = stat.mtimeMs;
      return cache;
    } catch {
      cache = normalizeConfig(null);
      try {
        cacheMtimeMs = fs.statSync(cfgPath).mtimeMs;
      } catch {
        cacheMtimeMs = null;
      }
      return cache;
    }
  };

  const get = () => readFromDisk();

  const save = (next) => {
    cache = normalizeConfig(next);
    fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
    fs.writeFileSync(cfgPath, JSON.stringify(cache, null, 2));
    try {
      cacheMtimeMs = fs.statSync(cfgPath).mtimeMs;
    } catch {
      cacheMtimeMs = null;
    }
    if (onChange) onChange(cache);
    return cache;
  };

  const patch = (patchObj) => {
    const current = get();
    const next = {
      ...current,
      ...(patchObj || {}),
      pluginsEnabled: {
        ...current.pluginsEnabled,
        ...(patchObj?.pluginsEnabled || {})
      }
    };
    return save(next);
  };

  const invalidate = () => {
    cache = null;
    cacheMtimeMs = null;
  };

  return { get, save, patch, invalidate };
}

module.exports = { DEFAULTS, normalizeConfig, createConfigStore };
