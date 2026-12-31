'use strict';

// Material 3 Expressive layer for YT Mod M3.
//
// This module is an ADDITIVE style profile on top of the existing
// Material You core: it does not replace getPaletteTokens() (lib/pure.js)
// or any Material You rule. The renderer keeps data-m3-theme="material-you"
// for both themes and marks Expressive with data-m3-style="expressive";
// every rule produced here is scoped to that marker and appended last in
// buildCss(), so Material You output is byte-for-byte the classic sheet.
//
// Tokens are derived from the same accent hue / tone adjustments as the
// core palette, so saturation/brightness sliders keep working unchanged.

const { PALETTES, hexToRgb, rgbToHsl, getToneAdjustment, adjustTone } = require('./pure.js');

const EXPRESSIVE_THEME_ID = 'm3-expressive';
const MATERIAL_YOU_THEME_ID = 'material-you';
const VALID_THEME_IDS = Object.freeze([MATERIAL_YOU_THEME_ID, EXPRESSIVE_THEME_ID, 'default']);

function isExpressiveTheme(theme) {
  return theme === EXPRESSIVE_THEME_ID;
}

function isMaterialTheme(themeOrCfg) {
  const theme = themeOrCfg && typeof themeOrCfg === 'object' ? themeOrCfg.theme : themeOrCfg;
  return theme === MATERIAL_YOU_THEME_ID || theme === EXPRESSIVE_THEME_ID;
}

function validThemeId(theme) {
  return VALID_THEME_IDS.includes(theme) ? theme : MATERIAL_YOU_THEME_ID;
}

function getExpressiveTokens(cfg = {}) {
  const validHex = PALETTES.some((p) => p.hex.toLowerCase() === (cfg.accent || '').toLowerCase())
    ? cfg.accent
    : '#a8c7fa';
  const { r, g, b } = hexToRgb(validHex);
  const { h } = rgbToHsl(r, g, b);
  const isLight = cfg.appearance === 'light';
  const { sat, bri } = getToneAdjustment(cfg);
  const tone = (c) => adjustTone(c, sat, bri);
  const hs = (hue, s, l, a) => tone(a == null ? `hsl(${hue}, ${s}%, ${l}%)` : `hsla(${hue}, ${s}%, ${l}%, ${a})`);

  const h2 = (h + 195) % 360; // secondary-container hue (cyan side)
  const h3 = (h + 42) % 360; // tertiary-container hue (warm side)

  const surface = isLight ? hs(h, 42, 96) : cfg.amoled ? hs(h, 34, 4) : hs(h, 30, 11);
  const surfaceLow = isLight ? hs(h, 45, 93) : cfg.amoled ? hs(h, 34, 7) : hs(h, 32, 14);
  const surfaceContainer = isLight ? hs(h, 48, 89) : cfg.amoled ? hs(h, 36, 10) : hs(h, 34, 18);
  const surfaceHigh = isLight ? hs(h, 52, 83) : cfg.amoled ? hs(h, 38, 14) : hs(h, 36, 22);
  const onSurface = isLight ? hs(h, 55, 13) : hs(h, 95, 92);
  const primaryContainer = isLight ? hs(h, 78, 45, 0.3) : hs(h, 78, 58, 0.4);
  const secondaryContainer = isLight ? hs(h2, 68, 52, 0.28) : hs(h2, 70, 60, 0.38);
  const tertiaryContainer = isLight ? hs(h3, 74, 52, 0.3) : hs(h3, 76, 62, 0.4);

  return {
    hue: h,
    isLight,
    surface,
    surfaceLow,
    surfaceContainer,
    surfaceHigh,
    onSurface,
    primaryContainer,
    secondaryContainer,
    tertiaryContainer,
    // Expressive shapes: asymmetric "cookie" corners instead of one radius.
    radii: {
      card: '26px 10px 26px 10px',
      drawer: '30px 14px 30px 14px',
      popup: '24px 10px 24px 10px',
      control: '999px',
      controlActive: '20px 7px 20px 7px',
      thumb: '12px 4px 12px 4px',
      squircle: '22px',
      pill: '999px'
    },
    // Spring-flavoured motion curves (CSS cubic-bezier approximations of
    // spring responses: overshoot for tactile presses, soft-settle entry).
    motion: {
      spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      springSoft: 'cubic-bezier(0.22, 1.35, 0.36, 1)',
      emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
      standard: 'cubic-bezier(0.2, 0, 0, 1)',
      spatialFast: 'cubic-bezier(0.42, 1.7, 0.36, 1)',
      spatialSlow: 'cubic-bezier(0.32, 1.25, 0.42, 1)',
      effects: 'cubic-bezier(0.2, 0, 0, 1)'
      // Durations live in the CSS rules below (press 180-260ms, morph 320-380ms).
    }
  };
}

