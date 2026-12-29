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

const REQUIRED_HOME_SELECTORS = [
  SELECTORS.masthead,
  SELECTORS.searchInput,
  SELECTORS.chips
];

function listSelectorValues() {
  return Object.values(SELECTORS);
}

module.exports = {
  SELECTORS,
  REQUIRED_WATCH_SELECTORS,
  REQUIRED_HOME_SELECTORS,
  listSelectorValues
};
