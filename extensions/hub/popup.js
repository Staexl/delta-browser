// Launchers: open another built-in extension's page in a new tab.
document.getElementById('rows').addEventListener('click', async (event) => {
  const row = event.target.closest('[data-ext]');
  if (!row) return;
  try {
    await chrome.tabs.create({ url: `chrome-extension://${row.dataset.ext}/index.html` });
    window.close();
  } catch (err) {
    console.error('Could not open the page:', err);
  }
});
