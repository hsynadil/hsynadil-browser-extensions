document.addEventListener('DOMContentLoaded', () => {
  const loader = document.getElementById('loader');
  const header = document.getElementById('header');
  const container = document.getElementById('container');
  const screenshotImg = document.getElementById('screenshot');
  const downloadBtn = document.getElementById('downloadBtn');
  const zoomBtn = document.getElementById('zoomBtn');

  // Localize page
  localizeHtml();

  // local storage'dan görüntüyü al
  chrome.storage.local.get(['screenshot', 'screenshotFilename'], (data) => {
    if (data.screenshot) {
      screenshotImg.src = data.screenshot;
      
      const filename = data.screenshotFilename || 'screenshot.png';
      downloadBtn.href = data.screenshot;
      downloadBtn.download = filename;

      // Loader'ı gizle, içeriği göster
      loader.style.display = 'none';
      header.style.display = 'flex';
      container.style.display = 'flex';
    } else {
      loader.textContent = chrome.i18n.getMessage("noImageFound");
    }
  });

  // Yakınlaştırma / Uzaklaştırma işlevleri
  function toggleZoom() {
    screenshotImg.classList.toggle('zoomed');
    if (screenshotImg.classList.contains('zoomed')) {
      zoomBtn.textContent = chrome.i18n.getMessage("fitToScreen");
    } else {
      zoomBtn.textContent = chrome.i18n.getMessage("btnFullSize");
    }
  }

  screenshotImg.addEventListener('click', toggleZoom);
  zoomBtn.addEventListener('click', toggleZoom);
});

// Helper function to dynamically translate HTML elements based on data attributes
function localizeHtml() {
  document.querySelectorAll('[data-i18n]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n'));
    if (message) {
      elem.textContent = message;
    }
  });
}
