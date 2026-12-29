// @m3-api-version 1
// Пример локального JS-плагина для YT Mod M3
module.exports = function register(api) {
  api.requireVersion(1);
  api.addStyle(".yt-m3-plugin-badge{position:fixed;bottom:16px;right:16px;z-index:99990;padding:6px 12px;border-radius:999px;background:var(--m3-accent,#a8c7fa);color:#111;font:600 12px system-ui,sans-serif;pointer-events:none;opacity:.9}");
  const badge = document.createElement("div");
  badge.className = "yt-m3-plugin-badge";
  badge.textContent = "Plugin: hello-m3";
  document.body.appendChild(badge);
  return () => badge.remove();
};