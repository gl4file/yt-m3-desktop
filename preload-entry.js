const { contextBridge, ipcRenderer } = require('electron');
const PLUGIN_API_VERSION = 1;
const PLUGIN_API_SUPPORTED = [1];
function checkPluginApiVersionLocal(source) {
  const head = String(source || '').slice(0, 4096);
  const m = head.match(/@m3-api-version\s+(\d+)/i);
  const declared = m ? Number(m[1]) : null;
  if (declared === null) return { declared: null, current: PLUGIN_API_VERSION, supported: true, reason: null };
  if (PLUGIN_API_SUPPORTED.includes(declared))
    return { declared, current: PLUGIN_API_VERSION, supported: true, reason: null };
  return {
    declared,
    current: PLUGIN_API_VERSION,
    supported: false,
    reason: `Плагин требует API v${declared}, а мод поддерживает API v${PLUGIN_API_VERSION}.`
  };
}
function inspectCssPluginPolicy(source) {
  const text = String(source || '');
  const violations = [];
  if (/@import\b/i.test(text)) violations.push('@import');
  if (/url\(\s*['"]?\s*(?:https?:|\/\/)/i.test(text)) violations.push('внешний url()');
  return { allowed: violations.length === 0, violations };
}
const { queryAll, queryOne, selectorFor, selectorHealth } = require('./lib/selectors.js');
const { createNewYearOverlay } = require('./lib/newyear.js');
const {
  LANGUAGES,
  FONT_STYLES,
  STRINGS,
  getValidLanguageId,
  getValidFontStyleId,
  getFontStack,
  t
} = require('./lib/i18n.js');
const { REGIONS, getValidRegionId } = require('./lib/region.js');
const { REGIONS: _REGIONS_UNUSED } = require('./lib/region.js');
const {
  makeSegmentedRow: _makeSegmentedRow,
  makePaletteRow: _makePaletteRow,
  makeRangeRow: _makeRangeRow,
  makeAvatarShapeRow: _makeAvatarShapeRow,
  makeInputRow: _makeInputRow,
  makeTextFieldRow: _makeTextFieldRow
} = require('./lib/renderer/ui/settings-panel.js');
const { createI18nBindings } = require('./lib/renderer/ui/i18n-bindings.js');
const { createDrawerController } = require('./lib/renderer/ui/drawer.js');

const panelCtx = {
  t,
  getLanguage: () => currentCfg.language
};
const { applyLocalization: _applyLocalization } = createI18nBindings({
  t,
  getLanguage: () => getValidLanguageId(currentCfg.language),
  getMenuRefs: () => m3MenuRefs
});
const drawerController = createDrawerController({
  modDrawerId: DRAWER_MOD_ID,
  plugDrawerId: DRAWER_PLUG_ID,
  backdropId: BACKDROP_ID,
  buttonIds: [BTN_MINI_MOD_ID, BTN_FULL_MOD_ID, BTN_MINI_PLUG_ID, BTN_FULL_PLUG_ID],
  translations: {
    modDialogLabel: 'YT Mod M3 settings',
    pluginsDialogLabel: 'Plugins',
    closeLabel: 'Close'
  }
});
function makeSegmentedRow(labelKey, id, options) {
  resetRadioAria();
  return _makeSegmentedRow(panelCtx, labelKey, id, options);
}
function makePaletteRow(labelKey, id, palettes) {
  return _makePaletteRow(panelCtx, labelKey, id, palettes);
}
function makeRangeRow(labelKey, id, min, max, value) {
  return _makeRangeRow(panelCtx, labelKey, id, min, max, value);
}
function makeAvatarShapeRow(labelKey, id, shapes) {
  return _makeAvatarShapeRow(panelCtx, labelKey, id, shapes);
}
function makeInputRow(labelKey, id, type) {
  return _makeInputRow(panelCtx, labelKey, id, type);
}
function makeTextFieldRow(labelKey, id, value) {
  return _makeTextFieldRow(panelCtx, labelKey, id, value);
}
function applyLocalization() {
  _applyLocalization();
}
function openDrawer(which, trigger) {
  drawerController.open(which, trigger || document.activeElement);
}
function closeDrawers() {
  drawerController.close();
}
function resetRadioAria() {}
const {
  AVATAR_SHAPES,
  PALETTES,
  getCornerRadii,
  getValidAvatarShapeId,
  hexToRgb,
  rgbToHsl,
  getPaletteTokens
} = require('./lib/pure.js');
const { EXP_ICONS, EXP_MENU_KEYS, EXP_GLYPH_NAMES } = require('./lib/expressive-icons.js');
const { SYMBOLS_ROUNDED_400, SYMBOLS_ROUNDED_600 } = require('./lib/expressive-fonts.js');
const { EXP_SHAPES } = require('./lib/expressive-shapes.js');
const {
  EXPRESSIVE_THEME_ID,
  isExpressiveTheme,
  isMaterialTheme,
  validThemeId,
  getExpressiveTokens,
  buildExpressiveCss
} = require('./lib/expressive.js');

const APP_VERSION = require('./package.json').version;
const VERSION_CHIP_ID = 'yt-mod-m3-version';
const UPDATE_SNACKBAR_ID = 'yt-mod-m3-update';
const NEWYEAR_GREETING_ID = 'yt-mod-m3-newyear-greeting';
const NEWYEAR_ORNAMENT_CLASS = 'm3-ny-ornament';
const EXP_LOADER_ID = 'yt-mod-m3-exp-loader';
const EXP_TOOLBAR_ID = 'yt-mod-m3-exp-toolbar';
const EXP_FAB_ID = 'yt-mod-m3-exp-fab';
// Single primary-action surface: the extended FAB below. The older
// floating toolbar stays disabled so home does not stack three bars.
const EXP_TOOLBAR_ENABLED = false;
const STYLE_ID = 'yt-mod-m3-style';
const BTN_MINI_MOD_ID = 'yt-mod-m3-rail-btn';
const BTN_FULL_MOD_ID = 'yt-mod-m3-drawer-btn';
const BTN_MINI_PLUG_ID = 'yt-mod-m3-rail-plugins-btn';
const BTN_FULL_PLUG_ID = 'yt-mod-m3-drawer-plugins-btn';
const FALLBACK_RAIL_ID = 'yt-mod-m3-fallback-rail';

const DRAWER_MOD_ID = 'yt-mod-m3-drawer';
function decorateDrawerDialogs() {
  drawerController.markDialog(document.getElementById(DRAWER_MOD_ID), 'YT Mod M3 settings');
  drawerController.markDialog(document.getElementById(DRAWER_PLUG_ID), 'Plugins');
  drawerController.decorateCloseButtons(
    [document.getElementById(DRAWER_MOD_ID), document.getElementById(DRAWER_PLUG_ID)],
    'Close'
  );
}
const DRAWER_PLUG_ID = 'yt-mod-m3-plugins-drawer';
const BACKDROP_ID = 'yt-mod-m3-backdrop';
const AVATAR_DEFS_ID = 'yt-mod-m3-avatar-defs';

// Polymer occasionally fails to toggle the full guide drawer on a masthead
// click after a theme or layout re-stamp. Watch the actual opened state and
// flip it ourselves only when the native handler did nothing.
function ensureGuideButtonFallback() {
  const btn = document.querySelector('#guide-button button');
  const drawer = document.querySelector('tp-yt-app-drawer#guide');
  if (!btn || !drawer || btn.dataset.m3GuideBound) return;
  btn.dataset.m3GuideBound = '1';
  btn.addEventListener(
    'click',
    () => {
      const wasOpen = Boolean(drawer.opened || drawer.hasAttribute('opened'));
      setTimeout(() => {
        if (!isMaterialTheme(currentCfg)) return;
        const nowOpen = Boolean(drawer.opened || drawer.hasAttribute('opened'));
        if (nowOpen === wasOpen) {
          if ('opened' in drawer) drawer.opened = !wasOpen;
          else drawer.toggleAttribute('opened', !wasOpen);
        }
      }, 220);
    },
    true
  );
}

function ensureAvatarClipDefs() {
  if (document.getElementById(AVATAR_DEFS_ID)) return;
  const host = document.body || document.documentElement;
  if (!host) return;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.id = AVATAR_DEFS_ID;
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;left:-9999px;top:-9999px';
  const defs = document.createElementNS(SVG_NS, 'defs');
  for (const s of AVATAR_SHAPES) {
    if (s.id === 'circle') continue;
    const cp = document.createElementNS(SVG_NS, 'clipPath');
    cp.id = `m3-avatar-clip-${s.id}`;
    cp.setAttribute('clipPathUnits', 'objectBoundingBox');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', s.path);
    cp.appendChild(p);
    defs.appendChild(cp);
  }
  svg.appendChild(defs);
  host.appendChild(svg);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  gear: 'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.5.5 0 0 0-.59-.22l-2.39.96a7.14 7.14 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.5.5 0 0 0-.59.22L2.74 8.87a.5.5 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.5.5 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
  plugin:
    'M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z',
  home: 'M12 3.2 2.8 10.8h2.1v8.8h5.2v-5.3h3.8v5.3h5.2v-8.8h2.1L12 3.2z',
  shortsBody:
    'M16.9 3.6a3.5 3.5 0 0 0-4.7-1.3L6.1 6.1a3.5 3.5 0 0 0 .2 6.1l1.4.8-1.5.9a3.5 3.5 0 0 0 3.5 6.1l6.1-3.8a3.5 3.5 0 0 0-.2-6.1l-1.4-.8 1.5-.9a3.5 3.5 0 0 0 1.2-4.8z',
  shortsPlay: 'M8.6 15.2V8.8l5.6 3.2-5.6 3.2z',
  library:
    'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11zm6 2.7v5.6l5-2.8-5-2.8z',
  subscriptions:
    'M6 4.5h12v2H6v-2zm-2 3.5h16v2H4V8zm-1 3.5h18A1.5 1.5 0 0 1 22.5 13v6.5A1.5 1.5 0 0 1 21 21H3a1.5 1.5 0 0 1-1.5-1.5V13A1.5 1.5 0 0 1 3 11.5zm7.5 2.2v5l4.8-2.5-4.8-2.5z',
  more: 'M6 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  // Full-guide entries below reuse YouTube's own glyph path data (harvested
  // from the live DOM) so shapes stay correct; only fill/color change to M3.
  history:
    'M8.76 1.487a11 11 0 11-7.54 12.706 1 1 0 011.96-.4 9 9 0 0014.254 5.38A9 9 0 0016.79 4.38 9 9 0 004.518 7H7a1 1 0 010 2H1V3a1 1 0 012 0v2.678a11 11 0 015.76-4.192ZM12 6a1 1 0 00-1 1v5.58l.504.288 3.5 2a1 1 0 10.992-1.736L13 11.42V7a1 1 0 00-1-1Z',
  playlist:
    'M16 15.395a.5.5 0 01.762-.426L22.5 18.5l-5.738 3.531a.5.5 0 01-.762-.425v-6.212ZM14 19H4a1 1 0 110-2h10v2Zm6-8a1 1 0 110 2H4a1 1 0 110-2h16Zm0-6a1 1 0 110 2H4a1 1 0 010-2h16Z',
  later:
    'M12 1C5.925 1 1 5.925 1 12s4.925 11 11 11 11-4.925 11-11S18.075 1 12 1Zm0 2a9 9 0 110 18.001A9 9 0 0112 3Zm0 3a1 1 0 00-1 1v5.565l.485.292 3.33 2a1 1 0 001.03-1.714L13 11.435V7a1 1 0 00-1-1Z',
  download:
    'M12 2a1 1 0 00-1 1v11.586l-4.293-4.293a1 1 0 10-1.414 1.414L12 18.414l6.707-6.707a1 1 0 10-1.414-1.414L13 14.586V3a1 1 0 00-1-1Zm7 18H5a1 1 0 000 2h14a1 1 0 000-2Z',
  premium:
    'M21.58,7.19c-0.23-0.86-0.91-1.54-1.77-1.77C18.25,5,12,5,12,5S5.75,5,4.19,5.42 C3.33,5.65,2.65,6.33,2.42,7.19C2,8.75,2,12,2,12s0,3.25,0.42,4.81c0.23,0.86,0.91,1.54,1.77,1.77C5.75,19,12,19,12,19 s6.25,0,7.81-0.42c0.86-0.23,1.54-0.91,1.77-1.77C22,15.25,22,12,22,12S22,8.75,21.58,7.19z',
  musicApp: [
    { circle: [12, 12, 11] },
    'M12,6.25c3.17,0,5.75,2.58,5.75,5.75s-2.58,5.75-5.75,5.75S6.25,15.17,6.25,12S8.83,6.25,12,6.25 M12,5.25 c-3.73,0-6.75,3.02-6.75,6.75s3.02,6.75,6.75,6.75s6.75-3.02,6.75-6.75S15.73,5.25,12,5.25L12,5.25z'
  ],
  kids: [
    'M22.64,13.2c-0.01-1.04-0.62-5.98-0.9-6.74c-0.19-0.5-0.58-1.4-1.31-1.95c-0.94-0.7-1.7-0.83-2.68-0.85 C17.06,3.64,6.12,5.03,4.79,5.51C3.8,5.88,3.03,6.35,2.42,6.95c-0.99,0.98-1.18,1.93-1.02,3.6c0.14,1.52,0.85,6.55,1.21,7.59 c0.39,1.15,1.11,2.03,2.3,2.16c3.62,0.39,4.48-1.6,12.9-1.58c2.55,0.01,3.82-1.11,4.35-2.08C22.77,15.49,22.65,13.99,22.64,13.2z',
    'M17.47,4.04C17.47,4.04,17.48,4.04,17.47,4.04c0.94,0.02,1.67,0.14,2.56,0.81 c0.7,0.53,1.08,1.39,1.25,1.86c0.28,0.73,0.85,5.44,0.86,6.43c0.01,0.76,0.12,2.19-0.47,3.28c-0.5,0.92-1.71,1.98-4.13,1.98 c-0.01,0-0.01,0-0.02,0c-0.04,0-0.07,0-0.11,0c-7.23,0-8.55,1.56-11.33,1.56c-0.27,0-0.56-0.02-0.87-0.05 c-1.13-0.12-1.82-0.96-2.19-2.06c-0.34-0.99-1.01-5.79-1.15-7.24c-0.15-1.6,0.03-2.51,0.98-3.44c0.58-0.57,1.32-1.02,2.27-1.37 C6.38,5.35,16.73,4.04,17.47,4.04 M17.47,3.2c-0.47,0-3.53,0.37-6.09,0.72C8.82,4.27,5.6,4.75,4.84,5.03 c-1.06,0.39-1.9,0.9-2.56,1.56C1.05,7.8,0.9,9.06,1.05,10.7c0.12,1.27,0.8,6.28,1.19,7.43c0.53,1.55,1.55,2.48,2.89,2.62 c0.33,0.04,0.64,0.05,0.96,0.05c1.17,0,2.1-0.25,3.18-0.54c1.69-0.45,3.8-1.02,8.15-1.02l0.11,0l0.02,0 c1.07,0,3.68-0.24,4.86-2.42c0.63-1.17,0.6-2.59,0.58-3.43c0-0.09,0-0.18-0.01-0.26c-0.01-1.01-0.59-5.85-0.92-6.72 c-0.38-1-0.89-1.75-1.53-2.23c-1.05-0.79-1.94-0.96-3.04-0.98l-0.01,0L17.47,3.2L17.47,3.2z',
    'M15.28,11.85c-0.03,0.02-0.05,0.03-0.08,0.05c-0.21,0.14-0.42,0.28-0.63,0.43 c-0.49,0.33-3.33,2.26-3.33,2.26c-0.24,0.18-0.7,0.47-0.87,0.38c-0.17-0.09-0.23-0.72-0.27-1.02l-0.01-0.07 c-0.05-0.36-0.46-3.83-0.51-4.21C9.56,9.56,9.5,9.17,9.62,9.08c0.13-0.1,0.47,0.01,0.58,0.05c0.66,0.21,3.93,1.35,4.95,1.86 c0.03,0.02,0.06,0.03,0.1,0.04c0.15,0.06,0.35,0.15,0.35,0.39C15.6,11.65,15.42,11.76,15.28,11.85z',
    'M10.04,9.59c1.14,0.38,3.77,1.32,5.01,1.87c-0.15,0.1-0.3,0.2-0.45,0.3c-0.58,0.39-3.94,2.68-3.94,2.68 l-0.02,0.01l-0.02,0.01c0,0,0,0,0,0c0-0.03-0.01-0.05-0.01-0.07l-0.02-0.13l-0.01-0.08c-0.04-0.31-0.31-2.58-0.48-3.94 C10.08,9.98,10.06,9.76,10.04,9.59 M9.4,8.56c-0.07,0-0.14,0.01-0.18,0.05c-0.15,0.11-0.07,0.58-0.05,0.7 c0.05,0.45,0.54,4.56,0.6,4.99l0.01,0.08c0.05,0.36,0.12,1.1,0.33,1.21c0.03,0.01,0.06,0.02,0.1,0.02c0.25,0,0.68-0.28,0.93-0.47 c0,0,3.36-2.29,3.94-2.68c0.25-0.17,0.5-0.34,0.75-0.51c0.03-0.02,0.06-0.04,0.1-0.06c0.17-0.1,0.38-0.23,0.38-0.5 c-0.01-0.29-0.24-0.39-0.41-0.46c-0.04-0.02-0.08-0.03-0.11-0.05c-1.21-0.61-5.09-1.96-5.87-2.21C9.8,8.63,9.58,8.56,9.4,8.56 L9.4,8.56z'
  ],
  labs: {
    transform: 'translate(-2.88 -6.03) scale(1.3158)',
    paths: [
      'M14.877 8.315a.679.679 0 0 1 0 1.358h-.219v2.197l3.406 6.374c.915 1.713-.37 3.756-2.362 3.756H8.298c-1.992 0-3.276-2.043-2.361-3.756l3.405-6.374V9.673h-.217a.679.679 0 0 1 0-1.358h5.752zm-4.206 3.868l-.074.139-.325.609a6.226 6.226 0 0 0 4.098 1.2l-.967-1.809-.074-.139v-2.51h-2.658v2.51z',
      'M10.725 19.233l3.182-1.693-3.182-1.693v3.386z'
    ]
  },
  films:
    'M20 3H4a3 3 0 00-2.587 1.485l-.001.003-.01.015-.072.133-.037.077a3.046 3.046 0 00-.264.869l-.002.011-.011.1-.005.063-.005.06A3.004 3.004 0 001 6v12a3 3 0 003 3h16a3 3 0 003-3V6a3 3 0 00-3-3ZM4 5h1.986l2 2-2 2H3v-.686L4.313 7 3.04 5.725A1 1 0 014 5Zm13.315 2-2-2h3.67l2 2-2 2h-3.67l2-2Zm-6.5 0L8.814 5h3.672l2 2-2 2H8.815l2-2ZM3 18v-7h18v7a1 1 0 01-1 1H4a1 1 0 01-1-1Z',
  music:
    'M11 2.766v10.99a4.5 4.5 0 101.994 3.976L13 17.5V9.2l5.485 3.292A1 1 0 0020 11.634V6.966a1 1 0 00-.485-.857l-7-4.2A1 1 0 0011 2.766Zm2 4.102V4.533l5 3v2.335l-5-3ZM8.5 15a2.5 2.5 0 110 5.001A2.5 2.5 0 018.5 15Z',
  charts:
    'M1.283 18.719a1 1 0 001.415 0l6.056-6.056 3.621 3.62a1 1 0 001.414 0l7.221-7.22v3.268a1 1 0 002 0V5.65h-6.682a1 1 0 100 2h3.267l-6.513 6.514-3.62-3.622a1 1 0 00-1.416 0l-6.763 6.764a1 1 0 000 1.413Z',
  gaming:
    'M15.97 2.615 12 4.998 8.03 2.615a2 2 0 00-2.06 0l-5 3A2 2 0 000 7.33v7.34a2 2 0 00.97 1.715l10 6c.634.38 1.426.38 2.06 0l10-6A1.998 1.998 0 0024 14.67V7.33a2 2 0 00-.97-1.715l-5-3a2 2 0 00-2.06 0ZM12 7.33l5-3 5 3v7.34l-10 6-10-6V7.33l5-3 5 3ZM7 7.5a1 1 0 00-1 1v1.502H4.5a1 1 0 000 2H6V13.5a1 1 0 102 0v-1.498h1.5a1 1 0 000-2H8V8.5a1 1 0 00-1-1Zm11.5 1.502a1.5 1.5 0 100 3 1.5 1.5 0 000-3Zm-4 2a1.5 1.5 0 100 3 1.5 1.5 0 000-3Z',
  playables:
    'M12 1a3 3 0 100 6 3 3 0 000-6Zm8 0a3 3 0 100 6 3 3 0 000-6ZM5.556 1C4.92 1 4.355 1.295 4 1.75A1.97 1.97 0 002.444 1C1.37 1 .5 1.839.5 2.875.5 5.263 3.976 6.988 4 7c.024-.012 3.5-1.737 3.5-4.125C7.5 1.84 6.629 1 5.556 1ZM12 2.75a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5Zm8 0a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5Zm-5 7.5L12 8.5l-3 1.75v3.5l3 1.75 3-1.75v-3.5ZM4 9a3 3 0 100 6 3 3 0 000-6Zm16 0a3 3 0 100 6 3 3 0 000-6ZM4 10.75a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5Zm16 0a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5ZM4 17a3 3 0 100 6 3 3 0 000-6Zm8 0a3 3 0 100 6 3 3 0 000-6Zm11.5 2.4L21.75 17h-3.5l-1.75 2.4L20 23l3.5-3.6ZM4 18.75a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5Zm8 0a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5Z',
  sponsor:
    'M12 1C5.925 1 1 5.925 1 12s4.925 11 11 11 11-4.925 11-11S18.075 1 12 1Zm0 2a9 9 0 110 18.001A9 9 0 0112 3Zm-.538 2.09-.347.702-.214.434-.016.034-1.237 2.504-2.763.402-.037.004-.479.07-.774.114a.6.6 0 00-.333 1.022l.561.547.346.338.027.026 1.999 1.949-.471 2.752-.006.037-.082.477-.133.771a.6.6 0 00.871.633l.692-.364.429-.225.033-.017L12 16l2.472 1.3.032.017.43.225.692.364a.6.6 0 00.871-.633l-.133-.771-.082-.477-.006-.037-.472-2.751 2-1.95.027-.026.346-.338.561-.547a.6.6 0 00-.333-1.022l-.774-.113-.479-.07-.037-.005-2.763-.402-1.237-2.504-.016-.034-.214-.434-.347-.702a.6.6 0 00-1.076 0Zm-.02 4.56L12 8.52l.558 1.129.465.943 1.04.152 1.247.18-.902.88-.753.734.178 1.036.213 1.242-1.116-.586-.93-.49-.931.489-1.115.587.213-1.242.178-1.036-.753-.734-.903-.879 1.248-.182 1.04-.151.465-.942Z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  expandMore:
    'M18.707 8.793a1 1 0 00-1.414 0L12 14.086 6.707 8.793a1 1 0 10-1.414 1.414L12 16.914l6.707-6.707a1 1 0 000-1.414Z',
  expandLess:
    'M5.293 15.207a1 1 0 001.414 0L12 9.914l5.293 5.293a1 1 0 101.414-1.414L12 7.086l-6.707 6.707a1 1 0 000 1.414Z',
  liked:
    'M9.221 1.795a1 1 0 011.109-.656l1.04.173a4 4 0 013.252 4.784L14 9h4.061a3.664 3.664 0 013.576 2.868A3.68 3.68 0 0121 14.85l.02.087A3.815 3.815 0 0120 18.5v.043l-.01.227a2.82 2.82 0 01-.135.663l-.106.282A3.754 3.754 0 0116.295 22h-3.606l-.392-.007a12.002 12.002 0 01-5.223-1.388l-.343-.189-.27-.154a2.005 2.005 0 00-.863-.26l-.13-.004H3.5a1.5 1.5 0 01-1.5-1.5V12.5A1.5 1.5 0 013.5 11h1.79l.157-.013a1 1 0 00.724-.512l.063-.145 2.987-8.535Zm-1.1 9.196A3 3 0 015.29 13H4v4.998h1.468a4 4 0 011.986.528l.27.155.285.157A10 10 0 0012.69 20h3.606c.754 0 1.424-.483 1.663-1.2l.03-.126a.819.819 0 00.012-.131v-.872l.587-.586c.388-.388.577-.927.523-1.465l-.038-.23-.02-.087-.21-.9.55-.744A1.663 1.663 0 0018.061 11H14a2.002 2.002 0 01-1.956-2.418l.623-2.904a2 2 0 00-1.626-2.392l-.21-.035-2.71 7.741Z',
  yourVideos: 'M21 3H3a2 2 0 00-2 2v14a2 2 0 002 2h18a2 2 0 002-2V5a2 2 0 00-2-2ZM3 19V5h18v14H3Zm13-7L9.5 8v8l6.5-4Z',
  // --- Material icons for masthead / search / watch actions / player ---
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  search:
    'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  mic: 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3Zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14Z',
  keyboard:
    'M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
  add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  bell: 'M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z',
  bellOff:
    'M20 18.69L7.84 6.14 5.27 3.49 4 4.76l2.8 2.8v.01c-.52.99-.8 2.33-.8 3.43v5l-2 2v1h14.26l1.44 1.44 1.27-1.27-1.97-1.98zM16 11v5H8v-5c0-1.1.2-2.14.6-2.93l.33-.57L16 14.6V11zm-4-8c-1.1 0-2 .9-2 2v.2l4.06 4.06C14.02 9.11 14 8.99 14 8.7V5c0-1.1-.9-2-2-2zm0 19c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2z',
  // person_remove for the subscription menu ("Отменить подписку"): person
  // shifted left with a filled X in the lower-right quadrant.
  personRemove: [
    'M9 4.4a3.6 3.6 0 1 1-.01 7.21A3.6 3.6 0 0 1 9 4.4z',
    'M2.5 20.5v-.7c0-3.2 2.9-5.7 6.5-5.7.8 0 1.5.1 2.2.3v6.1H2.5z',
    'M16.2 14.2l1.3-1.3 2.2 2.2 2.2-2.2 1.3 1.3-2.2 2.2 2.2 2.2-1.3 1.3-2.2-2.2-2.2 2.2-1.3-1.3 2.2-2.2z'
  ],
  // Filled Material glyphs for the fullscreen quick-action bar so they match
  // the solid player controls instead of looking like thin outlined icons.
  commentFilled: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z',
  shareFilled:
    'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92z',
  thumbUp:
    'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2zm-2 2l-3 7H9V9l4.34-4.34L12.23 10H21v2z',
  thumbUpFilled:
    'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  thumbDown:
    'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm0 12l-4.34 4.34L12.77 14H3v-2l3-7h9v10zm4-12h2v12h-2z',
  thumbDownFilled:
    'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z',
  share:
    'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92zM18 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM6 13c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm12 7.02c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z',
  sparkle:
    'M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z',
  favorite:
    'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  playlistAdd: 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z',
  queue: 'M3 6h13v2H3V6zm0 5h13v2H3v-2zm0 5h8v2H3v-2zm11-3.5v5l4-2.5-4-2.5z',
  notInterested:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.83 12.41-3.5-3.5a.75.75 0 0 0-1.06 0l-2.97 2.97-1.94-1.94a.75.75 0 1 0-1.06 1.06l2.47 2.47a.75.75 0 0 0 1.06 0l3.5-3.5a.75.75 0 0 0 .5-.56Zm-1.95 4.11a8.5 8.5 0 1 1-10.27-13.38A8.5 8.5 0 0 1 14.88 18.52Z',
  flag: 'M5 3h2v18H5V3zm4.5 1h8.28a1 1 0 0 1 .88.88L20 7.5l-1.22 2.62a1 1 0 0 1-.9.62H9.5V4Zm0 9.5v8H7.5v-6.94L9.5 7h8.28l.71 1.5H9.5Z',
  moreVert:
    'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  comment: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z',
  sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  replay: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z',
  volumeUp:
    'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volumeOff:
    'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
  subtitles:
    'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V6h16v12zM6 10h2v2H6zm0 4h8v2H6zm10 0h2v2h-2zm-6-4h8v2h-8z',
  settingsOutlined:
    'M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65A.488.488 0 0 0 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.566.566 0 0 0-.18-.03c-.17 0-.34.09-.43.25l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46a.5.5 0 0 0 .61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.06.02.12.03.18.03.17 0 .34-.09.43-.25l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zm-1.98-1.71c.04.31.05.52.05.73s-.02.43-.05.73l-.14 1.13.89.7 1.08.84-.7 1.21-1.27-.51-1.04-.42-.9.68c-.43.32-.84.56-1.25.73l-1.06.43-.16 1.13-.2 1.35h-1.4l-.19-1.35-.16-1.13-1.06-.43c-.43-.18-.83-.41-1.23-.71l-.91-.7-1.06.43-1.27.51-.7-1.21 1.08-.84.89-.7-.14-1.13c-.03-.31-.05-.54-.05-.74s.02-.43.05-.73l.14-1.13-.89-.7-1.08-.84.7-1.21 1.27.51 1.04.42.9-.68c.43-.32.84-.56 1.25-.73l1.06-.43.16-1.13.2-1.35h1.39l.19 1.35.16 1.13 1.06.43c.43.18.83.41 1.23.71l.91.7 1.06-.43 1.27-.51.7 1.21-1.07.85-.89.7.14 1.13zM12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
  theater: 'M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z',
  fullscreen: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
  fullscreenExit: 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z',
  skipNext: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  skipPrev: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
  pip: 'M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z',
  cast: 'M21 3H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm0-4v2c4.97 0 9 4.03 9 9h2c0-6.08-4.93-11-11-11z',
  chevronRight: 'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  chevronLeft: 'M14 6l-3.59 6 3.59 6-1.41 1.41L6.17 12l6.42-7.41z',
  arrowDropDown: 'M6 9l6 6 6-6H6z',
  close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  // Community-post composer + ask/send glyphs
  image:
    'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  poll: 'M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z',
  account:
    'M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.6 0-6.8 1.8-8.7 4.6a1 1 0 0 0 .84 1.4h11.72a1 1 0 0 0 .84-1.4C18.8 15.8 15.6 14 12 14Z',
  googleAccount:
    'M12 13.9v-3.72h9.36c.14.63.25 1.22.25 2.05 0 5.71-3.83 9.77-9.6 9.77C6.48 22 2 17.52 2 12S6.48 2 12 2c2.7 0 4.96.99 6.69 2.61l-2.84 2.76c-.72-.68-1.97-1.49-3.85-1.49-3.31 0-6.01 2.75-6.01 6.12s2.7 6.12 6.01 6.12c3.83 0 5.24-2.65 5.5-4.22H12z',
  switchAccount:
    'M4 4h12v2H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h11v2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm12.4 9.6 4.2-2.4a1 1 0 0 1 1 0l4.2 2.4a1 1 0 0 1 0 1.74l-4.2 2.4a1 1 0 0 1-1 0l-4.2-2.4a1 1 0 0 1 0-1.74ZM19 9v7h2V9h-2Zm2 7h-2v1.5a.5.5 0 0 0 1 0V16Z',
  family:
    'M9 11.5a3.5 3.5 0 1 0-3.5-3.5A3.5 3.5 0 0 0 9 11.5Zm7 0a3.5 3.5 0 1 0-3.5-3.5A3.5 3.5 0 0 0 16 11.5ZM9 13C5.9 13 3.4 14.7 2.6 17a1 1 0 0 0 .94 1.4h10.92a1 1 0 0 0 .94-1.4C14.6 14.7 12.1 13 9 13Zm7 0c-.4 0-.8 0-1.2.1.8.9 1.4 1.9 1.9 3a1 1 0 0 1-.8 1.4h3.36a1 1 0 0 0 .94-1.4C19.4 14.7 17.9 13 16 13Z',
  logout:
    'M5 11h7v2H5v3H3v-8a2 2 0 0 1 2-2h7v2H5v3Zm9.4-.3 4-2.3a1 1 0 0 1 1 .87l.5 2.6a1 1 0 0 1-1 1.13h-5.5a1 1 0 0 1-1-1.13l.5-2.6a1 1 0 0 1 2.5-1.57Z',
  shieldCheck:
    'M12 2a7 7 0 0 1 5 2l3 1v5c0 5-3.4 9.7-8 12-4.6-2.3-8-7-8-12V5l3-1a7 7 0 0 1 5-2Zm4.7 7.3-1.4-1.4-4.3 4.3-1.3-1.3-1.4 1.4 2.7 2.7 5.7-5.7Z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  translate:
    'M4 5h9v2H8.3a6.6 6.6 0 0 1-4.2 5.2l-.9-1.7a4.8 4.8 0 0 0 3-3.2H4V5Zm10.6 5 5.4 12h-2.1l-1.2-2.8h-4L11.5 22h-2.1L14.6 10Zm1.1 7.2-1.1-2.6-1.1 2.6h2.2Z',
  restricted:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z',
  globe:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 7h-3.6a15.7 15.7 0 0 0-1.3-4A8 8 0 0 1 18.9 9ZM12 4.04c1.2 1.2 2 3.1 2.3 4.96H9.7C10 7.14 10.8 5.24 12 4.04ZM5.1 9a8 8 0 0 1 4.9-4 15.7 15.7 0 0 0-1.3 4H5.1Zm-.1 2a8 8 0 0 0 2 5.3c.4.5.8 1 1.2 1.4a8 8 0 0 1-3.1-6.7Zm4-1H6.7a8 8 0 0 1 4.3-4.8c-.8 1.4-1.6 3-2 4.8Zm2 9.9c-1.2-1.2-2-3.1-2.3-5h4.6c-.3 1.9-1.1 3.8-2.3 5Zm2.3-7H9.7c.4-2.2 1.1-4.2 2.3-5.8 1.2 1.6 1.9 3.6 2.3 5.8Zm.7 4.8a15.7 15.7 0 0 0 1.3-4h3.6a8 8 0 0 1-4.9 4Z',
  keyboardFull:
    'M20 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm-9 3h2v2h-2V8Zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2Zm9 7H8v-2h8v2Zm0-4h-2v-2h2v2Zm0-3h-2V8h2v2Zm3 3h-2v-2h2v2Zm0-3h-2V8h2v2Z',
  help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 17h-2v-2h2v2Zm2.1-7.4c-.6.3-1.1.6-1.1 1.4h-2c0-1.7 1-2.4 1.9-2.9.5-.3.9-.5.9-1.1 0-.8-.7-1.3-1.5-1.3-.9 0-1.5.6-1.6 1.6H9.7c.2-2 1.7-3.2 3.6-3.2 1.9 0 3.4 1.2 3.4 3 0 1.3-.8 1.9-1.6 2.4Z',
  feedback: 'M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Zm-6 9H7v-2h7v2Zm-4-4H7V5h4v2Z',
  studio:
    'M12 2a7 7 0 0 1 7 7c0 2.3-1.2 4.3-3 5.6V17a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-2.4C6.2 13.3 5 11.3 5 9a7 7 0 0 1 7-7Zm0 2a5 5 0 0 0-5 5c0 1.7.9 3.2 2.3 4.1.4.3.7.8.7 1.3v2.6a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2.6c0-.5.3-1 .7-1.3A5 5 0 0 0 17 9a5 5 0 0 0-5-5Z',
  purchases:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm-3.5 4.2a3.5 3.5 0 0 1 3.5-3.5 3.5 3.5 0 0 1 3.5 3.5v.8H8.5v-.8Zm1.8 0h3.4a1.7 1.7 0 0 0-3.4 0Z',
  checklist: 'M3 5h2v2H3V5zm0 4h2v2H3V9zm0 4h2v2H3v-2zM7 5h14v2H7V5zm0 4h14v2H7V9zm0 4h14v2H7v-2z',
  video: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
  send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
  // All notifications vs personalized: distinct M3 bell glyphs (filled bell
  // for "All", bell + star badge for "Personalized", crossed bell for "None").
  bellFilled:
    'M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  bellPersonalized: [
    'M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2z',
    'M18 15v-4c0-2.4-1.1-4.4-2.8-5.5.2-.6.3-1.2.3-1.9 0-1.7-.7-3.3-1.9-4.4-.3-.3-.8-.3-1.1 0-.2.2-.2.5 0 .8C13 5.3 13.5 6.5 13.5 7.8c0 .5-.1 1-.2 1.4C11.2 8.4 9.5 7 7.5 6.6c-.9-.2-1.7.6-1.5 1.5.2.8.5 1.5 1 2.2V15l-2 2v1h11.3c.7-1 1.2-2.2 1.2-3z',
    'M20.5 2.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8.8-1.7z'
  ]
};

// Stateful icon pairs: first glyph = neutral, second = selected (CSS swaps
// them via aria-pressed). Both are Material icons: outline vs filled.
const ICON_STATES = {
  thumbUpPair: ['thumbUp', 'thumbUpFilled'],
  thumbDownPair: ['thumbDown', 'thumbDownFilled']
};

let currentCfg = {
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
};

let currentPlugins = [];
let rafId = 0;
let activeDrawerTab = 'appearance';
const newYearOverlay = createNewYearOverlay({
  getConfig: () => currentCfg,
  accentColor: () => {
    try {
      return getPaletteTokens(currentCfg).validHex || '#a8c7fa';
    } catch {
      return '#a8c7fa';
    }
  }
});
let iconObserver = null;
const activePluginCleanups = new Map();
const activePluginStyles = new Map();

// Clean Material Symbols Outlined geometry for the 4 notification-menu items.
// Stroke-based paths avoid the half-missing shapes caused by compound filled
// paths with holes; every glyph is complete and symmetric on the 24x24 grid.
const MENU_GLYPHS = {
  bellFilled: ['M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l2 2v1h-15v-1l2-2Z', 'M10 20.5a2 2 0 0 0 4 0'],
  bellPersonalized: [
    'M5.5 16.5V11a5.5 5.5 0 0 1 9.2-4.1',
    'M16.5 8.7v7.8l2 2v1h-15v-1l2-2V11c0-1 .2-1.9.5-2.7',
    'M10 20.5a2 2 0 0 0 4 0',
    'M18.5 2.5l.75 1.75L21 5l-1.75.75L18.5 7.5l-.75-1.75L16 5l1.75-.75L18.5 2.5Z'
  ],
  bellOff: [
    'M16.5 12.2V11a5.5 5.5 0 0 0-8.9-4.3',
    'M8.5 9.3v7.2l-2 2v1h11.8',
    'M16.5 16.6l2 1.9v1h-12',
    'M10 20.5a2 2 0 0 0 4 0',
    'M3.5 3.5l17 17'
  ],
  personRemove: [
    'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M3 20v-.5c0-3.1 2.7-5.2 6-5.2.8 0 1.5.1 2.2.4',
    'M16 14.5l5 5',
    'M21 14.5l-5 5'
  ]
};

function createMenuSvgIcon(key, size) {
  // Expressive menu rows use the same official font glyphs as buttons.
  if (isExpressiveTheme(currentCfg.theme) && EXP_GLYPH_NAMES[key]) {
    const glyph = document.createElement('span');
    glyph.className = 'm3-yt-icon m3-exp-glyph';
    glyph.dataset.m3IconKey = key;
    glyph.dataset.m3IconSet = 'expressive';
    glyph.dataset.expGlyph = key;
    glyph.setAttribute('aria-hidden', 'true');
    glyph.style.fontSize = `${size}px`;
    glyph.textContent = EXP_GLYPH_NAMES[key];
    return glyph;
  }
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('m3-yt-icon', 'm3-icon-stroke');
  svg.dataset.m3IconKey = key;
  for (const d of MENU_GLYPHS[key] || MENU_GLYPHS.bellFilled) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

function createSvgIcon(name, size) {
  // Expressive theme swaps in the official Material Symbols Rounded glyphs
  // (lib/expressive-icons.js EXP_GLYPH_NAMES + bundled variable font);
  // every host is re-stamped by the observer when the theme changes.
  // Classic Material You always renders its original SVG paths below.
  if (isExpressiveTheme(currentCfg.theme) && EXP_GLYPH_NAMES[name]) {
    const glyph = document.createElement('span');
    glyph.className = 'm3-yt-icon m3-exp-glyph';
    glyph.dataset.m3IconSet = 'expressive';
    glyph.dataset.expGlyph = name;
    glyph.setAttribute('aria-hidden', 'true');
    glyph.style.fontSize = `${size}px`;
    glyph.textContent = EXP_GLYPH_NAMES[name];
    return glyph;
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('m3-yt-icon');

  if (name === 'shorts') {
    const body = document.createElementNS(SVG_NS, 'path');
    body.setAttribute('d', ICONS.shortsBody);
    const play = document.createElementNS(SVG_NS, 'path');
    play.setAttribute('d', ICONS.shortsPlay);
    play.classList.add('m3-shorts-cutout');
    svg.append(body, play);
    return svg;
  }

  const def = ICONS[name] || ICONS.gear;
  const items = typeof def === 'string' ? [def] : Array.isArray(def) ? def : def.paths || [];
  let parent = svg;
  if (def && typeof def === 'object' && !Array.isArray(def) && def.transform) {
    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('transform', def.transform);
    svg.appendChild(group);
    parent = group;
  }
  for (const item of items) {
    if (typeof item === 'string') {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', item);
      parent.appendChild(path);
    } else if (item && item.circle) {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', String(item.circle[0]));
      circle.setAttribute('cy', String(item.circle[1]));
      circle.setAttribute('r', String(item.circle[2]));
      parent.appendChild(circle);
    }
  }
  return svg;
}

function detectIconKey(entry) {
  const label = (
    entry.getAttribute('aria-label') ||
    entry.querySelector('a')?.getAttribute('title') ||
    entry.textContent ||
    ''
  )
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

  // Whole-word matches only (unicode-aware: \b does not cover Cyrillic):
  // substring checks made "YouTube Premium" (startsWith "you") and words
  // containing "вы" steal the library icon.
  const hasWord = (w) =>
    new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(label);
  const startsWord = (w) => new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u').test(label);
  if (hasWord('главная') || startsWord('home')) return 'home';
  if (hasWord('shorts')) return 'shorts';
  if (startsWord('вы') || startsWord('you') || hasWord('библиотека')) return 'library';
  if (hasWord('подписки') || hasWord('subscriptions')) return 'subscriptions';
  if (hasWord('понравившиеся') || startsWord('liked')) return 'liked';
  if (label.startsWith('ваши видео') || label.startsWith('your videos')) return 'yourVideos';
  if (hasWord('история') || startsWord('history')) return 'history';
  if (hasWord('плейлисты') || startsWord('playlists')) return 'playlist';
  if (label.startsWith('смотреть позже') || label.startsWith('watch later')) return 'later';
  if (hasWord('скачанные') || startsWord('downloads')) return 'download';
  if (hasWord('premium')) return 'premium';
  if (label.startsWith('youtube music')) return 'musicApp';
  if (label.startsWith('youtube детям') || label.startsWith('youtube kids')) return 'kids';
  if (hasWord('labs')) return 'labs';
  if (hasWord('фильмы') || hasWord('movies') || hasWord('films')) return 'films';
  if (hasWord('музыка') || hasWord('music')) return 'music';
  if (hasWord('хит-парады') || startsWord('trending') || hasWord('charts')) return 'charts';
  if (hasWord('видеоигры') || startsWord('gaming')) return 'gaming';
  if (hasWord('игротека') || startsWord('playables')) return 'playables';
  if (hasWord('спонсорство') || startsWord('sponsorships')) return 'sponsor';
  if (startsWord('развернуть') || label.startsWith('show more')) return 'expandMore';
  if (startsWord('свернуть') || label.startsWith('show less')) return 'expandLess';
  if (startsWord('ещё') || startsWord('more')) return 'more';
  return null;
}

function getActionLabel(btn) {
  return (
    btn.getAttribute('aria-label') ||
    btn.getAttribute('data-title-no-tooltip') ||
    btn.getAttribute('title') ||
    btn.textContent ||
    ''
  )
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

// Icons inside buttons (masthead, watch actions, quick actions, Shorts bar).
// Order matters: "не нравится" must be tested before "нравится".
function detectButtonIconKey(btn) {
  const label = getActionLabel(btn);
  if (!label) return null;
  const has = (re) => re.test(label);
  // Avatar-menu / Google-account sheet labels (checked before generic words)
  if (has(/аккаунт google|google account/)) return 'googleAccount';
  if (has(/сменить аккаунт|switch account/)) return 'switchAccount';
  if (has(/семейный центр|family center/)) return 'family';
  if (has(/^выйти|log out|sign out/)) return 'logout';
  if (has(/творческая студия|youtube studio/)) return 'studio';
  if (has(/покупки и платные подписки|purchases and subscriptions/)) return 'purchases';
  if (has(/ваши данные на youtube|your data on youtube/)) return 'shieldCheck';
  if (has(/тема:|theme:/)) return 'moon';
  if (has(/язык интерфейса|interface language/)) return 'translate';
  if (has(/безопасный режим|restricted mode/)) return 'restricted';
  if (has(/^страна:|^country:/)) return 'globe';
  if (has(/быстрые клавиши|keyboard shortcuts/)) return 'keyboardFull';
  if (has(/скоро|скорости|playback speed/)) return 'play';
  if (has(/качество|quality/)) return 'settingsOutlined';
  if (has(/субтитр|subtitles/)) return 'subtitles';
  if (has(/настройки|settings/)) {
    // Avatar-menu «Настройки» is a real settings row; the subscribe bell's
    // descriptive label («…нажмите, чтобы изменить настройки») is not.
    if (!has(/уведомлен|notification/)) return 'settingsOutlined';
  }
  if (has(/жалобы|report a problem|complaints?/)) return 'flag';
  if (has(/справка|help$|^help\b/)) return 'help';
  if (has(/отправить отзыв|send feedback/)) return 'feedback';
  // Toggle buttons flip their aria-label to the undo verb when pressed:
  // a pressed like reads "Больше не нравится" and a pressed dislike reads
  // "Больше нравится" — the opposite glyph of what the words say.
  if (has(/^больше не нравит|^больше не понравил|^(unlike|remove like|undo like)\b/)) return 'thumbUpPair';
  if (has(/^больше нравит|^больше понравил/)) return 'thumbDownPair';
  if (has(/не нравится|дизлайк|dislike/)) return 'thumbDownPair';
  if (has(/нравится|лайк|\blike\b/)) return 'thumbUpPair';
  if (has(/приостановить|pause/)) return 'pause';
  if (has(/воспроизвести|^\s*play\b/)) return 'play';
  if (has(/включить звук|unmute/)) return 'volumeUp';
  if (has(/выключить звук|отключить звук|\bmute\b/)) return 'volumeOff';
  if (has(/ремикс|remix/)) return 'replay';
  if (has(/предыдущ|previous/)) return 'expandLess';
  if (has(/следующее видео|next video/)) return 'expandMore';
  if (has(/меню действий|comment actions/)) return 'moreVert';
  if (has(/Добавить в очередь|add to queue|очередь|queue/)) return 'queue';
  if (has(/не интересует|not interested/)) return 'notInterested';
  if (has(/не рекомендовать видео с этого канала|don't recommend this channel|не рекомендовать канал/))
    return 'notInterested';
  if (has(/пожаловаться|\breport\b/)) return 'flag';
  if (has(/пожаловаться|\breport\b/)) return 'flag';
  if (has(/поделиться|\bshare\b/)) return 'shareFilled';
  if (has(/задавайте вопросы|задать вопросы|спросить|ask/)) return 'sparkle';
  if (has(/спасибо|thanks|поддержать автора/)) return 'favorite';
  if (has(/смотреть позже|watch later|later/)) return 'later';
  if (has(/добавить в очередь|add to queue|очередь/)) return 'queue';
  if (has(/не интересует|not interested/)) return 'notInterested';
  if (has(/не рекомендовать|don't recommend/)) return 'notInterested';
  if (has(/пожаловаться|\breport\b/)) return 'flag';
  if (has(/добавить в плейлист|сохранить|save to|playlist/)) return 'playlistAdd';
  if (has(/поделиться|\bshare\b/)) return 'share';
  if (has(/скачать|download/)) return 'download';
  if (has(/комментар|\bcomments?\b/)) return 'comment';
  // Account sheet rows with plain labels (Expressive set covers them too)
  if (has(/аккаунт google|google account/)) return 'googleAccount';
  if (has(/семейный центр|family center/)) return 'family';
  if (has(/^выйти|log out|sign out/)) return 'logout';
  if (has(/творческая студия|youtube studio/)) return 'studio';
  if (has(/покупки и платные подписки|purchases and subscriptions/)) return 'purchases';
  if (has(/ваши данные на youtube|your data on youtube/)) return 'shieldCheck';
  if (has(/быстрые клавиши|keyboard shortcuts/)) return 'keyboardFull';
  if (has(/^ещё|^еще|другие действия|дополнительн|\bmore\b/)) return 'moreVert';
  if (has(/не получаете уведомлен|отключ\p{L}* уведомлен|notifications off/iu)) return 'bellOff';
  if (has(/уведомлен|notification/)) {
    // The subscribe bell's aria-label ends with «нажмите, чтобы изменить
    // настройки» — settings is a substring there, not the glyph. Bell wins.
    return 'bellFilled';
  }
  if (has(/голосовой поиск|voice search|голосом/)) return 'mic';
  if (has(/^поиск|^search|искать/)) return 'search';
  if (has(/^создать|^create/)) return 'add';
  if (has(/настройки|settings/)) return 'settingsOutlined';
  if (has(/^закрыть|^\s*close\b/)) return 'close';
  if (has(/субтитр|closed caption|\bcc\b/)) return 'subtitles';
  if (has(/изображение|image/)) return 'image';
  if (has(/опрос|poll/)) return 'poll';
  if (has(/викторин|quiz/)) return 'checklist';
  if (has(/^видео$|video post|добавить видео/)) return 'video';
  if (has(/^отправить|send/)) return 'send';
  if (has(/^гид|^guide|^меню|^menu/)) return 'menu';
  if (has(/сортировать|sort by/)) return 'sort';
  return null;
}

function buildIconNodes(key) {
  const pair = ICON_STATES[key];
  if (pair) {
    const off = createSvgIcon(pair[0], 24);
    off.dataset.m3IconKey = key;
    off.classList.add('m3-icon-off');
    off.dataset.m3IconVariant = pair[0];
    const on = createSvgIcon(pair[1], 24);
    on.dataset.m3IconKey = key;
    on.classList.add('m3-icon-on');
    on.dataset.m3IconVariant = pair[1];
    return [off, on];
  }
  const svg = createSvgIcon(key, 24);
  svg.dataset.m3IconKey = key;
  return [svg];
}

function iconNodesMatch(nodes, key) {
  const want = ICON_STATES[key] ? 2 : 1;
  if (nodes.length !== want) return false;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!n.matches || !n.matches(':is(svg,span).m3-yt-icon')) return false;
    if (n.dataset.m3IconKey && n.dataset.m3IconKey !== key) return false;
    if (!n.dataset.m3IconKey && n.dataset.expGlyph && n.dataset.expGlyph !== key) return false;
    // Re-stamp when the icon set changes (classic <-> expressive).
    const wantSet = isExpressiveTheme(currentCfg.theme) ? 'expressive' : '';
    if ((n.dataset.m3IconSet || '') !== wantSet) return false;
    if (want === 2) {
      const pair = ICON_STATES[key];
      if (n.dataset.m3IconVariant !== pair[i]) return false;
    }
  }
  return true;
}

// Replace host content with M3 svg(s); idempotent via data attributes so it
// re-applies when YouTube re-stamps its own icon (Polymer re-render).
function replaceIconHost(host, key) {
  const own = [...host.children];
  // If Polymer re-stamped a native svg alongside ours, host.children holds
  // both; treating that as "already replaced" left a doubled glyph visible.
  const nativeLeft = own.some((n) => n.matches?.('svg:not(.m3-yt-icon)'));
  if (
    !nativeLeft &&
    host.dataset.m3IconKey === key &&
    host.dataset.m3IconMode === 'replace' &&
    iconNodesMatch(own, key)
  )
    return;
  host.replaceChildren(...buildIconNodes(key));
  host.dataset.m3IconKey = key;
  host.dataset.m3IconMode = 'replace';
}

// Keep YouTube's animated/lottie node in place (its JS holds references to it)
// but hide it with CSS and show our M3 glyph(s) instead.
function overlayIconHost(host, key) {
  const own = [...host.children].filter((el) => el.matches(':is(svg,span).m3-yt-icon.m3-icon-overlay'));
  if (host.dataset.m3IconKey === key && host.dataset.m3IconMode === 'overlay' && iconNodesMatch(own, key)) return;
  for (const el of own) el.remove();
  // Polymer wraps may contain a second identical host (nested spec slots);
  // drop any stale overlay pair elsewhere in the same button so exactly one
  // pair survives (double pairs read as bold/flickery glyphs).
  const btn = host.closest('button, a[role="button"]');
  if (btn && btn !== host) {
    for (const staleHost of btn.querySelectorAll('[data-m3-icon-mode="overlay"]')) {
      if (staleHost === host) continue;
      for (const el of staleHost.querySelectorAll(':scope > :is(svg,span).m3-yt-icon.m3-icon-overlay')) el.remove();
      staleHost.removeAttribute('data-m3-icon-key');
      staleHost.removeAttribute('data-m3-icon-mode');
    }
  }
  const nodes = buildIconNodes(key);
  for (const n of nodes) n.classList.add('m3-icon-overlay');
  host.append(...nodes);
  host.dataset.m3IconKey = key;
  host.dataset.m3IconMode = 'overlay';
}

function pickButtonIconHost(btn) {
  // Prefer the innermost Polymer icon-shape wrapper (fixed 24x24, fill
  // currentColor); skip image/avatar wrappers. Never pick the secondary-icon
  // slot (chevron): the subscription bell toggle keeps its native lottie bell
  // in the primary slot and an empty secondary slot, and replacing the
  // secondary one rendered two bells side by side.
  const divs = [...btn.querySelectorAll('.yt-icon-shape > div')].filter(
    (d) => !d.closest('.ytSpecButtonShapeNextSecondaryIcon') && !d.querySelector('img, yt-img-shadow')
  );
  if (divs.length) {
    // Watch-page like/dislike render through yt-animated-icon (lottie): its
    // JS re-stamps the svg and fights a replace-mode host, which is exactly
    // why pressed likes looked like a bare accent circle. Overlay keeps the
    // native node alive-but-hidden and our glyph paints on top.
    const animated = divs[0].closest('yt-animated-icon');
    return { host: divs[0], mode: animated ? 'overlay' : 'replace' };
  }

  // Newer view-models stamp a bare leading <svg> next to the label (home tile
  // menus, avatar sheet, Shorts sheet). That svg can be the visible output of
  // a lottie/animated host: replacing its parent destroys the node Polymer
  // animates and it repaints over us. Overlay the spec icon slot instead so
  // the native graph stays intact under our glyph.
  const spec = btn.querySelector('.ytSpecButtonShapeNextIcon');
  if (spec) return { host: spec, mode: 'overlay' };

  // Sheet list items carry their glyph in a dedicated image column.
  const imageDiv = btn.querySelector('.ytListItemViewModelImage span.yt-icon-shape > div');
  if (imageDiv) return { host: imageDiv, mode: 'replace' };
  return null;
}

// Inline hover-preview, Shorts and avatar/sheet menus stamp icon SVG inline
// through a shared list-item renderer that carries NO m3 class: unclaimed
// native glyphs remain white YouTube paths. Route those list items through
// resolveIcon + the standard replace-icon-host path so every menu item gets
// our M3 glyph instead of YouTube's outline set.
const BUTTON_ICON_SELECTOR = [
  `:is(${selectorFor('masthead')}) button`,
  `:is(${selectorFor('masthead')}) a[role="button"]`,
  selectorFor('notificationsButton'),
  'ytd-watch-metadata #actions button',
  'ytd-watch-metadata #actions a',
  'ytd-watch-metadata #subscribe-button button',
  'ytd-watch-metadata #subscribe-button a',
  'ytd-watch-metadata #sponsor-button button',
  'ytd-watch-metadata #sponsor-button a',
  'yt-player-quick-action-buttons button',
  'reel-action-bar-view-model button',
  'reel-action-bar-view-model a',
  'ytd-reel-player-overlay-renderer #actions button',
  'ytd-comments-header-renderer button',
  'ytd-shorts button',
  'ytd-reel-player-overlay-renderer button',
  'ytd-comment-engagement-bar button',
  'ytd-comment-engagement-bar-view-model button',
  'ytd-comment-action-buttons-renderer button',
  'ytd-comment-thread-renderer button',
  'ytd-comment-renderer button',
  'ytd-simple-menu-header-renderer a',
  'ytd-simple-menu-header-renderer button',
  'ytd-live-chat-header-renderer button',
  'ytd-live-chat-frame button',
  'ytd-multi-page-menu-renderer yt-list-item-view-model',
  'ytd-multi-page-menu-renderer ytd-compact-link-renderer',
  'ytd-multi-page-menu-renderer button',
  'tp-yt-iron-dropdown yt-list-item-view-model',
  'tp-yt-iron-dropdown ytd-menu-service-item-renderer',
  'tp-yt-iron-dropdown ytd-menu-navigation-item-renderer',
  // Shorts + avatar menu + home tile menus use list-view-model items
  'ytd-reel-player-overlay-renderer yt-list-item-view-model',
  'ytd-shorts yt-list-item-view-model',
  // Inline hover preview controls (mute with crossed-out speaker, captions)
  'button.ytmMuteButtonButton',
  'button.ytmClosedCaptioningButtonButton',
  '.ytdVolumeControlsMuteIconButton',
  '.ytInlinePlayerControlsTopRightControls button'
].join(', ');

// Fast path for the controls users touch first: watch/Shorts like+dislike
// and the Shorts comment button. Comment engagement buttons are stamped by
// the full sweep only — running both paths double-stamped them (replace +
// overlay pairs competing, glyph flicker and dead-feeling clicks).
function replacePriorityIcons() {
  const roots = [
    'ytd-watch-metadata #actions',
    'segmented-like-dislike-button-view-model',
    'reel-action-bar-view-model',
    'ytd-reel-player-overlay-renderer'
  ];
  const seen = new Set();
  for (const rootSel of roots) {
    for (const root of document.querySelectorAll(rootSel)) {
      for (const btn of root.querySelectorAll('button, a[role="button"]')) {
        if (seen.has(btn)) continue;
        seen.add(btn);
        const label = getActionLabel(btn);
        if (!label) continue;
        const quick = /нравит|like|dislike|коммент|comment|подели|share|подпис|subscribe/i.test(label);
        if (!quick) continue;
        let key = null;
        if (btn.closest('like-button-view-model')) key = 'thumbUpPair';
        else if (btn.closest('dislike-button-view-model')) key = 'thumbDownPair';
        else key = detectButtonIconKey(btn);
        if (!key) continue;
        const picked = pickButtonIconHost(btn);
        if (!picked) continue;
        if (picked.mode === 'replace') replaceIconHost(picked.host, key);
        else overlayIconHost(picked.host, key);
      }
    }
  }
}

function replaceButtonIconsWithM3() {
  const buttons = document.querySelectorAll(BUTTON_ICON_SELECTOR);
  for (const btn of buttons) {
    if (btn.closest('#yt-mod-m3-drawer, #yt-mod-m3-plugins-drawer, #yt-mod-m3-fallback-rail')) continue;
    // Self-heal pages stamped by the older picker: our glyph must never sit
    // in the secondary (chevron) slot next to the native primary icon.
    // Exception: the subscription bell's secondary slot IS the chevron we
    // install on purpose (ensureSecondaryBellChevron) — never strip it here.
    if (!btn.closest('#notification-preference-button')) {
      for (const stale of btn.querySelectorAll('.ytSpecButtonShapeNextSecondaryIcon :is(svg,span).m3-yt-icon')) {
        stale.remove();
      }
    }
    // Structure beats the aria-label for like/dislike: YouTube flips that
    // label to the undo verb on press ("Больше не нравится" on a liked
    // comment), which re-detects as the opposite thumb. The view-model
    // wrapper never changes, so trust it when present.
    let key = null;
    if (btn.closest('like-button-view-model')) key = 'thumbUpPair';
    else if (btn.closest('dislike-button-view-model')) key = 'thumbDownPair';
    else if (btn.matches('.ytmMuteButtonButton, .ytdVolumeControlsMuteIconButton')) {
      // Shorts / inline-preview labels name a state, not the button glyph:
      // YouTube's Shorts mute reads "Включить звук (M)" while muted and
      // "Отключить звук (M)" while playing — never the current look. Trust
      // the <video> element (muted → crossed-out speaker, playing → speaker),
      // falling back to the inverted action label only without an element.
      const scope = btn.closest('ytd-reel-video-renderer') || document;
      const vid = scope.querySelector?.('video');
      if (vid) key = vid.muted || vid.volume === 0 ? 'volumeOff' : 'volumeUp';
      else key = /включить звук|unmute/i.test(getActionLabel(btn)) ? 'volumeOff' : 'volumeUp';
    } else if (btn.matches('.ytmClosedCaptioningButtonButton')) {
      key = 'subtitles';
    } else key = detectButtonIconKey(btn);
    if (!key) continue;
    // Fullscreen quick actions use filled M3 glyphs to match the solid
    // player controls, instead of the outlined watch-page icons.
    if (btn.closest('yt-player-quick-action-buttons')) {
      const filled = {
        thumbUpPair: 'thumbUpFilled',
        thumbDownPair: 'thumbDownFilled',
        comment: 'commentFilled',
        share: 'shareFilled'
      };
      key = filled[key] || key;
    }
    // Comment engagement buttons (watch + Shorts sheets): their native
    // svg sits in a 100% div Polymer re-stamps on state changes. Overlay
    // mode keeps that node alive and guarantees exactly one glyph pair.
    if (
      btn.closest('ytd-comment-engagement-bar') ||
      btn.closest('ytd-comment-engagement-bar-view-model') ||
      btn.closest('comment-engagement-bar-view-model')
    ) {
      const pickedC = pickButtonIconHost(btn);
      if (pickedC) overlayIconHost(pickedC.host, key);
      continue;
    }
    const picked = pickButtonIconHost(btn);
    if (!picked) continue;
    if (picked.mode === 'replace') {
      // A previous overlay (applied before Polymer stamped the native icon
      // wrapper) would hide/duplicate this fresh wrapper; clear it first.
      const spec = btn.querySelector('.ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"]');
      if (spec && spec !== picked.host) {
        for (const el of spec.querySelectorAll(':scope > :is(svg,span).m3-yt-icon.m3-icon-overlay')) el.remove();
        spec.removeAttribute('data-m3-icon-key');
        spec.removeAttribute('data-m3-icon-mode');
      }
      replaceIconHost(picked.host, key);
      // Polymer's inline <svg> root carries width/height; our M3 glyph is
      // normalized again by replaceIconHost via iconNodesMatch on later
      // passes, so a single stray native root never survives a re-stamp.
    } else {
      overlayIconHost(picked.host, key);
    }
  }
}

// The input-tools keyboard button is a raster <img> (tia.png); swap it for a
// Material keyboard glyph.
function replaceSearchKeyboardIcon() {
  const buttons = document.querySelectorAll('button.ytdTextInputAssistantButton');
  for (const btn of buttons) {
    const own = btn.querySelector(':scope > :is(svg,span).m3-yt-icon[data-m3-icon-key="keyboard"]');
    if (own && btn.children.length === 1) continue;
    const svg = createSvgIcon('keyboard', 20);
    svg.dataset.m3IconKey = 'keyboard';
    btn.replaceChildren(svg);
  }
}

const PLAYER_ICONS = [
  {
    sel: '.ytp-play-button',
    kind: 'states',
    icons: [
      ['play', 'm3-pi-play'],
      ['pause', 'm3-pi-pause'],
      ['replay', 'm3-pi-replay']
    ],
    state: (btn, player) => {
      const cl = player.classList;
      if (cl.contains('ended-mode') || cl.contains('ytp-ended-mode')) return 'replay';
      if (/повторить|replay/i.test(getActionLabel(btn))) return 'replay';
      if (cl.contains('playing-mode') || cl.contains('ytp-playing-mode') || cl.contains('buffering-mode'))
        return 'pause';
      return 'play';
    }
  },
  { sel: '.ytp-large-play-button', kind: 'single', icon: 'play' },
  { sel: '.ytp-prev-button', kind: 'single', icon: 'skipPrev' },
  { sel: '.ytp-next-button', kind: 'single', icon: 'skipNext' },
  {
    sel: '.ytp-volume-icon',
    kind: 'states',
    icons: [
      ['volumeUp', 'm3-pi-a'],
      ['volumeOff', 'm3-pi-b']
    ],
    state: (btn, player) => {
      // The watch player's own label flips with the action, same trap as
      // Shorts: a muted player's volume icon reads "Unmute …". Read the
      // player element instead of trusting aria-label.
      const vid = player?.querySelector('video');
      if (vid) return vid.muted || vid.volume === 0 ? 'b' : 'a';
      return /включить звук|unmute/i.test(getActionLabel(btn)) ? 'b' : 'a';
    }
  },
  { sel: '.ytp-subtitles-button', kind: 'single', icon: 'subtitles' },
  { sel: '.ytp-settings-button', kind: 'single', icon: 'settingsOutlined' },
  { sel: '.ytp-size-button', kind: 'single', icon: 'theater' },
  {
    sel: '.ytp-fullscreen-button',
    kind: 'states',
    icons: [
      ['fullscreen', 'm3-pi-a'],
      ['fullscreenExit', 'm3-pi-b']
    ],
    state: (btn, player) =>
      /выйти|exit/i.test(getActionLabel(btn)) || player.classList.contains('ytp-fullscreen') ? 'b' : 'a'
  },
  { sel: '.ytp-pip-button', kind: 'single', icon: 'pip' },
  { sel: '.ytp-remote-button', kind: 'single', icon: 'cast' },
  { sel: '.ytp-expand-right-bottom-section-button', kind: 'single', icon: 'chevronRight' }
];

// Player chrome: keep YouTube's own <svg> in place (its player JS swaps paths
// on state changes) but hide it via CSS and center our overlay glyph on top.
function replacePlayerIconsWithM3() {
  // Watch player and inline feed preview players share .html5-video-player;
  // both get the same M3 control glyphs.
  for (const player of document.querySelectorAll('.html5-video-player')) {
    for (const spec of PLAYER_ICONS) {
      const btn = player.querySelector(spec.sel);
      if (!btn) continue;
      const sig = spec.kind === 'single' ? `s:${spec.icon}` : `t:${spec.icons.map((i) => i[0]).join(',')}`;
      const wantCount = spec.kind === 'single' ? 1 : spec.icons.length;
      const own = [...btn.children].filter((el) => el.matches(':is(svg,span).m3-player-icon'));
      if (btn.dataset.m3PlayerIconSig !== sig || own.length !== wantCount) {
        for (const el of own) el.remove();
        if (spec.kind === 'single') {
          const svg = createSvgIcon(spec.icon, 24);
          svg.classList.add('m3-player-icon', 'm3-pi-single');
          btn.appendChild(svg);
        } else {
          spec.icons.forEach(([iconKey, cls], i) => {
            const svg = createSvgIcon(iconKey, 24);
            svg.classList.add('m3-player-icon', cls, i === 0 ? 'm3-pi-a' : 'm3-pi-b');
            btn.appendChild(svg);
          });
        }
        btn.dataset.m3PlayerIconSig = sig;
      }
      if (spec.kind === 'states') {
        const st = spec.state(btn, player);
        if (btn.dataset.m3PlayerState !== st) btn.dataset.m3PlayerState = st;
      }
    }
  }
}

let iconSyncRaf = 0;
let iconListenersBound = false;
let iconPassScheduled = false;
let iconPassTimer = 0;
// One coalesced icon pass. rAF alone starves while the window is occluded
// (document.hidden) — likes/dislikes then sit un-stamped for seconds — so a
// 60ms timeout races the frame and guarantees the pass runs either way.
function scheduleIconSync() {
  if (iconPassScheduled) return;
  iconPassScheduled = true;
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    iconPassScheduled = false;
    clearTimeout(iconPassTimer);
    try {
      if (isMaterialTheme(currentCfg)) {
        ensureAvatarClipDefs();
        // Priority pass first (likes/comments/Shorts), then the full sweep.
        // A fresh comments sheet stamps ~100 buttons; doing the whole page
        // first delayed visible icons by hundreds of ms. Deferred work runs
        // on the next frame so first paint after a Shorts scroll is instant.
        replacePriorityIcons();
        replaceYouTubeIconsWithM3();
        stampEmptyYtIcons();
        replaceYouTubeLogoWithM3();
        syncFallbackRail();
        scheduleDeferredStyles();
      }
      syncShortsOrnaments();
      cleanVideoAds();
    } catch {
      // The ensure pass on navigation retries.
    }
  };
  iconSyncRaf = requestAnimationFrame(fire);
  iconPassTimer = setTimeout(fire, 60);
}

let deferredStylesScheduled = false;
// Tinting/ornaments touch style on many nodes; keep them off the priority
// path so Shorts scrolling paints icons first, chrome catches up next frame.
function scheduleDeferredStyles() {
  if (deferredStylesScheduled) return;
  deferredStylesScheduled = true;
  const run = () => {
    deferredStylesScheduled = false;
    try {
      tintPopups();
    } catch {}
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 120 });
  else setTimeout(run, 16);
}

// Clicking a video tile's "⋮" must never leave the notifications dropdown
// open alongside the tile menu: close any other visible popup first, using
// Polymer's own close() so its overlay manager stays in sync.
function closeStalePopupsOnTileMenu(ev) {
  const target = ev.target instanceof Element ? ev.target : null;
  const btn = target ? target.closest('button, [role="button"]') : null;
  if (!btn) return;
  if (
    !btn.closest(
      'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model, ytd-grid-video-renderer'
    )
  )
    return;
  const label = getActionLabel(btn);
  if (!/^ещё|^еще|^more\b|другие действия|меню действий|more actions/i.test(label)) return;
  for (const dd of queryAll(document, 'ironDropdown')) {
    if (dd.getAttribute('aria-hidden') === 'true' || !dd.getClientRects().length) continue;
    if (dd.contains(btn)) continue;
    if (typeof dd.close === 'function') dd.close();
    else dd.setAttribute('aria-hidden', 'true');
  }
}

function ensureIconListeners() {
  if (iconListenersBound) return;
  iconListenersBound = true;
  document.addEventListener(
    'click',
    (ev) => {
      try {
        closeStalePopupsOnTileMenu(ev);
      } catch {}
      scheduleIconSync();
    },
    true
  );
  document.addEventListener('keydown', scheduleIconSync, true);
  document.addEventListener('fullscreenchange', scheduleIconSync, true);
  window.addEventListener('resize', scheduleIconSync, { passive: true });
  // Right click sweeps away the snow accumulated at the bottom of the screen,
  // without suppressing YouTube's own context menu.
  document.addEventListener(
    'contextmenu',
    () => {
      if (currentCfg.newYear !== false && !currentCfg.reduceMotion) newYearOverlay.clearDrifts();
    },
    true
  );
}

// Popup menu items (subscription bell menu, watch "..." menu, ...) keep
// YouTube's native glyphs unless replaced like button icons.
function detectMenuIconKey(item) {
  const label = (item.textContent || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!label) return null;
  if (/отменить подписку|unsubscribe/.test(label)) return 'personRemove';
  if (/никакие|no notifications|notifications off/.test(label)) return 'bellOff';
  if (/на основе предпочтений|personalized/.test(label)) return 'bellPersonalized';
  if (/уведомл|notification/.test(label)) return 'bellFilled';
  if (label === 'все' || label.startsWith('все ') || /^all\b/.test(label)) return 'bellFilled';
  // Account sheet rows carry their labels in the item text; getActionLabel
  // only reads aria/title, so check the plain text first for those rows.
  if (/аккаунт google|google account/.test(label)) return 'googleAccount';
  if (/сменить аккаунт|switch account/.test(label)) return 'switchAccount';
  if (/семейный центр|family center/.test(label)) return 'family';
  if (/^выйти|log out|sign out/.test(label)) return 'logout';
  if (/творческая студия|youtube studio/.test(label)) return 'studio';
  if (/покупки и платные подписки|purchases and subscriptions/.test(label)) return 'purchases';
  if (/ваши данные на youtube|your data on youtube/.test(label)) return 'shieldCheck';
  if (/быстрые клавиши|keyboard shortcuts/.test(label)) return 'keyboardFull';
  if (/настройки|settings/.test(label) && !/уведомлен|notification/.test(label)) return 'settingsOutlined';
  if (/справка|help/.test(label)) return 'help';
  if (/отправить отзыв|send feedback/.test(label)) return 'feedback';
  return detectButtonIconKey(item) || detectIconKey(item);
}

function replaceMenuIconsWithM3() {
  if (!isMaterialTheme(currentCfg) && currentCfg.theme !== 'default') return;
  const items = document.querySelectorAll(
    'ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, ytd-compact-link-renderer'
  );
  for (const item of items) {
    const key = detectMenuIconKey(item);
    if (!key) continue;
    const shape =
      item.querySelector('.yt-icon-shape > div') ||
      item.querySelector('#content-icon yt-icon') ||
      item.querySelector('#endpoint yt-icon') ||
      // Polymer sometimes leaves an EMPTY span.yt-icon-shape (iconset not
      // ready): the bell menu then renders text with NO icon at all. Stamp
      // our glyph straight into that empty span instead of skipping.
      item.querySelector('span.yt-icon-shape');
    if (!shape) continue;
    // `<yt-icon>` hosts stamp the glyph into its inner div/span; replace there.
    const shapeHost = shape.tagName && shape.tagName.toLowerCase() === 'yt-icon' ? (shape.querySelector(':scope > div') || shape.querySelector(':scope > span') || shape) : shape;
    // Avatar rows use an <img> in #content-icon; only swap SVG/glyph hosts.
    if (shapeHost.querySelector && shapeHost.querySelector('img') && !shapeHost.querySelector(':is(svg,span).m3-yt-icon')) continue;
    // Only the 4 notification-menu items use the redesigned M3 stroke glyphs;
    // all other menu items keep YouTube's native icons in the Default theme.
    // Expressive replaces every menu glyph with its from-scratch set.
    if (!MENU_GLYPHS[key] && !(isExpressiveTheme(currentCfg.theme) && EXP_MENU_KEYS.includes(key))) continue;
    const own = [...shapeHost.children];
    const wantSet = isExpressiveTheme(currentCfg.theme) ? 'expressive' : '';
    if (
      shapeHost.dataset.m3IconKey === key &&
      shapeHost.dataset.m3IconMode === 'menu-stroke' &&
      own.length === 1 &&
      own[0].matches(':is(svg,span).m3-yt-icon') &&
      (own[0].dataset.m3IconSet || '') === wantSet &&
      (own[0].dataset.m3IconKey === key || own[0].dataset.expGlyph === key)
    )
      continue;
    shapeHost.replaceChildren(createMenuSvgIcon(key, 24));
    shapeHost.dataset.m3IconKey = key;
    shapeHost.dataset.m3IconMode = 'menu-stroke';
  }
}

// Button icon conversion must cover pixels that Polymer re-stamps after us:
// a native svg that appears later in an already-converted host overrides the
// host's stored key in replaceIconHost, so the next observer pass rewrites it.
function ensureSecondaryBellChevron() {
  if (!isMaterialTheme(currentCfg)) return;
  const slot = document.querySelector('#notification-preference-button .ytSpecButtonShapeNextSecondaryIcon');
  if (!slot) return;
  // Never resurrect a bell/chevron that YouTube marked invisible (unsubscribed
  // channels hide #notification-preference-button with the [invisible] attr).
  if (slot.closest('[invisible]')) return;
  // Replace any native (or duplicated) glyph with exactly one M3 chevron.
  const has = slot.querySelector(':scope > :is(svg,span).m3-yt-icon[data-m3-icon-key="arrowDropDown"]');
  const count = slot.querySelectorAll('svg').length;
  if (has && count === 1) return;
  slot.replaceChildren(createSvgIcon('arrowDropDown', 18));
  const svg = slot.querySelector(':is(svg,span).m3-yt-icon');
  if (svg) {
    svg.dataset.m3IconKey = 'arrowDropDown';
    svg.style.display = 'block';
  }
}

function replaceYouTubeIconsWithM3() {
  // Notification-menu icons are also fixed in the Default theme so "All" and
  // "Personalized" never show two identical bells; everything else is M3-only.
  ensureSecondaryBellChevron();
  replaceMenuIconsWithM3();
  if (!isMaterialTheme(currentCfg)) return;
  replaceButtonIconsWithM3();
  replaceSearchKeyboardIcon();
  replacePlayerIconsWithM3();
  const entries = document.querySelectorAll(
    'ytd-mini-guide-entry-renderer, ytd-guide-entry-renderer, ytd-guide-collapsible-entry-renderer'
  );
  for (const entry of entries) {
    const key = detectIconKey(entry);
    if (!key) continue;

    // Scope to the guide icon itself: entry-wide queries also hit the
    // native svg Polymer stamps into `span.yt-icon-shape` alongside ours,
    // which rendered as a doubled (half-width) icon in the full guide.
    const host =
      entry.querySelector('yt-icon.guide-icon') || entry.querySelector('#icon') || entry.querySelector('yt-icon');
    if (!host || host.hasAttribute('hidden') || host.querySelector('img')) continue;

    const ownSvgs = host.querySelectorAll(':scope > :is(svg,span).m3-yt-icon');
    const allSvgs = host.querySelectorAll('svg');
    const wantSet = isExpressiveTheme(currentCfg.theme) ? 'expressive' : '';
    const setOk = ownSvgs.length === 1 && (ownSvgs[0].dataset.m3IconSet || '') === wantSet;
    const keyOk =
      ownSvgs.length === 1 &&
      (ownSvgs[0].dataset.m3IconKey === key || ownSvgs[0].dataset.expGlyph === key);
    if (host.children.length === 1 && ownSvgs.length === 1 && keyOk && setOk) {
      continue;
    }

    const freshSvg = createSvgIcon(key, 24);
    freshSvg.dataset.m3IconKey = key;
    host.replaceChildren(freshSvg);
  }

  // Hover flyouts (e.g. mini-guide "Вы" sheet) reuse the same leading
  // icons; swap their inline svg for the M3 glyphs in the leading slot.
  const sheetItems = document.querySelectorAll('yt-sheet-view-model yt-list-item-view-model');
  for (const item of sheetItems) {
    const key = detectIconKey(item);
    if (!key) continue;
    const shape = item.querySelector('.ytListItemViewModelImage span.yt-icon-shape > div');
    if (!shape) continue;
    const own = shape.querySelector(':scope > :is(svg,span).m3-yt-icon');
    if (own && shape.children.length === 1 && (own.dataset.m3IconKey === key || own.dataset.expGlyph === key)) continue;
    const freshSvg = createSvgIcon(key, 24);
    freshSvg.dataset.m3IconKey = key;
    shape.replaceChildren(freshSvg);
  }
}

// Polymer yt-icon sometimes stamps an empty span.yt-icon-shape (no svg)
// when the iconset is not ready at first upgrade, leaving blank buttons
// in the masthead/player. Re-assigning the `icon` property re-runs its
// stamp; already-filled spans are left alone, so this converges.
function stampEmptyYtIcons() {
  const icons = document.querySelectorAll('yt-icon');
  for (const el of icons) {
    const span = el.querySelector(':scope > span.yt-icon-shape');
    if (!span || span.children.length > 0) continue;
    const iconName = el.icon;
    if (typeof iconName !== 'string' || !iconName) continue;
    el.removeAttribute('disable-upgrade');
    try {
      el.icon = undefined;
      el.icon = iconName;
    } catch {
      // Polymer property not ready yet; a later pass will retry.
    }
  }
}

// Sheet popups (mini-guide hover flyouts, avatar menu): entry animation is
// pure CSS (see buildCss keyframes). We deliberately do NOT resurrect a
// closing dropdown with display:block — the previous exit-animation hack
// kept a ghost panel visible over the page after close, so Polymer closes
// instantly as before.
let sheetObserver = null;
const sheetCloseTimers = new WeakMap();

function markSheetClosing(dd) {
  if (dd.classList.contains('m3-sheet-closing')) return;
  dd.classList.add('m3-sheet-closing');
  const prev = sheetCloseTimers.get(dd);
  if (prev) clearTimeout(prev);
  sheetCloseTimers.set(
    dd,
    setTimeout(() => {
      dd.classList.remove('m3-sheet-closing');
      sheetCloseTimers.delete(dd);
    }, 170)
  );
}

function ensureSheetObserver() {
  if (sheetObserver) return;
  const container = document.querySelector('ytd-popup-container');
  if (!container) return;
  sheetObserver = new MutationObserver((mutations) => {
    if (!isMaterialTheme(currentCfg)) return;
    // Enter: clear any stale closing state. Exit: play the Expressive
    // collapse briefly, then let Polymer hide the panel (no ghost panel:
    // the timer removes the class and Polymer sets aria-hidden itself).
    for (const dd of queryAll(container, 'ironDropdown')) {
      const hidden = dd.getAttribute('aria-hidden') === 'true';
      if (hidden && isExpressiveTheme(currentCfg.theme) && !currentCfg.reduceMotion) {
        markSheetClosing(dd);
      } else if (!hidden) {
        dd.classList.remove('m3-sheet-closing');
        const t = sheetCloseTimers.get(dd);
        if (t) {
          clearTimeout(t);
          sheetCloseTimers.delete(dd);
        }
      }
    }
    void mutations;
  });
  sheetObserver.observe(container, { attributes: true, subtree: true, attributeFilter: ['aria-hidden'] });
}

// Material You masthead logo: the official YouTube wordmark path data
// (harvested from the native logo svg) with the play button recolored to
// the theme accent and the letters to the theme text color. Classes (not
// frozen fills) keep it correct across theme/appearance switches.
const YT_LOGO_PLAY =
  'M14.4848 20C14.4848 20 23.5695 20 25.8229 19.4C27.0917 19.06 28.0459 18.08 28.3808 16.87C29 14.65 29 9.98 29 9.98C29 9.98 29 5.34 28.3808 3.14C28.0459 1.9 27.0917 0.94 25.8229 0.61C23.5695 0 14.4848 0 14.4848 0C14.4848 0 5.42037 0 3.17711 0.61C1.9286 0.94 0.954148 1.9 0.59888 3.14C0 5.34 0 9.98 0 9.98C0 9.98 0 14.65 0.59888 16.87C0.954148 18.08 1.9286 19.06 3.17711 19.4C5.42037 20 14.4848 20 14.4848 20Z';
const YT_LOGO_TRI = 'M19 10L11.5 5.75V14.25L19 10Z';
const YT_LOGO_TEXT_PATHS = [
  'M37.1384 18.8999V13.4399L40.6084 2.09994H38.0184L36.6984 7.24994C36.3984 8.42994 36.1284 9.65994 35.9284 10.7999H35.7684C35.6584 9.79994 35.3384 8.48994 35.0184 7.22994L33.7384 2.09994H31.1484L34.5684 13.4399V18.8999H37.1384Z',
  'M44.1003 6.29994C41.0703 6.29994 40.0303 8.04994 40.0303 11.8199V13.6099C40.0303 16.9899 40.6803 19.1099 44.0403 19.1099C47.3503 19.1099 48.0603 17.0899 48.0603 13.6099V11.8199C48.0603 8.44994 47.3803 6.29994 44.1003 6.29994ZM45.3903 14.7199C45.3903 16.3599 45.1003 17.3899 44.0503 17.3899C43.0203 17.3899 42.7303 16.3499 42.7303 14.7199V10.6799C42.7303 9.27994 42.9303 8.02994 44.0503 8.02994C45.2303 8.02994 45.3903 9.34994 45.3903 10.6799V14.7199Z',
  'M52.2713 19.0899C53.7313 19.0899 54.6413 18.4799 55.3913 17.3799H55.5013L55.6113 18.8999H57.6012V6.53994H54.9613V16.4699C54.6812 16.9599 54.0312 17.3199 53.4212 17.3199C52.6512 17.3199 52.4113 16.7099 52.4113 15.6899V6.53994H49.7812V15.8099C49.7812 17.8199 50.3613 19.0899 52.2713 19.0899Z',
  'M62.8261 18.8999V4.14994H65.8661V2.09994H57.1761V4.14994H60.2161V18.8999H62.8261Z',
  'M67.8728 19.0899C69.3328 19.0899 70.2428 18.4799 70.9928 17.3799H71.1028L71.2128 18.8999H73.2028V6.53994H70.5628V16.4699C70.2828 16.9599 69.6328 17.3199 69.0228 17.3199C68.2528 17.3199 68.0128 16.7099 68.0128 15.6899V6.53994H65.3828V15.8099C65.3828 17.8199 65.9628 19.0899 67.8728 19.0899Z',
  'M80.6744 6.26994C79.3944 6.26994 78.4744 6.82994 77.8644 7.73994H77.7344C77.8144 6.53994 77.8744 5.51994 77.8744 4.70994V1.43994H75.3244L75.3144 12.1799L75.3244 18.8999H77.5444L77.7344 17.6999H77.8044C78.3944 18.5099 79.3044 19.0199 80.5144 19.0199C82.5244 19.0199 83.3844 17.2899 83.3844 13.6099V11.6999C83.3844 8.25994 82.9944 6.26994 80.6744 6.26994ZM80.7644 13.6099C80.7644 15.9099 80.4244 17.2799 79.3544 17.2799C78.8544 17.2799 78.1644 17.0399 77.8544 16.5899V9.23994C78.1244 8.53994 78.7244 8.02994 79.3944 8.02994C80.4744 8.02994 80.7644 9.33994 80.7644 11.7299V13.6099Z',
  'M92.6517 11.4999C92.6517 8.51994 92.3517 6.30994 88.9217 6.30994C85.6917 6.30994 84.9717 8.45994 84.9717 11.6199V13.7899C84.9717 16.8699 85.6317 19.1099 88.8417 19.1099C91.3817 19.1099 92.6917 17.8399 92.5417 15.3799L90.2917 15.2599C90.2617 16.7799 89.9117 17.3999 88.9017 17.3999C87.6317 17.3999 87.5717 16.1899 87.5717 14.3899V13.5499H92.6517V11.4999ZM88.8617 7.96994C90.0817 7.96994 90.1717 9.11994 90.1717 11.0699V12.0799H87.5717V11.0699C87.5717 9.13994 87.6517 7.96994 88.8617 7.96994Z'
];

function syncLogoHat(svg, host) {
  const want = currentCfg.newYear !== false && !host.closest('#yt-mod-m3-fallback-rail');
  const existing = svg.querySelector(':scope > g.m3-santa-hat');
  if (!want) {
    if (existing) existing.remove();
    if (svg.style.overflow === 'visible') svg.style.overflow = '';
    return;
  }
  if (existing) return;
  // Hat sits on the red play badge (x 0..29), not on the wordmark.
  // Let it extend above the 0..20 viewBox without changing logo layout.
  svg.style.overflow = 'visible';
  const hat = document.createElementNS(SVG_NS, 'g');
  hat.setAttribute('class', 'm3-santa-hat');
  hat.setAttribute('aria-hidden', 'true');
  const cone = document.createElementNS(SVG_NS, 'path');
  cone.setAttribute('d', 'M4 1.6 C8 -4.5 17 -9.5 24.5 -10.5 C21.5 -5.5 22.5 -1 26 1.8 C17.5 -0.4 9.5 -0.2 4 1.6 Z');
  cone.setAttribute('class', 'm3-santa-hat-cone');
  const brim = document.createElementNS(SVG_NS, 'path');
  brim.setAttribute('d', 'M2.4 2.1 Q14.5 -0.6 26.8 2.1 L26.2 5.1 Q14.5 2.5 3 5.1 Z');
  brim.setAttribute('class', 'm3-santa-hat-brim');
  const pom = document.createElementNS(SVG_NS, 'circle');
  pom.setAttribute('cx', '25.2');
  pom.setAttribute('cy', '-11.2');
  pom.setAttribute('r', '2.7');
  pom.setAttribute('class', 'm3-santa-hat-pom');
  hat.append(cone, brim, pom);
  svg.appendChild(hat);
}

function replaceYouTubeLogoWithM3() {
  if (!isMaterialTheme(currentCfg)) return;
  // Every logo instance: masthead plus the guide header copy (it lives in
  // ytd-guide-renderer #header, outside ytd-masthead, and slides over the
  // masthead logo when the guide opens — scoping to the masthead left it red).
  const hosts = document.querySelectorAll('yt-icon#logo-icon');
  for (const host of hosts) {
    // Polymer may stamp its native span+svg alongside ours after a late
    // upgrade; enforce exactly one child (our svg) like the guide icons.
    let existing = host.querySelector(':scope > svg.m3-logo');
    if (existing && host.children.length === 1) {
      syncLogoHat(existing, host);
      continue;
    }
    if (existing) {
      host.replaceChildren(existing);
      syncLogoHat(existing, host);
      continue;
    }
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 93 20');
    svg.setAttribute('width', '93');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('m3-logo');
    const makePath = (d, cls) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      p.classList.add(cls);
      return p;
    };
    svg.appendChild(makePath(YT_LOGO_PLAY, 'm3-logo-play'));
    svg.appendChild(makePath(YT_LOGO_TRI, 'm3-logo-tri'));
    for (const d of YT_LOGO_TEXT_PATHS) svg.appendChild(makePath(d, 'm3-logo-text'));
    syncLogoHat(svg, host);
    host.replaceChildren(svg);
  }
}

function isWatchOrFullscreenRoute() {
  const path = location.pathname || '';
  const isWatch = path.startsWith('/watch') || path.startsWith('/shorts') || path.startsWith('/embed');
  const isFullscreen = Boolean(
    document.fullscreenElement || document.querySelector('ytd-watch-flexy[fullscreen], ytd-watch-flexy[theater]')
  );
  return isWatch || isFullscreen;
}

function syncFallbackRail() {
  const rail = document.getElementById(FALLBACK_RAIL_ID);
  // When the full guide is open/persistent, YouTube itself hides the
  // mini-guide; mistaking that for "mini-guide not rendered" activated
  // this rail on top of the drawer (higher z-index), covering the
  // drawer's icon/avatar column.
  const guideOpen =
    document.querySelector('tp-yt-app-drawer#guide')?.hasAttribute('opened') ||
    document.querySelector('ytd-app')?.hasAttribute('guide-persistent-and-visible');
  if (!isMaterialTheme(currentCfg) || !document.body || isWatchOrFullscreenRoute() || guideOpen) {
    if (rail) rail.remove();
    document.documentElement.dataset.m3FallbackRail = '0';
    return;
  }

  const mini = document.querySelector('ytd-mini-guide-renderer');
  const entries = mini ? [...mini.querySelectorAll('ytd-mini-guide-entry-renderer')] : [];

  // Our own fallback CSS hides the native mini-guide while the rail is
  // active, which would lock the rail in forever (hidden guide always
  // counts as "not rendered"). Unhide it just for this measurement.
  if (document.documentElement.dataset.m3FallbackRail === '1') {
    document.documentElement.dataset.m3FallbackRail = '0';
    void document.body.offsetHeight;
  }
  const renderedEntriesCount = entries.filter((e) => {
    const svg =
      e.querySelector('yt-icon.guide-icon svg') || e.querySelector(':is(svg,span).m3-yt-icon') || e.querySelector('svg');
    if (!svg) return false;
    const r = svg.getBoundingClientRect();
    return r.width >= 18 && r.height >= 18 && r.left >= 0 && r.left < 160;
  }).length;

  if (entries.length > 0 && renderedEntriesCount >= Math.min(2, entries.length)) {
    if (rail) rail.remove();
    document.documentElement.dataset.m3FallbackRail = '0';
    return;
  }

  document.documentElement.dataset.m3FallbackRail = '1';
  if (rail) return;

  const nav = document.createElement('nav');
  nav.id = FALLBACK_RAIL_ID;
  nav.setAttribute('aria-label', 'Навигация');

  const items = [
    { key: 'home', label: 'Главная', href: '/' },
    { key: 'shorts', label: 'Shorts', href: '/shorts' },
    { key: 'subscriptions', label: 'Подписки', href: '/feed/subscriptions' },
    { key: 'library', label: 'Вы', href: '/feed/you' }
  ];

  for (const it of items) {
    const a = document.createElement('a');
    a.href = it.href;
    a.className = 'm3-rail-item';
    const lbl = document.createElement('span');
    lbl.textContent = it.label;
    a.append(createSvgIcon(it.key, 22), lbl);
    a.onclick = (ev) => {
      if (ev.button === 0 && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) {
        ev.preventDefault();
        history.pushState({}, '', it.href);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    };
    nav.appendChild(a);
  }

  const modBtn = document.createElement('button');
  modBtn.type = 'button';
  modBtn.className = 'm3-rail-item';
  modBtn.id = 'm3-fallback-mod-btn';
  const modLbl = document.createElement('span');
  modLbl.textContent = 'Мод';
  modBtn.append(createSvgIcon('gear', 22), modLbl);
  modBtn.onclick = () => openDrawer('mod');

  const plugBtn = document.createElement('button');
  plugBtn.type = 'button';
  plugBtn.className = 'm3-rail-item';
  plugBtn.id = 'm3-fallback-plug-btn';
  const plugLbl = document.createElement('span');
  plugLbl.textContent = 'Плагины';
  plugBtn.append(createSvgIcon('plugin', 22), plugLbl);
  plugBtn.onclick = () => openDrawer('plugins');

  nav.append(modBtn, plugBtn);
  document.body.appendChild(nav);
}

function tintPopups() {
  if (!isMaterialTheme(currentCfg)) return;
  const { cardTint, onSurface, h, isLight } = getPaletteTokens(currentCfg);
  const { rPopup } = getCornerRadii(currentCfg);
  const popups = document.querySelectorAll(
    'ytd-popup-container, tp-yt-iron-dropdown, tp-yt-iron-dropdown > #contentWrapper, ytd-multi-page-menu-renderer, yt-sheet-view-model'
  );
  for (const el of popups) {
    if (!(el instanceof HTMLElement)) continue;
    // Skip the style writes when already tinted with the current values:
    // this runs on mutation bursts and redundant writes force style recalc
    // on every Polymer frame (visible as laggy sheets/comments opening).
    const sig = `${cardTint}|${onSurface}|${rPopup}|${h}`;
    if (el.dataset.m3TintSig === sig && el.style.getPropertyValue('background-color')) continue;
    el.dataset.m3TintSig = sig;
    el.style.setProperty('background-color', cardTint, 'important');
    el.style.setProperty('color', onSurface, 'important');
    el.style.setProperty('border-radius', `${rPopup}px`, 'important');
    el.style.setProperty(
      'border',
      `1px solid ${isLight ? 'rgba(0,0,0,.08)' : `hsla(${h}, 55%, 65%, 0.24)`}`,
      'important'
    );
  }
}

function ensureIconObserver() {
  ensureIconListeners();
  if (iconObserver || !document.body) return;
  // Coalesce bursts: Polymer pages mutate hundreds of times per second while
  // playing; running a full icon pass per mutation block froze the renderer.
  // scheduleIconSync keeps at most one pass in flight (rAF or 60ms timeout).
  iconObserver = new MutationObserver(() => {
    scheduleIconSync();
  });
  iconObserver.observe(document.body, { childList: true, subtree: true });
}

function buildCss(cfg) {
  const {
    validHex,
    h,
    isLight,
    isMy,
    bgTint,
    cardTint,
    cardHover,
    primaryContainer,
    secondaryContainer,
    tertiaryContainer,
    onSurface,
    onAccent
  } = getPaletteTokens(cfg);

  const scrollHideRules = isMy
    ? `
      html[data-m3-theme="material-you"],
      html[data-m3-theme="material-you"] body,
      html[data-m3-theme="material-you"] ytd-app,
      html[data-m3-theme="material-you"] ytd-guide-renderer,
      html[data-m3-theme="material-you"] #sections.ytd-guide-renderer,
      html[data-m3-theme="material-you"] ytd-popup-container,
      html[data-m3-theme="material-you"] tp-yt-iron-dropdown,
      html[data-m3-theme="material-you"] #contentWrapper,
      html[data-m3-theme="material-you"] #${DRAWER_MOD_ID},
      html[data-m3-theme="material-you"] #${DRAWER_PLUG_ID} {
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
      }
      html[data-m3-theme="material-you"]::-webkit-scrollbar,
      html[data-m3-theme="material-you"] *::-webkit-scrollbar {
        width: 0 !important;
        height: 0 !important;
        display: none !important;
        background: transparent !important;
      }
    `
    : '';

  const motionRules = cfg.reduceMotion
    ? '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'
    : `ytd-compact-video-renderer,ytd-rich-item-renderer,ytd-button-renderer,button,#${DRAWER_MOD_ID},#${DRAWER_PLUG_ID},#${BACKDROP_ID}{transition:transform 160ms cubic-bezier(.05,.7,.1,1),opacity 140ms cubic-bezier(.2,0,0,1),background-color 140ms ease,border-color 140ms ease!important}`;

  const ctaColor = isLight ? `hsl(${h}, 68%, 34%)` : validHex;
  const ctaHover = isLight ? `hsl(${h}, 68%, 28%)` : `hsl(${h}, 88%, 86%)`;
  // Solid accent fill/ink: in light appearance the raw accent is too pale for
  // white text (and for text on light surfaces), so surfaces that carry
  // onAccent text or accent glyphs use the darker ctaColor there.
  const accentSolid = isLight ? ctaColor : validHex;
  const textSecondary = isLight ? 'rgba(24,28,38,.72)' : `hsla(${h}, 35%, 78%, 0.82)`;
  const dividerTint = isLight ? 'rgba(24,28,38,.16)' : `hsla(${h}, 45%, 78%, 0.24)`;
  const disabledFg = isLight ? 'rgba(24,28,38,.42)' : `hsla(${h}, 28%, 74%, 0.42)`;
  const searchBorder = isLight ? 'rgba(0,0,0,.10)' : `hsla(${h}, 58%, 66%, 0.30)`;
  const searchPlaceholder = isLight ? 'rgba(24,28,38,.60)' : `hsla(${h}, 30%, 82%, 0.66)`;
  // Scrubber hover preview: accent tint that stays readable over dark video.
  const hoverAccent = isLight ? `hsla(${h}, 70%, 50%, 0.50)` : `hsla(${h}, 80%, 74%, 0.45)`;
  const { pct, rThumb, rPlayer, rCard, rPopup, rDrawer, rCtrl, rChip, rRail, rPivot } = getCornerRadii(cfg);
  const avatarShape = getValidAvatarShapeId(cfg.avatarShape);

  const avatarShapeRules =
    avatarShape !== 'circle'
      ? `
      html[data-m3-theme] ytd-topbar-menu-button-renderer #avatar-btn yt-img-shadow,
      html[data-m3-theme] ytd-guide-entry-renderer yt-img-shadow:has(img),
      html[data-m3-theme] ytd-mini-guide-entry-renderer yt-img-shadow:has(img),
      html[data-m3-theme] yt-img-shadow#avatar,
      html[data-m3-theme] #avatar.ytd-video-owner-renderer,
      html[data-m3-theme] #author-thumbnail yt-img-shadow,
      html[data-m3-theme] #channel-thumbnail yt-img-shadow,
      html[data-m3-theme] ytd-channel-renderer #avatar,
      html[data-m3-theme] yt-avatar-shape .ytSpecAvatarShapeAvatarSizeExtraSmall,
      html[data-m3-theme] yt-avatar-shape .ytSpecAvatarShapeAvatarSizeSmall,
      html[data-m3-theme] yt-avatar-shape .ytSpecAvatarShapeAvatarSizeMedium,
      html[data-m3-theme] yt-avatar-shape .ytSpecAvatarShapeAvatarSizeLarge,
      html[data-m3-theme] yt-avatar-shape .ytSpecAvatarShapeAvatarSizeHuge,
      html[data-m3-theme] yt-avatar-shape .yt-spec-avatar-shape,
      html[data-m3-theme] .ytSpecAvatarShapeImage,
      html[data-m3-theme] .yt-spec-avatar-shape__image {
        clip-path: url(#m3-avatar-clip-${avatarShape}) !important;
        -webkit-clip-path: url(#m3-avatar-clip-${avatarShape}) !important;
        border-radius: 0 !important;
        overflow: hidden !important;
      }
      html[data-m3-theme] ytd-topbar-menu-button-renderer #avatar-btn yt-img-shadow img,
      html[data-m3-theme] ytd-guide-entry-renderer yt-img-shadow img,
      html[data-m3-theme] ytd-mini-guide-entry-renderer yt-img-shadow img,
      html[data-m3-theme] yt-img-shadow#avatar img,
      html[data-m3-theme] #avatar.ytd-video-owner-renderer img,
      html[data-m3-theme] #author-thumbnail yt-img-shadow img,
      html[data-m3-theme] #channel-thumbnail yt-img-shadow img,
      html[data-m3-theme] yt-avatar-shape img,
      html[data-m3-theme] yt-decorated-avatar-view-model img {
        border-radius: 0 !important;
      }
    `
      : '';

  const themeRules = `
    html[data-m3-theme] {
      color-scheme: ${isLight ? 'light' : 'dark'};
      --m3-accent: ${validHex};
      --m3-on-accent: ${onAccent};
      --m3-font: ${getFontStack(cfg.fontStyle)};
      --m3-radius-pct: ${pct}%;
      --m3-r-thumb: ${rThumb}px;
      --m3-r-player: ${rPlayer}px;
      --m3-r-card: ${rCard}px;
      --m3-r-popup: ${rPopup}px;
      --m3-r-ctrl: ${rCtrl}px;
      --m3-r-chip: ${rChip}px;
      --yt-spec-base-background: ${bgTint};
      --yt-spec-raised-background: ${cardTint};
      --yt-spec-menu-background: ${cardTint};
      --yt-spec-brand-button-background: ${accentSolid};
      --yt-spec-call-to-action: ${ctaColor};
      --yt-spec-call-to-action-hover: ${ctaHover};
      --yt-spec-text-primary: ${onSurface};
      --yt-spec-text-secondary: ${isLight ? 'rgba(24,28,38,.72)' : `hsla(${h}, 35%, 78%, 0.82)`};
    }
    ${avatarShapeRules}
    /* Light appearance (any mod theme): YouTube's own dark-theme ink leaks
       into titles/metadata/guide/search (white or grey text on light
       surfaces). Force readable ink per surface. Material You rules later
       in this sheet still override where they are more specific. */
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-rich-item-renderer, yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer) :is(a#video-title, .ytLockupMetadataViewModelTitle, yt-formatted-string) {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-rich-item-renderer, yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer) :is(#metadata-line, ytd-video-meta-block, .ytContentMetadataViewModelMetadataRow, .ytContentMetadataViewModelChannelRow) :is(span, yt-formatted-string, a) {
      color: ${textSecondary} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-rich-item-renderer, yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer) :is(a#video-title, .ytLockupMetadataViewModelTitle) yt-formatted-string {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] ytd-guide-entry-renderer,
    html[data-m3-theme][data-m3-appearance="light"] ytd-mini-guide-entry-renderer,
    html[data-m3-theme][data-m3-appearance="light"] ytd-guide-entry-renderer yt-formatted-string.title {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] ytd-guide-entry-renderer svg,
    html[data-m3-theme][data-m3-appearance="light"] ytd-mini-guide-entry-renderer svg {
      fill: currentColor !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] ytd-watch-metadata h1,
    html[data-m3-theme][data-m3-appearance="light"] ytd-video-owner-renderer a {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] ytd-video-owner-renderer yt-formatted-string {
      color: ${textSecondary} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytChipShapeChip {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytChipShapeChip .ytChipShapeText {
      color: inherit !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytChipShapeChip.ytChipShapeActive {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      color: ${onAccent} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytSearchboxComponentInputBox {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
      border-color: rgba(0,0,0,.14) !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytSearchboxComponentInput {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytSearchboxComponentSearchButton,
    html[data-m3-theme][data-m3-appearance="light"] #search-icon-legacy {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
      color: ${onSurface} !important;
    }
    /* Shorts shelf lockups on home (titles + view counts) */
    html[data-m3-theme][data-m3-appearance="light"] ytd-rich-shelf-renderer yt-formatted-string,
    html[data-m3-theme][data-m3-appearance="light"] [class*="shortsLockupViewModel"] yt-formatted-string,
    html[data-m3-theme][data-m3-appearance="light"] [class*="shortsLockupViewModel"] span {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] [class*="shortsLockupViewModelMetadata"] span,
    html[data-m3-theme][data-m3-appearance="light"] [class*="shortsLockupViewModelMetadata"] yt-formatted-string {
      color: ${textSecondary} !important;
    }
    /* Comments section ink */
    html[data-m3-theme][data-m3-appearance="light"] ytd-comments yt-formatted-string {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-comment-view-model #timestamp, ytd-comment-engagement-bar yt-formatted-string, ytd-comment-simplebox-renderer yt-formatted-string, .pinned-comment-banner yt-formatted-string) {
      color: ${textSecondary} !important;
    }
    /* Watch description + owner meta ink (container ids vary by surface) */
    html[data-m3-theme][data-m3-appearance="light"] ytd-watch-metadata yt-formatted-string {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-video-owner-renderer yt-formatted-string, #description yt-formatted-string span) {
      color: ${textSecondary} !important;
    }
    /* Masthead spec buttons (Create) in the default theme: native dark-theme
       translucent fill + white text vanish on a light page */
    html[data-m3-theme][data-m3-appearance="light"] ytd-masthead .ytSpecButtonShapeNextHost {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] ytd-masthead .ytSpecButtonShapeNextButtonTextContent {
      color: inherit !important;
    }
    /* Some Polymer components set their own dark-theme ink on nested spans
       which beats a container-only color rule: force the whole light-appearance
       subtree (except accent-filled controls and player chrome) to M3 ink. */
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-comments, ytd-watch-metadata, ytd-rich-shelf-renderer, tp-yt-paper-dialog, ytd-menu-popup-renderer) :is(span, yt-formatted-string, a, div):not(.ytSpecButtonShapeNextButtonTextContent):not(.ytChipShapeText):not(.ytBadgeShapeText) {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-comments, ytd-watch-metadata) :is(#timestamp, [class*="metadata" i], yt-dropdown-menu, tp-yt-paper-button, [class*="count" i]) {
      color: ${textSecondary} !important;
    }
    /* "Автодубляж" / "Дубляж" badges on light surfaces: YouTube keeps
       dark-theme grey ink there; duration badges on dark scrims keep white. */
    html[data-m3-theme][data-m3-appearance="light"] .ytContentMetadataViewModelBadge .ytBadgeShapeText {
      color: ${textSecondary} !important;
    }
    /* Watch action buttons (like/dislike/share/save/...) in default+light:
       YouTube leaves them dark-translucent with white ink on a light page. */
    html[data-m3-theme][data-m3-appearance="light"] #actions .ytSpecButtonShapeNextHost,
    html[data-m3-theme][data-m3-appearance="light"] #subscribe-button .ytSpecButtonShapeNextHost {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] #actions .ytSpecButtonShapeNextHost svg,
    html[data-m3-theme][data-m3-appearance="light"] #subscribe-button .ytSpecButtonShapeNextHost svg {
      fill: currentColor !important;
      color: inherit !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] yt-icon:not(.m3-yt-icon),
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-masthead, #actions, #subscribe-button) svg:not(.m3-yt-icon) {
      color: ${onSurface} !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-masthead, #actions, #subscribe-button) svg:not(.m3-yt-icon) path:not([fill="none"]),
    html[data-m3-theme][data-m3-appearance="light"] :is(ytd-masthead, #actions, #subscribe-button) svg:not(.m3-yt-icon) circle {
      fill: currentColor !important;
    }
    html[data-m3-theme][data-m3-appearance="light"] .ytSpecButtonShapeNextIcon svg {
      fill: currentColor !important;
    }
    /* No visible scrollbars in the default theme or light appearance:
       panels keep scrolling, affordance bars are gone entirely */
    html[data-m3-theme="default"],
    html[data-m3-appearance="light"] {
      scrollbar-width: none !important;
    }
    html[data-m3-theme="default"] *,
    html[data-m3-appearance="light"] * {
      scrollbar-width: none !important;
    }
    html[data-m3-theme="default"] *::-webkit-scrollbar,
    html[data-m3-appearance="light"] *::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
    /* User-configurable corner rounding for video thumbnails & player across themes */
    html[data-m3-theme] #thumbnail,
    html[data-m3-theme] ytd-thumbnail a#thumbnail,
    html[data-m3-theme] yt-thumbnail-view-model,
    html[data-m3-theme] .ytThumbnailViewModelImage,
    html[data-m3-theme] .shortsLockupViewModelHostThumbnailParentContainer,
    html[data-m3-theme] ytd-watch-flexy #player,
    html[data-m3-theme] ytd-watch-flexy #movie_player,
    html[data-m3-theme] ytd-reel-video-renderer .player-container,
    html[data-m3-theme] ytd-reel-video-renderer #player-container {
      border-radius: ${rThumb}px !important;
      overflow: hidden !important;
    }
    html[data-m3-theme] ytd-watch-flexy #player,
    html[data-m3-theme] ytd-watch-flexy #movie_player {
      border-radius: ${rPlayer}px !important;
    }
    html[data-m3-theme] ytd-watch-flexy[fullscreen] #player,
    html[data-m3-theme] ytd-watch-flexy[fullscreen] #movie_player,
    html[data-m3-theme] :fullscreen #movie_player {
      border-radius: 0 !important;
    }
    html[data-m3-theme] body,
    html[data-m3-theme] ytd-app,
    html[data-m3-theme] #content,
    html[data-m3-theme] #page-manager,
    html[data-m3-theme] ytd-masthead,
    html[data-m3-theme] #masthead,
    html[data-m3-theme] ytd-masthead #background,
    html[data-m3-theme] ytd-masthead #container,
    html[data-m3-theme] ytd-mini-guide-renderer,
    html[data-m3-theme] #items.ytd-mini-guide-renderer,
    html[data-m3-theme] ytd-guide-renderer,
    html[data-m3-theme] #sections.ytd-guide-renderer,
    html[data-m3-theme] #guide-wrapper,
    html[data-m3-theme] #guide-content,
    html[data-m3-theme] #guide-inner-content,
    html[data-m3-theme] tp-yt-app-drawer #contentWrapper {
      background-color: ${bgTint} !important;
      color: ${onSurface} !important;
    }
    /* Guide drawer scrollbar leaked on hover and the native #guide-content
       painted a pure-black band over the M3 surface */
    html[data-m3-theme] #guide-inner-content {
      scrollbar-width: none !important;
    }
    html[data-m3-theme] #guide-inner-content::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
    /* Font style chosen in the mod settings applies to YouTube's UI text and
       the mod's own panels (icons are SVG, so they are unaffected) */
    html[data-m3-theme] body,
    html[data-m3-theme] ytd-app,
    html[data-m3-theme] ytd-app *:not(yt-icon):not(yt-icon-shape):not(svg):not(path),
    html[data-m3-theme] #${DRAWER_MOD_ID},
    html[data-m3-theme] #${DRAWER_MOD_ID} *,
    html[data-m3-theme] #${DRAWER_PLUG_ID},
    html[data-m3-theme] #${DRAWER_PLUG_ID} *,
    html[data-m3-theme] #${VERSION_CHIP_ID} {
      font-family: ${getFontStack(cfg.fontStyle)} !important;
    }
    /* Frosted chipbar/masthead layer: paint it with the page surface instead
       of translucent dark blur (grey strip under the chips in light theme,
       lighter strip in dark) */
    html[data-m3-theme] #frosted-glass {
      background: ${bgTint} !important;
      background-color: ${bgTint} !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    html[data-m3-theme="material-you"][data-m3-fallback-rail="1"] ytd-mini-guide-renderer,
    html[data-m3-theme="material-you"][data-m3-fallback-rail="1"] #items.ytd-mini-guide-renderer {
      display: none !important;
      pointer-events: none !important;
      visibility: hidden !important;
    }
    html:has(tp-yt-app-drawer#guide[opened]) #${FALLBACK_RAIL_ID} {
      display: none !important;
    }
    html[data-m3-theme="material-you"][data-m3-fallback-rail="1"] ytd-browse #page-manager,
    html[data-m3-theme="material-you"][data-m3-fallback-rail="1"] ytd-search #page-manager {
      padding-left: 76px !important;
      box-sizing: border-box !important;
    }
    #${FALLBACK_RAIL_ID} {
      position: fixed;
      top: 56px;
      left: 0;
      bottom: 0;
      width: 76px;
      z-index: 2029;
      background: ${bgTint};
      color: ${onSurface};
      display: flex;
      flex-direction: column;
      align-items: center;
      padding-top: 8px;
      gap: 4px;
      box-sizing: border-box;
      border-right: 1px solid ${isLight ? 'rgba(0,0,0,.08)' : `hsla(${h}, 50%, 60%, 0.18)`};
    }
    #${FALLBACK_RAIL_ID} .m3-rail-item {
      position: relative;
      width: 68px;
      min-height: 58px;
      flex: 0 0 auto;
      border: 0;
      border-radius: ${rRail}px;
      background: transparent;
      color: ${onSurface};
      text-decoration: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 4px 2px;
      font-family: Roboto, Arial, sans-serif;
      font-size: 10px;
      line-height: 12px;
      cursor: pointer;
    }
    #${FALLBACK_RAIL_ID} .m3-rail-item span {
      padding-left: 3px;
      letter-spacing: 0.01em;
    }
    #${FALLBACK_RAIL_ID} .m3-rail-item:hover {
      background: ${primaryContainer};
    }
    #${FALLBACK_RAIL_ID} .m3-rail-item :is(svg,span).m3-yt-icon {
      display: block;
      width: 22px;
      height: 22px;
      flex: 0 0 auto;
      color: ${accentSolid};
      fill: currentColor;
    }
    /* Version chip at the bottom of the left rail */
    #${VERSION_CHIP_ID} {
      position: fixed;
      left: 8px;
      bottom: 10px;
      z-index: 2028;
      padding: 3px 9px;
      border-radius: 999px;
      background: ${cardTint};
      color: ${onSurface};
      font: 600 10px/1.4 ${getFontStack(cfg.fontStyle)};
      opacity: .85;
      pointer-events: none;
      white-space: nowrap;
    }
    html:has(tp-yt-app-drawer#guide[opened]) #${VERSION_CHIP_ID} { display: none !important; }
    /* In-app update snackbar (Material 3 tonal surface) */
    #${UPDATE_SNACKBAR_ID} {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 100010;
      max-width: 360px;
      box-sizing: border-box;
      padding: 14px 16px;
      border-radius: ${rCard}px;
      background: ${cardTint};
      color: ${onSurface};
      box-shadow: 0 12px 32px rgba(0, 0, 0, ${isLight ? '.22' : '.55'});
      font-family: ${getFontStack(cfg.fontStyle)};
      display: none;
    }
    #${UPDATE_SNACKBAR_ID}[data-visible="1"] { display: block; }
    #${UPDATE_SNACKBAR_ID} .m3-upd-text { font-size: 13px; line-height: 1.45; margin-bottom: 10px; }
    #${UPDATE_SNACKBAR_ID} .m3-upd-actions { display: flex; gap: 8px; justify-content: flex-end; }
    #${UPDATE_SNACKBAR_ID} button {
      border: 0;
      border-radius: 999px;
      padding: 7px 14px;
      font: 600 12px/1.4 ${getFontStack(cfg.fontStyle)};
      cursor: pointer;
    }
    #${UPDATE_SNACKBAR_ID} .m3-upd-install { background: ${accentSolid}; color: ${onAccent}; }
    #${UPDATE_SNACKBAR_ID} .m3-upd-later { background: ${primaryContainer}; color: ${onSurface}; }
    #${UPDATE_SNACKBAR_ID} button:focus-visible { outline: 2px solid ${accentSolid} !important; outline-offset: 2px !important; }
    #${NEWYEAR_GREETING_ID} {
      position: fixed;
      left: 50%;
      bottom: 28px;
      transform: translateX(-50%);
      z-index: 100022;
      max-width: min(92vw, 420px);
      box-sizing: border-box;
      padding: 16px 20px;
      border-radius: ${rDrawer}px;
      background: ${isLight ? '#ffffff' : cardTint};
      color: ${onSurface};
      box-shadow: 0 16px 40px rgba(0, 0, 0, ${isLight ? '.22' : '.55'});
      font-family: ${getFontStack(cfg.fontStyle)};
      text-align: center;
      display: none;
    }
    #${NEWYEAR_GREETING_ID}[data-visible="1"] { display: block; }
    #${NEWYEAR_GREETING_ID} .m3-ny-title { font-size: 20px; font-weight: 700; letter-spacing: -0.01em; margin-bottom: 4px; }
    #${NEWYEAR_GREETING_ID} .m3-ny-body { font-size: 13px; line-height: 1.45; opacity: 0.88; margin-bottom: 12px; }
    #${NEWYEAR_GREETING_ID} button {
      border: 0;
      border-radius: 999px;
      padding: 8px 18px;
      background: ${accentSolid};
      color: ${onAccent};
      font: 600 12px/1.4 ${getFontStack(cfg.fontStyle)};
      cursor: pointer;
    }
    #${NEWYEAR_GREETING_ID} button:focus-visible { outline: 2px solid ${accentSolid} !important; outline-offset: 2px !important; }
    .m3-ny-ornament {
      position: fixed;
      z-index: 100021;
      pointer-events: none;
      --m3-holly-leaf: hsl(145, 36%, 48%);
      --m3-holly-vein: hsl(145, 45%, 72%);
      --m3-holly-berry: hsl(4, 66%, 58%);
      --m3-holly-shine: hsl(4, 90%, 82%);
    }
    /* Player progress + hover scrubber: always the mod accent, never YouTube
       red, in every theme. Scoped to .html5-video-player so the inline feed
       preview player (#inline-preview-player) is covered too, not just the
       watch-page #movie_player. Hover preview is an accent tint. */
    html[data-m3-theme] .html5-video-player .ytp-play-progress,
    html[data-m3-theme] .html5-video-player .ytp-play-progress.ytp-swatch-background-color {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-scrubber-button,
    html[data-m3-theme] .html5-video-player .ytp-scrubber-button.ytp-swatch-background-color {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
      box-shadow: none !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-progress-list {
      background: ${isLight ? 'rgba(0,0,0,.18)' : `hsla(${h}, 30%, 55%, 0.30)`} !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-load-progress {
      background: ${isLight ? 'rgba(0,0,0,.26)' : `hsla(${h}, 45%, 82%, 0.32)`} !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-hover-progress,
    html[data-m3-theme] .html5-video-player .ytp-hover-progress.ytp-hover-progress-light {
      background: ${hoverAccent} !important;
      background-color: ${hoverAccent} !important;
      background-image: none !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-progress-linear-live-buffer,
    html[data-m3-theme] .html5-video-player .ytp-chapter-hover-progress {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
    }
    /* Keyboard/double-tap seek pill ("-5" / "+10"): accent pill with
       on-accent arrow + duration instead of YouTube's red pill. */
    html[data-m3-theme] .ytp-seek-overlay-animation {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
      border-radius: 999px !important;
      padding: 8px 16px !important;
      box-shadow: none !important;
    }
    html[data-m3-theme] .ytp-seek-overlay-duration {
      color: ${onAccent} !important;
      text-shadow: none !important;
    }
    html[data-m3-theme] .ytp-seek-overlay-arrow svg,
    html[data-m3-theme] .ytp-seek-overlay-arrow svg path {
      fill: ${onAccent} !important;
      color: ${onAccent} !important;
    }
    /* Unified seek pill (current delhi player): same accent treatment on the
       flex content row that carries the arrow + "-5"/"+10" text. The wrapper
       carries YouTube's red gradient background-image; kill it so no red
       rim peeks out around the accent content. */
    html[data-m3-theme] .ytp-unified-seek-wrapper {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
    }
    html[data-m3-theme] .ytp-unified-seek-content {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
      border-radius: 999px !important;
      padding: 6px 12px !important;
      box-shadow: none !important;
    }
    html[data-m3-theme] .ytp-unified-seek-text {
      color: ${onAccent} !important;
    }
    html[data-m3-theme] .ytp-unified-seek-icon-left-wrapper svg,
    html[data-m3-theme] .ytp-unified-seek-icon-right-wrapper svg,
    html[data-m3-theme] .ytp-unified-seek-icon-left-wrapper svg path,
    html[data-m3-theme] .ytp-unified-seek-icon-right-wrapper svg path {
      fill: ${onAccent} !important;
      color: ${onAccent} !important;
    }
    /* Inline feed preview progress (new view-model bar, not .ytp-*): played
       portion carries a red gradient and the playhead dot is solid red. */
    html[data-m3-theme] .ytProgressBarLineProgressBarPlayed,
    html[data-m3-theme] .ytProgressBarPlayheadProgressBarPlayheadDot {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
    }
    html[data-m3-theme] .ytProgressBarLineProgressBarHovered {
      background-color: ${hoverAccent} !important;
      background-image: none !important;
    }
    /* Watched-progress segment on thumbnails (home/channel/search rows):
       same red gradient by default — recolor to the accent. */
    html[data-m3-theme] .ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
    }
    /* M3 motion for the scrubber: calm eased scale instead of YouTube's snap */
    html[data-m3-theme] .html5-video-player .ytp-progress-list,
    html[data-m3-theme] .html5-video-player .ytp-scrubber-button,
    html[data-m3-theme] .html5-video-player .ytp-hover-progress {
      transition: transform 200ms cubic-bezier(0.2, 0, 0, 1), background-color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-progress-bar-container:hover:not([aria-disabled="true"]) .ytp-progress-list,
    html[data-m3-theme] .html5-video-player.ytp-drag .ytp-progress-list {
      transform: none !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-progress-bar-container:hover:not([aria-disabled="true"]) .ytp-scrubber-button,
    html[data-m3-theme] .html5-video-player.ytp-drag .ytp-scrubber-button {
      transform: scale(1.25) !important;
    }
    ${
      isMy
        ? `
      /* Шапка и элементы управления в стиле Material You */
      html[data-m3-theme="material-you"] #voice-search-button button,
      html[data-m3-theme="material-you"] ytd-masthead #buttons ytd-button-renderer button,
      html[data-m3-theme="material-you"] ytd-masthead #buttons yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-notification-topbar-button-renderer button,
      html[data-m3-theme="material-you"] ytd-notification-topbar-button-renderer .yt-spec-button-shape-next {
        background: ${cardTint} !important;
        color: ${onSurface} !important;
        border-radius: ${rCtrl}px !important;
        border: 0 !important;
      }
      /* Guide (hamburger) button: transparent by default, one centered 40px
         state layer on hover. The native yt-interaction stroke circle sits
         offset behind the shrunken inner button, so it is dropped entirely. */
      html[data-m3-theme="material-you"] ytd-masthead yt-icon-button {
        background: transparent !important;
        /* Native host padding (~8px) offsets the inner button from the
           host's center once the button is sized to the full 40px. */
        padding: 0 !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead yt-icon-button button {
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 40px !important;
        height: 40px !important;
        min-width: 40px !important;
        /* Native yt-icon-button margins push the button 8px down-right
           inside its 40px host; without this the glyph sits off-center. */
        margin: 0 !important;
        padding: 0 !important;
        background: transparent !important;
        border: 0 !important;
        border-radius: 999px !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead yt-icon-button button:hover {
        background: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead yt-icon-button yt-interaction {
        display: none !important;
      }
      /* Pure M3 buttons, no Liquid Glass: kill the light-wash/rim overlay
         shapes and the backdrop-blur experiment on YouTube button shapes. */
      html[data-m3-theme="material-you"] yt-light-shape,
      html[data-m3-theme="material-you"] .contribYtLightShapeHost {
        display: none !important;
      }
      html[data-m3-theme="material-you"] .ytSpecButtonShapeNextHost {
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      /* Search: standalone pill field + separate accent search button + round mic (per reference) */
      html[data-m3-theme="material-you"] ytd-searchbox,
      html[data-m3-theme="material-you"] yt-searchbox.ytSearchboxComponentHost,
      html[data-m3-theme="material-you"] #search-form {
        background: transparent !important;
        background-color: transparent !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        padding: 0 !important;
        overflow: visible !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInputWrapper {
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInputContainer {
        display: flex !important;
        align-items: center !important;
        gap: 8px !important;
        background: transparent !important;
        min-width: 0 !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInputBox {
        flex: 1 1 auto !important;
        display: flex !important;
        align-items: center !important;
        width: auto !important;
        min-width: 0 !important;
        height: 40px !important;
        margin: 0 !important;
        padding: 0 6px 0 16px !important;
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        background-image: none !important;
        border: 0 !important;
        outline: 0 !important;
        border-radius: 999px !important;
        box-shadow: none !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        transition: background-color 160ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInputBox:focus-within {
        background: ${cardHover} !important;
        border-color: transparent !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchForm {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      /* The native in-field magnifier overlaps the typed text once our separate
         accent search pill + keyboard button are in place; the photo has none. */
      html[data-m3-theme="material-you"] .ytSearchboxComponentInnerSearchIcon {
        display: none !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInput {
        width: 100% !important;
        min-width: 0 !important;
        background: transparent !important;
        color: ${onSurface} !important;
        caret-color: ${validHex} !important;
        font-size: 15px !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentInput::placeholder {
        color: ${searchPlaceholder} !important;
        opacity: 1 !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentYtdTextInputAssistantWrapper {
        flex: 0 0 auto !important;
        display: inline-flex !important;
        align-items: center !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      html[data-m3-theme="material-you"] .ytdTextInputAssistantButton {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 30px !important;
        height: 30px !important;
        padding: 5px !important;
        margin: 0 !important;
        background: transparent !important;
        border: 0 !important;
        border-radius: 999px !important;
        color: ${searchPlaceholder} !important;
        cursor: pointer !important;
      }
      html[data-m3-theme="material-you"] .ytdTextInputAssistantButton:hover {
        background: ${cardHover} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] .ytdTextInputAssistantButton > :is(svg,span).m3-yt-icon {
        display: block !important;
        width: 20px !important;
        height: 20px !important;
        fill: currentColor !important;
        color: inherit !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchButton,
      html[data-m3-theme="material-you"] #search-icon-legacy {
        flex: 0 0 auto !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 64px !important;
        min-width: 64px !important;
        height: 40px !important;
        margin: 0 !important;
        padding: 0 !important;
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        background-image: none !important;
        color: ${onAccent} !important;
        border: 0 !important;
        border-radius: 999px !important;
        box-shadow: none !important;
        transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), color 180ms cubic-bezier(0.2, 0, 0, 1), transform 160ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchButton svg,
      html[data-m3-theme="material-you"] #search-icon-legacy svg {
        color: inherit !important;
        fill: currentColor !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchButton:hover,
      html[data-m3-theme="material-you"] #search-icon-legacy:hover {
        background: ${ctaHover} !important;
        background-color: ${ctaHover} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchButton:active,
      html[data-m3-theme="material-you"] #search-icon-legacy:active {
        transform: scale(0.96) !important;
      }
      html[data-m3-theme="material-you"] #voice-search-button {
        background: transparent !important;
        border: 0 !important;
        padding: 0 !important;
      }
      html[data-m3-theme="material-you"] #voice-search-button button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 40px !important;
        min-width: 40px !important;
        height: 40px !important;
        padding: 0 !important;
        background: ${cardTint} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border: 1px solid ${searchBorder} !important;
        border-radius: 999px !important;
        box-shadow: none !important;
        transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), color 180ms cubic-bezier(0.2, 0, 0, 1), transform 160ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] #voice-search-button button:hover {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead #buttons yt-button-shape button:hover {
        background: ${cardHover} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] #voice-search-button button:active {
        transform: scale(0.94) !important;
      }
      /* Suggestions dropdown follows the M3 search field surface */
      html[data-m3-theme="material-you"] .ytSearchboxComponentSuggestionsContainer {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        border: 1px solid ${searchBorder} !important;
        border-radius: ${rCard}px !important;
        box-shadow: 0 14px 34px rgba(0, 0, 0, ${isLight ? '.18' : '.5'}) !important;
        padding: 8px 0 !important;
        margin-top: 6px !important;
        overflow-y: auto !important;
        overscroll-behavior: contain;
      }

      /* Отступы подписей в полном сайдбаре */
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer #endpoint {
        gap: 18px !important;
        padding-left: 16px !important;
      }
      html[data-m3-theme="material-you"] ytd-guide-section-renderer #guide-section-title {
        padding-left: 16px !important;
      }
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer { color: ${onSurface} !important; }
      /* Guide icons in the mod accent (the blue Material glyphs), not white */
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
      }
      /* Collapsible section chevrons + the wide "Ещё/Развернуть" toggle pill */
      html[data-m3-theme="material-you"] ytd-guide-collapsible-section-renderer svg:not(.m3-yt-icon) {
        color: ${accentSolid} !important;
        fill: currentColor !important;
      }
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer svg:not(.m3-yt-icon),
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer svg:not(.m3-yt-icon) {
        color: ${accentSolid} !important;
        fill: currentColor !important;
      }
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer #endpoint {
        background: ${cardTint} !important;
        border-radius: ${rCtrl}px !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer #endpoint:hover {
        background: ${cardHover} !important;
      }
      /* Filter chips (home feed + search sub-menu): M3 tonal chips, accent
         when selected, instead of the native grey/white pills */
      html[data-m3-theme="material-you"] .ytChipShapeChip {
        box-sizing: border-box !important;
        height: 32px !important;
        margin: 0 !important;
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: ${rChip}px !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      html[data-m3-theme="material-you"] yt-chip-cloud-chip-renderer {
        box-sizing: border-box !important;
        height: 32px !important;
        border: 0 !important;
        vertical-align: middle !important;
      }
      html[data-m3-theme="material-you"] yt-chip-cloud-chip-renderer .ytChipShapeButtonReset {
        height: 100% !important;
        padding: 0 !important;
      }
      /* Fullscreen quick actions (like/dislike/comments/share): match the
         player's solid tonal M3 pills instead of transparent outline buttons */
      html[data-m3-theme] .ytp-fullscreen-quick-actions {
        background: transparent !important;
        border: 0 !important;
        box-shadow: none !important;
        gap: 8px !important;
      }
      html[data-m3-theme] .ytp-fullscreen-quick-actions button,
      html[data-m3-theme] .ytp-fullscreen-quick-actions .ytSpecButtonShapeNextHost {
        box-sizing: border-box !important;
        height: 40px !important;
        padding: 0 12px !important;
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        background-image: none !important;
        border: 0 !important;
        border-radius: 999px !important;
        color: ${onSurface} !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      html[data-m3-theme] .ytp-fullscreen-quick-actions button:hover {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
      }
      html[data-m3-theme] .ytp-fullscreen-quick-actions button svg {
        fill: currentColor !important;
        color: inherit !important;
      }
      html[data-m3-theme="material-you"] .ytChipShapeChip:hover {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] .ytChipShapeChip.ytChipShapeActive {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] .ytChipShapeChip.ytChipShapeActive:hover {
        background: ${ctaHover} !important;
        background-color: ${ctaHover} !important;
      }
      /* No ambient backdrops: bare M3 background around Shorts and on
         channel pages instead of the blurred/colored halo */
      html[data-m3-theme="material-you"] .reel-video-in-sequence-thumbnail,
      html[data-m3-theme="material-you"] .ytLightContainerShapeCone {
        display: none !important;
      }
      /* Notifications panel: transparent M3 header instead of the grey bar */
      html[data-m3-theme="material-you"] ytd-simple-menu-header-renderer {
        background: transparent !important;
        background-color: transparent !important;
      }
      html[data-m3-theme="material-you"] ytd-multi-page-menu-renderer #header {
        background: transparent !important;
        background-color: transparent !important;
        border-bottom: 1px solid ${dividerTint} !important;
      }
      /* Share dialog: tonal hover targets, accent primary action, pill link field */
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer button.yt-share-target-renderer {
        color: ${onSurface} !important;
        border-radius: ${rChip}px !important;
      }
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer button.yt-share-target-renderer:hover {
        background: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer .ytSpecButtonShapeNextFilled {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer input {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        color: ${onSurface} !important;
        border: 1px solid ${searchBorder} !important;
        border-radius: 999px !important;
      }
      /* Ask-panel suggestion icons in the accent */
      html[data-m3-theme="material-you"] #anchored-panel button svg,
      html[data-m3-theme="material-you"] #anchored-panel button svg path {
        fill: ${validHex} !important;
        color: ${accentSolid} !important;
      }
      /* Community post composer (own channel): M3 card surface */
      html[data-m3-theme="material-you"] ytd-backstage-post-dialog-renderer {
        background: ${cardTint} !important;
        border: 1px solid ${isLight ? 'rgba(0,0,0,.08)' : `hsla(${h}, 55%, 65%, 0.24)`} !important;
        border-radius: ${rCard}px !important;
      }
      /* Channel posts: solid M3 cards */
      html[data-m3-theme="material-you"] ytd-backstage-post-thread-renderer {
        background: ${cardTint} !important;
        border: 1px solid ${isLight ? 'rgba(0,0,0,.08)' : `hsla(${h}, 55%, 65%, 0.24)`} !important;
        border-radius: ${rCard}px !important;
      }
      /* Live chat + watching/description cards */
      html[data-m3-theme="material-you"] ytd-live-chat-frame {
        background: ${bgTint} !important;
        border: 1px solid ${isLight ? 'rgba(0,0,0,.08)' : `hsla(${h}, 55%, 65%, 0.24)`} !important;
        border-radius: ${rCard}px !important;
      }
      html[data-m3-theme="material-you"] ytd-live-chat-header-renderer {
        background: ${cardTint} !important;
        border-radius: ${rCard}px ${rCard}px 0 0 !important;
      }
      html[data-m3-theme="material-you"] ytd-live-chat-text-input-renderer #input {
        background: ${cardTint} !important;
        border-radius: 999px !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #description {
        background: ${cardTint} !important;
        border-radius: ${rCard}px !important;
      }
      /* Description card matches the "YouTube Детям" banner: same surface
         tokens, flat fill, no striping, contained by one rounded rect. */
      html[data-m3-theme="material-you"] #description,
      html[data-m3-theme="material-you"] #description-inner {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: ${rCard}px !important;
        box-shadow: none !important;
      }
      /* All icon buttons lose their outline rim (search bar, masthead,
         voice, keyboard, Shorts overlay): flat tonal fill only. */
      html[data-m3-theme="material-you"] .ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-masthead button.ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] #voice-search-button button,
      html[data-m3-theme="material-you"] .ytdTextInputAssistantButton,
      html[data-m3-theme="material-you"] .ytSearchboxComponentSearchButton {
        border: 0 !important;
        outline: 0 !important;
        box-shadow: none !important;
      }
      /* Create button: text label only, no plus icon, no rim */
      html[data-m3-theme="material-you"] ytd-masthead button[aria-label="Создать"] .ytSpecButtonShapeNextIcon,
      html[data-m3-theme="material-you"] ytd-masthead button[aria-label="Create"] .ytSpecButtonShapeNextIcon {
        display: none !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead button[aria-label="Создать"],
      html[data-m3-theme="material-you"] ytd-masthead button[aria-label="Create"] {
        border: 0 !important;
        box-shadow: none !important;
      }
      /* Shorts circular buttons: flat M3 surface, no shiny rim or glass texture */
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer .ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-shorts-player-overlay-renderer .ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer button.ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-shorts button.ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] .ytdVolumeControlsMuteIconButton {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
        background-image: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        border: 0 !important;
        border-radius: 999px !important;
        box-shadow: none !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer .ytSpecButtonShapeNextHost :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-shorts .ytSpecButtonShapeNextHost :is(svg,span).m3-yt-icon {
        fill: ${onSurface} !important;
        color: ${onSurface} !important;
        opacity: 1 !important;
      }
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer yt-light-shape,
      html[data-m3-theme="material-you"] ytd-shorts yt-light-shape {
        display: none !important;
      }
      /* Shorts subscription CTA stays accent-filled on top of the flat bar */
      html[data-m3-theme="material-you"] ytd-reel-video-renderer yt-subscribe-button-view-model button.ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-shorts yt-subscribe-button-view-model button.ytSpecButtonShapeNextHost {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
        border: 0 !important;
        border-radius: 999px !important;
      }
      html[data-m3-theme="material-you"] ytd-reel-video-renderer yt-subscribe-button-view-model button.ytSpecButtonShapeNextHost :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-shorts yt-subscribe-button-view-model button.ytSpecButtonShapeNextHost :is(svg,span).m3-yt-icon {
        fill: ${onAccent} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] .ytSpecButtonShapeNextOutline {
        border: 0 !important;
        box-shadow: none !important;
      }
      /* Account menu leading icons: Material You accent glyphs */
      html[data-m3-theme="material-you"] ytd-multi-page-menu-renderer ytd-compact-link-renderer #content-icon :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
        fill: currentColor !important;
        opacity: 1 !important;
      }
      /* Menu list items (bell preference, tile ⋮, avatar sheet): M3 list
         text and icons in the accent, no raised native outlines. */
      html[data-m3-theme="material-you"] ytd-menu-service-item-renderer,
      html[data-m3-theme="material-you"] ytd-menu-navigation-item-renderer,
      html[data-m3-theme="material-you"] yt-list-item-view-model {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-menu-service-item-renderer :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-menu-navigation-item-renderer :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] yt-list-item-view-model :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
        fill: currentColor !important;
      }
      /* Shorts text layer: channel, title, action counts all read as M3
         on-surface ink (no white-on-white from host theme leakage). */
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer yt-formatted-string,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer span,
      html[data-m3-theme="material-you"] ytd-shorts yt-formatted-string,
      html[data-m3-theme="material-you"] ytd-shorts span {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #subscribe-button button,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #subscribe-button a,
      html[data-m3-theme="material-you"] ytd-shorts #subscribe-button button,
      html[data-m3-theme="material-you"] ytd-shorts #subscribe-button a {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
        border: 0 !important;
        border-radius: 999px !important;
      }
      /* Comments: full M3 treatment — text ink, tonal like/reply, thread
         lines tinted from the accent instead of grey/white. */
      html[data-m3-theme="material-you"] ytd-comments,
      html[data-m3-theme="material-you"] ytd-shorts ytd-item-section-renderer {
        background: ${bgTint} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer,
      html[data-m3-theme="material-you"] ytd-comment-view-model,
      html[data-m3-theme="material-you"] ytd-comment-renderer {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer yt-formatted-string,
      html[data-m3-theme="material-you"] ytd-comment-view-model yt-formatted-string,
      html[data-m3-theme="material-you"] ytd-comment-renderer yt-formatted-string,
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer span,
      html[data-m3-theme="material-you"] ytd-comment-view-model span {
        color: inherit !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer #author-text span,
      html[data-m3-theme="material-you"] ytd-comment-view-model #author-text span,
      html[data-m3-theme="material-you"] ytd-comment-renderer #author-text span {
        color: ${onSurface} !important;
        font-weight: 600 !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer #published-time-text,
      html[data-m3-theme="material-you"] ytd-comment-view-model #published-time-text,
      html[data-m3-theme="material-you"] ytd-comment-renderer #published-time-text {
        color: ${textSecondary} !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer like-button-view-model button,
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer dislike-button-view-model button,
      html[data-m3-theme="material-you"] ytd-comment-view-model like-button-view-model button,
      html[data-m3-theme="material-you"] ytd-comment-view-model dislike-button-view-model button,
      html[data-m3-theme="material-you"] ytd-comment-renderer like-button-view-model button,
      html[data-m3-theme="material-you"] ytd-comment-renderer dislike-button-view-model button {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: 999px !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer like-button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] ytd-comment-view-model like-button-view-model button[aria-pressed="true"] {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] ytd-comment-thread-renderer #reply-button button,
      html[data-m3-theme="material-you"] ytd-comment-view-model #reply-button button,
      html[data-m3-theme="material-you"] ytd-comment-renderer #reply-button button {
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: 999px !important;
      }
      /* Masthead notification bell in the accent like the guide glyphs */
      html[data-m3-theme="material-you"] ytd-notification-topbar-button-renderer :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
      }
      /* Unread notification badge: replace YouTube's #e1002d red circle with
         a Material You accent badge, surface-colored ring and onAccent ink. */
      html[data-m3-theme="material-you"] .ytSpecIconBadgeShapeTypeNotification .ytSpecIconBadgeShapeBadge,
      html[data-m3-theme="material-you"] .ytSpecIconBadgeShapeTypeCart .ytSpecIconBadgeShapeBadge {
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
        border-color: ${bgTint} !important;
        border-radius: 999px !important;
        font-family: ${getFontStack(cfg.fontStyle)} !important;
        font-size: 10px !important;
        font-weight: 600 !important;
        line-height: 12px !important;
        min-width: 16px !important;
        width: auto !important;
        height: 16px !important;
        padding: 0 3px !important;
        box-sizing: border-box !important;
        box-shadow: none !important;
      }
      /* Popup menu item icons in the accent (bell menu, tile menus, ...) */
      html[data-m3-theme="material-you"] ytd-menu-service-item-renderer :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-menu-navigation-item-renderer :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
      }
      /* No grey strip behind the filter chips: bar sits on the page surface,
         and the frosted masthead layer stops blurring over it */
      html[data-m3-theme="material-you"] ytd-feed-filter-chip-bar-renderer,
      html[data-m3-theme="material-you"] #chips-wrapper,
      html[data-m3-theme="material-you"] #chips {
        background: transparent !important;
        background-color: transparent !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      html[data-m3-theme="material-you"] ytd-masthead #background {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      /* Shorts engagement panels (Ask/Gemini, music info): solid M3 surface,
         tonal suggestion/action pills, pill-shaped input */
      html[data-m3-theme="material-you"] ytd-engagement-panel-section-list-renderer {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
      }
      html[data-m3-theme="material-you"] #anchored-panel button {
        border-radius: 12px !important;
      }
      html[data-m3-theme="material-you"] #anchored-panel button:hover {
        background-color: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] #anchored-panel input,
      html[data-m3-theme="material-you"] #anchored-panel [contenteditable="true"] {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        border-radius: 999px !important;
      }
      /* Shorts overlay header buttons (play/mute top-left, sparkle/more
         top-right): solid M3 circles instead of translucent dark glass */
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer .ytSpecButtonShapeNextHost,
      html[data-m3-theme="material-you"] ytd-shorts-player-overlay-renderer .ytSpecButtonShapeNextHost {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      /* Shorts comments sheet: solid M3 panel over the video */
      html[data-m3-theme="material-you"] ytd-shorts ytd-item-section-renderer {
        background: ${cardTint} !important;
      }
      /* Comment/post text must sit on the card, not on the expander's own
         page-colored block (visible as black bars behind the text). The div
         carries id="content", so it needs the ID in the selector to beat the
         page-background rule above. */
      html[data-m3-theme="material-you"] ytd-expander > div#content,
      html[data-m3-theme="material-you"] ytd-comment-view-model ytd-expander > div,
      html[data-m3-theme="material-you"] ytd-backstage-post-thread-renderer ytd-expander > div {
        background-color: transparent !important;
        background-image: none !important;
      }
      /* Paper dialogs (share, confirmations): M3 card surface */
      html[data-m3-theme="material-you"] tp-yt-paper-dialog {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        color: ${onSurface} !important;
        border-radius: ${rPopup}px !important;
      }
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer .ytSpecButtonShapeNextOutline {
        border-color: ${searchBorder} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] yt-unified-share-panel-renderer .ytSpecButtonShapeNextOutline:hover {
        background: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] .m3-shorts-cutout { fill: ${bgTint} !important; }
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer[active] .m3-shorts-cutout,
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer[active] .m3-shorts-cutout { fill: ${cardTint} !important; }
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer #endpoint,
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer tp-yt-paper-item,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer a { border-radius: ${rCtrl}px !important; color: ${onSurface} !important; }
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer:hover #endpoint,
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer:hover tp-yt-paper-item,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer:hover a,
      html[data-m3-theme="material-you"] #expander-item:hover tp-yt-paper-item,
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer:hover tp-yt-paper-item { background: ${primaryContainer} !important; color: ${onSurface} !important; }
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer[active] #endpoint,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer[active] a,
      html[data-m3-theme="material-you"] ytd-mini-guide-entry-renderer[active],
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer[active] { background: ${primaryContainer} !important; border-radius: ${rCtrl}px !important; color: ${accentSolid} !important; }
      html[data-m3-theme="material-you"] ytd-popup-container,
      html[data-m3-theme="material-you"] tp-yt-iron-dropdown,
      html[data-m3-theme="material-you"] tp-yt-iron-dropdown #contentWrapper,
      html[data-m3-theme="material-you"] ytd-multi-page-menu-renderer,
      html[data-m3-theme="material-you"] yt-sheet-view-model :is(svg,span).m3-yt-icon {
        color: ${accentSolid} !important;
      }
      /* Light appearance: YouTube's dark-theme ink leaks into popup/sheet
         item text (white on light surfaces). Force ink to the surface color. */
      html[data-m3-theme="material-you"][data-m3-appearance="light"] yt-list-item-view-model,
      html[data-m3-theme="material-you"][data-m3-appearance="light"] yt-list-item-view-model * {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"][data-m3-appearance="light"] tp-yt-iron-dropdown :is(div, span, yt-formatted-string, h2, h3, tp-yt-paper-item) {
        color: inherit !important;
      }
      /* Notification items carry their own dark-theme ink from shadow/child
         rules; force the whole menu subtree to inherit the surface ink. */
      html[data-m3-theme="material-you"][data-m3-appearance="light"] ytd-multi-page-menu-renderer {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"][data-m3-appearance="light"] ytd-multi-page-menu-renderer *:not(svg):not(path) {
        color: inherit !important;
      }
      /* Watch title ink in light appearance (leaks dark-theme white) */
      html[data-m3-theme="material-you"][data-m3-appearance="light"] ytd-watch-metadata h1,
      html[data-m3-theme="material-you"][data-m3-appearance="light"] ytd-watch-metadata #title {
        color: ${onSurface} !important;
      }
      /* Watch description: card surface + readable ink in light appearance */
      html[data-m3-theme="material-you"][data-m3-appearance="light"] #description {
        background: ${cardTint} !important;
        background-color: ${cardTint} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"][data-m3-appearance="light"] #description :not(a) {
        color: inherit !important;
      }
      html[data-m3-theme="material-you"] yt-sheet-view-model,
      html[data-m3-theme="material-you"] ytd-guide-collapsible-entry-renderer #endpoint,
      html[data-m3-theme="material-you"] #expander-item tp-yt-paper-item,
      html[data-m3-theme="material-you"] tp-yt-paper-listbox,
      html[data-m3-theme="material-you"] ytd-menu-popup-renderer { background: ${cardTint} !important; background-color: ${cardTint} !important; color: ${onSurface} !important; border-radius: ${rPopup}px !important; }
      html[data-m3-theme="material-you"] tp-yt-paper-item:hover,
      html[data-m3-theme="material-you"] ytd-menu-service-item-renderer:hover,
      html[data-m3-theme="material-you"] ytd-compact-link-renderer:hover,
      html[data-m3-theme="material-you"] yt-list-item-view-model:hover { background: ${primaryContainer} !important; border-radius: ${rChip}px !important; }
      html[data-m3-theme="material-you"] yt-contextual-sheet-layout { background: ${cardTint} !important; background-color: ${cardTint} !important; color: ${onSurface} !important; border-radius: ${rPopup}px !important; }
      html[data-m3-theme="material-you"] yt-list-view-model { padding: 8px !important; box-sizing: border-box !important; }
      @keyframes m3-sheet-in { from { opacity: 0; transform: translateX(-14px) scale(.98); } to { opacity: 1; transform: translateX(0) scale(1); } }
      @keyframes m3-sheet-out { from { opacity: 1; transform: translateX(0) scale(1); } to { opacity: 0; transform: translateX(-14px) scale(.98); } }
      html[data-m3-theme="material-you"] tp-yt-iron-dropdown:not([aria-hidden="true"]) > #contentWrapper { animation: m3-sheet-in 160ms cubic-bezier(.05,.7,.1,1); transform-origin: 0 50%; }
      html[data-m3-theme="material-you"][data-m3-style="expressive"] tp-yt-iron-dropdown.m3-sheet-closing > #contentWrapper { animation: m3-sheet-out 150ms cubic-bezier(.2,0,0,1) forwards; transform-origin: 0 50%; }
      html[data-m3-theme="material-you"] ytd-guide-entry-renderer .guide-entry-badge,
      html[data-m3-theme="material-you"] #newness-dot { background: ${accentSolid} !important; }
      html[data-m3-theme="material-you"] ytd-rich-grid-media { background: ${cardTint} !important; border-radius: ${rCard}px !important; padding: 10px !important; border: 1px solid ${isLight ? 'rgba(0,0,0,.06)' : `hsla(${h}, 50%, 60%, 0.16)`}; }
      html[data-m3-theme="material-you"] yt-chip-cloud-chip-renderer { border-radius: ${rChip}px !important; background: ${cardTint} !important; color: ${onSurface} !important; }
      html[data-m3-theme="material-you"] yt-chip-cloud-chip-renderer[selected],
      html[data-m3-theme="material-you"] yt-chip-cloud-chip-renderer[aria-selected="true"] { background: ${accentSolid} !important; color: ${onAccent} !important; }
      /* Watch: actions row under the title (tonal pills, accent subscribe) */
      html[data-m3-theme="material-you"] #top-level-buttons ytd-button-renderer yt-button-shape button,
      html[data-m3-theme="material-you"] #top-level-buttons-computed yt-button-shape button,
      html[data-m3-theme="material-you"] #top-level-buttons-computed button-view-model button,
      html[data-m3-theme="material-you"] #top-level-buttons-computed button-view-model a,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions yt-button-shape a,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button-view-model button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button-view-model a,
      html[data-m3-theme="material-you"] ytd-watch-metadata yt-button-shape button {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] #top-level-buttons ytd-button-renderer yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] #top-level-buttons-computed yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] #top-level-buttons-computed button-view-model button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] #top-level-buttons-computed button-view-model a:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions yt-button-shape a:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button-view-model button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button-view-model a:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button[disabled],
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button.ytSpecButtonShapeNextDisabled,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button.yt-spec-button-shape-next--disabled {
        background: ${cardTint} !important;
        color: ${disabledFg} !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions button:focus-visible,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions a:focus-visible,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button:focus-visible,
      html[data-m3-theme="material-you"] #sponsor-button button:focus-visible,
      html[data-m3-theme="material-you"] #sponsor-button a:focus-visible,
      html[data-m3-theme="material-you"] reel-action-bar-view-model button:focus-visible,
      html[data-m3-theme="material-you"] reel-action-bar-view-model a:focus-visible {
        outline: 2px solid ${accentSolid} !important;
        outline-offset: 2px !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions segmented-like-dislike-button-view-model like-button-view-model yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions segmented-like-dislike-button-view-model like-button-view-model button-view-model button,
      html[data-m3-theme="material-you"] segmented-like-dislike-button-view-model like-button-view-model yt-button-shape button,
      html[data-m3-theme="material-you"] segmented-like-dislike-button-view-model like-button-view-model button-view-model button {
        border-radius: ${rCtrl}px 0 0 ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions segmented-like-dislike-button-view-model like-button-view-model button::after,
      html[data-m3-theme="material-you"] segmented-like-dislike-button-view-model like-button-view-model button::after {
        background: ${dividerTint} !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions segmented-like-dislike-button-view-model dislike-button-view-model yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions segmented-like-dislike-button-view-model dislike-button-view-model button-view-model button,
      html[data-m3-theme="material-you"] segmented-like-dislike-button-view-model dislike-button-view-model yt-button-shape button,
      html[data-m3-theme="material-you"] segmented-like-dislike-button-view-model dislike-button-view-model button-view-model button {
        border-radius: 0 ${rCtrl}px ${rCtrl}px 0 !important;
      }
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions like-button-view-model yt-button-shape button[aria-pressed="true"],
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions like-button-view-model button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions dislike-button-view-model yt-button-shape button[aria-pressed="true"],
      html[data-m3-theme="material-you"] ytd-watch-metadata #actions dislike-button-view-model button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] like-button-view-model yt-button-shape button[aria-pressed="true"],
      html[data-m3-theme="material-you"] like-button-view-model button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] dislike-button-view-model yt-button-shape button[aria-pressed="true"],
      html[data-m3-theme="material-you"] dislike-button-view-model button-view-model button[aria-pressed="true"] {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }

      /* Subscribe (accent filled) vs Subscribed (tonal container) & Sponsor / Call-to-action */
      html[data-m3-theme="material-you"] #subscribe-button yt-button-shape button,
      html[data-m3-theme="material-you"] #subscribe-button button-view-model button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button-view-model button,
      html[data-m3-theme="material-you"] ytd-reel-video-renderer #subscribe-button button,
      html[data-m3-theme="material-you"] ytd-reel-video-renderer #subscribe-button a,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #subscribe-button button,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #subscribe-button a,
      html[data-m3-theme="material-you"] ytd-shorts #subscribe-button button,
      html[data-m3-theme="material-you"] ytd-shorts #subscribe-button a {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        background-image: none !important;
        color: ${onAccent} !important;
        border: 0 !important;
        outline: 0 !important;
        border-radius: 999px !important;
        box-shadow: none !important;
      }
      html[data-m3-theme="material-you"] #subscribe-button #notification-preference-button yt-button-shape button,
      html[data-m3-theme="material-you"] #subscribe-button #notification-preference-button button-view-model button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer #notification-preference-button button,
      html[data-m3-theme="material-you"] ytd-subscription-notification-toggle-button-renderer-next button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer[subscribed] yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer[subscribed] button-view-model button,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button.ytSpecButtonShapeNextTonal,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button.yt-spec-button-shape-next--tonal {
        background: ${primaryContainer} !important;
        background-color: ${primaryContainer} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] #subscribe-button #notification-preference-button button:hover,
      html[data-m3-theme="material-you"] ytd-subscription-notification-toggle-button-renderer-next button:hover,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer[subscribed] button:hover,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button.ytSpecButtonShapeNextTonal:hover,
      html[data-m3-theme="material-you"] ytd-subscribe-button-renderer button.yt-spec-button-shape-next--tonal:hover {
        background: ${cardHover} !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] button.ytSpecButtonShapeNextCallToAction,
      html[data-m3-theme="material-you"] a.ytSpecButtonShapeNextCallToAction,
      html[data-m3-theme="material-you"] button.yt-spec-button-shape-next--call-to-action,
      html[data-m3-theme="material-you"] a.yt-spec-button-shape-next--call-to-action {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        background-image: none !important;
        color: ${onAccent} !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] button.ytSpecButtonShapeNextCallToAction:hover,
      html[data-m3-theme="material-you"] a.ytSpecButtonShapeNextCallToAction:hover,
      html[data-m3-theme="material-you"] button.yt-spec-button-shape-next--call-to-action:hover,
      html[data-m3-theme="material-you"] a.yt-spec-button-shape-next--call-to-action:hover {
        background: ${ctaHover} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] #sponsor-button yt-button-shape button,
      html[data-m3-theme="material-you"] #sponsor-button button-view-model button,
      html[data-m3-theme="material-you"] #sponsor-button a,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button button-view-model button,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button a {
        background: ${primaryContainer} !important;
        background-color: ${primaryContainer} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] #sponsor-button yt-button-shape button:hover,
      html[data-m3-theme="material-you"] #sponsor-button button-view-model button:hover,
      html[data-m3-theme="material-you"] #sponsor-button a:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button yt-button-shape button:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button button-view-model button:hover,
      html[data-m3-theme="material-you"] ytd-watch-metadata #sponsor-button a:hover {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }

      /* Shorts: right-side action bar */
      html[data-m3-theme="material-you"] reel-action-bar-view-model button-view-model button,
      html[data-m3-theme="material-you"] reel-action-bar-view-model button-view-model a,
      html[data-m3-theme="material-you"] reel-action-bar-view-model yt-button-shape button,
      html[data-m3-theme="material-you"] reel-action-bar-view-model yt-button-shape a,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button-view-model button,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button-view-model a,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions yt-button-shape button,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions yt-button-shape a {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border: 0 !important;
        outline: 0 !important;
        border-radius: 999px !important;
        box-shadow: none !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model button-view-model button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] reel-action-bar-view-model button-view-model a:hover,
      html[data-m3-theme="material-you"] reel-action-bar-view-model yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] reel-action-bar-view-model yt-button-shape a:hover,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button-view-model button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button-view-model a:hover,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions yt-button-shape button:not([disabled]):not(.ytSpecButtonShapeNextDisabled):hover,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions yt-button-shape a:hover {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] reel-action-bar-view-model yt-button-shape button[aria-pressed="true"],
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button[aria-pressed="true"] {
        background: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model button[aria-pressed="true"] :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button[aria-pressed="true"] :is(svg,span).m3-yt-icon {
        fill: ${onAccent} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model button[aria-pressed="true"] :is(svg,span).m3-yt-icon path,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button[aria-pressed="true"] :is(svg,span).m3-yt-icon path {
        fill: ${onAccent} !important;
      }
      /* Pressed glyph stays visible on hover too (hover paints accent bg) */
      html[data-m3-theme="material-you"] reel-action-bar-view-model button[aria-pressed="true"]:hover :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button[aria-pressed="true"]:hover :is(svg,span).m3-yt-icon {
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model button[disabled],
      html[data-m3-theme="material-you"] reel-action-bar-view-model button.ytSpecButtonShapeNextDisabled,
      html[data-m3-theme="material-you"] reel-action-bar-view-model button.yt-spec-button-shape-next--disabled,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer #actions button[disabled] {
        background: ${cardTint} !important;
        color: ${disabledFg} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model .ytSpecButtonShapeWithLabelLabel,
      html[data-m3-theme="material-you"] reel-action-bar-view-model .ytSpecButtonShapeWithLabelLabel span {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] reel-action-bar-view-model pivot-button-view-model a,
      html[data-m3-theme="material-you"] ytd-reel-player-overlay-renderer pivot-button-view-model a {
        border-radius: ${rPivot}px !important;
        border: 1px solid ${dividerTint} !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }

      /* Shorts: shelf logo mark & heading */
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#f03" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#ff0033" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#f00" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#ff0000" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="red" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg path[fill="#f03" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg path[fill="#ff0033" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg path[fill="#f00" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg path[fill="#ff0000" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg path[fill="#f03" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg path[fill="#ff0033" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg path[fill="#f00" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg path[fill="#ff0000" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg path[fill="#f03" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg path[fill="#ff0033" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg path[fill="#f00" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg path[fill="#ff0000" i] {
        fill: ${validHex} !important;
      }
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#fff" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="#ffffff" i],
      html[data-m3-theme="material-you"] .ytSectionHeaderViewModelLeadingImage svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i], path[fill="red" i]) path[fill="white" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#fff" i],
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-container svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#ffffff" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#fff" i],
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-container svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#ffffff" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#fff" i],
      html[data-m3-theme="material-you"] #rich-shelf-header svg:has(path[fill="#f03" i], path[fill="#ff0033" i], path[fill="#f00" i], path[fill="#ff0000" i]) path[fill="#ffffff" i] {
        fill: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] .ytShelfHeaderLayoutTitle,
      html[data-m3-theme="material-you"] ytd-rich-shelf-renderer[is-shorts] #title-text,
      html[data-m3-theme="material-you"] ytd-reel-shelf-renderer #title-text {
        color: ${onSurface} !important;
      }

      /* Watch: player chrome. delhi keeps glyph-only controls on the video;
         painting every button with a card/accent fill broke the bar (solid
         slabs, invisible glyphs). Only the progress fill + knob + hover
         state-layer tint are themed; geometry stays native. */
      html[data-m3-theme="material-you"] .ytp-play-progress { background-color: ${accentSolid} !important; background-image: none !important; }
      html[data-m3-theme="material-you"] .ytp-scrubber-button { background-color: ${accentSolid} !important; }
      html[data-m3-theme="material-you"] .ytp-button:not(.ytp-play-button) { background-color: transparent !important; background-image: none !important; color: ${onSurface} !important; border-radius: 999px !important; }
      html[data-m3-theme="material-you"] .ytp-button:not(.ytp-play-button) svg path { fill: currentColor !important; }
      html[data-m3-theme="material-you"] .ytp-button:not(.ytp-play-button):hover { background-color: ${primaryContainer} !important; }
      html[data-m3-theme="material-you"] .ytp-button:not(.ytp-play-button):hover svg path { fill: currentColor !important; }
      html[data-m3-theme="material-you"] .ytp-button:not(.ytp-play-button):hover :is(svg,span).m3-player-icon { color: ${onSurface} !important; }
      /* Inline hover preview: never paint hidden/background player buttons
         with the watch-page surface (that was the grey halo on previews). */
      html[data-m3-theme="material-you"] #inline-preview-player .ytp-button:not(.ytp-play-button),
      html[data-m3-theme="material-you"] .html5-video-player.ytp-hide-controls .ytp-button:not(.ytp-play-button) {
        background-color: transparent !important;
        background-image: none !important;
      }
      /* Inline preview top-right controls (mute + captions): solid M3 circular
         pills with our glyphs instead of YouTube's white crossed-out speaker. */
      html[data-m3-theme="material-you"] .ytInlinePlayerControlsTopRightControlsCircleButton {
        background-color: ${cardHover} !important;
        background-image: none !important;
        border-radius: 999px !important;
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] button.ytmMuteButtonButton,
      html[data-m3-theme="material-you"] button.ytmClosedCaptioningButtonButton {
        color: ${onSurface} !important;
      }
      html[data-m3-theme="material-you"] .ytInlinePlayerControlsTopRightControlsCircleButton:hover {
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] button.ytmMuteButtonButton :is(svg,span).m3-yt-icon,
      html[data-m3-theme="material-you"] button.ytmClosedCaptioningButtonButton :is(svg,span).m3-yt-icon {
        display: block !important;
        width: 24px !important;
        height: 24px !important;
        fill: currentColor !important;
      }
      html[data-m3-theme="material-you"] .ytp-left-controls {
        align-items: center !important;
      }
      html[data-m3-theme="material-you"] .ytp-play-button {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border-radius: 999px !important;
      }
      html[data-m3-theme="material-you"] .ytp-play-button:hover {
        background-color: ${primaryContainer} !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display {
        display: inline-flex !important;
        align-items: center !important;
        align-self: center !important;
        height: auto !important;
        padding: 0 8px !important;
        margin: 0 !important;
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        border-radius: 0 !important;
        color: ${onSurface} !important;
        line-height: normal !important;
        vertical-align: middle !important;
        box-sizing: border-box !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display .ytp-time-wrapper {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 6px !important;
        height: var(--yt-delhi-pill-height, 36px) !important;
        min-height: 32px !important;
        padding: 0 14px !important;
        margin: 0 !important;
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border-radius: ${rCtrl}px !important;
        line-height: normal !important;
        vertical-align: middle !important;
        box-sizing: border-box !important;
      }
      html[data-m3-theme="material-you"] .ytp-big-mode .ytp-time-display .ytp-time-wrapper {
        height: var(--yt-delhi-big-mode-pill-height, 48px) !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display .ytp-time-wrapper::after {
        inset: 0 !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display .ytp-time-contents {
        display: inline-block !important;
        height: auto !important;
        line-height: 1.2 !important;
        white-space: nowrap !important;
        vertical-align: middle !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display:not(:has(.ytp-time-wrapper)) {
        height: var(--yt-delhi-pill-height, 36px) !important;
        padding: 0 14px !important;
        margin: 0 8px !important;
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
        border-radius: ${rCtrl}px !important;
      }
      html[data-m3-theme="material-you"] .ytp-time-display * {
        color: inherit !important;
        line-height: 1.2 !important;
        vertical-align: middle !important;
      }
      /* Default theme: bell menu still shows native YouTube icons; give it
         the same distinct M3 glyphs (all / personalized / off / unsubscribe)
         without forcing the full mod palette on the Default theme. */
      /* Autoplay switch: clean Material 3 Switch (track + thumb), no native
         SVG texture / black play-circle icon. */
      html[data-m3-theme] #movie_player .ytp-autonav-toggle-button {
        box-sizing: border-box !important;
        width: 36px !important;
        height: 20px !important;
        border-radius: 999px !important;
        background-image: none !important;
        transition: background-color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme] #movie_player .ytp-autonav-toggle-button::after {
        box-sizing: border-box !important;
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
        left: 0 !important;
        top: 0 !important;
        bottom: 0 !important;
        border-radius: 50% !important;
        background-image: none !important;
        transform: translateX(0) !important;
        transition: transform 200ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme] #movie_player .ytp-autonav-toggle-button[aria-checked="true"]::after {
        transform: translateX(16px) !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle {
        background: transparent !important;
        background-color: transparent !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle-button {
        box-sizing: border-box !important;
        width: 36px !important;
        height: 20px !important;
        margin: 0 8px !important;
        border-radius: 999px !important;
        border: 2px solid ${isLight ? 'rgba(24,28,38,.45)' : `hsla(${h}, 30%, 80%, 0.55)`} !important;
        background: ${primaryContainer} !important;
        background-color: ${primaryContainer} !important;
        background-image: none !important;
        transition: background-color 200ms cubic-bezier(0.2, 0, 0, 1), border-color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle-button[aria-checked="true"] {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        background-image: none !important;
        border-color: transparent !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle-button::before {
        display: none !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle-button::after {
        box-sizing: border-box !important;
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
        left: 0 !important;
        top: 0 !important;
        bottom: 0 !important;
        border-radius: 50% !important;
        background: ${isLight ? 'rgba(24,28,38,.60)' : `hsla(${h}, 28%, 82%, 0.85)`} !important;
        background-color: ${isLight ? 'rgba(24,28,38,.60)' : `hsla(${h}, 28%, 82%, 0.85)`} !important;
        background-image: none !important;
        transform: translateX(0) !important;
        transition: transform 200ms cubic-bezier(0.2, 0, 0, 1), background-color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] .ytp-autonav-toggle-button[aria-checked="true"]::after {
        background: ${onAccent} !important;
        background-color: ${onAccent} !important;
        background-image: none !important;
        transform: translateX(16px) !important;
      }
      /* Fullscreen quick actions: same solid tonal pill + filled glyphs as
         .ytp-right-controls and .ytp-play-button — no outline borders. */
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons {
        background: rgba(0, 0, 0, ${isLight ? '.12' : '.30'}) !important;
        background-color: rgba(0, 0, 0, ${isLight ? '.12' : '.30'}) !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: 28px !important;
        padding: 4px !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button {
        width: 40px !important;
        height: 40px !important;
        padding: 0 !important;
        background: ${primaryContainer} !important;
        background-color: ${primaryContainer} !important;
        background-image: none !important;
        color: ${onSurface} !important;
        border: 0 !important;
        border-radius: 999px !important;
        transition: transform 160ms cubic-bezier(0.2, 0, 0, 1), background-color 200ms cubic-bezier(0.2, 0, 0, 1), color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button:hover {
        background: ${cardHover} !important;
        background-color: ${cardHover} !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button:active:not([disabled]) {
        transform: scale(0.88) !important;
      }
      /* Pressed state must beat the generic like-button accent rule above —
         higher specificity via the host element + button chain. */
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons like-button-view-model button[aria-pressed="true"],
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons dislike-button-view-model button[aria-pressed="true"] {
        background: ${accentSolid} !important;
        background-color: ${accentSolid} !important;
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button[aria-pressed="true"] :is(svg,span).m3-yt-icon {
        fill: ${onAccent} !important;
        animation: m3-icon-swap 240ms cubic-bezier(0.05, 0.7, 0.1, 1) !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button[aria-pressed="true"] {
        color: ${onAccent} !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button[aria-pressed="true"]:hover {
        background: ${ctaHover} !important;
        background-color: ${ctaHover} !important;
      }
      /* Icon pop plays once per press; the attribute selector re-triggers the
         animation because un-pressing removes it. */
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button :is(svg,span).m3-yt-icon {
        transition: transform 160ms cubic-bezier(0.2, 0, 0, 1) !important;
      }
      html[data-m3-theme="material-you"] yt-player-quick-action-buttons button:active:not([disabled]) :is(svg,span).m3-yt-icon {
        transform: scale(0.82) !important;
      }
      /* Chapter / "В этом видео" chip: align to the same baseline as player
         controls and drop any tilt from YouTube's entrance animation. */
      html[data-m3-theme="material-you"] #movie_player .ytp-chapter-title,
      html[data-m3-theme="material-you"] #movie_player .ytp-chapter-title-container,
      html[data-m3-theme="material-you"] #movie_player [class*="chapter-title"] {
        transform: none !important;
        background: ${primaryContainer} !important;
        border: 0 !important;
        border-radius: 999px !important;
        color: ${onSurface} !important;
      }
    `
        : ''
    }
  `;

  const adRules = cfg.hideAds
    ? 'ytd-ad-slot-renderer,yt-ad-slot-renderer,ytd-banner-promo-renderer,ytd-statement-banner-renderer,ytd-in-feed-ad-layout-renderer,ytd-display-ad-renderer,ytd-promoted-sparkles-web-renderer,ytd-promoted-video-renderer,ytd-action-companion-ad-renderer,ytd-companion-slot-renderer,ytd-mealbar-promo-renderer,ad-slot-renderer,[data-m3-ad="true"]{display:none!important}' +
      /* In-player ads: hide the ad creative overlay/companion chrome (the
         skip button stays visible and clickable; cleanVideoAds fast-forwards
         unskippable breaks). */
      '#movie_player .ytp-ad-player-overlay,#movie_player .ytp-ad-overlay-container,#movie_player .ytp-ad-text,#movie_player .ytp-ad-image,#movie_player .ytp-ad-companion-slot,#movie_player .ytp-ad-action-companion,#movie_player.ad-showing [class*="ad-player-overlay"],#movie_player.ad-showing [class*="ad-simple-ad"],#movie_player.ad-showing [class*="ad-image"]{opacity:0!important;pointer-events:none!important}' +
      /* Hide the ad picture itself while cleanVideoAds skips/fast-forwards;
         the skip button stays visible and clickable above it. */
      '#movie_player.ad-showing video{visibility:hidden!important}'
    : '';

  // Structural rules for our injected Material icons. Kept outside the
  // Material You block (html[data-m3-theme] matches every theme) so that icons
  // already replaced in the DOM never double up or turn black when the user
  // switches to the Default theme without reloading.
  const iconStructureRules = `
    html[data-m3-theme] :is(svg,span).m3-yt-icon {
      display: block;
      fill: currentColor !important;
      color: inherit;
    }
    html[data-m3-theme] :is(svg,span).m3-yt-icon.m3-icon-stroke {
      fill: none !important;
      stroke: currentColor !important;
      stroke-width: 1.8 !important;
      stroke-linecap: round !important;
      stroke-linejoin: round !important;
    }
      transition: transform 180ms cubic-bezier(0.05, 0.7, 0.1, 1), fill 180ms cubic-bezier(0.2, 0, 0, 1), color 180ms cubic-bezier(0.2, 0, 0, 1);
    }
    html[data-m3-theme] .ytdTextInputAssistantButton > :is(svg,span).m3-yt-icon {
      display: block !important;
      width: 20px !important;
      height: 20px !important;
      fill: currentColor !important;
      color: inherit !important;
    }
    /* M3 icon states: outline (off) <-> filled (on), swapped by aria-pressed */
    html[data-m3-theme] :is(svg,span).m3-yt-icon.m3-icon-on { display: none !important; }
    html[data-m3-theme] :is(button, a, [role="button"])[aria-pressed="true"] :is(svg,span).m3-yt-icon.m3-icon-on {
      display: block !important;
      animation: m3-icon-swap 220ms cubic-bezier(0.05, 0.7, 0.1, 1);
    }
    html[data-m3-theme] :is(button, a, [role="button"])[aria-pressed="true"] :is(svg,span).m3-yt-icon.m3-icon-off { display: none !important; }
    html[data-m3-theme] .ytSpecButtonShapeNextIcon > :is(svg,span).m3-yt-icon { display: block; width: 24px; height: 24px; flex: 0 0 auto; }
    /* Masthead hamburger + accent search magnifier: never clipped, hidden or
       zero-sized by a late Polymer re-stamp or overlay rule. */
    html[data-m3-theme] #guide-button button :is(svg,span).m3-yt-icon,
    html[data-m3-theme] .ytSearchboxComponentSearchButton :is(svg,span).m3-yt-icon,
    html[data-m3-theme] button.ytSearchboxComponentSearchButton :is(svg,span).m3-yt-icon {
      display: block !important;
      width: 24px !important;
      height: 24px !important;
      min-width: 24px !important;
      min-height: 24px !important;
      opacity: 1 !important;
      visibility: visible !important;
      fill: currentColor !important;
      pointer-events: none !important;
    }
    html[data-m3-theme] #guide-button button,
    html[data-m3-theme] .ytSearchboxComponentSearchButton {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
    }
    html[data-m3-theme] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] {
      position: relative;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 24px !important;
      height: 24px !important;
      min-width: 24px !important;
      min-height: 24px !important;
      flex: 0 0 auto !important;
    }
    html[data-m3-theme] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :not(:is(svg,span).m3-yt-icon) { display: none !important; }
    /* Overlay glyphs never intercept clicks: real pointer events must reach
       the native button (Shorts comment likes felt dead when the 24px glyph
       overhung the 18px host over the touch-feedback layer). */
    html[data-m3-theme] :is(svg,span).m3-yt-icon { pointer-events: none !important; }
    /* Expressive pressed glyphs take the button ink: font glyphs paint
       with the color property, so a fill-only pressed rule left
       light-on-light thumbs. Scoped to Shorts/reel bars whose pressed
       background is the light accent (onAccent ink must win). The
       Expressive sheet (appended last) carries the winning rule. */
    html[data-m3-theme][data-m3-style="expressive"] :is(reel-action-bar-view-model, ytd-reel-player-overlay-renderer) button[aria-pressed="true"] :is(svg,span).m3-yt-icon {
      color: var(--m3-on-accent) !important;
    }
    /* Comment engagement icons sit in 18px hosts; keep glyphs at that size
       and put the count text on the shared mod font stack + surface ink. */
    html[data-m3-theme] ytd-comment-engagement-bar span.m3-exp-glyph { font-size: 18px !important; line-height: 18px !important; }
    html[data-m3-theme] ytd-comment-engagement-bar svg.m3-yt-icon { width: 18px !important; height: 18px !important; }
    /* Shorts comment sheet uses the view-model engagement bar tag. */
    html[data-m3-theme] comment-engagement-bar-view-model span.m3-exp-glyph,
    html[data-m3-theme] ytd-comment-engagement-bar-view-model span.m3-exp-glyph { font-size: 18px !important; line-height: 18px !important; }
    html[data-m3-theme] comment-engagement-bar-view-model svg.m3-yt-icon,
    html[data-m3-theme] ytd-comment-engagement-bar-view-model svg.m3-yt-icon { width: 18px !important; height: 18px !important; }
    /* Round targets never morph radius on hover (square jump bug). */
    html[data-m3-theme] ytd-comment-engagement-bar button,
    html[data-m3-theme] comment-engagement-bar-view-model button,
    html[data-m3-theme] ytd-comment-engagement-bar-view-model button { border-radius: 999px !important; }
    /* The subscribe bell is a single glyph (no on/off pair): the generic
       ".m3-icon-on hidden" rule above would hide it when the button carries
       aria-pressed="false". Force single-glyph overlays visible. */
    html[data-m3-theme] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :is(svg,span).m3-yt-icon { visibility: visible !important; }
    /* Overlay hosts (animated/lottie icons): our glyph is the only visible
       node, so it must never be size-clipped or display:none'd by the
       on/off pair rules that apply to replace-mode hosts. */
    html[data-m3-theme] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :is(svg,span).m3-yt-icon:not(.m3-icon-on) { display: block !important; }
    html[data-m3-theme] #notification-preference-button:not([invisible]) :is(svg,span).m3-yt-icon { visibility: visible !important; }
    html[data-m3-theme] #notification-preference-button[invisible] { display: none !important; }
    html[data-m3-theme] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :is(svg,span).m3-yt-icon.m3-icon-on { display: none !important; }
    html[data-m3-theme] :is(button, a, [role="button"])[aria-pressed="true"] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :is(svg,span).m3-yt-icon.m3-icon-on {
      display: block !important;
      animation: m3-icon-swap 220ms cubic-bezier(0.05, 0.7, 0.1, 1);
    }
    html[data-m3-theme] :is(button, a, [role="button"])[aria-pressed="true"] .ytSpecButtonShapeNextIcon[data-m3-icon-mode="overlay"] > :is(svg,span).m3-yt-icon.m3-icon-off { display: none !important; }

    /* Our motion instead of YouTube's native button/icon animations */
    @keyframes m3-icon-swap {
      from { transform: scale(0.72); opacity: 0.35; }
      to { transform: scale(1); opacity: 1; }
    }
    html[data-m3-theme] .ytSpecButtonShapeNextHost,
    html[data-m3-theme] ytd-masthead yt-icon-button button {
      transition: transform 180ms cubic-bezier(0.05, 0.7, 0.1, 1), background-color 200ms cubic-bezier(0.2, 0, 0, 1), color 200ms cubic-bezier(0.2, 0, 0, 1) !important;
    }
    html[data-m3-theme] :is(button, a)[class*="ytSpecButtonShapeNext"]:active:not([disabled]):not([aria-disabled="true"]),
    html[data-m3-theme] ytd-masthead yt-icon-button button:active:not([disabled]),
    html[data-m3-theme] .html5-video-player .ytp-button:active {
      transform: scale(0.94);
    }

    /* Player chrome: native svgs hidden, M3 overlay centered on top.
       Scoped to .html5-video-player so the inline feed preview player gets
       the same overlays as the watch-page player. */
    html[data-m3-theme] .html5-video-player .ytp-button { position: relative !important; }
    html[data-m3-theme] .html5-video-player .ytp-button:has(> :is(svg,span).m3-player-icon) > svg:not(.m3-player-icon),
    html[data-m3-theme] .html5-video-player .ytp-button:has(> :is(svg,span).m3-player-icon) > .ytp-subtitles-button-icon > svg:not(.m3-player-icon) {
      opacity: 0 !important;
    }
    html[data-m3-theme] .html5-video-player .ytp-button > :is(svg,span).m3-player-icon {
      position: absolute !important;
      inset: 0 !important;
      width: 24px !important;
      height: 24px !important;
      margin: auto !important;
      padding: 0 !important;
      display: none !important;
      fill: currentColor !important;
      color: inherit !important;
      pointer-events: none !important;
      z-index: 1;
    }
    html[data-m3-theme] .html5-video-player .ytp-button[data-m3-player-state="a"] > :is(svg,span).m3-pi-a,
    html[data-m3-theme] .html5-video-player .ytp-button[data-m3-player-state="b"] > :is(svg,span).m3-pi-b,
    html[data-m3-theme] .html5-video-player .ytp-button[data-m3-player-state="play"] > :is(svg,span).m3-pi-play,
    html[data-m3-theme] .html5-video-player .ytp-button[data-m3-player-state="pause"] > :is(svg,span).m3-pi-pause,
    html[data-m3-theme] .html5-video-player .ytp-button[data-m3-player-state="replay"] > :is(svg,span).m3-pi-replay,
    html[data-m3-theme] .html5-video-player .ytp-button > :is(svg,span).m3-pi-single {
      display: block !important;
      animation: m3-icon-swap 200ms cubic-bezier(0.05, 0.7, 0.1, 1);
    }
    html[data-m3-theme] .html5-video-player .ytp-large-play-button > :is(svg,span).m3-player-icon { width: 56px !important; height: 56px !important; }
    html[data-m3-theme] .html5-video-player .ytp-button:active > :is(svg,span).m3-player-icon { transform: scale(0.88); }
    /* The play/pause button box sits 4px below the rest of the control row
       (measured live: play center 535 vs volume/right row 531). Align the box
       itself (native delhi margin) so its accent circle lines up with the
       neighbouring buttons instead of only lifting the glyph. */
    html[data-m3-theme] .html5-video-player .ytp-play-button {
      margin-top: 0 !important;
      align-self: center !important;
    }
    /* Subscription bell toggle: never show the native (lottie) bell next to
       our M3 bell — a duplicated pair was visible here. The secondary slot
       (dropdown chevron) is replaced by ensureSecondaryBellChevron in JS;
       the native bell stays hidden, our chevron stays visible. */
    html[data-m3-theme] #notification-preference-button svg:not(.m3-yt-icon) { display: none !important; }
    html[data-m3-theme] #notification-preference-button .ytSpecButtonShapeNextSecondaryIcon :is(svg,span).m3-yt-icon { display: block !important; width: 18px !important; height: 18px !important; }
  `;

  // Smooth button state layers (M3): every mod-touched control eases its
  // background/colour/transform on hover/active instead of snapping. This is
  // state feedback only — no entrance fade theatre, and reducedMotionRules
  // below still kills every transition when the user opts out.
  const buttonMotionRules = cfg.reduceMotion
    ? ''
    : `
    html[data-m3-theme] button,
    html[data-m3-theme] a[role="button"],
    html[data-m3-theme] .m3-btn,
    html[data-m3-theme] .m3-tab,
    html[data-m3-theme] .m3-menu-btn,
    html[data-m3-theme] .m3-menu-item,
    html[data-m3-theme] .m3-swatch,
    html[data-m3-theme] .m3-shape-btn,
    html[data-m3-theme] #${BTN_MINI_MOD_ID},
    html[data-m3-theme] #${BTN_MINI_PLUG_ID},
    html[data-m3-theme] #${BTN_FULL_MOD_ID},
    html[data-m3-theme] #${BTN_FULL_PLUG_ID} {
      transition-property: background-color, color, opacity, transform;
      transition-duration: 140ms;
      transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
    }
    html[data-m3-theme] button:active,
    html[data-m3-theme] a[role="button"]:active {
      transform: scale(0.97);
    }
    html[data-m3-theme] .m3-yt-icon {
      transition: transform 160ms cubic-bezier(0.05, 0.7, 0.1, 1), opacity 120ms ease;
    }
  `;

  // Reduce motion must win over our own !important transitions/animations
  // (icon swap, scrubber, search pill, player overlay). The :not(#…×3) boosts
  // specificity past every themed selector without touching page styles.
  const reducedMotionRules = cfg.reduceMotion
    ? `
    html[data-m3-theme][data-m3-motion="true"] *:not(#m3-rm1#m3-rm2#m3-rm3),
    html[data-m3-theme][data-m3-motion="true"] *:not(#m3-rm1#m3-rm2#m3-rm3)::before,
    html[data-m3-theme][data-m3-motion="true"] *:not(#m3-rm1#m3-rm2#m3-rm3)::after {
      animation: none !important;
      transition: none !important;
      scroll-behavior: auto !important;
    }
  `
    : '';

  const expressiveRules = isExpressiveTheme(cfg.theme)
    ? buildExpressiveCss({
        tokens: getExpressiveTokens(cfg),
        accentSolid,
        fontUrls: { w400: SYMBOLS_ROUNDED_400, w600: SYMBOLS_ROUNDED_600 },
        ids: {
          drawerMod: DRAWER_MOD_ID,
          drawerPlug: DRAWER_PLUG_ID,
          backdrop: BACKDROP_ID,
          expLoader: EXP_LOADER_ID,
          expToolbar: EXP_TOOLBAR_ID,
          expFab: EXP_FAB_ID
        }
      })
    : '';

  return `
    /* YouTube brand tokens → mod accent: kills the native red page-load bar
       and red accents before first paint. */
    html[data-m3-theme] {
      --yt-spec-brand-background-primary: ${accentSolid};
      --yt-spec-brand-background-solid: ${accentSolid};
      --yt-spec-brand-background-hover: ${accentSolid};
      --yt-spec-brand-button-background: ${accentSolid};
    }
    html[data-m3-theme] yt-page-navigation-progress {
      background: ${cardTint} !important;
      background-color: ${cardTint} !important;
    }
    html[data-m3-theme] :is(#progress, #progress .bar, #progress-bar, tp-yt-paper-progress, .yt-spec-linear-progress-bar, .ytSpecLinearProgressBar),
    html[data-m3-theme] ytd-popup-container > :is(div, #progress, tp-yt-paper-progress),
    html[data-m3-theme] ytd-popup-container [id*="progress" i],
    html[data-m3-theme] ytd-popup-container [class*="progress" i] {
      background: ${accentSolid} !important;
      background-color: ${accentSolid} !important;
      background-image: none !important;
    }
    ${scrollHideRules}
    ${themeRules}
    ${adRules}
    ${motionRules}
    ${buttonMotionRules}
    ${iconStructureRules}

    html[data-m3-theme] .m3-yt-icon{fill:currentColor!important}
    .m3-logo .m3-logo-play{fill:var(--m3-accent,#a8c7fa)}
    .m3-logo .m3-logo-tri{fill:var(--yt-spec-base-background,#0f0f0f)}
    .m3-logo .m3-logo-text{fill:var(--yt-spec-text-primary,#f1f1f1);font-family:Roboto,Arial,sans-serif}
    .m3-logo .m3-santa-hat-cone{fill:#d32f2f}
    .m3-logo .m3-santa-hat-brim{fill:#ffffff}
    .m3-logo .m3-santa-hat-pom{fill:#ffffff}
    #${BTN_MINI_MOD_ID},#${BTN_MINI_PLUG_ID}{
      box-sizing:border-box;width:100%;max-width:76px;min-height:60px;
      margin:2px auto 0;padding:6px 4px;border:0;border-radius:${rRail}px;
      background:transparent;color:${onSurface};
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
      cursor:pointer;font-family:Roboto,Arial,sans-serif;font-size:10px;line-height:12px;
      outline:none!important;align-self:center;
    }
    #${BTN_MINI_MOD_ID} span,#${BTN_MINI_PLUG_ID} span{padding-left:3px}
    #${BTN_MINI_MOD_ID}:hover,#${BTN_MINI_PLUG_ID}:hover{background:${primaryContainer}}
    #${BTN_MINI_MOD_ID}.active,#${BTN_MINI_PLUG_ID}.active{background:${accentSolid};color:${onAccent}}

    #${BTN_FULL_MOD_ID},#${BTN_FULL_PLUG_ID}{width:calc(100% - 24px);height:40px;margin:4px 12px;padding:0 16px;border:0;border-radius:${rCtrl}px;background:${primaryContainer};color:${onSurface};display:flex;align-items:center;gap:18px;cursor:pointer;font-size:14px;outline:none!important}
    #${BTN_FULL_MOD_ID}.active,#${BTN_FULL_PLUG_ID}.active{background:${accentSolid};color:${onAccent}}

    #${BACKDROP_ID}{position:fixed;inset:0;background:rgba(0,0,0,.45);backdrop-filter:blur(6px);z-index:99998;opacity:0;pointer-events:none}
    #${BACKDROP_ID}.open{opacity:1;pointer-events:auto}

    #${DRAWER_MOD_ID},#${DRAWER_PLUG_ID}{
      position:fixed;top:64px;left:88px;width:390px;max-height:calc(100vh - 84px);overflow:auto;z-index:99999;
      padding:20px;border-radius:${rDrawer}px;
      background:${bgTint};color:${onSurface};
      box-shadow:0 22px 54px rgba(0,0,0,${isLight ? '.22' : '.65'});
      transform:translateX(-14px) scale(.98);opacity:0;pointer-events:none;
      font-family:${getFontStack(cfg.fontStyle)};
    }
    #${DRAWER_MOD_ID},#${DRAWER_PLUG_ID},#${DRAWER_MOD_ID} *,#${DRAWER_PLUG_ID} *{box-sizing:border-box}
    #${DRAWER_MOD_ID}.open,#${DRAWER_PLUG_ID}.open{transform:translateX(0) scale(1);opacity:1;pointer-events:auto}
    #${DRAWER_MOD_ID} *,#${DRAWER_PLUG_ID} *{outline:none!important;box-shadow:none!important}

    .m3-tabs{display:flex;gap:4px;padding:4px;margin:0 0 14px;border-radius:${rCtrl}px;background:${isLight ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)'}}
    .m3-tab{flex:1;border:0;border-radius:${Math.max(8, rCtrl - 4)}px;padding:9px 10px;background:transparent;color:${onSurface};font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
    .m3-tab[aria-selected="true"]{background:${primaryContainer};color:${isLight ? ctaColor : validHex}}
    .m3-tab:hover:not([aria-selected="true"]){background:${cardHover}}
    .m3-panel[hidden]{display:none!important}

    .m3-title{font-size:20px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px;padding:0 4px;display:flex;justify-content:space-between;align-items:center}
    .m3-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;margin-bottom:10px;border-radius:${rCard}px;background:${cardTint};font-size:14px;cursor:pointer}
    .m3-row-col{flex-direction:column;align-items:stretch;gap:10px;cursor:default}
    .m3-row:hover{background:${cardHover}}

    .m3-range-head{display:flex;align-items:center;justify-content:space-between;width:100%;font-size:14px}
    .m3-range-val{font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:${primaryContainer};color:${onSurface};font-variant-numeric:tabular-nums}
    .m3-range{width:100%;accent-color:${accentSolid};cursor:pointer;height:20px}
    .m3-range:focus-visible{outline:2px solid ${accentSolid}!important;outline-offset:2px!important}

    .m3-shape-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;width:100%}
    .m3-shape-btn{
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
      padding:6px 2px;border:1.5px solid transparent;border-radius:${Math.max(6, Math.min(16, rChip))}px;
      background:${isLight ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.22)'};
      color:${onSurface};cursor:pointer;min-height:46px;
    }
    .m3-shape-btn svg{width:24px;height:24px;fill:currentColor;display:block}
    .m3-shape-btn:hover{background:${primaryContainer}}
    .m3-shape-btn.active{border-color:${isLight ? ctaColor : validHex};background:${primaryContainer};color:${isLight ? ctaColor : validHex}}
    .m3-shape-btn:focus-visible{outline:2px solid ${isLight ? ctaColor : validHex}!important;outline-offset:1px!important}

    .m3-seg{display:inline-flex;padding:3px;border-radius:999px;background:${isLight ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.10)'};gap:2px}
    .m3-seg button{border:0;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;background:transparent;color:${onSurface};cursor:pointer;white-space:nowrap}
    .m3-seg button.active{background:${accentSolid};color:${onAccent}}

    .m3-swatches{display:flex;flex-wrap:wrap;gap:8px;width:100%}
    .m3-swatch{display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:999px;border:1.5px solid transparent;background:${isLight ? 'rgba(255,255,255,.65)' : 'rgba(0,0,0,.28)'};color:${onSurface};font-size:12px;font-weight:600;cursor:pointer}
    .m3-swatch-dot{width:14px;height:14px;border-radius:50%;flex:0 0 auto}
    .m3-swatch.active{border-color:${onSurface};background:${primaryContainer}}

    .m3-plugin-meta{display:flex;flex-direction:column;gap:2px;min-width:0}
    .m3-plugin-name{font-size:13px;font-weight:600;word-break:break-all}
    .m3-plugin-sub{font-size:11px;opacity:.72}
    .m3-plugin-status{font-size:11px;margin-top:3px;opacity:.85;word-break:break-word}
    .m3-plugin-status.is-error{color:${isLight ? '#9A2B1E' : '#F2B8B5'};opacity:1}
    .m3-plugin-error{border:1px solid ${isLight ? 'rgba(154,43,30,.4)' : 'rgba(242,184,181,.45)'}}
    .m3-plugin-summary{font-size:12px;font-weight:600;padding:0 4px 10px;opacity:.85}
    .m3-warn{
      padding:12px 14px;margin:0 0 12px;border-radius:${rCard}px;
      background:${tertiaryContainer};color:${onSurface};font-size:12px;line-height:1.45;
      border:1px solid ${isLight ? 'rgba(0,0,0,.14)' : `hsla(${h}, 55%, 65%, 0.28)`};
    }
    /* Material 3 exposed dropdown menus (no grey native select chrome) */
    .m3-menu-btn{
      display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;
      min-width:132px;max-width:190px;padding:8px 10px 8px 14px;
      border:1px solid ${isLight ? 'rgba(0,0,0,.24)' : `hsla(${h}, 40%, 75%, .48)`};
      border-radius:12px;background:${cardHover};color:${onSurface};
      font-size:13px;font-weight:500;font-family:inherit;cursor:pointer;text-align:left;
    }
    .m3-menu-btn:hover{background:${primaryContainer}}
    .m3-menu-btn:focus-visible{outline:2px solid ${accentSolid}!important;outline-offset:2px!important}
    .m3-menu-value{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .m3-menu-icon{width:18px;height:18px;flex:0 0 auto;fill:currentColor;display:block;transition:transform 160ms ease}
    .m3-menu-btn[aria-expanded="true"] .m3-menu-icon{transform:rotate(180deg)}
    html[data-m3-theme] .m3-menu-list{
      position:fixed;z-index:100001;min-width:220px;max-width:280px;max-height:300px;overflow:auto;
      margin:0;padding:6px 0;border:0;border-radius:${rPopup}px;
      background:${cardTint};color:${onSurface};
      box-shadow:0 14px 36px rgba(0,0,0,${isLight ? '.24' : '.6'});
      font-family:${getFontStack(cfg.fontStyle)};
      scrollbar-width:none;
    }
    html[data-m3-theme] .m3-menu-list::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}
    .m3-menu-item{
      display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;
      padding:10px 14px;border:0;background:transparent;color:${onSurface};
      font-size:13px;font-family:inherit;text-align:left;cursor:pointer;
    }
    .m3-menu-item > span{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .m3-menu-item:hover,.m3-menu-item:focus-visible{background:${primaryContainer};outline:none}
    .m3-menu-item[aria-selected="true"]{color:${isLight ? ctaColor : validHex};font-weight:600}
    .m3-menu-check{width:18px;height:18px;flex:0 0 auto;fill:currentColor;display:block;visibility:hidden}
    .m3-menu-item[aria-selected="true"] .m3-menu-check{visibility:visible}
    .m3-text{
      box-sizing:border-box;width:100%;max-width:100%;
      border:1px solid ${isLight ? 'rgba(0,0,0,.24)' : `hsla(${h}, 40%, 75%, .48)`};
      border-radius:12px;padding:10px 14px;background:${cardHover};
      color:${onSurface};font-size:13px;font-family:${getFontStack(cfg.fontStyle)};
    }
    .m3-text::placeholder{color:${disabledFg};opacity:.8}
    .m3-text:focus-visible{border-color:${validHex};outline:2px solid ${accentSolid}!important;outline-offset:2px!important}
    .m3-hint{font-size:11px;line-height:1.45;opacity:.8;padding:0 4px 2px}
    .m3-consent{padding:0 0 12px}
    .m3-consent[hidden]{display:none!important}
    .m3-consent-btn{width:100%;border-radius:12px;padding:11px 14px;background:${accentSolid};color:${onAccent}}
    .m3-consent-btn:hover{filter:brightness(1.06)}
    .m3-consent-btn:focus-visible{outline:2px solid ${accentSolid}!important;outline-offset:2px!important}
    .m3-actions{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .m3-btn{border:0;border-radius:999px;padding:8px 14px;font-size:12px;font-weight:600;background:${primaryContainer};color:${onSurface};cursor:pointer}
    .m3-btn:hover{background:${accentSolid};color:${onAccent}}
    #${DRAWER_PLUG_ID} .m3-btn:focus-visible,
    #${DRAWER_PLUG_ID} input[type="checkbox"]:focus-visible{outline:2px solid ${accentSolid}!important;outline-offset:2px!important}

    input[type="checkbox"]{appearance:none;-webkit-appearance:none;width:48px;height:26px;border-radius:999px;background:${isLight ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.22)'};position:relative;cursor:pointer;flex:0 0 auto}
    input[type="checkbox"]::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform 160ms ease}
    input[type="checkbox"]:checked{background:${accentSolid}}
    input[type="checkbox"]:checked::after{transform:translateX(22px)}
    .m3-close{border:0;background:${primaryContainer};color:${onSurface};width:34px;height:34px;border-radius:999px;font-size:18px;cursor:pointer}
    ${expressiveRules}
    ${reducedMotionRules}
  `;
}

function unloadPlugin(id) {
  const cleanup = activePluginCleanups.get(id);
  if (typeof cleanup === 'function') {
    try {
      cleanup();
    } catch (e) {
      console.error('PLUGIN_CLEANUP_ERR:', id, e);
    }
  }
  activePluginCleanups.delete(id);

  const styleEl = activePluginStyles.get(id);
  if (styleEl) {
    styleEl.remove();
    activePluginStyles.delete(id);
  }
}

const pluginStatus = new Map();

function applyPlugins(plugins) {
  currentPlugins = Array.isArray(plugins) ? plugins : [];
  const enabledIds = new Set();
  const nextStatus = new Map();

  for (const p of currentPlugins) {
    if (!p.enabled) {
      unloadPlugin(p.id);
      nextStatus.set(p.id, { state: 'off', message: 'Выключен' });
      continue;
    }
    if (!currentCfg.pluginConsent) {
      unloadPlugin(p.id);
      nextStatus.set(p.id, { state: 'off', message: 'Требуется согласие на запуск плагинов' });
      continue;
    }
    enabledIds.add(p.id);

    if (p.type === 'js') {
      const apiCheck = checkPluginApiVersionLocal(p.content);
      if (!apiCheck.supported) {
        unloadPlugin(p.id);
        nextStatus.set(p.id, { state: 'error', message: apiCheck.reason, declared: apiCheck.declared });
        console.error('PLUGIN_API_ERR:', p.id, apiCheck.reason);
        continue;
      }
      nextStatus.set(p.id, {
        state: 'ok',
        message:
          apiCheck.declared === null
            ? `API v${PLUGIN_API_VERSION} (не объявлена, совместим)`
            : `API v${apiCheck.declared}`,
        declared: apiCheck.declared
      });
    } else {
      const cssPolicy = inspectCssPluginPolicy(p.content);
      if (!cssPolicy.allowed) {
        unloadPlugin(p.id);
        nextStatus.set(p.id, {
          state: 'error',
          message: `Запрещённые внешние ресурсы: ${cssPolicy.violations.join(', ')}`
        });
        continue;
      }
      nextStatus.set(p.id, { state: 'ok', message: 'CSS' });
    }

    if (p.type === 'css') {
      let styleEl = activePluginStyles.get(p.id);
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.dataset.pluginId = p.id;
        (document.head || document.documentElement).appendChild(styleEl);
        activePluginStyles.set(p.id, styleEl);
      }
      styleEl.textContent = p.content || '';
    } else if (p.type === 'js' && !activePluginCleanups.has(p.id)) {
      // Sandboxed preload has no node:vm. JS plugins are therefore refused
      // with an honest error instead of silently executing; CSS plugins
      // above still work. Running untrusted JS in the renderer would be
      // worse than not running it at all.
      unloadPlugin(p.id);
      nextStatus.set(p.id, {
        state: 'error',
        message: 'JS-плагины временно отключены в песочнице (sandbox preload)'
      });
    }
  }

  for (const id of [...activePluginCleanups.keys()]) {
    if (!enabledIds.has(id)) unloadPlugin(id);
  }
  for (const id of [...activePluginStyles.keys()]) {
    if (!enabledIds.has(id)) unloadPlugin(id);
  }
  for (const [id, st] of nextStatus) pluginStatus.set(id, st);
  for (const id of [...pluginStatus.keys()]) {
    if (!nextStatus.has(id)) pluginStatus.delete(id);
  }

  renderPluginsDrawer();
}

function cleanFeedAds() {
  if (!currentCfg.hideAds || !document.body) return;
  const cards = queryAll(document, 'richItem').concat(
    queryAll(document, 'videoRenderer'),
    queryAll(document, 'richShelf')
  );
  for (const el of cards) {
    if (el.dataset.m3Ad === 'true') continue;
    const t = (el.textContent || '').trim();
    // Sponsored shelves carry the "Реклама · domain" line a bit deeper into
    // the header than plain video cards, hence the wider window for them.
    const windowLen = el.tagName.toLowerCase().includes('shelf') ? 300 : 120;
    if (
      el.querySelector(
        '[aria-label*="Реклама"],[aria-label*="Sponsored"],ytd-ad-slot-renderer,yt-ad-slot-renderer,ad-slot-renderer'
      ) ||
      /(^|\s)(Реклама|Sponsored)(\s|·|$|[^a-zа-яіїєґ])/i.test(t.slice(0, windowLen))
    ) {
      el.dataset.m3Ad = 'true';
      el.style.display = 'none';
    }
  }
  // Sponsored Shorts reels carry a standalone "Реклама" badge in the overlay;
  // skip past them with the same next-video button a viewer would use.
  const reel = document.querySelector('ytd-reel-video-renderer');
  if (reel && reel.dataset.m3Ad !== 'true') {
    const badge = [...reel.querySelectorAll('*')].find(
      (el) =>
        el.children.length === 0 &&
        /^(Реклама|Sponsored)$/i.test((el.textContent || '').trim()) &&
        el.getClientRects().length
    );
    if (badge) {
      reel.dataset.m3Ad = 'true';
      const next = document.querySelector('#navigation-button-down button');
      if (next) {
        try {
          next.click();
        } catch {}
      }
    }
  }
}

// In-player ad breaker: click skip as soon as it enables; for unskippable
// breaks, mute + 16x + seek-to-end until the ad ends, then restore the
// playback rate/mute the user had. Called from the existing ensure/observer
// passes only (no new pollers/observers).
let adStateSaved = null;

function restoreAdPlayback(video) {
  if (!adStateSaved) return;
  const v = video || document.querySelector('#movie_player video');
  if (v) {
    try {
      v.playbackRate = adStateSaved.rate;
    } catch {}
    try {
      v.muted = adStateSaved.muted;
    } catch {}
  }
  adStateSaved = null;
}

function cleanVideoAds() {
  if (!currentCfg.hideAds) {
    restoreAdPlayback();
    return;
  }
  const p = document.querySelector('#movie_player');
  if (!p) {
    restoreAdPlayback();
    return;
  }
  if (!p.classList.contains('ad-showing')) {
    restoreAdPlayback();
    return;
  }
  // Prefer the actual <button> inside the skip container: clicking the
  // wrapper div does not trigger the player's skip handler.
  const skip =
    p.querySelector(
      'button.ytp-skip-ad-button, .ytp-ad-skip-button-modern button, button.ytp-skip-ad-button-modern, .ytp-skip-button'
    ) || p.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern');
  if (skip && !skip.disabled && skip.getClientRects().length) {
    try {
      skip.click();
    } catch {}
  }
  const v = p.querySelector('video');
  if (v) {
    if (!adStateSaved) adStateSaved = { rate: v.playbackRate || 1, muted: Boolean(v.muted) };
    try {
      v.playbackRate = 16;
    } catch {}
    try {
      v.muted = true;
    } catch {}
    // No seek-to-end here: the delhi ad player rejects/stalls on it (spinner
    // screen). Ads are primarily prevented in the main process by stripping
    // adPlacements from player responses; this path is only a fallback.
  }
}

function findFullGuideMoreAnchor() {
  const guide = document.querySelector('ytd-guide-renderer');
  if (!guide) return null;
  const sections = [...guide.querySelectorAll('ytd-guide-section-renderer')];
  for (const sec of sections) {
    if (/ещё|more/i.test(sec.textContent || '')) return sec;
  }
  return sections[sections.length - 1] || null;
}

const m3MenuRefs = new Map();
let openM3MenuEl = null;
let openM3MenuCleanup = null;

function createPlainSvg(pathData, cls) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add(cls);
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', pathData);
  svg.appendChild(p);
  return svg;
}

function closeM3Menu(returnFocusToBtn) {
  if (openM3MenuCleanup) {
    openM3MenuCleanup();
    openM3MenuCleanup = null;
  }
  const el = openM3MenuEl;
  openM3MenuEl = null;
  for (const btn of document.querySelectorAll('.m3-menu-btn')) {
    btn.setAttribute('aria-expanded', 'false');
  }
  const ownerBtn = el?.dataset.m3OwnerBtn ? document.getElementById(el.dataset.m3OwnerBtn) : null;
  if (returnFocusToBtn && ownerBtn) ownerBtn.focus();
  if (!el) return;
  const finish = () => el.remove();
  if (isExpressiveTheme(currentCfg.theme) && !currentCfg.reduceMotion && el.isConnected) {
    el.classList.add('m3-menu-closing');
    setTimeout(finish, 150);
  } else {
    finish();
  }
}

function openM3Menu(btn, options, currentValue, onSelect) {
  closeM3Menu();
  const list = document.createElement('div');
  list.className = 'm3-menu-list';
  if (btn.id) list.dataset.m3OwnerBtn = btn.id;
  list.setAttribute('role', 'listbox');
  const items = [];
  for (const [val, labelText] of options) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'm3-menu-item';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(val === currentValue));
    const lbl = document.createElement('span');
    lbl.textContent = labelText;
    item.append(lbl, createPlainSvg(ICONS.check, 'm3-menu-check'));
    item.onclick = () => {
      closeM3Menu();
      onSelect(val);
    };
    list.appendChild(item);
    items.push(item);
  }
  document.body.appendChild(list);
  openM3MenuEl = list;
  btn.setAttribute('aria-expanded', 'true');

  const rect = btn.getBoundingClientRect();
  // offsetWidth ignores the entrance transform, so placement stays exact.
  const width = list.offsetWidth || rect.width;
  const belowSpace = window.innerHeight - rect.bottom - 12;
  const aboveSpace = rect.top - 12;
  const placeBelow = belowSpace >= aboveSpace;
  const maxH = Math.max(120, Math.min(300, placeBelow ? belowSpace : aboveSpace));
  list.style.maxHeight = `${Math.round(maxH)}px`;
  const height = list.offsetHeight || list.getBoundingClientRect().height;
  const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
  const top = placeBelow ? rect.bottom + 6 : rect.top - height - 6;
  list.style.left = `${Math.round(left)}px`;
  list.style.top = `${Math.round(Math.max(8, Math.min(top, window.innerHeight - height - 8)))}px`;

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeM3Menu(false);
      btn.focus();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = items.indexOf(document.activeElement);
      const next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
      items[next]?.focus();
    }
  };
  const onOutside = (e) => {
    if (!list.contains(e.target) && !btn.contains(e.target)) closeM3Menu();
  };
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onOutside, true);
  openM3MenuCleanup = () => {
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('pointerdown', onOutside, true);
  };
  (items.find((i) => i.getAttribute('aria-selected') === 'true') || items[0])?.focus();
}

function makeMenuRow(labelKey, id, getOptions, getValue, onSelect) {
  const row = document.createElement('div');
  row.className = 'm3-row';
  const span = document.createElement('span');
  span.dataset.i18n = labelKey;
  span.textContent = t(currentCfg.language, labelKey);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = id;
  btn.className = 'm3-menu-btn';
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  const val = document.createElement('span');
  val.className = 'm3-menu-value';
  btn.append(val, createPlainSvg(ICONS.expandMore, 'm3-menu-icon'));
  const refresh = () => {
    const options = getOptions();
    const cur = getValue();
    const found = options.find(([v]) => v === cur);
    val.textContent = found ? found[1] : options[0]?.[1] || '';
    btn.setAttribute('aria-label', `${t(getValidLanguageId(currentCfg.language), labelKey)}: ${val.textContent}`);
  };
  btn.onclick = () => {
    // Toggle: a second click on the expanded button closes with exit anim.
    if (btn.getAttribute('aria-expanded') === 'true') {
      closeM3Menu(true);
      return;
    }
    openM3Menu(btn, getOptions(), getValue(), (v) => {
      onSelect(v);
      refresh();
      btn.focus();
    });
  };
  row.append(span, btn);
  const ref = { row, control: btn, refresh };
  m3MenuRefs.set(id, ref);
  refresh();
  return ref;
}

function refreshM3Menus() {
  for (const ref of m3MenuRefs.values()) ref.refresh();
}

// In-app update flow: main process checks GitHub Releases; this renderer shows
// the M3 snackbar «Доступно новое обновление X.Y.Z» and download progress.
let updateDismissedVersion = '';

function formatI18n(key, vars = {}) {
  let text = t(getValidLanguageId(currentCfg.language), key);
  for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
  return text;
}

function showUpdateSnackbar({ state, version, pct, message } = {}) {
  let box = document.getElementById(UPDATE_SNACKBAR_ID);
  if (!box) {
    box = document.createElement('div');
    box.id = UPDATE_SNACKBAR_ID;
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    const text = document.createElement('div');
    text.className = 'm3-upd-text';
    const actions = document.createElement('div');
    actions.className = 'm3-upd-actions';
    const install = document.createElement('button');
    install.type = 'button';
    install.className = 'm3-upd-install';
    install.dataset.i18n = 'updateInstall';
    install.onclick = () => {
      install.disabled = true;
      later.disabled = true;
      ipcRenderer.send('mod:installUpdate');
    };
    const later = document.createElement('button');
    later.type = 'button';
    later.className = 'm3-upd-later';
    later.dataset.i18n = 'updateLater';
    later.onclick = () => {
      updateDismissedVersion = box.dataset.version || '';
      box.dataset.visible = '0';
    };
    actions.append(later, install);
    box.append(text, actions);
    document.body.appendChild(box);
  }
  if (state === 'available' && version && version !== updateDismissedVersion) {
    box.dataset.version = version;
    box.querySelector('.m3-upd-text').textContent = formatI18n('updateAvailable', { v: version });
    const install = box.querySelector('.m3-upd-install');
    const later = box.querySelector('.m3-upd-later');
    install.disabled = false;
    later.disabled = false;
    install.textContent = t(getValidLanguageId(currentCfg.language), 'updateInstall');
    later.textContent = t(getValidLanguageId(currentCfg.language), 'updateLater');
    box.dataset.visible = '1';
  } else if (state === 'downloading') {
    box.dataset.visible = '1';
    box.querySelector('.m3-upd-text').textContent = formatI18n('updateDownloading', { pct: pct ?? 0 });
    box.querySelector('.m3-upd-install').disabled = true;
    box.querySelector('.m3-upd-later').disabled = true;
  } else if (state === 'error') {
    box.dataset.visible = '1';
    box.querySelector('.m3-upd-text').textContent = formatI18n('updateError', { msg: message || 'unknown' });
    const install = box.querySelector('.m3-upd-install');
    install.disabled = false;
    install.textContent = t(getValidLanguageId(currentCfg.language), 'updateInstall');
    box.querySelector('.m3-upd-later').disabled = false;
  }
}

ipcRenderer.on('mod:updateAvailable', (_, info) => showUpdateSnackbar({ state: 'available', ...(info || {}) }));
ipcRenderer.on('mod:updateProgress', (_, info) => showUpdateSnackbar({ state: 'downloading', ...(info || {}) }));
ipcRenderer.on('mod:updateError', (_, info) => showUpdateSnackbar({ state: 'error', ...(info || {}) }));

function showNewYearGreeting() {
  if (currentCfg.newYear === false || currentCfg.newYearGreeted) return;
  if (location.pathname.startsWith('/watch') || location.pathname.startsWith('/shorts')) return;
  let box = document.getElementById(NEWYEAR_GREETING_ID);
  if (!box) {
    box = document.createElement('div');
    box.id = NEWYEAR_GREETING_ID;
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    const title = document.createElement('div');
    title.className = 'm3-ny-title';
    const body = document.createElement('div');
    body.className = 'm3-ny-body';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'OK';
    btn.setAttribute('aria-label', 'OK');
    btn.onclick = () => {
      box.dataset.visible = '0';
      currentCfg = { ...currentCfg, newYearGreeted: true };
      ipcRenderer.send('mod:setCfg', { newYearGreeted: true });
    };
    box.append(title, body, btn);
    document.body.appendChild(box);
  }
  box.querySelector('.m3-ny-title').textContent = t(getValidLanguageId(currentCfg.language), 'newYearGreeting');
  box.querySelector('.m3-ny-body').textContent = t(getValidLanguageId(currentCfg.language), 'newYearGreetingBody');
  box.dataset.visible = '1';
}

const shortsOrnaments = new Map();
function removeShortsOrnament(btn) {
  const svg = shortsOrnaments.get(btn);
  if (svg) svg.remove();
  shortsOrnaments.delete(btn);
}
function syncShortsOrnaments() {
  const onShorts = location.pathname.startsWith('/shorts') && currentCfg.newYear !== false;
  if (!onShorts) {
    for (const btn of [...shortsOrnaments.keys()]) removeShortsOrnament(btn);
    return;
  }
  const seen = new Set();
  const buttons = document.querySelectorAll('yt-subscribe-button-view-model button');
  for (const btn of buttons) {
    if (!btn.closest('ytd-reel-video-renderer, ytd-shorts')) continue;
    const r = btn.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) {
      removeShortsOrnament(btn);
      continue;
    }
    seen.add(btn);
    let svg = shortsOrnaments.get(btn);
    if (!svg || !svg.isConnected) {
      // A flat holly sprig tucked onto the button rim reads as a festive
      // garnish, not as a floating notification badge.
      svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.classList.add(NEWYEAR_ORNAMENT_CLASS);
      svg.style.width = '18px';
      svg.style.height = '18px';
      const leafLeft = document.createElementNS(SVG_NS, 'path');
      leafLeft.setAttribute('d', 'M11.6 12 C6.8 11.8 3.4 8.6 2.6 4.2 C6.8 5 10.4 7.4 11.6 12 Z');
      leafLeft.setAttribute('fill', 'var(--m3-holly-leaf)');
      const leafRight = document.createElementNS(SVG_NS, 'path');
      leafRight.setAttribute('d', 'M12.4 12 C17.2 11.8 20.6 8.6 21.4 4.2 C17.2 5 13.6 7.4 12.4 12 Z');
      leafRight.setAttribute('fill', 'var(--m3-holly-leaf)');
      const veinLeft = document.createElementNS(SVG_NS, 'path');
      veinLeft.setAttribute('d', 'M4 5.6 L11 11.4');
      veinLeft.setAttribute('stroke', 'var(--m3-holly-vein)');
      veinLeft.setAttribute('stroke-width', '0.8');
      veinLeft.setAttribute('stroke-linecap', 'round');
      const veinRight = document.createElementNS(SVG_NS, 'path');
      veinRight.setAttribute('d', 'M20 5.6 L13 11.4');
      veinRight.setAttribute('stroke', 'var(--m3-holly-vein)');
      veinRight.setAttribute('stroke-width', '0.8');
      veinRight.setAttribute('stroke-linecap', 'round');
      const berry1 = document.createElementNS(SVG_NS, 'circle');
      berry1.setAttribute('cx', '10.4');
      berry1.setAttribute('cy', '14.6');
      berry1.setAttribute('r', '2.4');
      berry1.setAttribute('fill', 'var(--m3-holly-berry)');
      const berry2 = document.createElementNS(SVG_NS, 'circle');
      berry2.setAttribute('cx', '14.6');
      berry2.setAttribute('cy', '15.4');
      berry2.setAttribute('r', '2.4');
      berry2.setAttribute('fill', 'var(--m3-holly-berry)');
      const shine = document.createElementNS(SVG_NS, 'circle');
      shine.setAttribute('cx', '9.7');
      shine.setAttribute('cy', '13.9');
      shine.setAttribute('r', '0.7');
      shine.setAttribute('fill', 'var(--m3-holly-shine)');
      svg.append(leafLeft, leafRight, veinLeft, veinRight, berry1, berry2, shine);
      document.body.appendChild(svg);
      shortsOrnaments.set(btn, svg);
    }
    svg.style.left = `${Math.round(r.right - 15)}px`;
    svg.style.top = `${Math.round(r.top - 7)}px`;
  }
  for (const btn of [...shortsOrnaments.keys()]) {
    if (!seen.has(btn)) removeShortsOrnament(btn);
  }
}

// Discord Rich Presence context: only a generic section name, never video
// titles, channel names or URLs.
let lastDiscordContext = '';
function syncDiscordActivity() {
  const p = location.pathname || '/';
  let state = 'Home';
  if (p.startsWith('/watch')) state = 'Watching';
  else if (p.startsWith('/shorts')) state = 'Shorts';
  else if (p.startsWith('/feed/subscriptions')) state = 'Subscriptions';
  else if (p.startsWith('/results')) state = 'Search';
  else if (p.startsWith('/feed/library')) state = 'Library';
  else if (p.startsWith('/playlist')) state = 'Playlist';
  else if (p.startsWith('/@') || p.startsWith('/channel') || p.startsWith('/c/')) state = 'Channel';
  if (state === lastDiscordContext) return;
  lastDiscordContext = state;
  ipcRenderer.send('mod:discordActivity', { state });
}

function syncDrawerValues(cfg) {
  const d = document.getElementById(DRAWER_MOD_ID);
  if (!d) return;
  const theme = validThemeId(cfg.theme);
  const appearance = cfg.appearance === 'light' ? 'light' : 'dark';
  const accent = (cfg.accent || '#a8c7fa').toLowerCase();
  const shape = getValidAvatarShapeId(cfg.avatarShape);
  const { pct } = getCornerRadii(cfg);

  d.querySelectorAll('#m3-theme button, #m3-appearance button, #m3-accent button, #m3-avatar-shape button').forEach(
    (btn) => {
      const on = btn.classList.contains('active');
      if (btn.hasAttribute('role')) btn.setAttribute('aria-checked', String(on));
      btn.setAttribute('aria-pressed', String(on));
    }
  );
  for (const sel of ['#m3-amoled', '#m3-ads', '#m3-motion', '#m3-discord', '#m3-newyear']) {
    const el = d.querySelector(sel);
    if (el) el.setAttribute('aria-checked', String(Boolean(el.checked)));
  }
  d.querySelectorAll('#m3-theme button').forEach((btn) => btn.classList.toggle('active', btn.dataset.value === theme));
  d.querySelectorAll('#m3-appearance button').forEach((btn) =>
    btn.classList.toggle('active', btn.dataset.value === appearance)
  );
  d.querySelectorAll('#m3-accent button').forEach((btn) =>
    btn.classList.toggle('active', (btn.dataset.hex || '').toLowerCase() === accent)
  );
  d.querySelectorAll('#m3-avatar-shape button').forEach((btn) => {
    const active = btn.dataset.shape === shape;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const radius = d.querySelector('#m3-corner-radius');
  const radiusVal = d.querySelector('#m3-corner-radius-val');
  if (radius) radius.value = String(pct);
  if (radiusVal) radiusVal.textContent = `${pct}%`;

  for (const [id, key] of [
    ['#m3-saturation', 'saturation'],
    ['#m3-brightness', 'brightness']
  ]) {
    const val = Math.max(60, Math.min(140, Number(cfg[key]) || 100));
    const input = d.querySelector(id);
    const label = d.querySelector(`${id}-val`);
    if (input) input.value = String(val);
    if (label) label.textContent = `${val}%`;
  }

  const amoled = d.querySelector('#m3-amoled');
  const ads = d.querySelector('#m3-ads');
  const motion = d.querySelector('#m3-motion');
  const newYear = d.querySelector('#m3-newyear');
  if (amoled) amoled.checked = Boolean(cfg.amoled);
  if (ads) ads.checked = Boolean(cfg.hideAds);
  if (motion) motion.checked = Boolean(cfg.reduceMotion);
  if (newYear) newYear.checked = cfg.newYear !== false;
  const snow = d.querySelector('#m3-snow-intensity');
  const snowVal = d.querySelector('#m3-snow-intensity-val');
  const snowPct = Math.max(0, Math.min(100, Number(cfg.snowIntensity ?? 60) || 0));
  if (snow) {
    snow.value = String(snowPct);
    snow.disabled = cfg.newYear === false || Boolean(cfg.reduceMotion);
  }
  if (snowVal) snowVal.textContent = `${snowPct}%`;
  // Expressive slider fill: track gradient stops at --m3-fill.
  d.querySelectorAll('.m3-range').forEach((input) => {
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const val = Number(input.value || min);
    const pctFill = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
    input.style.setProperty('--m3-fill', `${pctFill}%`);
  });

  const discord = d.querySelector('#m3-discord');
  const discordId = d.querySelector('#m3-discord-id');
  if (discord) discord.checked = Boolean(cfg.discordRpc);
  if (discordId && discordId.value !== String(cfg.discordClientId || '')) {
    discordId.value = String(cfg.discordClientId || '');
  }
  applyLocalization();
}

function renderPluginsDrawer() {
  const d = document.getElementById(DRAWER_PLUG_ID);
  if (!d) return;
  const list = d.querySelector('#m3-plugins-list');
  if (!list) return;
  list.replaceChildren();

  const consent = d.querySelector('#m3-plugin-consent');
  if (consent) consent.hidden = Boolean(currentCfg.pluginConsent);

  const summary = document.createElement('div');
  summary.className = 'm3-plugin-summary';
  const enabledCount = currentPlugins.filter((p) => p.enabled).length;
  summary.textContent = `API v${PLUGIN_API_VERSION} · ${enabledCount} из ${currentPlugins.length} включено`;
  list.appendChild(summary);

  if (!currentPlugins.length) {
    const empty = document.createElement('div');
    empty.className = 'm3-row m3-row-col';
    empty.textContent = t(currentCfg.language, 'noPlugins');
    list.appendChild(empty);
    return;
  }

  for (const p of currentPlugins) {
    const st = pluginStatus.get(p.id) || { state: p.enabled ? 'ok' : 'off', message: '' };
    const row = document.createElement('label');
    row.className = 'm3-row m3-plugin-row' + (st.state === 'error' ? ' m3-plugin-error' : '');
    const meta = document.createElement('div');
    meta.className = 'm3-plugin-meta';
    const name = document.createElement('span');
    name.className = 'm3-plugin-name';
    name.textContent = p.name;
    const sub = document.createElement('span');
    sub.className = 'm3-plugin-sub';
    const kind = p.type === 'js' ? 'JS · полный доступ к странице' : 'CSS · только стили';
    const origin = p.source === 'user' ? 'пользовательские' : 'в проекте';
    const hash = p.sha256 ? ` · SHA-256 ${p.sha256.slice(0, 8)}` : '';
    sub.textContent = `${kind} · ${origin}${hash}`;
    meta.append(name, sub);

    if (st.message) {
      const status = document.createElement('span');
      status.className = 'm3-plugin-status' + (st.state === 'error' ? ' is-error' : '');
      status.textContent = st.state === 'error' ? `Ошибка: ${st.message}` : st.message;
      meta.appendChild(status);
    }
    if (p.error) {
      const readErr = document.createElement('span');
      readErr.className = 'm3-plugin-status is-error';
      readErr.textContent = `Чтение: ${p.error}`;
      meta.appendChild(readErr);
    }

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = Boolean(p.enabled);
    toggle.setAttribute('aria-label', `Включить плагин ${p.name}`);
    toggle.onchange = () => {
      if (toggle.checked && !currentCfg.pluginConsent) {
        toggle.checked = false;
        if (consent) {
          consent.hidden = false;
          consent.querySelector('button')?.focus();
        }
        return;
      }
      ipcRenderer.invoke('mod:setPluginEnabled', { id: p.id, enabled: toggle.checked }).then((res) => {
        if (Array.isArray(res)) applyPlugins(res);
      });
    };

    row.append(meta, toggle);
    list.appendChild(row);
  }
}

function alignMiniButtons(mini, btns) {
  const rail = mini.closest('ytd-mini-guide-renderer') || mini;
  const railRect = rail.getBoundingClientRect();
  const width = railRect.width > 40 ? Math.round(railRect.width) : 76;
  for (const btn of btns) {
    if (!btn) continue;
    btn.style.width = `${width}px`;
    btn.style.maxWidth = `${width}px`;
    btn.style.marginLeft = '0';
    btn.style.marginRight = '0';
  }
}

function makeShapeIcon(shapeName, size = 22) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', EXP_SHAPES[shapeName] || EXP_SHAPES.circle);
  p.setAttribute('fill', 'currentColor');
  svg.appendChild(p);
  return svg;
}

function makeSnowflakeIcon(size = 22) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  for (const angle of [0, 60, 120]) {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', '12');
    line.setAttribute('y1', '4.5');
    line.setAttribute('x2', '12');
    line.setAttribute('y2', '19.5');
    line.setAttribute('transform', `rotate(${angle} 12 12)`);
    svg.appendChild(line);
  }
  return svg;
}

function syncExpressiveToolbar() {
  const want =
    Boolean(document.body) && !isWatchOrFullscreenRoute() && isExpressiveTheme(currentCfg.theme) && EXP_TOOLBAR_ENABLED;
  let bar = document.getElementById(EXP_TOOLBAR_ID);
  if (!want) {
    if (bar) bar.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = EXP_TOOLBAR_ID;
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'YT Mod M3');
    const lang = () => getValidLanguageId(currentCfg.language);
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.dataset.expAction = 'settings';
    settingsBtn.setAttribute('aria-label', t(lang(), 'modSettings'));
    settingsBtn.appendChild(createSvgIcon('gear', 22));
    settingsBtn.onclick = () => openDrawer('mod');
    const snowBtn = document.createElement('button');
    snowBtn.type = 'button';
    snowBtn.dataset.expAction = 'snow';
    snowBtn.setAttribute('aria-label', t(lang(), 'newYear'));
    snowBtn.appendChild(makeSnowflakeIcon(22));
    snowBtn.onclick = () => ipcRenderer.send('mod:setCfg', { newYear: currentCfg.newYear === false });
    const shapeBtn = document.createElement('button');
    shapeBtn.type = 'button';
    shapeBtn.dataset.expAction = 'shape';
    shapeBtn.setAttribute('aria-label', t(lang(), 'theme'));
    shapeBtn.appendChild(makeShapeIcon('cookie9', 22));
    shapeBtn.onclick = () => {
      const names = Object.keys(EXP_SHAPES);
      const idx = names.indexOf(shapeBtn.dataset.shape || 'cookie9');
      const next = names[(idx + 1) % names.length];
      shapeBtn.dataset.shape = next;
      shapeBtn.replaceChildren(makeShapeIcon(next, 22));
    };
    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.dataset.expAction = 'theme';
    themeBtn.setAttribute('aria-label', t(lang(), 'theme'));
    themeBtn.appendChild(createSvgIcon('moon', 22));
    themeBtn.onclick = () => ipcRenderer.send('mod:setCfg', { theme: 'material-you' });
    bar.append(settingsBtn, snowBtn, shapeBtn, themeBtn);
    document.body.appendChild(bar);
  }
  const snowBtn = bar.querySelector('[data-exp-action="snow"]');
  if (snowBtn) snowBtn.setAttribute('aria-pressed', String(currentCfg.newYear !== false));
}

function syncExpressiveLoader() {
  const want = isExpressiveTheme(currentCfg.theme) && !currentCfg.reduceMotion && Boolean(document.body);
  const el = document.getElementById(EXP_LOADER_ID);
  if (!want) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    const loader = document.createElement('div');
    loader.id = EXP_LOADER_ID;
    loader.setAttribute('aria-hidden', 'true');
    loader.dataset.visible = '0';
    document.body.appendChild(loader);
  }
}

let expLoaderTimer = 0;
function setExpressiveLoaderVisible(visible) {
  const el = document.getElementById(EXP_LOADER_ID);
  if (!el || !isExpressiveTheme(currentCfg.theme)) return;
  clearTimeout(expLoaderTimer);
  if (visible) {
    // Show at once on SPA navigation; hide after a short minimum so fast
    // cached transitions don't flash, and always hide on finish below.
    el.dataset.visible = '1';
    expLoaderTimer = setTimeout(() => {
      if (el.isConnected) el.dataset.visible = '0';
    }, 900);
  } else {
    el.dataset.visible = '0';
  }
}

function syncExpressiveFab() {
  const want = isExpressiveTheme(currentCfg.theme) && Boolean(document.body) && !isWatchOrFullscreenRoute();
  let fab = document.getElementById(EXP_FAB_ID);
  if (!want) {
    if (fab) fab.remove();
    return;
  }
  if (!fab) {
    fab = document.createElement('button');
    fab.id = EXP_FAB_ID;
    fab.type = 'button';
    fab.setAttribute('aria-label', t(getValidLanguageId(currentCfg.language), 'modSettings'));
    fab.appendChild(createSvgIcon('wand', 22));
    const lbl = document.createElement('span');
    lbl.textContent = 'Expressive';
    fab.appendChild(lbl);
    fab.onclick = () => openDrawer('mod');
    document.body.appendChild(fab);
  }
}

function ensureModUi() {
  try {
    if (!document.body) return;
    ensureIconObserver();
    ensureSheetObserver();
    newYearOverlay.sync();
    syncShortsOrnaments();
    syncExpressiveLoader();
    syncExpressiveToolbar();
    syncExpressiveFab();
    syncDiscordActivity();

    const mini =
      document.querySelector('ytd-mini-guide-renderer #items') || document.querySelector('ytd-mini-guide-renderer');
    if (mini) {
      let modBtn = document.getElementById(BTN_MINI_MOD_ID);
      if (!modBtn) {
        modBtn = document.createElement('button');
        modBtn.id = BTN_MINI_MOD_ID;
        modBtn.type = 'button';
        const lbl = document.createElement('span');
        lbl.dataset.i18n = 'modShort';
        lbl.textContent = t(currentCfg.language, 'modShort');
        modBtn.append(createSvgIcon('gear', 22), lbl);
        modBtn.onclick = () => openDrawer('mod');
      }
      if (modBtn.parentElement !== mini) mini.appendChild(modBtn);

      let plugBtn = document.getElementById(BTN_MINI_PLUG_ID);
      if (!plugBtn) {
        plugBtn = document.createElement('button');
        plugBtn.id = BTN_MINI_PLUG_ID;
        plugBtn.type = 'button';
        const lbl = document.createElement('span');
        lbl.dataset.i18n = 'plugins';
        lbl.textContent = t(currentCfg.language, 'plugins');
        plugBtn.append(createSvgIcon('plugin', 22), lbl);
        plugBtn.onclick = () => openDrawer('plugins');
      }
      if (plugBtn.previousElementSibling !== modBtn) {
        modBtn.insertAdjacentElement('afterend', plugBtn);
      }
      alignMiniButtons(mini, [modBtn, plugBtn]);
    }

    const moreSec = findFullGuideMoreAnchor();
    if (moreSec) {
      let fullMod = document.getElementById(BTN_FULL_MOD_ID);
      if (!fullMod) {
        fullMod = document.createElement('button');
        fullMod.id = BTN_FULL_MOD_ID;
        fullMod.type = 'button';
        const lbl = document.createElement('span');
        lbl.dataset.i18n = 'modSettings';
        lbl.textContent = t(currentCfg.language, 'modSettings');
        fullMod.append(createSvgIcon('gear', 20), lbl);
        fullMod.onclick = () => openDrawer('mod');
      }
      if (fullMod.previousElementSibling !== moreSec) {
        moreSec.insertAdjacentElement('afterend', fullMod);
      }

      let fullPlug = document.getElementById(BTN_FULL_PLUG_ID);
      if (!fullPlug) {
        fullPlug = document.createElement('button');
        fullPlug.id = BTN_FULL_PLUG_ID;
        fullPlug.type = 'button';
        const lbl = document.createElement('span');
        lbl.dataset.i18n = 'plugins';
        lbl.textContent = t(currentCfg.language, 'plugins');
        fullPlug.append(createSvgIcon('plugin', 20), lbl);
        fullPlug.onclick = () => openDrawer('plugins');
      }
      if (fullPlug.previousElementSibling !== fullMod) {
        fullMod.insertAdjacentElement('afterend', fullPlug);
      }
    }

    if (!document.getElementById(VERSION_CHIP_ID)) {
      const chip = document.createElement('div');
      chip.id = VERSION_CHIP_ID;
      chip.textContent = `v${APP_VERSION}`;
      chip.title = `YT Mod M3 ${APP_VERSION}`;
      document.body.appendChild(chip);
    }

    if (!document.getElementById(BACKDROP_ID)) {
      const b = document.createElement('div');
      b.id = BACKDROP_ID;
      b.onclick = closeDrawers;
      document.body.appendChild(b);
    }

    if (!document.getElementById(DRAWER_MOD_ID)) {
      const d = document.createElement('aside');
      d.id = DRAWER_MOD_ID;

      const title = document.createElement('div');
      title.className = 'm3-title';
      const titleText = document.createElement('span');
      titleText.textContent = 'Glafile · YT Mod M3';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'm3-close';
      closeBtn.textContent = '×';
      closeBtn.onclick = closeDrawers;
      title.append(titleText, closeBtn);

      const tabs = document.createElement('div');
      tabs.className = 'm3-tabs';
      tabs.setAttribute('role', 'tablist');
      const appearancePanel = document.createElement('div');
      appearancePanel.className = 'm3-panel';
      appearancePanel.id = 'm3-panel-appearance';
      appearancePanel.setAttribute('role', 'tabpanel');
      const morePanel = document.createElement('div');
      morePanel.className = 'm3-panel';
      morePanel.id = 'm3-panel-more';
      morePanel.setAttribute('role', 'tabpanel');

      const makeTab = (key, panel, id) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'm3-tab';
        btn.dataset.tab = id;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-controls', panel.id);
        const span = document.createElement('span');
        span.dataset.i18n = key;
        span.textContent = t(currentCfg.language, key);
        btn.appendChild(span);
        return btn;
      };
      const appTab = makeTab('appearanceTab', appearancePanel, 'appearance');
      const moreTab = makeTab('moreTab', morePanel, 'more');
      tabs.append(appTab, moreTab);

      const selectTab = (id) => {
        activeDrawerTab = id;
        appTab.setAttribute('aria-selected', String(id === 'appearance'));
        moreTab.setAttribute('aria-selected', String(id === 'more'));
        appearancePanel.hidden = id !== 'appearance';
        morePanel.hidden = id !== 'more';
        closeM3Menu();
      };
      appTab.onclick = () => selectTab('appearance');
      moreTab.onclick = () => selectTab('more');
      selectTab(activeDrawerTab);

      const themeRow = makeSegmentedRow('theme', 'm3-theme', [
        ['material-you', 'Material You'],
        [EXPRESSIVE_THEME_ID, 'Expressive'],
        ['default', 'Default']
      ]);
      const appearanceRow = makeSegmentedRow('mode', 'm3-appearance', [
        ['dark', 'Dark'],
        ['light', 'Light']
      ]);
      const paletteRow = makePaletteRow('palette', 'm3-accent', PALETTES);
      const radiusRow = makeRangeRow('cornerRadius', 'm3-corner-radius', 0, 100, getCornerRadii(currentCfg).pct);
      const saturationRow = makeRangeRow('saturation', 'm3-saturation', 60, 140, currentCfg.saturation ?? 100);
      const brightnessRow = makeRangeRow('brightness', 'm3-brightness', 60, 140, currentCfg.brightness ?? 100);
      const shapeRow = makeAvatarShapeRow('avatarShape', 'm3-avatar-shape', AVATAR_SHAPES);
      const amoledRow = makeInputRow('amoled', 'm3-amoled', 'checkbox');
      const newYearRow = makeInputRow('newYear', 'm3-newyear', 'checkbox');
      const snowRow = makeRangeRow('snowIntensity', 'm3-snow-intensity', 0, 100, currentCfg.snowIntensity ?? 60);
      const langRow = makeMenuRow(
        'language',
        'm3-language',
        () => LANGUAGES.map((l) => [l.id, l.label]),
        () => getValidLanguageId(currentCfg.language),
        (val) => push({ language: val })
      );
      const fontRow = makeMenuRow(
        'fontStyle',
        'm3-font',
        () => FONT_STYLES.map((f) => [f.id, f.label]),
        () => getValidFontStyleId(currentCfg.fontStyle),
        (val) => push({ fontStyle: val })
      );

      const adsRow = makeInputRow('hideAds', 'm3-ads', 'checkbox');
      const motionRow = makeInputRow('reduceMotion', 'm3-motion', 'checkbox');
      const regionRow = makeMenuRow(
        'region',
        'm3-region',
        () => REGIONS.map((r) => [r.id, r.id ? `${r.code} · ${r.label}` : r.label]),
        () => getValidRegionId(currentCfg.region),
        (val) => push({ region: val })
      );
      const regionHint = document.createElement('div');
      regionHint.className = 'm3-hint';
      regionHint.dataset.i18n = 'regionHint';
      const discordRow = makeInputRow('discordRpc', 'm3-discord', 'checkbox');
      const discordIdRow = makeTextFieldRow('discordClientId', 'm3-discord-id', currentCfg.discordClientId || '');
      const discordHint = document.createElement('div');
      discordHint.className = 'm3-hint';
      discordHint.dataset.i18n = 'pluginHintDiscord';

      appearancePanel.append(
        themeRow.row,
        appearanceRow.row,
        paletteRow.row,
        radiusRow.row,
        saturationRow.row,
        brightnessRow.row,
        shapeRow.row,
        amoledRow.row,
        newYearRow.row,
        snowRow.row,
        langRow.row,
        fontRow.row
      );
      morePanel.append(
        regionRow.row,
        regionHint,
        adsRow.row,
        motionRow.row,
        discordRow.row,
        discordIdRow.row,
        discordHint
      );
      d.append(title, tabs, appearancePanel, morePanel);
      document.body.appendChild(d);

      const push = (patch) => {
        currentCfg = { ...currentCfg, ...patch };
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          applyCfg(currentCfg);
        });
        ipcRenderer.send('mod:setCfg', patch);
      };

      themeRow.buttons.forEach((btn, val) => {
        btn.onclick = () => push({ theme: val });
      });
      appearanceRow.buttons.forEach((btn, val) => {
        btn.onclick = () => push({ appearance: val });
      });
      paletteRow.buttons.forEach((btn, hex) => {
        btn.onclick = () => push({ accent: hex });
      });
      radiusRow.control.oninput = () => {
        const val = Number(radiusRow.control.value);
        radiusRow.valLabel.textContent = `${val}%`;
        push({ cornerRadiusPct: val });
      };
      saturationRow.control.oninput = () => {
        const val = Number(saturationRow.control.value);
        saturationRow.valLabel.textContent = `${val}%`;
        push({ saturation: val });
      };
      brightnessRow.control.oninput = () => {
        const val = Number(brightnessRow.control.value);
        brightnessRow.valLabel.textContent = `${val}%`;
        push({ brightness: val });
      };
      shapeRow.buttons.forEach((btn, shapeId) => {
        btn.onclick = () => push({ avatarShape: shapeId });
      });
      amoledRow.control.onchange = () => push({ amoled: amoledRow.control.checked });
      newYearRow.control.onchange = () => push({ newYear: newYearRow.control.checked });
      snowRow.control.oninput = () => {
        const val = Number(snowRow.control.value);
        snowRow.valLabel.textContent = `${val}%`;
        push({ snowIntensity: val });
      };
      adsRow.control.onchange = () => push({ hideAds: adsRow.control.checked });
      motionRow.control.onchange = () => push({ reduceMotion: motionRow.control.checked });
      discordRow.control.onchange = () => push({ discordRpc: discordRow.control.checked });
      discordIdRow.control.onchange = () => push({ discordClientId: String(discordIdRow.control.value || '').trim() });
      syncDrawerValues(currentCfg);
    }

    if (!document.getElementById(DRAWER_PLUG_ID)) {
      const d = document.createElement('aside');
      d.id = DRAWER_PLUG_ID;

      const title = document.createElement('div');
      title.className = 'm3-title';
      const titleText = document.createElement('span');
      titleText.dataset.i18n = 'plugins';
      titleText.textContent = t(currentCfg.language, 'plugins');
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'm3-close';
      closeBtn.textContent = '×';
      closeBtn.onclick = closeDrawers;
      title.append(titleText, closeBtn);

      // Explicit user-facing warning: node:vm is a guardrail, not a security boundary.
      const warn = document.createElement('div');
      warn.className = 'm3-warn';
      warn.dataset.i18n = 'pluginsWarning';
      warn.textContent = t(currentCfg.language, 'pluginsWarning');

      // Explicit opt-in consent before any plugin is allowed to execute.
      const consent = document.createElement('div');
      consent.className = 'm3-consent';
      consent.id = 'm3-plugin-consent';
      consent.hidden = true;
      const consentBtn = document.createElement('button');
      consentBtn.type = 'button';
      consentBtn.className = 'm3-consent-btn';
      consentBtn.dataset.i18n = 'pluginConsentButton';
      consentBtn.textContent = t(currentCfg.language, 'pluginConsentButton');
      consentBtn.onclick = () =>
        ipcRenderer.invoke('mod:grantPluginConsent').then(() => {
          currentCfg = { ...currentCfg, pluginConsent: true };
          ipcRenderer.invoke('mod:getPlugins').then(applyPlugins);
        });
      consent.appendChild(consentBtn);

      const actions = document.createElement('div');
      actions.className = 'm3-actions';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'm3-btn';
      openBtn.dataset.i18n = 'openProjectDir';
      openBtn.textContent = t(currentCfg.language, 'openProjectDir');
      openBtn.onclick = () => ipcRenderer.invoke('mod:openPluginsDir', 'project');

      const openUserBtn = document.createElement('button');
      openUserBtn.type = 'button';
      openUserBtn.className = 'm3-btn';
      openUserBtn.dataset.i18n = 'openUserDir';
      openUserBtn.textContent = t(currentCfg.language, 'openUserDir');
      openUserBtn.onclick = () => ipcRenderer.invoke('mod:openPluginsDir', 'user');

      const refreshBtn = document.createElement('button');
      refreshBtn.type = 'button';
      refreshBtn.className = 'm3-btn';
      refreshBtn.dataset.i18n = 'refresh';
      refreshBtn.textContent = t(currentCfg.language, 'refresh');
      refreshBtn.onclick = () => ipcRenderer.invoke('mod:getPlugins').then(applyPlugins);

      actions.append(openBtn, openUserBtn, refreshBtn);

      const list = document.createElement('div');
      list.id = 'm3-plugins-list';

      d.append(title, warn, consent, actions, list);
      document.body.appendChild(d);
      renderPluginsDrawer();
    }

    ensureAvatarClipDefs();
    ensureGuideButtonFallback();
    replaceYouTubeIconsWithM3();
    stampEmptyYtIcons();
    replaceYouTubeLogoWithM3();
    syncFallbackRail();
    tintPopups();
    cleanFeedAds();
    cleanVideoAds();
  } catch (e) {
    console.error('YT_MOD_M3_UI_ERR:', e);
  }
}

function applyCfg(cfg) {
  currentCfg = { ...currentCfg, ...cfg };
  currentCfg.theme = validThemeId(currentCfg.theme);
  const el = document.documentElement;
  // Material You core stays active for Expressive; the style profile is
  // layered on top without touching any Material You rule.
  el.dataset.m3Theme = isMaterialTheme(currentCfg) ? 'material-you' : currentCfg.theme;
  el.dataset.m3Style = isExpressiveTheme(currentCfg.theme) ? 'expressive' : 'classic';
  el.dataset.m3Appearance = currentCfg.appearance === 'light' ? 'light' : 'dark';
  el.dataset.m3Amoled = String(Boolean(currentCfg.amoled));
  el.dataset.m3Motion = String(Boolean(currentCfg.reduceMotion));
  el.dataset.m3AvatarShape = getValidAvatarShapeId(currentCfg.avatarShape);
  ensureAvatarClipDefs();

  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    (document.head || el).appendChild(style);
  }
  const nextCss = buildCss(currentCfg);
  if (style.textContent !== nextCss) style.textContent = nextCss;

  ensureModUi();
  newYearOverlay.sync();
  syncShortsOrnaments();
  if (currentCfg.newYear !== false && !currentCfg.newYearGreeted) showNewYearGreeting();
  syncDrawerValues(currentCfg);
}

