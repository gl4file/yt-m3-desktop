// Example plugin: hide scrollbars on YouTube surfaces that stay scrollable.
// Demonstrates api.addStyle + mandatory cleanup. Enable it in the
// "Плагины" drawer, then watch the guide and comments panels.
module.exports = function register(api) {
  const removeStyle = api.addStyle(`
    html[data-m3-theme] {
      scrollbar-width: none !important;
    }
    html[data-m3-theme] * {
      scrollbar-width: none !important;
    }
    html[data-m3-theme] *::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }
  `);

  return () => {
    removeStyle();
  };
};
