chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "saveTabs") {
    chrome.tabs.query({ currentWindow: true }, (tabs) => {
      chrome.storage.local.get(["savedSessions", "excludedDomains", "ignoreEmpty"], (result) => {
        const sessions = result.savedSessions || [];
        const exclusions = result.excludedDomains || [];
        const ignoreEmpty = result.ignoreEmpty || false;

        const tabData = tabs
          .filter(tab => {
            if (!tab.url || tab.url.startsWith("chrome") || tab.url.startsWith("about")) return false;
            // Ignore empty tabs if preference is active
            if (ignoreEmpty && (tab.url === "chrome://newtab/" || tab.url === "about:blank")) return false;
            // Filter custom exclusions
            const hostname = new URL(tab.url).hostname.toLowerCase();
            return !exclusions.some(domain => hostname.includes(domain.toLowerCase()));
          })
          .map(tab => ({
            url: tab.url,
            title: tab.title || tab.url,
            favicon: tab.favIconUrl || "",
            savedAt: Date.now()
          }));

        // Find a representative tab for naming (active tab that is saved, or fallback to the first saved tab)
        let sessionName = message.customName ? message.customName.trim() : "";
        if (!sessionName) {
          const activeTab = tabs.find(t => t.active && t.url && !t.url.startsWith("chrome") && !t.url.startsWith("about"));
          const representativeTab = activeTab || tabData[0];
          
          sessionName = "Yeni Oturum";
          if (representativeTab) {
            const title = representativeTab.title || "Sekme";
            const remaining = tabData.length - 1;
            sessionName = remaining > 0 ? `${title} (+${remaining})` : title;
          }
        }

        const newSession = {
          id: Date.now(),
          name: sessionName,
          tabs: tabData,
          savedAt: Date.now()
        };
        sessions.unshift(newSession);
        chrome.storage.local.set({ savedSessions: sessions }, () => {
          sendResponse({ success: true, count: tabData.length });
        });
      });
    });
    return true;
  }

  if (message.action === "restoreSession") {
    const { tabs } = message;
    tabs.forEach(tab => {
      chrome.tabs.create({ url: tab.url, active: false });
    });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === "deleteSession") {
    chrome.storage.local.get(["savedSessions"], (result) => {
      const sessions = (result.savedSessions || []).filter(s => s.id !== message.sessionId);
      chrome.storage.local.set({ savedSessions: sessions }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (message.action === "renameSession") {
    chrome.storage.local.get(["savedSessions"], (result) => {
      const sessions = result.savedSessions || [];
      const session = sessions.find(s => s.id === message.sessionId);
      if (session) {
        session.name = message.newName;
        chrome.storage.local.set({ savedSessions: sessions }, () => {
          sendResponse({ success: true });
        });
      } else {
        sendResponse({ success: false });
      }
    });
    return true;
  }

  if (message.action === "overwriteSession") {
    chrome.tabs.query({ currentWindow: true }, (tabs) => {
      chrome.storage.local.get(["savedSessions", "excludedDomains", "ignoreEmpty"], (result) => {
        const sessions = result.savedSessions || [];
        const exclusions = result.excludedDomains || [];
        const ignoreEmpty = result.ignoreEmpty || false;

        const tabData = tabs
          .filter(tab => {
            if (!tab.url || tab.url.startsWith("chrome") || tab.url.startsWith("about")) return false;
            if (ignoreEmpty && (tab.url === "chrome://newtab/" || tab.url === "about:blank")) return false;
            const hostname = new URL(tab.url).hostname.toLowerCase();
            return !exclusions.some(domain => hostname.includes(domain.toLowerCase()));
          })
          .map(tab => ({
            url: tab.url,
            title: tab.title || tab.url,
            favicon: tab.favIconUrl || "",
            savedAt: Date.now()
          }));

        const session = sessions.find(s => s.id === message.sessionId);
        if (session) {
          session.tabs = tabData;
          session.savedAt = Date.now();
          chrome.storage.local.set({ savedSessions: sessions }, () => {
            sendResponse({ success: true, count: tabData.length });
          });
        } else {
          sendResponse({ success: false });
        }
      });
    });
    return true;
  }

  if (message.action === "getSessions") {
    chrome.storage.local.get(["savedSessions"], (result) => {
      sendResponse({ sessions: result.savedSessions || [] });
    });
    return true;
  }
});