ipcRenderer.on('mod:cfg', (_, cfg) => applyCfg(cfg));
ipcRenderer.on('mod:plugins', (_, plugins) => applyPlugins(plugins));

// Synchronous early paint: inject M3 CSS (including accent page-load bar)
// before YouTube's first frame instead of waiting for async ipc invoke.
function applyEarlyTheme() {
  try {
    const cfg = ipcRenderer.sendSync('mod:getCfgSync');
    if (cfg) applyCfg(cfg);
  } catch {}
}

function startLoop() {
  applyEarlyTheme();
  ipcRenderer
    .invoke('mod:getCfg')
    .then(applyCfg)
    .catch(() => applyCfg(currentCfg));
  ipcRenderer
    .invoke('mod:getPlugins')
    .then(applyPlugins)
    .catch(() => {});
  ensureModUi();
  // No polling: icons sync through the MutationObserver + rAF coalescing and
  // navigation events below. A 700ms full-page ensure pass froze playback.
}

applyEarlyTheme();

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', startLoop, { once: true });
} else {
  startLoop();
}

window.addEventListener('yt-navigate-start', () => setExpressiveLoaderVisible(true));
window.addEventListener('yt-navigate-finish', () => {
  setExpressiveLoaderVisible(false);
  ensureModUi();
});
window.addEventListener('popstate', () => {
  setExpressiveLoaderVisible(true);
  ensureModUi();
  // popstate has no finish event: hide shortly after the new page settles.
  setTimeout(() => setExpressiveLoaderVisible(false), 650);
});
window.addEventListener('yt-navigate-finish', () => setExpressiveLoaderVisible(false));

