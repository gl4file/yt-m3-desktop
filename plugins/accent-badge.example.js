// Example plugin: a small accent badge in the bottom-right corner.
// Demonstrates createElement + textContent (no innerHTML) and a cleanup
// that removes both the DOM node and the injected style.
// @m3-api-version 1
module.exports = function register(api) {
  api.requireVersion(1);
  const cfg = api.getConfig();
  const removeStyle = api.addStyle(`
    .yt-m3-accent-badge {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 99990;
      padding: 8px 14px;
      border-radius: 999px;
      background: var(--m3-accent, #a8c7fa);
      color: var(--yt-spec-base-background, #0f0f0f);
      font: 600 12px system-ui, sans-serif;
      pointer-events: none;
      opacity: 0.92;
    }
  `);

  const badge = document.createElement('div');
  badge.className = 'yt-m3-accent-badge';
  badge.textContent = 'accent: ' + (cfg.accent || '#a8c7fa');
  badge.dataset.m3PluginBadge = 'accent';

  const mount = () => {
    if (!document.body) return;
    if (!document.querySelector('.yt-m3-accent-badge')) {
      document.body.appendChild(badge);
    }
  };
  mount();
  const timer = window.setInterval(mount, 1000);

  return () => {
    window.clearInterval(timer);
    badge.remove();
    removeStyle();
  };
};
