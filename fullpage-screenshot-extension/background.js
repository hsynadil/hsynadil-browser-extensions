// background.js – Service Worker (düzeltilmiş)

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'START_CAPTURE') {
    captureFullPage(msg.tabId, msg.delay, msg.format)
      .catch(e => broadcastToPopup({ type: 'ERROR', message: e.message }));
    sendResponse({ ack: true });
  }
  return true;
});

async function captureFullPage(tabId, scrollDelay, format) {
  // 1. Sayfa boyutlarını al (executeScript ile, content script bağımlılığı yok)
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const body = document.body;
      const docEl = document.documentElement;
      
      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      
      const totalWidth = Math.max(
        body ? body.scrollWidth : 0,
        docEl ? docEl.scrollWidth : 0
      );
      const totalHeight = Math.max(
        body ? body.scrollHeight : 0,
        docEl ? docEl.scrollHeight : 0
      );
      
      const vpWidth = docEl ? docEl.clientWidth : (window.innerWidth || 0);
      const vpHeight = docEl ? docEl.clientHeight : (window.innerHeight || 0);
      
      const devicePixelRatio = window.devicePixelRatio || 1;
      
      return { scrollX, scrollY, totalWidth, totalHeight, vpWidth, vpHeight, devicePixelRatio };
    }
  });

  if (!result || !result.result) {
    throw new Error("Could not retrieve page dimensions.");
  }

  let { scrollX: origX, scrollY: origY, totalWidth, totalHeight, vpWidth, vpHeight, devicePixelRatio } = result.result;

  origX = origX || 0;
  origY = origY || 0;

  // Ensure viewport dimensions are valid
  if (!vpWidth || vpWidth <= 0) vpWidth = 1024;
  if (!vpHeight || vpHeight <= 0) vpHeight = 768;

  // Ensure total dimensions are at least the viewport dimensions to prevent division-by-zero or zero canvas size
  if (!totalWidth || totalWidth < vpWidth) totalWidth = vpWidth;
  if (!totalHeight || totalHeight < vpHeight) totalHeight = vpHeight;

  // Ensure devicePixelRatio is valid
  if (!devicePixelRatio || devicePixelRatio <= 0) devicePixelRatio = 1;

  const cols  = Math.ceil(totalWidth  / vpWidth);
  const rows  = Math.ceil(totalHeight / vpHeight);
  const total = cols * rows;

  broadcastToPopup({ type: 'PROGRESS', current: 0, total });

  // Sayfa üzerindeki fixed/sticky elementleri ve animasyonları geçici olarak düzenle (başlık tekrarlarını ve kayma hatalarını önlemek için)
  await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      // 1. CSS stil kuralı enjekte et (JS/Scroll animasyonları ve stillerin ezilmesini önlemek için)
      const styleEl = document.createElement('style');
      styleEl.id = 'fs-temp-style';
      styleEl.textContent = `
        * { 
          scroll-behavior: auto !important; 
          transition: none !important;
          animation: none !important;
        }
        .elementor-invisible {
          visibility: visible !important;
          opacity: 1 !important;
        }
        [data-fs-fixed] { position: absolute !important; }
        [data-fs-sticky] { position: relative !important; }
        .elementor-motion-effects-element,
        .elementor-motion-effects-layer,
        [data-fs-no-transform],
        [style*="transform"] { 
          transform: none !important; 
        }
      `;
      document.documentElement.appendChild(styleEl);

      // 2. Elementleri analiz et ve uygun öznitelikleri ata
      const elements = document.querySelectorAll('*');
      for (const el of elements) {
        const style = window.getComputedStyle(el);
        const position = style.position;
        if (position === 'fixed') {
          el.setAttribute('data-fs-fixed', '');
        } else if (position === 'sticky') {
          el.setAttribute('data-fs-sticky', '');
        }

        // Elementor Motion Effects / Scroll hareketlerini ve animasyonları dondur (kendisi ve alt öğeleri için)
        const settingsAttr = el.getAttribute('data-settings');
        if (settingsAttr && (settingsAttr.includes('motion_fx') || settingsAttr.includes('animation'))) {
          el.setAttribute('data-fs-no-transform', '');
          try {
            const descendants = el.querySelectorAll('*');
            for (const desc of descendants) {
              desc.setAttribute('data-fs-no-transform', '');
            }
          } catch (e) {}
        }
      }
    }
  });

  try {
    const tiles = [];
    let current = 0;
    let lastCaptureTime = 0;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const sx = col * vpWidth;
        const sy = row * vpHeight;

        // Scroll et ve gerçek konumu al (clamping farklarını yakalamak için)
        const [scrollPos] = await chrome.scripting.executeScript({
          target: { tabId },
          func: (x, y) => {
            window.scrollTo(x, y);
            
            // Kaydırma sonrasında dinamik olarak yeni sticky veya fixed elementleri yakala ve işaretle
            const elements = document.querySelectorAll('*');
            for (const el of elements) {
              const style = window.getComputedStyle(el);
              const position = style.position;
              if (position === 'fixed' && !el.hasAttribute('data-fs-fixed')) {
                el.setAttribute('data-fs-fixed', '');
              } else if (position === 'sticky' && !el.hasAttribute('data-fs-sticky')) {
                el.setAttribute('data-fs-sticky', '');
              }
            }
            
            return { x: window.scrollX, y: window.scrollY };
          },
          args: [sx, sy]
        });
        if (!scrollPos || !scrollPos.result) {
          throw new Error("Could not retrieve scroll position.");
        }
        const { x: actualX, y: actualY } = scrollPos.result;

        // Lazy-load ve render için bekle
        await sleep(scrollDelay);

        // Rate limit to max 2 calls per second (500ms spacing) to stay within Chrome limits
        const now = Date.now();
        const elapsed = now - lastCaptureTime;
        if (elapsed < 550) {
          await sleep(550 - elapsed);
        }

        // Ekran görüntüsü al
        const tab = await chrome.tabs.get(tabId);
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
        if (!dataUrl) {
          throw new Error("Failed to capture visible tab area.");
        }
        lastCaptureTime = Date.now();

        tiles.push({ actualX, actualY, dataUrl });
        current++;
        broadcastToPopup({ type: 'PROGRESS', current, total });
      }
    }

    // Orijinal konuma dön
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (x, y) => window.scrollTo(x, y),
      args: [origX, origY]
    });

    // Canvas'ta birleştir
    broadcastToPopup({ type: 'PROGRESS', current: total, total, label: 'Birleştiriliyor…' });

    const canvas = new OffscreenCanvas(
      Math.round(totalWidth * devicePixelRatio), 
      Math.round(totalHeight * devicePixelRatio)
    );
    const ctx    = canvas.getContext('2d');

    for (const { actualX, actualY, dataUrl } of tiles) {
      const blob   = dataUrlToBlob(dataUrl);
      const bitmap = await createImageBitmap(blob);

      // Çözünürlük ve clamping bağımsız çizim (DPR ölçekli koordinatlarla 1:1 çizim)
      ctx.drawImage(
        bitmap, 
        0, 0, bitmap.width, bitmap.height, 
        Math.round(actualX * devicePixelRatio), 
        Math.round(actualY * devicePixelRatio), 
        Math.round(vpWidth * devicePixelRatio), 
        Math.round(vpHeight * devicePixelRatio)
      );
      bitmap.close();
    }

    const mime    = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const quality = format === 'jpeg' ? 0.92 : undefined;
    const outBlob = await canvas.convertToBlob({ type: mime, quality });

    // Blob URL oluştur ve indir
    // Service worker'da URL.createObjectURL yok; base64'e çevir
    const finalUrl = await blobToDataUrl(outBlob);

    const ts       = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    
    // Storage'dan ayarları yükle
    const data = await chrome.storage.local.get(['filenamePrefix', 'autoDownload', 'captureCount']);
    const prefix = data.filenamePrefix || 'fullsnap';
    const filename = `${prefix}-${ts}.${format}`;
    const newCount = (data.captureCount || 0) + 1;

    // Kaydet ve yeni sekmede aç
    await chrome.storage.local.set({
      screenshot: finalUrl,
      screenshotFilename: filename,
      captureCount: newCount
    });

    // Otomatik indirme
    if (data.autoDownload) {
      await chrome.downloads.download({ url: finalUrl, filename: filename }).catch(() => {});
    }

    await chrome.tabs.create({ url: 'viewer.html' });

    broadcastToPopup({ type: 'DONE', filename });

  } finally {
    // Sayfa üzerindeki elementleri orijinal hallerine döndür
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // 1. Enjekte edilen CSS stilini kaldır
        const styleEl = document.getElementById('fs-temp-style');
        if (styleEl) styleEl.remove();

        // 2. Eklenen öznitelikleri kaldır
        const fixedEls = document.querySelectorAll('[data-fs-fixed]');
        for (const el of fixedEls) {
          el.removeAttribute('data-fs-fixed');
        }
        const stickyEls = document.querySelectorAll('[data-fs-sticky]');
        for (const el of stickyEls) {
          el.removeAttribute('data-fs-sticky');
        }
        const transformEls = document.querySelectorAll('[data-fs-no-transform]');
        for (const el of transformEls) {
          el.removeAttribute('data-fs-no-transform');
        }
      }
    }).catch(() => {}); // Sayfa kapatılmış veya yenilenmiş olabilir
  }
}

// ── Yardımcılar ──────────────────────────────────────────────────────────────

function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)[1];
  const bin  = atob(b64);
  const arr  = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function blobToDataUrl(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload  = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Popup hâlâ açıksa mesaj gönder, değilse yoksay
function broadcastToPopup(msg) {
  chrome.runtime.sendMessage(msg).catch(() => {});
}