contextBridge.exposeInMainWorld('ytModApi', {
  getCfg: () => ipcRenderer.invoke('mod:getCfg'),
  setCfg: (patch) => ipcRenderer.send('mod:setCfg', patch),
  getAvatarShapes: () => AVATAR_SHAPES.map(({ id, label, path }) => ({ id, label, path })),
  getPluginApiVersion: () => PLUGIN_API_VERSION,
  getSelectorHealth: () => selectorHealth(document),
  getI18n: () => ({ languages: LANGUAGES, fonts: FONT_STYLES, strings: STRINGS }),
  getRegions: () => REGIONS.map(({ id, code, label }) => ({ id, code, label })),
  getPlugins: () => ipcRenderer.invoke('mod:getPlugins'),
  setPluginEnabled: (id, enabled) => ipcRenderer.invoke('mod:setPluginEnabled', { id, enabled }),
  grantPluginConsent: () => ipcRenderer.invoke('mod:grantPluginConsent'),
  openPluginsDir: (target) => ipcRenderer.invoke('mod:openPluginsDir', target),
  checkUpdate: () => ipcRenderer.invoke('mod:checkUpdate'),
  installUpdate: () => ipcRenderer.send('mod:installUpdate'),
  onCfg: (cb) => ipcRenderer.on('mod:cfg', (_, cfg) => cb(cfg)),
  onPlugins: (cb) => ipcRenderer.on('mod:plugins', (_, list) => cb(list)),
  onUpdateStatus: (cb) => ipcRenderer.on('mod:updateAvailable', (_, info) => cb(info))
});
