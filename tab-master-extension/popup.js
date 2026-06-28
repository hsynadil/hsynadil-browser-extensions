document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Localize UI elements
    localizeHtml();

    // UI Elements
    const btnSortDomain = document.getElementById('btn-sort-domain');
    const btnSortTitle = document.getElementById('btn-sort-title');
    const btnSortUrl = document.getElementById('btn-sort-url');
    const btnSortAccess = document.getElementById('btn-sort-access');

    const statActiveTabs = document.getElementById('stat-active-tabs');
    const statGroups = document.getElementById('stat-groups');
    const statTopDomain = document.getElementById('stat-top-domain');

    const toggleAutoGroup = document.getElementById('toggle-auto-group');
    const toggleAutoSort = document.getElementById('toggle-auto-sort');
    const selectSortMode = document.getElementById('select-sort-mode');

    const inputSplit = document.getElementById('input-split');
    const btnAddSplit = document.getElementById('btn-add-split');
    const splitTagsContainer = document.getElementById('split-tags-container');

    const isGroupingSupported = typeof chrome.tabGroups !== 'undefined';

    // Load saved settings
    const settings = await chrome.storage.local.get({
      autoGroup: false,
      autoSort: false,
      sortMode: 'domain',
      splitDomains: []
    });

    // Initialize UI state
    if (isGroupingSupported) {
      toggleAutoGroup.checked = settings.autoGroup;
    } else {
      toggleAutoGroup.checked = false;
      toggleAutoGroup.disabled = true;
      const groupLabel = document.querySelector('label[for="toggle-auto-group"]');
      if (groupLabel) groupLabel.textContent = chrome.i18n.getMessage("autoGroupBlocked");
      const groupRow = toggleAutoGroup.closest('.setting-row');
      if (groupRow) {
        const desc = groupRow.querySelector('.setting-desc');
        if (desc) desc.textContent = chrome.i18n.getMessage("autoGroupUnsupported");
      }
    }
    
    toggleAutoSort.checked = settings.autoSort;
    selectSortMode.value = settings.sortMode;
    let splitDomains = settings.splitDomains;

    // Render Splits Tags
    renderSplitTags();

    // Load and Render Stats
    updateStats();

    // Event Listeners for Quick Sort Buttons
    btnSortDomain.addEventListener('click', () => triggerManualSort('domain'));
    btnSortTitle.addEventListener('click', () => triggerManualSort('title'));
    btnSortUrl.addEventListener('click', () => triggerManualSort('url'));
    btnSortAccess.addEventListener('click', () => triggerManualSort('access'));

    // Event Listeners for Settings Toggles
    toggleAutoGroup.addEventListener('change', (e) => {
      chrome.storage.local.set({ autoGroup: e.target.checked });
      if (e.target.checked) {
        triggerManualSort(selectSortMode.value);
      }
    });

    toggleAutoSort.addEventListener('change', (e) => {
      chrome.storage.local.set({ autoSort: e.target.checked });
      if (e.target.checked) {
        triggerManualSort(selectSortMode.value);
      }
    });

    selectSortMode.addEventListener('change', (e) => {
      chrome.storage.local.set({ sortMode: e.target.value });
      if (toggleAutoSort.checked) {
        triggerManualSort(e.target.value);
      }
    });

    // Add to Splits
    btnAddSplit.addEventListener('click', addSplitItem);
    inputSplit.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addSplitItem();
      }
    });

    // Functions
    async function triggerManualSort(mode) {
      try {
        const currentWindow = await chrome.windows.getCurrent();
        const windowId = currentWindow ? currentWindow.id : null;
        chrome.runtime.sendMessage({ action: 'manual_sort', mode: mode, windowId: windowId }, (response) => {
          setTimeout(updateStats, 500);
        });
      } catch (e) {
        console.error('Error triggering manual sort:', e);
      }
    }

    async function updateStats() {
      try {
        const currentWindow = await chrome.windows.getCurrent();
        const windowId = currentWindow ? currentWindow.id : null;
        
        const tabs = await chrome.tabs.query({ currentWindow: true });
        statActiveTabs.textContent = tabs.length;

        // Count unique tab groups
        let groupsCount = 0;
        if (windowId && isGroupingSupported) {
          const groups = await chrome.tabGroups.query({ windowId: windowId });
          groupsCount = groups.length;
        }
        statGroups.textContent = groupsCount;

        // Find top domain based on grouping domains (split subdomains considered)
        const domainCounts = {};
        tabs.forEach(tab => {
          const domain = getGroupingDomain(tab, splitDomains);
          if (domain) {
            domainCounts[domain] = (domainCounts[domain] || 0) + 1;
          }
        });

        let topDomain = '-';
        let maxCount = 0;
        for (const [domain, count] of Object.entries(domainCounts)) {
          if (count > maxCount) {
            maxCount = count;
            topDomain = domain;
          }
        }
        
        statTopDomain.textContent = topDomain;
        statTopDomain.title = topDomain;
      } catch (err) {
        console.error('Error updating stats:', err);
        statActiveTabs.textContent = 'ERR';
        statActiveTabs.title = err.message + '\n' + err.stack;
      }
    }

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

    function getGroupingDomain(tab, splitDomainsList) {
      const url = tab.url || tab.pendingUrl || '';
      const domain = getDomain(url);
      if (!domain) return '';
      const base = getBaseDomain(domain);
      
      if (splitDomainsList && Array.isArray(splitDomainsList)) {
        const isSplit = splitDomainsList.some(item => {
          const cleanItem = item.trim().toLowerCase();
          return base === cleanItem || domain === cleanItem || domain.endsWith('.' + cleanItem);
        });
        if (isSplit) {
          return domain; // Keep full subdomain!
        }
      }
      return base; // Roll up to base domain!
    }

    async function addSplitItem() {
      let domain = inputSplit.value.trim().toLowerCase();
      if (!domain) return;

      try {
        if (domain.includes('://')) {
          domain = new URL(domain).hostname;
        }
        if (domain.startsWith('www.')) {
          domain = domain.slice(4);
        }
      } catch (e) {
        // Keep as entered if URL parsing fails
      }

      if (domain && !splitDomains.includes(domain)) {
        splitDomains.push(domain);
        await chrome.storage.local.set({ splitDomains });
        inputSplit.value = '';
        renderSplitTags();
        updateStats();
        
        // Always trigger a refresh sort/group run to apply splits immediately
        triggerManualSort(selectSortMode.value);
      }
    }

    function renderSplitTags() {
      splitTagsContainer.innerHTML = '';
      
      if (splitDomains.length === 0) {
        splitTagsContainer.innerHTML = `<span style="font-size: 9px; color: var(--text-dark); font-style: italic;">${chrome.i18n.getMessage("noSplitRules")}</span>`;
        return;
      }

      splitDomains.forEach(domain => {
        const tag = document.createElement('div');
        tag.className = 'splits-tag';
        tag.innerHTML = `
          <span>${domain}</span>
          <button class="tag-remove" data-domain="${domain}">&times;</button>
        `;
        
        tag.querySelector('.tag-remove').addEventListener('click', async (e) => {
          const domainToRemove = e.target.getAttribute('data-domain');
          splitDomains = splitDomains.filter(item => item !== domainToRemove);
          await chrome.storage.local.set({ splitDomains });
          renderSplitTags();
          updateStats();
          
          // Always trigger a refresh sort/group run to apply splits immediately
          triggerManualSort(selectSortMode.value);
        });

        splitTagsContainer.appendChild(tag);
      });
    }
  } catch (err) {
    const subtitle = document.querySelector('.subtitle');
    if (subtitle) {
      subtitle.textContent = "ERR: " + err.message;
      subtitle.title = err.stack;
      subtitle.style.color = '#ff3333';
      subtitle.style.fontSize = '10px';
    }
    console.error('Extension Initialization Error:', err);
  }
});

// Helper function to dynamically translate HTML elements based on data attributes
function localizeHtml() {
  // Localize text content
  document.querySelectorAll('[data-i18n]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n'));
    if (message) {
      elem.textContent = message;
    }
  });
  // Localize tooltips
  document.querySelectorAll('[data-i18n-title]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n-title'));
    if (message) {
      elem.title = message;
    }
  });
  // Localize placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n-placeholder'));
    if (message) {
      elem.placeholder = message;
    }
  });
}
