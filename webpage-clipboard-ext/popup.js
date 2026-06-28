document.addEventListener('DOMContentLoaded', () => {
  let activeTabUrl = '';
  let pageKey = '';
  let clips = [];

  // Localize UI elements
  localizeHtml();

  const titleInput = document.getElementById('wce-input-title');
  const addBtn = document.getElementById('wce-btn-add');
  const listContainer = document.getElementById('wce-clips-list');
  const currentTabName = document.getElementById('wce-current-tab-name');
  const toast = document.getElementById('wce-toast');

  // Focus input on load
  if (titleInput) {
    titleInput.focus();
  }

  const ICONS = {
    pin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg>`,
    trash: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>`,
    edit: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>`
  };

  // Get current active tab info
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0]) {
      const tab = tabs[0];
      try {
        const urlObj = new URL(tab.url);
        activeTabUrl = urlObj.hostname;
        pageKey = 'wce_clips_' + activeTabUrl;
        
        // Show hostname in header
        currentTabName.textContent = urlObj.hostname;
        
        loadClips();
      } catch (e) {
        currentTabName.textContent = chrome.i18n.getMessage("unavailablePage");
        listContainer.innerHTML = `<div class="wce-empty">${chrome.i18n.getMessage("unsupportedSystemPage")}</div>`;
        addBtn.disabled = true;
      }
    }
  });

  // Load clips from storage
  function loadClips() {
    if (!pageKey) return;
    chrome.storage.local.get([pageKey], (result) => {
      clips = result[pageKey] || [];
      renderClips();
    });
  }

  // Save clips to storage
  function saveClips() {
    if (!pageKey) return;
    chrome.storage.local.set({ [pageKey]: clips }, () => {
      renderClips();
    });
  }

  // Show Toast Helper
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('wce-show');
    setTimeout(() => {
      toast.classList.remove('wce-show');
    }, 2000);
  }

  // Add new clip by reading from system clipboard
  addBtn.addEventListener('click', () => {
    navigator.clipboard.readText().then(text => {
      const trimmedText = text.trim();
      if (!trimmedText) {
        showToast(chrome.i18n.getMessage("systemClipboardEmpty"));
        return;
      }

      let title = titleInput.value.trim();
      if (!title) {
        // Auto-generate title from start of text
        const words = trimmedText.split(/\s+/).slice(0, 5).join(' ');
        title = words.length < trimmedText.length ? words + '...' : words;
      }

      // Prevent duplicate exact texts by updating them
      const existingIndex = clips.findIndex(c => c.text === trimmedText);
      if (existingIndex !== -1) {
        const existing = clips.splice(existingIndex, 1)[0];
        existing.title = title; // update title
        existing.timestamp = Date.now();
        clips.unshift(existing);
      } else {
        clips.unshift({
          id: Date.now(),
          title: title,
          text: trimmedText,
          timestamp: Date.now(),
          pinned: false
        });
      }

      titleInput.value = '';
      saveClips();
      showToast(chrome.i18n.getMessage("clipboardSaved"));
    }).catch(err => {
      console.error("Failed to read clipboard: ", err);
      showToast(chrome.i18n.getMessage("permissionDenied"));
    });
  });

  // Render list
  function renderClips() {
    // Update stats
    const totalClipsEl = document.getElementById('stat-total-clips');
    const pinnedClipsEl = document.getElementById('stat-pinned-clips');
    if (totalClipsEl) totalClipsEl.textContent = clips.length;
    if (pinnedClipsEl) pinnedClipsEl.textContent = clips.filter(c => c.pinned).length;

    listContainer.innerHTML = '';

    if (clips.length === 0) {
      listContainer.innerHTML = `<div class="wce-empty">${chrome.i18n.getMessage("noClipsSaved")}</div>`;
      return;
    }

    // Sort: Pinned first, then newest first
    const sorted = [...clips].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.timestamp - a.timestamp;
    });

    sorted.forEach(clip => {
      const card = document.createElement('div');
      card.className = `hs-card ${clip.pinned ? 'hs-active' : ''}`;

      const dateStr = new Date(clip.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      card.innerHTML = `
        <div class="hs-card-details">
          <div class="hs-card-title">${escapeHTML(clip.title)}</div>
          <div class="hs-card-meta">
            <span>${dateStr}</span>
            <div class="hs-card-actions">
              <button class="wce-icon-btn wce-btn-pin" title="${clip.pinned ? 'Unpin' : 'Pin'}">
                ${ICONS.pin}
              </button>
              <button class="wce-icon-btn wce-btn-edit" title="Edit Title">
                ${ICONS.edit}
              </button>
              <button class="wce-icon-btn wce-btn-delete" title="Delete">
                ${ICONS.trash}
              </button>
            </div>
          </div>
        </div>
      `;

      // Copy text on card click
      card.addEventListener('click', (e) => {
        if (e.target.closest('.wce-icon-btn')) return;
        
        navigator.clipboard.writeText(clip.text).then(() => {
          showToast(chrome.i18n.getMessage("copiedToClipboard"));
        }).catch(err => {
          console.error("Copy failed: ", err);
        });
      });

      // Pin handler
      card.querySelector('.wce-btn-pin').addEventListener('click', (e) => {
        e.stopPropagation();
        const item = clips.find(c => c.id === clip.id);
        if (item) {
          item.pinned = !item.pinned;
          saveClips();
        }
      });

      // Edit handler
      card.querySelector('.wce-btn-edit').addEventListener('click', (e) => {
        e.stopPropagation();
        const item = clips.find(c => c.id === clip.id);
        if (item) {
          const newTitle = prompt(chrome.i18n.getMessage("editClipTitle"), item.title);
          if (newTitle !== null) {
            item.title = newTitle.trim() || item.title;
            saveClips();
          }
        }
      });

      // Delete handler
      card.querySelector('.wce-btn-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        clips = clips.filter(c => c.id !== clip.id);
        saveClips();
      });

      listContainer.appendChild(card);
    });
  }

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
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
