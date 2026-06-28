// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "add-to-page-clipboard",
    title: "Add to Page Clipboard",
    contexts: ["selection"]
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "add-to-page-clipboard" && info.selectionText && tab && tab.url) {
    try {
      const urlObj = new URL(tab.url);
      // Only process http/https URLs
      if (urlObj.protocol.startsWith('http')) {
        const pageKey = 'wce_clips_' + urlObj.hostname;
        const text = info.selectionText.trim();
        
        chrome.storage.local.get([pageKey], (result) => {
          let clips = result[pageKey] || [];
          
          // Check if clip already exists
          const existingIndex = clips.findIndex(c => c.text === text);
          if (existingIndex !== -1) {
            const existing = clips.splice(existingIndex, 1)[0];
            existing.timestamp = Date.now();
            clips.unshift(existing);
          } else {
            // Auto generate title
            const words = text.split(/\s+/).slice(0, 5).join(' ');
            const title = words.length < text.length ? words + '...' : words;
            
            clips.unshift({
              id: Date.now(),
              title: title,
              text: text,
              timestamp: Date.now(),
              pinned: false
            });
          }
          
          chrome.storage.local.set({ [pageKey]: clips });
        });
      }
    } catch (e) {
      console.error("Failed to parse tab URL or save clip:", e);
    }
  }
});
