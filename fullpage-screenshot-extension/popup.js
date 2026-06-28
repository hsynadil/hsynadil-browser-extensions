// popup.js

// Control elements
const snapBtn       = document.getElementById('snapBtn');
const visibleBtn    = document.getElementById('visibleBtn');
const openLastBtn   = document.getElementById('openLastBtn');
const docsBtn       = document.getElementById('docsBtn');

// Progress/Status
const progressWrap  = document.getElementById('progressWrap');
const progressFill  = document.getElementById('progressFill');
const progressText  = document.getElementById('progressText');
const statusEl      = document.getElementById('status');

// Settings inputs
const fmtToggle       = document.getElementById('fmtToggle');
const downloadToggle  = document.getElementById('downloadToggle');
const delaySelect     = document.getElementById('delaySelect');
const prefixInput     = document.getElementById('prefixInput');
const savePrefixBtn   = document.getElementById('savePrefixBtn');
const prefixStatus    = document.getElementById('prefixStatus');

// Stats labels
const statsCount    = document.getElementById('statsCount');
const statsFormat   = document.getElementById('statsFormat');
const statsDelay    = document.getElementById('statsDelay');

// Localize page
localizeHtml();

// 1. Ayarları ve istatistikleri yükle
chrome.storage.local.get(['jpeg', 'delay', 'autoDownload', 'filenamePrefix', 'captureCount'], (data) => {
  if (data.jpeg !== undefined) {
    fmtToggle.checked = data.jpeg;
    statsFormat.textContent = data.jpeg ? 'JPEG' : 'PNG';
  } else {
    statsFormat.textContent = 'PNG';
  }

  if (data.delay !== undefined) {
    delaySelect.value = data.delay;
    statsDelay.textContent = data.delay + 'ms';
  } else {
    statsDelay.textContent = '600ms';
  }

  if (data.autoDownload !== undefined) {
    downloadToggle.checked = data.autoDownload;
  }

  const prefix = data.filenamePrefix !== undefined ? data.filenamePrefix : 'fullsnap';
  prefixInput.value = prefix;
  prefixStatus.textContent = chrome.i18n.getMessage("prefixStatus") + prefix;

  statsCount.textContent = data.captureCount || 0;
});

// 2. Ayar Değişikliği Olayları
fmtToggle.addEventListener('change', () => {
  const isJpeg = fmtToggle.checked;
  chrome.storage.local.set({ jpeg: isJpeg });
  statsFormat.textContent = isJpeg ? 'JPEG' : 'PNG';
});

downloadToggle.addEventListener('change', () => {
  chrome.storage.local.set({ autoDownload: downloadToggle.checked });
});

delaySelect.addEventListener('change', () => {
  const delayVal = parseInt(delaySelect.value, 10);
  chrome.storage.local.set({ delay: delayVal });
  statsDelay.textContent = delayVal + 'ms';
});

savePrefixBtn.addEventListener('click', () => {
  const prefix = prefixInput.value.trim() || 'fullsnap';
  chrome.storage.local.set({ filenamePrefix: prefix }, () => {
    prefixStatus.textContent = chrome.i18n.getMessage("prefixStatus") + prefix;
    setStatus('✓ ' + chrome.i18n.getMessage("savePrefixSuccess"), 'ok');
  });
});

// 3. Background'dan gelen mesajları dinle
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'PROGRESS') {
    const label = msg.label || null;
    const pct   = msg.total > 0 ? Math.round((msg.current / msg.total) * 100) : 0;
    progressFill.style.width = pct + '%';
    progressText.textContent = label
      ? label
      : `Segment ${msg.current} / ${msg.total}  (%${pct})`;
  }
  if (msg.type === 'DONE') {
    setIdle();
    setStatus('✓ ' + chrome.i18n.getMessage("savedMessage"), 'ok');
    // Stats güncelle
    chrome.storage.local.get(['captureCount'], (data) => {
      statsCount.textContent = data.captureCount || 0;
    });
  }
  if (msg.type === 'ERROR') {
    setIdle();
    setStatus('✗ ' + chrome.i18n.getMessage("errorOccurred") + ': ' + msg.message, 'error');
  }
});

// 4. Capture Modu Buton Tıklamaları
function setActiveAction(activeBtn) {
  [snapBtn, visibleBtn, openLastBtn, docsBtn].forEach(btn => btn.classList.remove('active'));
  activeBtn.classList.add('active');
}

