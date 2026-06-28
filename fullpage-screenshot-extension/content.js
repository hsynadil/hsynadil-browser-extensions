// content.js  – sayfanın boyut/scroll bilgilerini döndürür ve scroll yapar

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {

  if (msg.type === 'GET_PAGE_INFO') {
    const info = {
      scrollX:       window.scrollX,
      scrollY:       window.scrollY,
      totalWidth:    Math.max(
                       document.body.scrollWidth,
                       document.documentElement.scrollWidth
                     ),
      totalHeight:   Math.max(
                       document.body.scrollHeight,
                       document.documentElement.scrollHeight
                     ),
      viewportWidth:  window.innerWidth,
      viewportHeight: window.innerHeight,
    };
    sendResponse(info);
    return true;
  }

  if (msg.type === 'SCROLL_TO') {
    window.scrollTo(msg.x, msg.y);
    // Lazy-load'ların tetiklenmesi için kısa bir bekleme
    setTimeout(() => sendResponse({ done: true }), 60);
    return true; // async
  }

  if (msg.type === 'RESTORE_SCROLL') {
    window.scrollTo(msg.x, msg.y);
    sendResponse({ done: true });
    return true;
  }
});