// Expressive overrides. `ids` carries the mod's drawer/button element ids
// so this layer never hardcodes them. `accentSolid`/`onAccent` come from
// the core palette (readable solid accent + its ink).
function buildExpressiveCss({ tokens, ids = {}, accentSolid, fontUrls } = {}) {
  if (!tokens) return '';
  const S = 'html[data-m3-theme="material-you"][data-m3-style="expressive"]';
  const accent = accentSolid || 'var(--m3-accent)';
  const loaderSel = ids.expLoader ? `#${ids.expLoader}` : '';
  const toolbarSel = ids.expToolbar ? `#${ids.expToolbar}` : '';
  const fabSel = ids.expFab ? `#${ids.expFab}` : '';
  const drawerSel = [ids.drawerMod, ids.drawerPlug].filter(Boolean).map((id) => `#${id}`);
  const drawer = drawerSel.length ? drawerSel.join(',') : '';
  const backdrop = ids.backdrop ? `#${ids.backdrop}` : '';
  const t = tokens.motion;
  const r = tokens.radii;
  const drawerRules = drawer
    ? `
    ${S} ${drawer} {
      border-radius: ${r.drawer} !important;
      background: var(--m3-exp-surface) !important;
      color: var(--m3-exp-on-surface) !important;
      transition: transform 420ms ${t.springSoft}, opacity 260ms ${t.emphasized}, border-radius 420ms ${t.springSoft} !important;
    }`
    : '';
  const backdropRules = backdrop
    ? `
    ${S} ${backdrop} { transition: opacity 340ms ${t.emphasized} !important; }`
    : '';
  const fontFace = fontUrls
    ? `
    @font-face {
      font-family: 'Material Symbols Rounded';
      font-style: normal;
      font-weight: 400;
      font-display: swap;
      src: url('${fontUrls.w400}') format('truetype');
    }
    @font-face {
      font-family: 'Material Symbols Rounded';
      font-style: normal;
      font-weight: 600;
      font-display: swap;
      src: url('${fontUrls.w600}') format('truetype');
    }`
    : '';

  return `
    /* ===== Material 3 Expressive layer (additive, scoped) ===== */
    ${fontFace}
    ${S} .m3-exp-glyph {
      font-family: 'Material Symbols Rounded' !important;
      font-weight: normal !important;
      font-style: normal !important;
      line-height: 1;
      letter-spacing: normal;
      text-transform: none;
      display: inline-block;
      white-space: nowrap;
      word-wrap: normal;
      direction: ltr;
      -webkit-font-smoothing: antialiased;
      font-variation-settings: 'FILL' 0, 'wght' 600, 'GRAD' 0, 'opsz' 24;
      vertical-align: middle;
      user-select: none;
    }
    ${S} button[aria-pressed="true"] .m3-exp-glyph,
    ${S} [aria-selected="true"] .m3-exp-glyph,
    ${S} .m3-icon-on.m3-exp-glyph {
      font-variation-settings: 'FILL' 1, 'wght' 600, 'GRAD' 0, 'opsz' 24;
    }
    ${S} {
      --m3-exp-primary: ${accent};
      --m3-exp-on-primary: var(--m3-on-accent, #0c1220);
      --m3-exp-surface: ${tokens.surface};
      --m3-exp-surface-low: ${tokens.surfaceLow};
      --m3-exp-container: ${tokens.surfaceContainer};
      --m3-exp-high: ${tokens.surfaceHigh};
      --m3-exp-on-surface: ${tokens.onSurface};
      --m3-exp-primary-container: ${tokens.primaryContainer};
      --m3-exp-secondary-container: ${tokens.secondaryContainer};
      --m3-exp-tertiary-container: ${tokens.tertiaryContainer};
      --m3-spring: ${t.spring};
      --m3-spring-soft: ${t.springSoft};
      --m3-emphasized: ${t.emphasized};
      --m3-spatial-fast: ${t.spatialFast};
      --m3-spatial-slow: ${t.spatialSlow};
      --yt-spec-base-background: ${tokens.surface} !important;
      --yt-spec-raised-background: ${tokens.surfaceContainer} !important;
      --yt-spec-menu-background: ${tokens.surfaceLow} !important;
      --yt-spec-text-primary: ${tokens.onSurface} !important;
    }
    ${backdropRules}
    ${drawerRules}
    /* Typography: stronger, tighter hierarchy */
    ${S} .m3-title { font-size: 28px !important; font-weight: 700 !important; letter-spacing: -0.04em !important; line-height: 1.08 !important; }
    ${S} .m3-row { font-size: 15px !important; }
    ${S} .m3-tab { font-size: 14px !important; font-weight: 700 !important; letter-spacing: 0.01em !important; }
    ${S} ytd-watch-metadata h1 { font-size: 26px !important; line-height: 1.15 !important; letter-spacing: -0.025em !important; font-weight: 700 !important; }
    ${S} :is(a#video-title, .ytLockupMetadataViewModelTitle) yt-formatted-string { font-weight: 600 !important; letter-spacing: -0.01em !important; }
    ${S} .ytChipShapeText { font-weight: 700 !important; letter-spacing: -0.01em !important; }
    ${S} ytd-rich-shelf-renderer #title, ${S} ytd-shelf-renderer #title { font-size: 22px !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
    /* Rows / segmented / tabs: container surfaces + shape morphing */
    ${S} .m3-row {
      border-radius: ${r.card} !important;
      background: var(--m3-exp-container) !important;
      padding: 16px 18px !important;
      transition: transform 300ms ${t.springSoft}, background-color 220ms ${t.emphasized}, border-radius 320ms ${t.springSoft} !important;
    }
    ${S} .m3-row:not(.m3-row-col):hover { background: var(--m3-exp-high) !important; }
    ${S} .m3-row:not(.m3-row-col):active { transform: scale(0.985) !important; }
    ${S} .m3-row-col:hover { background: var(--m3-exp-container) !important; }
    ${S} .m3-seg { border-radius: 999px !important; background: var(--m3-exp-high) !important; padding: 4px !important; }
    ${S} .m3-seg button {
      border-radius: 999px !important;
      font-weight: 700 !important;
      transition: transform 280ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-radius 320ms ${t.springSoft} !important;
    }
    ${S} .m3-seg button:hover { transform: scale(1.05) !important; border-radius: ${r.controlActive} !important; }
    ${S} .m3-seg button.active { border-radius: ${r.controlActive} !important; transform: scale(1.03) !important; }
    ${S} .m3-seg button:active { transform: scale(0.93) !important; }
    ${S} .m3-tabs { border-radius: ${r.controlActive} !important; background: var(--m3-exp-high) !important; }
    ${S} .m3-tab {
      border-radius: 999px !important;
      transition: transform 280ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-radius 320ms ${t.springSoft} !important;
    }
    ${S} .m3-tab:hover { border-radius: ${r.controlActive} !important; }
    ${S} .m3-tab[aria-selected="true"] { border-radius: ${r.controlActive} !important; transform: scale(1.02) !important; }
    ${S} .m3-tab:active { transform: scale(0.94) !important; }
    /* Buttons & chips: spring press. No global radius morph: square-off on
       hover/active read as shape jumping. Only explicit components morph. */
    ${S} button, ${S} a[role="button"] {
      transition-property: background-color, color, opacity, transform !important;
      transition-duration: 220ms, 200ms, 200ms, 280ms !important;
      transition-timing-function: ${t.spatialFast}, ${t.emphasized}, ${t.emphasized}, ${t.springSoft} !important;
    }
    ${S} button:active, ${S} a[role="button"]:active { transform: scale(0.93) !important; }
    ${S} .ytChipShapeChip {
      border-radius: 999px !important;
      transition: transform 300ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-radius 340ms ${t.springSoft} !important;
    }
    ${S} .ytChipShapeChip:hover { transform: scale(1.04) !important; border-radius: ${r.controlActive} !important; }
    ${S} .ytChipShapeChip.ytChipShapeActive { border-radius: ${r.controlActive} !important; transform: scale(1.02) !important; }
    ${S} .ytChipShapeChip:active { transform: scale(0.94) !important; }
    ${S} .m3-btn, ${S} .m3-menu-btn, ${S} .m3-swatch, ${S} .m3-shape-btn {
      transition: transform 280ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-color 200ms ${t.emphasized}, border-radius 320ms ${t.springSoft} !important;
    }
    ${S} .m3-btn:hover, ${S} .m3-menu-btn:hover, ${S} .m3-swatch:hover, ${S} .m3-shape-btn:hover {
      transform: scale(1.03) !important;
      border-radius: ${r.controlActive} !important;
    }
    ${S} .m3-btn:active, ${S} .m3-menu-btn:active, ${S} .m3-swatch:active, ${S} .m3-shape-btn:active { transform: scale(0.94) !important; }
    ${S} .m3-close { transition: transform 320ms ${t.spring}, background-color 200ms ${t.emphasized} !important; }
    ${S} .m3-close:hover { transform: rotate(90deg) scale(1.08) !important; }
    ${S} .m3-close:active { transform: rotate(90deg) scale(0.92) !important; }
    /* Switch: thumb grows/morphs when on */
    ${S} input[type="checkbox"] {
      width: 54px !important; height: 30px !important; border-radius: 999px !important;
      background: var(--m3-exp-high) !important;
      transition: background-color 240ms ${t.springSoft} !important;
    }
    ${S} input[type="checkbox"]::after {
      width: 22px !important; height: 22px !important; top: 4px !important; left: 4px !important; border-radius: 999px !important;
      /* Constant pill radius in both states (22x22 at 999px IS a circle).
         Animating 50% -> 999px interpolates through negative radius values
         mid-flight, which rendered as a square thumb for a few frames. */
      transition: transform 320ms ${t.spring}, width 320ms ${t.spring} !important;
    }
    ${S} input[type="checkbox"]:checked { background: var(--m3-accent) !important; }
    ${S} input[type="checkbox"]:checked::after { transform: translateX(24px) !important; width: 26px !important; }
    ${S} input[type="checkbox"]:active::after { width: 19px !important; }
    ${S} input[type="checkbox"]:checked:active::after { width: 28px !important; }
    ${S} input[type="checkbox"]:focus-visible { outline: 3px solid var(--m3-accent) !important; outline-offset: 3px !important; }
    /* Range: M3 Expressive slider — split track with fill, bar-shaped thumb */
    ${S} .m3-range {
      -webkit-appearance: none !important; appearance: none !important;
      height: 32px !important; background: transparent !important; --m3-fill: 50%;
      transition: opacity 200ms ${t.emphasized} !important;
    }
    ${S} .m3-range::-webkit-slider-runnable-track {
      height: 6px !important; border-radius: 999px !important;
      background: linear-gradient(to right, ${accent} 0 var(--m3-fill, 50%), var(--m3-exp-high) var(--m3-fill, 50%) 100%) !important;
    }
    ${S} .m3-range::-webkit-slider-thumb {
      -webkit-appearance: none !important; appearance: none !important;
      width: 6px !important; height: 28px !important; margin-top: -11px !important;
      border: 0 !important; border-radius: 999px !important; background: ${accent} !important;
      cursor: pointer !important;
      /* Transform-only feedback: animating width on the thumb reads as a
         square flash in Chromium (thumb box snaps between states). */
      transition: transform 280ms ${t.spring} !important;
    }
    ${S} .m3-range:hover::-webkit-slider-thumb { transform: scale(1.35, 1.18) !important; }
    ${S} .m3-range:active::-webkit-slider-thumb { transform: scale(1.7, 1.22) !important; }
    ${S} .m3-range::-moz-range-track {
      height: 6px !important; border-radius: 999px !important; background: var(--m3-exp-high) !important;
    }
    ${S} .m3-range::-moz-range-progress { height: 6px !important; border-radius: 999px !important; background: ${accent} !important; }
    ${S} .m3-range::-moz-range-thumb {
      width: 6px !important; height: 28px !important; border: 0 !important; border-radius: 999px !important;
      background: ${accent} !important; cursor: pointer !important;
      transition: transform 280ms ${t.spring} !important;
    }
    ${S} .m3-range:hover::-moz-range-thumb { transform: scale(1.35, 1.18) !important; }
    ${S} .m3-range:active::-moz-range-thumb { transform: scale(1.7, 1.22) !important; }
    ${S} .m3-range:disabled { opacity: 0.45 !important; cursor: not-allowed !important; }
    ${S} .m3-range-val { border-radius: ${r.controlActive} !important; font-weight: 700 !important; }
    /* Popups/menus inherit the lifted surface */
    ${S} .m3-menu-list { border-radius: ${r.popup} !important; background: var(--m3-exp-surface-low) !important; }
    ${S} .m3-menu-item { transition: background-color 180ms ${t.emphasized}, transform 240ms ${t.springSoft} !important; }
    ${S} .m3-menu-item:hover { background: var(--m3-exp-high) !important; }
    /* Player scrubber springs on hover/drag */
    ${S} .html5-video-player .ytp-scrubber-button { transition: transform 320ms ${t.spring} !important; }
    ${S} .html5-video-player .ytp-progress-bar-container:hover:not([aria-disabled="true"]) .ytp-scrubber-button,
    ${S} .html5-video-player.ytp-drag .ytp-scrubber-button { transform: scale(1.38) !important; }
    /* ===== Whole-interface Expressive layer (all YouTube surfaces) ===== */
    ${S} {
      --m3-r-thumb: ${r.thumb};
      --m3-r-card: 26px 10px 26px 10px;
      --m3-r-chip: 999px;
    }
    ${S} body, ${S} ytd-app, ${S} ytd-masthead { background-color: var(--m3-exp-surface) !important; }
    ${S} ytd-guide-renderer, ${S} ytd-mini-guide-renderer { background-color: var(--m3-exp-surface-low) !important; }
    ${S} ytd-guide-renderer #guide-inner-content { background: transparent !important; }
    /* Guide entries: asymmetric endpoints, spring hover, tonal active state */
    ${S} :is(ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ytd-guide-collapsible-entry-renderer) #endpoint {
      border-radius: ${r.controlActive} !important;
      transition: transform 300ms ${t.springSoft}, background-color 220ms ${t.emphasized}, border-radius 340ms ${t.springSoft} !important;
    }
    ${S} :is(ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ytd-guide-collapsible-entry-renderer) #endpoint:hover {
      background: var(--m3-exp-high) !important;
    }
    ${S} ytd-guide-entry-renderer[active] #endpoint {
      background: var(--m3-exp-primary-container) !important;
      border-radius: ${r.controlActive} !important;
      font-weight: 700 !important;
    }
    ${S} ytd-guide-section-renderer #guide-section-title { font-size: 15px !important; font-weight: 700 !important; letter-spacing: -0.01em !important; }
    /* Masthead + search */
    ${S} .ytSearchboxComponentInputBox {
      background: var(--m3-exp-container) !important;
      border-radius: 999px !important;
      transition: background-color 220ms ${t.emphasized}, border-radius 340ms ${t.springSoft}, transform 300ms ${t.springSoft} !important;
    }
    ${S} .ytSearchboxComponentInputBox:focus-within {
      background: var(--m3-exp-high) !important;
      border-radius: ${r.controlActive} !important;
    }
    ${S} .ytSearchboxComponentInput { font-size: 16px !important; font-weight: 500 !important; }
    ${S} ytd-masthead .ytSpecButtonShapeNextHost { border-radius: 999px !important; font-weight: 700 !important; }
    ${S} ytd-masthead .ytSpecButtonShapeNextHost:hover { transform: scale(1.04) !important; }
    ${S} .sbsb_a { border-radius: ${r.popup} !important; background: var(--m3-exp-surface-low) !important; overflow: hidden !important; }
    /* Feed cards: expressive thumbnails + hierarchy */
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer) :is(#thumbnail, .ytThumbnailViewModelImage, yt-thumbnail-view-model) {
      border-radius: ${r.thumb} !important;
    }
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model) :is(#thumbnail img, .ytThumbnailViewModelImage img) {
      transition: transform 420ms ${t.springSoft} !important;
    }
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model):hover :is(#thumbnail img, .ytThumbnailViewModelImage img) {
      transform: scale(1.03) !important;
    }
    ${S} :is(a#video-title, .ytLockupMetadataViewModelTitle) { font-size: 16px !important; line-height: 1.35 !important; }
    ${S} ytd-rich-shelf-renderer #title { font-size: 20px !important; font-weight: 700 !important; letter-spacing: -0.02em !important; }
    /* Watch page actions + description */
    ${S} #actions .ytSpecButtonShapeNextHost, ${S} #subscribe-button .ytSpecButtonShapeNextHost {
      border-radius: 999px !important;
      font-weight: 700 !important;
      transition: transform 300ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-radius 340ms ${t.springSoft} !important;
    }
    ${S} #actions .ytSpecButtonShapeNextHost:hover, ${S} #subscribe-button .ytSpecButtonShapeNextHost:hover {
      border-radius: ${r.controlActive} !important;
      transform: scale(1.04) !important;
    }
    ${S} ytd-watch-metadata #description {
      background: var(--m3-exp-container) !important;
      border-radius: ${r.card} !important;
    }
    ${S} ytd-video-owner-renderer #owner-name yt-formatted-string { font-weight: 600 !important; }
    /* Player */
    ${S} .ytp-large-play-button {
      border-radius: ${r.controlActive} !important;
      transition: transform 340ms ${t.spring}, border-radius 340ms ${t.springSoft}, background-color 200ms ${t.emphasized} !important;
    }
    ${S} .ytp-large-play-button:hover { transform: scale(1.08) !important; }
    ${S} .html5-video-player .ytp-volume-slider-handle { background: var(--m3-accent) !important; }
    /* Shorts runtime actions */
    ${S} :is(ytd-reel-player-overlay-renderer, ytd-shorts-player-overlay-renderer, ytd-shorts) .ytSpecButtonShapeNextHost {
      border-radius: 999px !important;
      transition: transform 300ms ${t.spring}, background-color 200ms ${t.emphasized}, color 200ms ${t.emphasized}, border-radius 340ms ${t.springSoft} !important;
    }
    ${S} :is(ytd-reel-player-overlay-renderer, ytd-shorts-player-overlay-renderer, ytd-shorts) .ytSpecButtonShapeNextHost:hover {
      border-radius: ${r.controlActive} !important;
      transform: scale(1.05) !important;
    }
    ${S} :is(ytd-reel-player-overlay-renderer, ytd-shorts-player-overlay-renderer, ytd-shorts) .ytSpecButtonShapeNextHost:active {
      transform: scale(0.9) !important;
      border-radius: 18px 7px 18px 7px !important;
    }
    ${S} :is(ytd-reel-player-overlay-renderer, ytd-shorts-player-overlay-renderer, ytd-shorts) button[aria-pressed="true"] .ytSpecButtonShapeNextHost {
      background: var(--m3-exp-primary-container) !important;
      border-radius: ${r.controlActive} !important;
    }
    /* Comments composer + replies */
    ${S} ytd-comment-simplebox-renderer #simplebox {
      border-radius: ${r.card} !important;
      background: var(--m3-exp-surface-low) !important;
    }
    ${S} ytd-comment-view-model #content-text { font-size: 14.5px !important; line-height: 1.45 !important; }
    ${S} ytd-comments-header-renderer #sort-menu button { border-radius: ${r.controlActive} !important; font-weight: 700 !important; }
    /* Player fill + controls bar: Native delhi progress geometry is exact
       (11px hit strip, 3px track scaleY, 12px knob). Only color/rounding of
       the played fill changes; heights/positions stay native so the knob
       sits centered on the track instead of offset. */
    ${S} .html5-video-player .ytp-progress-bar-padding { border-radius: 999px !important; }
    ${S} :is(.ytp-chrome-bottom, .ytp-chrome-top) button { transition: transform 280ms ${t.spatialFast} !important; }
    ${S} :is(.ytp-chrome-bottom, .ytp-chrome-top) button:active { transform: scale(0.9) !important; border-radius: 14px 6px 14px 6px !important; }
    /* Guide text sizes */
    ${S} ytd-guide-entry-renderer yt-formatted-string.title { font-size: 14.5px !important; font-weight: 600 !important; }
    ${S} ytd-mini-guide-entry-renderer yt-formatted-string.title { font-size: 10.5px !important; font-weight: 600 !important; }
    /* Comments */
    ${S} ytd-comment-simplebox-renderer {
      background: var(--m3-exp-surface-low) !important;
      border-radius: ${r.card} !important;
    }
    ${S} ytd-comment-engagement-bar button { border-radius: 999px !important; transition: transform 280ms ${t.spring}, background-color 200ms ${t.emphasized} !important; }
    /* No radius morph on these small round targets: animating the corner
       radius on hover read as a square-to-round jump. Tone only. */
    ${S} ytd-comment-engagement-bar button:hover { background: var(--m3-exp-high) !important; transform: scale(1.05) !important; }
    /* Menus, popups, dialogs, account menu */
    ${S} :is(ytd-menu-popup-renderer, tp-yt-paper-dialog) {
      border-radius: ${r.popup} !important;
      background: var(--m3-exp-surface-low) !important;
    }
    ${S} :is(ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, ytd-compact-link-renderer) #endpoint {
      border-radius: 14px 6px 14px 6px !important;
      transition: transform 260ms ${t.springSoft}, background-color 200ms ${t.emphasized}, border-radius 300ms ${t.springSoft} !important;
    }
    ${S} :is(ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, ytd-compact-link-renderer) #endpoint:hover {
      background: var(--m3-exp-high) !important;
    }
    /* Notification badge + global focus */
    ${S} .ytSpecIconBadgeShapeBadge { border-radius: ${r.controlActive} !important; font-weight: 700 !important; }
    ${S} :focus-visible { outline: 3px solid var(--m3-accent) !important; outline-offset: 3px !important; }
    /* ===== Expressive v2: connected groups, containment, navigation ===== */
    /* Connected groups: tight inner corners, large outer corners */
    ${S} .m3-seg { border-radius: 28px 12px 28px 12px !important; }
    ${S} .m3-seg button:first-child { border-radius: 22px 4px 4px 22px !important; }
    ${S} .m3-seg button:last-child { border-radius: 4px 22px 22px 4px !important; }
    ${S} .m3-tabs { border-radius: 24px 10px 24px 10px !important; }
    ${S} .m3-tab:first-child { border-radius: 18px 4px 4px 18px !important; }
    ${S} .m3-tab:last-child { border-radius: 4px 18px 18px 4px !important; }
    ${S} segmented-like-dislike-button-view-model {
      border-radius: 28px 12px 28px 12px !important;
      overflow: hidden !important;
      background: var(--m3-exp-surface-low) !important;
    }
    /* Pressed shape morph stays on big pill actions only (subscribe/chips),
       never on small round icon targets. */
    ${S} .ytSpecButtonShapeNextHost:active, ${S} .ytChipShapeChip:active, ${S} .m3-btn:active { border-radius: 20px 8px 20px 8px !important; }
    /* Watch actions: subscribe is the expressive hero action (size + shape) */
    ${S} #subscribe-button .ytSpecButtonShapeNextHost { min-height: 40px !important; padding: 0 20px !important; font-size: 15px !important; }
    /* Navigation indicators */
    ${S} :is(ytd-mini-guide-entry-renderer[active], ytd-mini-guide-entry-renderer[aria-current="page"]) #endpoint {
      background: var(--m3-exp-primary-container) !important;
      border-radius: ${r.controlActive} !important;
    }
    ${S} ytd-mini-guide-entry-renderer #endpoint { font-weight: 600 !important; }
    /* Feed hover lift + tonal shadow (hover only, no layout shift) */
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model):hover #thumbnail {
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35) !important;
    }
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model) { transition: transform 320ms ${t.springSoft} !important; }
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model):hover { transform: translateY(-2px) !important; }
    /* Section headers */
    ${S} :is(ytd-comments-header-renderer #count, #comments-count) { font-size: 18px !important; font-weight: 700 !important; letter-spacing: -0.01em !important; }
    ${S} :is(ytd-rich-shelf-renderer, ytd-shelf-renderer) #title { font-size: 20px !important; font-weight: 700 !important; }
    /* Search suggestions: expressive rows */
    ${S} .sbsb_a li { border-radius: 14px 6px 14px 6px !important; transition: background-color 180ms ${t.emphasized}, transform 260ms ${t.springSoft} !important; }
    ${S} .sbsb_a li:hover { background: var(--m3-exp-high) !important; }
    /* ===== Expressive animations (stable: no transforms on popups/pages) ===== */
    /* Drawer rows stagger in when the Drawer opens */
    ${drawer ? `${drawerSel.map((d) => `${S} ${d}.open .m3-row`).join(',')} { animation: m3ExpRowIn 380ms ${t.springSoft} backwards; }` : ''}
    ${S} .m3-panel .m3-row:nth-child(2) { animation-delay: 30ms; }
    ${S} .m3-panel .m3-row:nth-child(3) { animation-delay: 60ms; }
    ${S} .m3-panel .m3-row:nth-child(4) { animation-delay: 90ms; }
    ${S} .m3-panel .m3-row:nth-child(5) { animation-delay: 120ms; }
    ${S} .m3-panel .m3-row:nth-child(6) { animation-delay: 150ms; }
    ${S} .m3-panel .m3-row:nth-child(n+7) { animation-delay: 180ms; }
    @keyframes m3ExpRowIn {
      from { opacity: 0; transform: translateX(-10px) scale(0.99); }
      to { opacity: 1; transform: translateX(0) scale(1); }
    }
    /* Activation settle: gentle ease-in scale on selected chip/segment.
       Overshoot pops (scale 0.88 -> 1.08) read as shape flashing; use a calm
       effects-spring settle without overshoot. */
    ${S} .ytChipShapeChip.ytChipShapeActive, ${S} .m3-seg button.active, ${S} .m3-tab[aria-selected="true"] {
      animation: m3ExpSettle 240ms ${t.springSoft} backwards;
    }
    @keyframes m3ExpSettle {
      from { transform: scale(0.96); opacity: 0.85; }
      to { transform: scale(1); opacity: 1; }
    }
    /* Like/dislike: pressed glyph fades in via FILL swap (no scale pop). */
    ${S} button[aria-pressed="true"] .m3-yt-icon { animation: m3ExpSettle 220ms ${t.springSoft} backwards; }
    /* Expressive icons: bolder strokes, gentle press scale (no rotation) */
    ${S} .m3-yt-icon[data-m3-icon-set="expressive"] path { stroke-width: 2.2; }
    ${S} button .m3-yt-icon { transition: transform 320ms ${t.spring}, opacity 160ms ${t.emphasized} !important; }
    ${S} button:active .m3-yt-icon { transform: scale(1.12) !important; }
    ${S} :is(.m3-btn, .m3-tab, .m3-seg button, .m3-swatch, .m3-shape-btn, .m3-menu-btn) { position: relative; overflow: hidden; }
    ${S} :is(.m3-btn, .m3-tab, .m3-seg button, .m3-swatch, .m3-shape-btn, .m3-menu-btn)::after {
      content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: currentColor; opacity: 0; transform: scale(0.55);
      transition: opacity 180ms ${t.emphasized}, transform 340ms ${t.springSoft} !important;
    }
    ${S} :is(.m3-btn, .m3-tab, .m3-seg button, .m3-swatch, .m3-shape-btn, .m3-menu-btn):active::after { opacity: 0.14; transform: scale(1.05); }
    /* ===== Expressive FX: morph press, icon set, list picks ===== */
    /* Every pill control morphs to a squircle-ish cookie on press (video) */
    ${S} .ytSpecButtonShapeNextHost:active, ${S} .ytChipShapeChip:active, ${S} .m3-btn:active,
    ${S} .m3-seg button:active, ${S} .m3-tab:active, ${S} .m3-swatch:active {
      border-radius: 18px 7px 18px 7px !important;
    }
    /* Selected like/dislike segment: calm settle + tonal container */
    ${S} segmented-like-dislike-button-view-model button[aria-pressed="true"] {
      animation: m3ExpSettle 240ms ${t.springSoft} backwards;
      border-radius: 999px !important;
    }
    @keyframes m3ExpPop {
      0% { transform: scale(0.88); }
      55% { transform: scale(1.08); }
      100% { transform: scale(1); }
    }
    /* Account avatar + notification icon get expressive containers */
    ${S} #avatar-btn { border-radius: ${r.squircle} !important; transition: transform 300ms ${t.spatialFast}, border-radius 340ms ${t.springSoft} !important; }
    ${S} #avatar-btn:hover { transform: scale(1.06) !important; }
    ${S} #avatar-btn:active { transform: scale(0.92) !important; }
    ${S} ytd-notification-topbar-button-renderer button { transition: transform 300ms ${t.spatialFast}, border-radius 340ms ${t.springSoft} !important; }
    ${S} ytd-notification-topbar-button-renderer button:hover { transform: scale(1.08) !important; }
    /* Description expand/collapse springs open */
    ${S} ytd-watch-metadata #description { transition: background-color 240ms ${t.emphasized} !important; }
    ${S} ytd-watch-metadata #description[collapsed] { overflow: hidden !important; }
    /* Search suggestions stagger */
    ${S} .sbsb_a li { animation: m3ExpFadeSlide 260ms ${t.springSoft} backwards; }
    ${S} .sbsb_a li:nth-child(2) { animation-delay: 25ms; }
    ${S} .sbsb_a li:nth-child(3) { animation-delay: 50ms; }
    ${S} .sbsb_a li:nth-child(n+4) { animation-delay: 75ms; }
    @keyframes m3ExpFadeSlide {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    /* ===== Expressive mega-pack: indicators, toolbar, wavy progress ===== */
    /* Navigation indicator pill behind active guide entries */
    ${S} :is(ytd-mini-guide-entry-renderer[active], ytd-guide-entry-renderer[active]) #endpoint {
      border-radius: 999px !important;
      background: var(--m3-exp-primary-container) !important;
    }
    ${S} ytd-mini-guide-entry-renderer[active] yt-icon { transform: scale(1.15) !important; }
    /* Wavy progress track feel on the player bar (accent + taller hit area) */
    /* Progress track keeps native delhi geometry; only colors change. */
    ${S} .html5-video-player .ytp-play-progress { border-radius: 999px !important; background: var(--m3-accent) !important; }
    ${S} .html5-video-player .ytp-progress-list { border-radius: 999px !important; background: var(--m3-exp-high) !important; }
    ${S} .html5-video-player .ytp-scrubber-button { border-radius: 50% !important; background: var(--m3-accent) !important; }
    /* Settings panel toggle morphs (player settings rows) */
    ${S} .ytp-settings-menu .yt-spec-toggle-controller { border-radius: 999px !important; }
    ${S} .ytp-settings-menu .yt-spec-toggle-controller[active="true"] { background: var(--m3-accent) !important; }
    /* Cards: squircle thumbnails + filled tonal hover surface */
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model) :is(#thumbnail, .ytThumbnailViewModelImage, yt-thumbnail-view-model) {
      border-radius: 22px !important;
      overflow: hidden !important;
    }
    ${S} :is(ytd-rich-item-renderer, yt-lockup-view-model):hover :is(#thumbnail, .ytThumbnailViewModelImage) {
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35) !important;
    }
    /* Vibrant containers for description + comment composer */
    ${S} ytd-watch-metadata #description { background: var(--m3-exp-container) !important; }
    ${S} ytd-comment-simplebox-renderer #simplebox { background: var(--m3-exp-surface-low) !important; }
    /* Search field expands its pill on focus */
    ${S} .ytSearchboxComponentInputBox { transform-origin: left center !important; }
    ${S} .ytSearchboxComponentInputBox:focus-within { transform: scale(1.02) !important; }
    /* Chips row fades at the edges */
    ${S} ytd-feed-filter-chip-bar-renderer { mask-image: linear-gradient(to right, transparent, black 36px, black calc(100% - 36px), transparent); -webkit-mask-image: linear-gradient(to right, transparent, black 36px, black calc(100% - 36px), transparent); }
    /* No grey scrollbars anywhere in Expressive (vertical or horizontal) */
    ${S}, ${S} body, ${S} * { scrollbar-width: none !important; -ms-overflow-style: none !important; }
    ${S} *::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; background: transparent !important; }
    /* Like/dislike segmented group morphs as one connected shape */
    ${S} segmented-like-dislike-button-view-model {
      transition: transform 340ms ${t.spring}, background-color 240ms ${t.emphasized}, border-radius 360ms ${t.springSoft} !important;
    }
    ${S} segmented-like-dislike-button-view-model:hover { transform: scale(1.04) !important; }
    ${S} segmented-like-dislike-button-view-model:active { transform: scale(0.97) !important; }
    ${S} segmented-like-dislike-button-view-model:has(button[aria-pressed="true"]) { background: var(--m3-exp-primary-container) !important; }
    ${S} segmented-like-dislike-button-view-model button { transition: transform 280ms ${t.spatialFast}, background-color 200ms ${t.emphasized}, border-radius 320ms ${t.springSoft} !important; }
    ${S} segmented-like-dislike-button-view-model button:active { transform: scale(0.88) !important; border-radius: 18px 8px 18px 8px !important; }
    /* Comment engagement count: shared mod font + tonal ink (no system grey) */
    ${S} ytd-comment-engagement-bar span.style-scope {
      font-family: var(--m3-font, Roboto, Arial, sans-serif) !important;
      color: var(--m3-exp-on-surface) !important;
      font-size: 12.5px !important;
      font-weight: 600 !important;
      letter-spacing: 0.01em !important;
    }
    ${S} ytd-comment-engagement-bar button[aria-pressed="true"] span.style-scope { color: var(--m3-on-accent, inherit) !important; }
    ${S} ytd-comment-engagement-bar button:hover span.style-scope { color: var(--m3-exp-on-surface) !important; }
    /* Menu items: tonal hover instead of a square focus outline */
    ${S} :is(ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, ytd-compact-link-renderer) #endpoint:focus,
    ${S} :is(ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, ytd-compact-link-renderer) #endpoint:focus-visible {
      outline: none !important;
      background: var(--m3-exp-high) !important;
    }
    /* Hero actions (Subscribe / Create): vibrant morphing pills, Play-like */
    ${S} #subscribe-button .ytSpecButtonShapeNextHost {
      transition: transform 340ms ${t.spring}, background-color 220ms ${t.emphasized}, border-radius 380ms ${t.springSoft} !important;
    }
    ${S} #subscribe-button .ytSpecButtonShapeNextHost:hover {
      transform: scale(1.07) !important;
      border-radius: 26px 12px 26px 12px !important;
      background: var(--m3-exp-secondary-container) !important;
    }
    ${S} ytd-masthead .ytSpecButtonShapeNextHost { background: var(--m3-exp-container) !important; }
    ${S} ytd-masthead .ytSpecButtonShapeNextHost:hover { background: var(--m3-exp-primary-container) !important; }
    ${S} .ytChipShapeChip:hover { background: var(--m3-exp-secondary-container) !important; }
    /* Floating toolbar (element created by preload.js in Expressive only) */
    ${
      toolbarSel
        ? `
    ${toolbarSel} {
      position: fixed; left: 0; right: 0; bottom: 22px; width: fit-content; margin: 0 auto; z-index: 99998;
      display: flex; gap: 6px; padding: 8px;
      border-radius: 30px 14px 30px 14px;
      background: var(--m3-exp-container); color: var(--m3-exp-on-surface);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
      animation: m3ExpToolbarIn 400ms ${t.springSoft} backwards;
      transition: opacity 220ms ${t.emphasized} !important;
    }
    @keyframes m3ExpToolbarIn {
      from { opacity: 0; transform: translateY(16px) scale(0.92); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    ${S}:has(${ids.drawerMod ? `#${ids.drawerMod}.open` : '.m3-no-drawer'}) ${toolbarSel} { opacity: 0; pointer-events: none; }
    ${toolbarSel} button {
      width: 44px; height: 44px; border: 0; border-radius: 999px; background: transparent; color: inherit;
      display: grid; place-items: center; cursor: pointer;
      transition: transform 300ms ${t.spring}, background-color 200ms ${t.emphasized}, border-radius 340ms ${t.springSoft} !important;
    }
    ${toolbarSel} button:hover { background: var(--m3-exp-primary-container); border-radius: ${r.controlActive}; transform: scale(1.08); }
    ${toolbarSel} button:active { transform: scale(0.92); border-radius: 16px 6px 16px 6px; }
    ${toolbarSel} button[aria-pressed="true"] { background: var(--m3-exp-primary-container); border-radius: ${r.controlActive}; }
    ${toolbarSel} button:focus-visible { outline: 3px solid var(--m3-accent) !important; outline-offset: 2px !important; }
    ${toolbarSel} svg { width: 22px; height: 22px; display: block; }`
        : ''
    }
    /* ===== Expressive mega-pack: shapes + morph loader ===== */
    /* Morphing loading indicator: seven-shape sequence (official pattern) */
    ${
      loaderSel
        ? `
    ${loaderSel} {
      position: fixed; left: 50%; top: 50%; margin: -28px 0 0 -28px; width: 56px; height: 56px; z-index: 100021;
      pointer-events: none; background: ${accent};
      opacity: 0; transform: scale(0.5);
      transition: opacity 160ms ${t.emphasized}, transform 300ms ${t.spring} !important;
    }
    ${loaderSel}[data-visible="1"] { opacity: 1; animation: m3ExpMorph 1.4s ${t.emphasized} infinite; }
    @keyframes m3ExpMorph {
      0% { border-radius: 50%; transform: rotate(0deg) scale(0.8); }
      16% { border-radius: 30% 70% 60% 40% / 50% 40% 60% 50%; transform: rotate(51deg) scale(1); }
      33% { border-radius: 50% 50% 20% 20% / 60% 60% 40% 40%; transform: rotate(102deg) scale(0.88); }
      50% { border-radius: 999px; transform: rotate(153deg) scale(1); }
      66% { border-radius: 40% 40% 60% 60% / 30% 30% 70% 70%; transform: rotate(204deg) scale(0.92); }
      83% { border-radius: 60% 60% 40% 40% / 40% 60% 40% 60%; transform: rotate(255deg) scale(1); }
      100% { border-radius: 50%; transform: rotate(306deg) scale(0.8); }
    }`
        : ''
    }
    /* Button groups: SegmentedButton-style connected controls */
    ${S} .m3-seg button.active { background: var(--m3-accent) !important; color: #0c1220 !important; }
    ${S} .m3-tab[aria-selected="true"] { background: var(--m3-accent) !important; color: #0c1220 !important; }
    /* Split play-style hero (big primary action): subscribe + create */
    ${S} #subscribe-button .ytSpecButtonShapeNextHost { background: var(--m3-accent) !important; color: #0c1220 !important; font-weight: 800 !important; }
    /* Expressive avatars use squircle crop */
    ${S} :is(ytd-topbar-menu-button-renderer #avatar-btn yt-img-shadow, ytd-guide-entry-renderer yt-img-shadow, yt-img-shadow#avatar) { border-radius: 35% !important; }
    /* Wavy progress: taller bar + bigger knob on hover */
    ${S} .html5-video-player .ytp-progress-bar-container:hover .ytp-scrubber-button { transform: scale(1.38) !important; }
    /* ===== Expressive mega-pack v2: FAB, badges, tooltips, snackbar ===== */
    /* Extended FAB (primary action, squircle morph) */
    ${
      fabSel
        ? `
    ${fabSel} {
      position: fixed; right: 22px; bottom: 22px; z-index: 99998;
      height: 56px; padding: 0 20px; border: 0; border-radius: 16px;
      background: var(--m3-accent); color: #0c1220;
      display: inline-flex; align-items: center; gap: 10px;
      font: 700 14px/1 Roboto, Arial, sans-serif; cursor: pointer;
      box-shadow: 0 10px 26px rgba(0,0,0,.45);
      transition: transform 300ms ${t.spatialFast}, border-radius 360ms ${t.springSoft}, box-shadow 240ms ${t.emphasized} !important;
    }
    ${fabSel}:hover { transform: scale(1.06) !important; border-radius: 22px 10px 22px 10px !important; box-shadow: 0 16px 34px rgba(0,0,0,.5) !important; }
    ${fabSel}:active { transform: scale(0.92) !important; border-radius: 14px 6px 14px 6px !important; }
    ${fabSel}:focus-visible { outline: 3px solid var(--m3-accent) !important; outline-offset: 3px !important; }
    ${fabSel} svg { width: 22px; height: 22px; display: block; flex: 0 0 auto; }`
        : ''
    }
    /* Large badge (notifications) expressive shape */
    ${S} .ytSpecIconBadgeShapeBadge {
      border-radius: 12px 5px 12px 5px !important;
      font-weight: 800 !important;
      min-width: 18px !important; height: 18px !important; padding: 0 5px !important;
    }
    /* Tooltips: tonal pill with spring fade */
    ${S} #tooltip.yt-tooltip, ${S} .ytp-tooltip { border-radius: 999px !important; background: var(--m3-exp-high) !important; color: var(--m3-exp-on-surface) !important; font-weight: 600 !important; }
    /* Snackbar (update + greeting confirmations) expressive container */
    ${S} :is(#yt-mod-m3-update, #yt-mod-m3-newyear-greeting) {
      border-radius: 18px 8px 18px 8px !important;
      background: var(--m3-exp-surface-low) !important;
      border: 1px solid var(--m3-exp-high) !important;
    }
    /* Shorts pressed glyph: dark ink on the light accent pill (this wins
       over the classic onSurface fill rule by coming later in the sheet). */
    ${S} :is(reel-action-bar-view-model, ytd-reel-player-overlay-renderer, ytd-shorts) button[aria-pressed="true"] .m3-exp-glyph {
      color: var(--m3-on-accent) !important;
      fill: var(--m3-on-accent) !important;
    }
    ${S} :is(reel-action-bar-view-model, ytd-reel-player-overlay-renderer, ytd-shorts) button[aria-pressed="true"]:hover .m3-exp-glyph {
      color: var(--m3-on-accent) !important;
    }
    /* Watch like/dislike: real tonal hover + visible pressed glyph.
       Radius is fixed so hover never morphs the shape mid-gesture. */
    ${S} segmented-like-dislike-button-view-model button { border-radius: 999px !important; }
    ${S} segmented-like-dislike-button-view-model button:hover { background: var(--m3-exp-high) !important; }
    ${S} segmented-like-dislike-button-view-model button[aria-pressed="true"] { color: var(--m3-on-accent, inherit) !important; }
    ${S} segmented-like-dislike-button-view-model button[aria-pressed="true"] .m3-exp-glyph { color: inherit !important; }
    ${S} segmented-like-dislike-button-view-model button:hover .m3-exp-glyph { color: var(--m3-exp-on-surface) !important; }
    ${S} segmented-like-dislike-button-view-model button[aria-pressed="true"]:hover .m3-exp-glyph { color: var(--m3-on-accent, inherit) !important; }
    ${S} segmented-like-dislike-button-view-model button[aria-pressed="true"]:hover { background: var(--m3-accent) !important; }
    /* Mod settings dropdowns (language/font/region): spring in/out.
       The list is a fixed body-level child of our own UI — never a Polymer
       popup, whose positioning transforms would break. */
    ${S} body > .m3-menu-list { animation: m3ExpDropIn 240ms ${t.springSoft} backwards !important; transform-origin: 50% 0 !important; }
    ${S} body > .m3-menu-list.m3-menu-closing { animation: m3ExpDropOut 150ms ${t.emphasized} forwards !important; }
    @keyframes m3ExpDropIn {
      from { opacity: 0; transform: translateY(-8px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes m3ExpDropOut {
      from { opacity: 1; transform: translateY(0) scale(1); }
      to { opacity: 0; transform: translateY(-6px) scale(0.97); }
    }
    ${S} .m3-menu-btn[aria-expanded="true"] { background: var(--m3-exp-primary-container) !important; border-radius: ${r.controlActive} !important; }
    /* Drawer exit mirrors entry (class removed by controller/JS below) */
    ${S} #yt-mod-m3-drawer:not(.open), ${S} #yt-mod-m3-plugins-drawer:not(.open) {
      transition: transform 260ms ${t.emphasized}, opacity 200ms ${t.emphasized} !important;
    }
    /* Player progress: keep native track/knob geometry (see above); only
       the scrubber transition curve is expressive. */
    ${S} .html5-video-player .ytp-scrubber-button { transition: transform 340ms ${t.spatialFast} !important; }
    /* Floating toolbar retired: the extended FAB (below) is the single
       primary action surface in Expressive. */
    /* Interactive targets keep the 48px M3 minimum where YouTube allows */
    ${S} .m3-menu-btn, ${S} .m3-menu-item, ${S} .m3-btn, ${S} .m3-swatch { min-height: 48px !important; }
    ${S} .m3-seg button, ${S} .m3-tab { min-height: 40px !important; }
    @media (prefers-reduced-motion: reduce) {
      ${S} *, ${S} *::before, ${S} *::after { animation: none !important; transition: none !important; }
      ${loaderSel} { animation: none !important; opacity: 0 !important; }
    }
  `;
}

module.exports = {
  EXPRESSIVE_THEME_ID,
  MATERIAL_YOU_THEME_ID,
  VALID_THEME_IDS,
  isExpressiveTheme,
  isMaterialTheme,
  validThemeId,
  getExpressiveTokens,
  buildExpressiveCss
};