// 4.1. by Full Page Capture
snapBtn.addEventListener('click', () => {
  setActiveAction(snapBtn);
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]) {
      setStatus(chrome.i18n.getMessage("noActiveTab"), 'error');
      return;
    }

    const tab = tabs[0];

    // chrome:// veya brave:// sayfalarına inject edilemez
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('brave://') || tab.url.startsWith('about:')) {
      setStatus(chrome.i18n.getMessage("unsupportedSystemPage"), 'error');
      return;
    }

    setBusy();

    const delay  = parseInt(delaySelect.value, 10) || 600;
    const format = fmtToggle.checked ? 'jpeg' : 'png';

    chrome.runtime.sendMessage({
      type: 'START_CAPTURE',
      tabId: tab.id,
      delay,
      format
    }, (resp) => {
      if (chrome.runtime.lastError) {
        setIdle();
        setStatus(chrome.i18n.getMessage("errorOccurred") + ': ' + chrome.runtime.lastError.message, 'error');
      }
    });
  });
});

// 4.2. by Visible Area Capture
visibleBtn.addEventListener('click', () => {
  setActiveAction(visibleBtn);
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]) {
      setStatus(chrome.i18n.getMessage("noActiveTab"), 'error');
      return;
    }

    const tab = tabs[0];

    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('brave://') || tab.url.startsWith('about:')) {
      setStatus(chrome.i18n.getMessage("unsupportedSystemPage"), 'error');
      return;
    }

    setBusy();
    progressText.textContent = chrome.i18n.getMessage("captureStarted");
    progressFill.style.width = '50%';

    const format = fmtToggle.checked ? 'jpeg' : 'png';

    chrome.tabs.captureVisibleTab(tab.windowId, { format: format }, async (dataUrl) => {
      if (chrome.runtime.lastError) {
        setIdle();
        setStatus(chrome.i18n.getMessage("errorOccurred") + ': ' + chrome.runtime.lastError.message, 'error');
        return;
      }

      progressFill.style.width = '100%';
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

      chrome.storage.local.get(['filenamePrefix', 'captureCount', 'autoDownload'], async (storageData) => {
        const prefix = storageData.filenamePrefix || 'fullsnap';
        const filename = `${prefix}-${ts}.${format}`;
        const newCount = (storageData.captureCount || 0) + 1;

        // Kaydet ve istatistiği arttır
        await chrome.storage.local.set({
          screenshot: dataUrl,
          screenshotFilename: filename,
          captureCount: newCount
        });

        // Oto-indir aktifse indir
        if (storageData.autoDownload) {
          chrome.downloads.download({ url: dataUrl, filename: filename });
        }

        setIdle();
        setStatus('✓ ' + chrome.i18n.getMessage("visibleAreaOpened"), 'ok');
        statsCount.textContent = newCount;

        // Görüntüleyiciyi aç
        chrome.tabs.create({ url: 'viewer.html' });
      });
    });
  });
});

// 4.3. by Open Last
openLastBtn.addEventListener('click', () => {
  setActiveAction(openLastBtn);
  chrome.storage.local.get(['screenshot'], (data) => {
    if (data.screenshot) {
      chrome.tabs.create({ url: 'viewer.html' });
      setStatus('✓ ' + chrome.i18n.getMessage("lastScreenshotOpened"), 'ok');
    } else {
      setStatus(chrome.i18n.getMessage("noSavedScreenshot"), 'error');
    }
  });
});

// 4.4. by Documentation
docsBtn.addEventListener('click', () => {
  setActiveAction(docsBtn);
  chrome.tabs.create({ url: 'https://github.com/hsynadil/fullpage-screenshot-extension' });
});

// 5. Durum Yardımcı Fonksiyonları
function setBusy() {
  snapBtn.disabled = true;
  visibleBtn.disabled = true;
  progressWrap.style.display = 'flex';
  progressFill.style.width = '0%';
  progressText.textContent = chrome.i18n.getMessage("started");
  setStatus('');
}

function setIdle() {
  snapBtn.disabled = false;
  visibleBtn.disabled = false;
  progressWrap.style.display = 'none';
}

function setStatus(msg, cls = '') {
  statusEl.textContent = msg;
  statusEl.className   = 'status-message ' + cls;
}

// Helper function to dynamically translate HTML elements based on data attributes
function localizeHtml() {
  document.querySelectorAll('[data-i18n]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n'));
    if (message) {
      elem.textContent = message;
    }
  });
}
