'use strict';

// Central registry of YouTube DOM selectors used by preload.js.
// Keeping them in one place means a YouTube markup change is a one-file fix
// (covered by test/selectors.test.js and scripts/smoke-selectors.js) instead
// of hunting through the whole preload.

const SELECTORS = {
  // Masthead / search
  masthead: 'ytd-masthead',
  guideButton: '#guide-button button',
  searchInputBox: '.ytSearchboxComponentInputBox',
  searchInput: '.ytSearchboxComponentInput',
  searchButton: '.ytSearchboxComponentSearchButton',
  voiceButton: '#voice-search-button button',
  keyboardButton: 'button.ytdTextInputAssistantButton',
  suggestions: '.ytSearchboxComponentSuggestionsContainer',
  notificationsButton: 'ytd-notification-topbar-button-renderer button',

  // Guide / rail
  guideRenderer: 'ytd-guide-renderer',
  guideEntries: 'ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ytd-guide-collapsible-entry-renderer',
  guideIcon: 'yt-icon.guide-icon',

  // Watch page actions
  watchActions: 'ytd-watch-metadata #actions',
  subscribeButton: '#notification-preference-button button',
  subscribeMain: '#subscribe-button button, #subscribe-button a',
  sponsorButton: '#sponsor-button button, #sponsor-button a',
  description: '#description',

  // Player
  player: '#movie_player',
  playerChromeBottom: '.ytp-chrome-bottom',
  playButton: '.ytp-play-button',
  playProgress: '.ytp-play-progress',
  scrubber: '.ytp-scrubber-button',
  hoverProgress: '.ytp-hover-progress',
  loadProgress: '.ytp-load-progress',
  progressList: '.ytp-progress-list',
  autonavToggle: '.ytp-autonav-toggle-button',
  quickActions: 'yt-player-quick-action-buttons',

  // Shorts
  shortsPlayer: 'ytd-reel-video-renderer',
  shortsComments: 'ytd-item-section-renderer',

  // Feed / search results
  richItem: 'ytd-rich-item-renderer',
  richShelf: 'ytd-rich-shelf-renderer',
  videoRenderer: 'ytd-video-renderer',
  lockup: 'yt-lockup-view-model',
  chips: '.ytChipShapeChip',

  // Channel / posts
  backstagePost: 'ytd-backstage-post-thread-renderer',

  // Live chat
  liveChatFrame: 'ytd-live-chat-frame',
  liveChatHeader: 'ytd-live-chat-header-renderer',

  // Popups / menus
  ironDropdown: 'tp-yt-iron-dropdown',
  menuServiceItem: 'ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer',
  paperDialog: 'tp-yt-paper-dialog',
  sharePanel: 'yt-unified-share-panel-renderer'
};

// Fallback selectors for the same surface when YouTube renames a Polymer.tag
// or introduces a view-model replacement. `queryAll` ORs them with the primary
// selector, so a single upstream rename degrades to a working alternative
// instead of silently breaking the mod.
const SELECTOR_FALLBACKS = Object.freeze({
  masthead: ['ytd-masthead', '#masthead'],
  guideButton: ['#guide-button button', 'button[aria-label="Гид"]', 'button[aria-label="Guide"]'],
  searchInput: ['.ytSearchboxComponentInput', 'input[aria-label="Поиск"]', 'input[aria-label="Search"]'],
  searchButton: ['.ytSearchboxComponentSearchButton', 'button[aria-label="Поиск"]', 'button[aria-label="Search"]'],
  notificationsButton: [
    'ytd-notification-topbar-button-renderer button',
    'button[aria-label="Уведомления"]',
    'button[aria-label="Notifications"]'
  ],
  guideEntries: [
    'ytd-guide-entry-renderer',
    'ytd-mini-guide-entry-renderer',
    'ytd-guide-collapsible-entry-renderer',
    'yt-list-item-view-model'
  ],
  watchActions: ['ytd-watch-metadata #actions', '#actions ytd-watch-metadata', 'yt-watch-metadata-view-model #actions'],
  subscribeMain: ['#subscribe-button button', '#subscribe-button a', 'yt-subscribe-button-view-model button'],
  player: ['#movie_player', '#player', '.html5-video-player'],
  playButton: ['.ytp-play-button', 'button.ytp-play-button'],
  playProgress: ['.ytp-play-progress', '.ytProgressBarLineProgressBarPlayed'],
  scrubber: ['.ytp-scrubber-button', '.ytProgressBarPlayheadProgressBarPlayheadDot'],
  quickActions: ['yt-player-quick-action-buttons', '.ytp-quick-actions'],
  shortsPlayer: ['ytd-reel-video-renderer', 'ytd-reel-player-overlay-renderer'],
  richItem: ['ytd-rich-item-renderer', 'yt-lockup-view-model'],
  videoRenderer: ['ytd-video-renderer', 'ytd-compact-video-renderer', 'yt-lockup-view-model'],
  chips: ['.ytChipShapeChip', 'yt-chip-cloud-chip-renderer', 'yt-chip-cloud-chip-view-model'],
  ironDropdown: ['tp-yt-iron-dropdown', 'yt-dropdown-menu']
});

