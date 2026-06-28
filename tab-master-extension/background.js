let isSorting = false;

// Available Chrome Tab Group colors
const CHROME_COLORS = ["grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange"];

// Helper: Extract domain from URL
function getDomain(url) {
  try {
    if (!url) return '';
    const parsed = new URL(url);
    let host = parsed.hostname;
    if (host.startsWith('www.')) {
      host = host.slice(4);
    }
    return host;
  } catch (e) {
    return '';
  }
}

// Helper: Extract base domain from hostname
function getBaseDomain(hostname) {
  if (!hostname) return '';
  const parts = hostname.split('.');
  if (parts.length <= 2) return hostname;
  
  const secondLast = parts[parts.length - 2];
  const doubleExts = ['co', 'com', 'org', 'net', 'edu', 'gov', 'mil', 'info', 'biz'];
  if (doubleExts.includes(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

// Helper: Get Tab URL (handles discarded/suspended/pending tabs)
function getTabUrl(tab) {
  return tab ? (tab.url || tab.pendingUrl || '') : '';
}

// Helper: Determine grouping domain based on subdomain split list
function getGroupingDomain(tab, splitDomains) {
  const url = getTabUrl(tab);
  const domain = getDomain(url); // full hostname (e.g. mail.google.com)
  if (!domain) return '';
  const base = getBaseDomain(domain); // google.com
  
  if (splitDomains && Array.isArray(splitDomains)) {
    const isSplit = splitDomains.some(item => {
      const cleanItem = item.trim().toLowerCase();
      return base === cleanItem || domain === cleanItem || domain.endsWith('.' + cleanItem);
    });
    if (isSplit) {
      return domain; // Group subdomains separately
    }
  }
  return base; // Roll up subdomains together under base domain
}

// Helper: Deterministic color selection for groups based on domain name
function getGroupColor(domain) {
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % CHROME_COLORS.length;
  return CHROME_COLORS[index];
}

// Helper: Compare tabs by selected sorting mode
function compareByMode(a, b, mode, splitDomains) {
  const urlA = getTabUrl(a);
  const urlB = getTabUrl(b);
  if (mode === 'domain') {
    const domA = getDomain(urlA);
    const domB = getDomain(urlB);
    const groupDomA = getGroupingDomain(a, splitDomains);
    const groupDomB = getGroupingDomain(b, splitDomains);
    
    const groupComp = groupDomA.localeCompare(groupDomB);
    if (groupComp !== 0) return groupComp;
    
    // If grouping domains match, compare by subdomain/hostname
    const subComp = domA.localeCompare(domB);
    if (subComp !== 0) return subComp;
    
    return (a.title || '').localeCompare(b.title || '');
  } else if (mode === 'title') {
    const titleA = (a.title || '').toLowerCase();
    const titleB = (b.title || '').toLowerCase();
    return titleA.localeCompare(titleB);
  } else if (mode === 'url') {
    return urlA.toLowerCase().localeCompare(urlB.toLowerCase());
  } else if (mode === 'access') {
    const accessA = a.lastAccessed || 0;
    const accessB = b.lastAccessed || 0;
    return accessB - accessA; // Newest accessed first
  }
  return 0;
}

// Helper: Main tab sorter compare function
function sortCompare(a, b, mode, autoGroup, domainCounts, splitDomains) {
  if (autoGroup) {
    const domainA = getGroupingDomain(a, splitDomains);
    const domainB = getGroupingDomain(b, splitDomains);
    const groupableA = domainA && domainCounts[domainA] >= 2;
    const groupableB = domainB && domainCounts[domainB] >= 2;

    if (groupableA && groupableB) {
      if (domainA !== domainB) {
        return domainA.localeCompare(domainB);
      }
      return compareByMode(a, b, mode, splitDomains);
    } else if (groupableA && !groupableB) {
      return -1; // Grouped tabs go first
    } else if (!groupableA && groupableB) {
      return 1;
    }
  }
  return compareByMode(a, b, mode, splitDomains);
}

// Main function: Organize a window (sort and/or group tabs)
async function organizeWindow(windowId) {
  if (isSorting) return;
  isSorting = true;

  try {
    const settings = await chrome.storage.local.get({
      autoGroup: false,
      autoSort: false,
      sortMode: 'domain',
      splitDomains: []
    });

    const tabs = await chrome.tabs.query({ windowId });
    if (tabs.length <= 1) {
      isSorting = false;
      return;
    }

    // Separate pinned and unpinned tabs
    const pinned = tabs.filter(t => t.pinned);
    const unpinned = tabs.filter(t => !t.pinned);

    // Ungroup all unpinned tabs first to clear group index constraints before sorting/moving
    const tabGroupIdNone = chrome.tabGroups ? chrome.tabGroups.TAB_GROUP_ID_NONE : -1;
    const groupedIds = unpinned.filter(t => t.groupId !== tabGroupIdNone).map(t => t.id);
    
    if (groupedIds.length > 0) {
      try {
        if (chrome.tabs.ungroup) {
          await chrome.tabs.ungroup(groupedIds);
        }
      } catch (e) {
        console.error("Error ungrouping tabs initially:", e);
      }
    }

    // Calculate domain counts for unpinned tabs
    const domainCounts = {};
    unpinned.forEach(tab => {
      const d = getGroupingDomain(tab, settings.splitDomains);
      if (d) {
        domainCounts[d] = (domainCounts[d] || 0) + 1;
      }
    });

    // Sort pinned tabs among themselves
    pinned.sort((a, b) => compareByMode(a, b, settings.sortMode, settings.splitDomains));

    // Sort unpinned tabs among themselves
    unpinned.sort((a, b) => sortCompare(a, b, settings.sortMode, settings.autoGroup, domainCounts, settings.splitDomains));

    const targetTabs = [...pinned, ...unpinned];

    // Move tabs sequentially to their exact index positions to avoid batch index shifting errors
    for (let i = 0; i < targetTabs.length; i++) {
      try {
        await chrome.tabs.move(targetTabs[i].id, { index: i });
      } catch (e) {
        console.error(`Error moving tab at index ${i}:`, e);
      }
    }

    // Handle Grouping
    if (settings.autoGroup && typeof chrome.tabs.group === 'function') {
      const groupsToCreate = {}; // domain -> list of tabIds

      unpinned.forEach(tab => {
        const d = getGroupingDomain(tab, settings.splitDomains);
        const groupable = d && domainCounts[d] >= 2;
        if (groupable) {
          if (!groupsToCreate[d]) groupsToCreate[d] = [];
          groupsToCreate[d].push(tab.id);
        }
      });

      // Group tabs by domain
      for (const [domain, tabIds] of Object.entries(groupsToCreate)) {
        try {
          const newGroupId = await chrome.tabs.group({ tabIds });
          if (chrome.tabGroups) {
            await chrome.tabGroups.update(newGroupId, {
              title: domain,
              color: getGroupColor(domain)
            });
          }
        } catch (e) {
          console.error("Error creating group:", e);
        }
      }
    }
  } catch (err) {
    console.error("Error organizing window tabs:", err);
  } finally {
    // Release lock after a debounce delay to filter out movements triggered by sorting
    setTimeout(() => {
      isSorting = false;
    }, 250);
  }
}

// Trigger check for auto settings (runs in the background only when Auto-Sort is enabled)
async function checkAutoTrigger(windowId) {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  const settings = await chrome.storage.local.get({
    autoSort: false
  });
  if (settings.autoSort) {
    organizeWindow(windowId);
  }
}

// Event Listeners for Tab changes

// 1. Tab Created
chrome.tabs.onCreated.addListener((tab) => {
  if (isSorting) return;
  checkAutoTrigger(tab.windowId);
});

// 2. Tab Updated (e.g. URL loaded, page completed loading)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (isSorting) return;
  if (changeInfo.url || changeInfo.status === 'complete') {
    checkAutoTrigger(tab.windowId);
  }
});

// 3. Tab Removed
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  if (isSorting) return;
  if (removeInfo.isWindowClosing) return;
  checkAutoTrigger(removeInfo.windowId);
});

// 4. Tab Activated (Focus changed)
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  if (isSorting) return;
  const settings = await chrome.storage.local.get({
    autoSort: false,
    sortMode: 'domain'
  });
  if (settings.autoSort && settings.sortMode === 'access') {
    setTimeout(() => {
      checkAutoTrigger(activeInfo.windowId);
    }, 500);
  }
});

// Message Listener from Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'manual_sort') {
    chrome.storage.local.get({ autoGroup: false, splitDomains: [] }, async (settings) => {
      let windowId = request.windowId;
      if (!windowId) {
        try {
          const activeWindow = await chrome.windows.getLastFocused({ populate: false, windowTypes: ['normal'] });
          windowId = activeWindow ? activeWindow.id : chrome.windows.WINDOW_ID_CURRENT;
        } catch (e) {
          windowId = chrome.windows.WINDOW_ID_CURRENT;
        }
      }
      
      await chrome.storage.local.set({ sortMode: request.mode });
      await organizeWindow(windowId);
      
      sendResponse({ status: 'completed' });
    });
    return true; // Keep message channel open for async response
  }
});