const SELECTOR_CACHE_MAX = 128;
const selectorCache = new Map();

function cacheKeyFor(locale, version) {
  return `${String(locale || '')}::${String(version || '')}`;
}

function selectorCacheStats() {
  return { size: selectorCache.size, max: SELECTOR_CACHE_MAX };
}

function selectorFor(key, locale = '', version = '') {
  const cacheKey = `${cacheKeyFor(locale, version)}::${key}`;
  const cached = selectorCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const primary = SELECTORS[key];
  const fallbacks = SELECTOR_FALLBACKS[key] || [];
  if (!primary) return '';
  const value = [primary, ...fallbacks].join(', ');
  if (selectorCache.size >= SELECTOR_CACHE_MAX) {
    // Evict the oldest entry (Map preserves insertion order).
    const oldest = selectorCache.keys().next().value;
    if (oldest !== undefined) selectorCache.delete(oldest);
  }
  selectorCache.set(cacheKey, value);
  return value;
}

function clearSelectorCache() {
  selectorCache.clear();
}

function queryAll(root, key) {
  const sel = selectorFor(key);
  if (!sel || !root || typeof root.querySelectorAll !== 'function') return [];
  try {
    return Array.from(root.querySelectorAll(sel));
  } catch {
    return [];
  }
}

function queryOne(root, key) {
  return queryAll(root, key)[0] || null;
}

// Degradation contract: which surface is lost when every primary + fallback
// selector stops matching. The mod must stay alive — a missing selector
// degrades exactly one surface and never breaks navigation or playback.
const SELECTOR_DEGRADATION = Object.freeze({
  masthead: 'masthead/search controls (live detection falls back to health=unknown)',
  guideButton: 'hamburger icon glyph; guide may need the fallback rail',
  searchInput: 'search field tinting',
  searchButton: 'search magnifier glyph',
  notificationsButton: 'notification bell glyph',
  guideEntries: 'M3 guide icons; native guide still works',
  watchActions: 'action-button tinting (native text/buttons still work)',
  subscribeMain: 'subscribe tinting; subscription itself untouched',
  player: 'player tinting/icons (playback untouched)',
  playProgress: 'progress colour',
  scrubber: 'scrubber accent',
  quickActions: 'fullscreen quick-action tinting',
  shortsPlayer: 'Shorts M3 icons/tinting; reels still play',
  richItem: 'feed ad-badge detection for sponsored cards',
  videoRenderer: 'feed ad-badge detection for video rows',
  chips: 'filter chips keep native colours',
  ironDropdown: 'popup surface tinting'
});

function degradationFor(key) {
  return SELECTOR_DEGRADATION[key] || 'surface tinting only';
}

const REQUIRED_SELECTOR_GROUPS = Object.freeze({
  home: ['masthead', 'searchInput', 'chips'],
  watch: ['player', 'playProgress', 'scrubber', 'watchActions', 'subscribeMain']
});

// Diagnostic health check exposed as `ytModApi.getSelectorHealth()` and used
// by scripts/smoke-selectors.js so selector drift is visible and reportable.
function selectorHealth(root) {
  if (!root || typeof root.querySelector !== 'function') {
    return { ok: false, page: 'unknown', checked: 0, missing: [] };
  }
  // Inline hover previews also mount #movie_player/.html5-video-player; only
  // a real watch page has ytd-watch-flexy/ytd-watch2.
  const watchHost = root.querySelector('ytd-watch-flexy, ytd-watch2, yt-watch-next-view-model');
  const isWatch = Boolean(watchHost && watchHost.getClientRects?.().length);
  const page = isWatch ? 'watch' : queryOne(root, 'masthead') ? 'home' : 'unknown';
  const keys = [...REQUIRED_SELECTOR_GROUPS.home, ...(isWatch ? REQUIRED_SELECTOR_GROUPS.watch : [])];
  const missing = [];
  for (const key of keys) {
    if (!queryOne(root, key)) {
      missing.push({ key, selectors: selectorFor(key), degrades: degradationFor(key) });
    }
  }
  return { ok: missing.length === 0, page, checked: keys.length, missing };
}

// Selectors that must exist on a normal watch page for the mod to work.
// The smoke script checks these against a live page; keep this list to the
// surfaces the preload actually depends on.
const REQUIRED_WATCH_SELECTORS = [
  SELECTORS.player,
  SELECTORS.playProgress,
  SELECTORS.scrubber,
  SELECTORS.watchActions,
  SELECTORS.subscribeMain
];

const REQUIRED_HOME_SELECTORS = [SELECTORS.masthead, SELECTORS.searchInput, SELECTORS.chips];

function listSelectorValues() {
  return Object.values(SELECTORS);
}

module.exports = {
  SELECTORS,
  SELECTOR_FALLBACKS,
  SELECTOR_DEGRADATION,
  REQUIRED_SELECTOR_GROUPS,
  REQUIRED_WATCH_SELECTORS,
  REQUIRED_HOME_SELECTORS,
  listSelectorValues,
  selectorFor,
  degradationFor,
  selectorCacheStats,
  clearSelectorCache,
  queryAll,
  queryOne,
  selectorHealth
};
