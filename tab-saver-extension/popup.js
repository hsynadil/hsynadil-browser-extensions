function showToast(msg, color = "#ccff00") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.style.background = color;
  t.style.color = (color === "#ccff00" || color === "var(--accent-color)") ? "#000000" : "#ffffff";
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

function formatDate(ts) {
  return new Date(ts).toLocaleString(chrome.i18n.getUILanguage(), {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

function renderSessions(sessions) {
  const container = document.getElementById("sessionsList");

  if (!sessions.length) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          <path d="M12 11v6"></path>
          <path d="M9 14h6"></path>
        </svg>
        <p>${chrome.i18n.getMessage("emptyStateMessage")}</p>
      </div>`;
    return;
  }

  container.innerHTML = sessions.map(session => `
    <div class="session-card" data-id="${session.id}">
      <div class="session-header">
        <div class="session-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 12px; height: 12px;">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        <div class="session-info">
          <div class="session-name" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${session.name}</div>
          <div class="session-meta">${session.tabs.length} ${chrome.i18n.getMessage("labelTabs")} · ${formatDate(session.savedAt)}</div>
        </div>
        <div class="session-actions">
          <button class="btn-rename" data-id="${session.id}" title="${chrome.i18n.getMessage("titleRename")}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </button>
          <button class="btn-restore" data-id="${session.id}" title="${chrome.i18n.getMessage("titleOpenTabs")}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 3h6v6"></path>
              <path d="M10 14L21 3"></path>
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            </svg>
          </button>
          <button class="btn-overwrite" data-id="${session.id}" title="${chrome.i18n.getMessage("titleOverwrite")}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M23 4v6h-6"></path>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
          </button>
          <button class="btn-delete" data-id="${session.id}" title="${chrome.i18n.getMessage("titleDelete")}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <span class="chevron">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </div>
      <div class="tab-list">
        ${session.tabs.map(tab => `
          <div class="tab-item">
            ${tab.favicon
              ? `<img class="tab-favicon" src="${tab.favicon}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />`
              : ``}
            <div class="tab-favicon-placeholder" style="${tab.favicon ? 'display:none;' : 'display:flex;'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
              </svg>
            </div>
            <span class="tab-title" title="${tab.url}">${tab.title}</span>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");

  // Toggle expand
  container.querySelectorAll(".session-header").forEach(header => {
    header.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      header.closest(".session-card").classList.toggle("open");
    });
  });

  // Rename buttons
  container.querySelectorAll(".btn-rename").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = btn.closest(".session-card");
      const id = parseInt(card.dataset.id);
      const nameEl = card.querySelector(".session-name");
      
      if (card.classList.contains("editing")) return;
      
      card.classList.add("editing");
      const currentName = nameEl.textContent;
      
      nameEl.innerHTML = `<input type="text" class="session-name-input" value="${currentName}" style="width:100%; background:var(--bg-color); border:1px solid var(--accent-color); color:#fff; border-radius:4px; padding:2px 6px; font-size:11px; outline:none; font-family:var(--font-sans);" />`;
      const input = nameEl.querySelector(".session-name-input");
      input.focus();
      input.select();
      
      const saveName = () => {
        const newName = input.value.trim() || currentName;
        chrome.runtime.sendMessage({ action: "renameSession", sessionId: id, newName: newName }, (res) => {
          card.classList.remove("editing");
          if (res?.success) {
            showToast(chrome.i18n.getMessage("toastNameUpdated"));
            loadSessions();
          } else {
            nameEl.textContent = currentName;
          }
        });
      };
      
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          saveName();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          card.classList.remove("editing");
          nameEl.textContent = currentName;
        }
      });
      
      // Auto save on blur, but delay slightly to let Escape trigger first
      let blurTimeout;
      input.addEventListener("blur", () => {
        blurTimeout = setTimeout(() => {
          if (card.classList.contains("editing")) {
            saveName();
          }
        }, 120);
      });
    });
  });

  // Restore buttons
  container.querySelectorAll(".btn-restore").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      const session = sessions.find(s => s.id === id);
      if (!session) return;

      chrome.runtime.sendMessage({ action: "restoreSession", tabs: session.tabs }, () => {
        showToast(chrome.i18n.getMessage("toastRestoreSuccess", [session.tabs.length.toString()]));
      });
    });
  });

  // Overwrite (Update) buttons
  container.querySelectorAll(".btn-overwrite").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      const session = sessions.find(s => s.id === id);
      if (!session) return;

      if (!confirm(chrome.i18n.getMessage("confirmOverwrite", [session.name]))) return;

      chrome.runtime.sendMessage({ action: "overwriteSession", sessionId: id }, (res) => {
        if (res?.success) {
          showToast(chrome.i18n.getMessage("toastOverwriteSuccess", [res.count.toString()]));
          loadSessions();
        } else {
          showToast(chrome.i18n.getMessage("toastError"), "#ff4444");
        }
      });
    });
  });

  // Delete buttons
  container.querySelectorAll(".btn-delete").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      
      chrome.storage.local.get(["confirmDelete"], (result) => {
        const confirmDelete = result.confirmDelete !== false;
        if (confirmDelete && !confirm(chrome.i18n.getMessage("confirmDelete"))) return;
        
        chrome.runtime.sendMessage({ action: "deleteSession", sessionId: id }, () => {
          loadSessions();
          showToast(chrome.i18n.getMessage("toastDeleted"), "#ff4444");
        });
      });
    });
  });
}

function updateOpenTabsCount() {
  chrome.tabs.query({ currentWindow: true }, (tabs) => {
    chrome.storage.local.get(["excludedDomains", "ignoreEmpty"], (result) => {
      const exclusions = result.excludedDomains || [];
      const ignoreEmpty = result.ignoreEmpty || false;
      const filteredTabs = tabs.filter(tab => {
        if (!tab.url || tab.url.startsWith("chrome") || tab.url.startsWith("about")) return false;
        if (ignoreEmpty && (tab.url === "chrome://newtab/" || tab.url === "about:blank")) return false;
        try {
          const hostname = new URL(tab.url).hostname.toLowerCase();
          return !exclusions.some(domain => hostname.includes(domain.toLowerCase()));
        } catch(e) {
          return true;
        }
      });
      
      document.getElementById("statOpen").textContent = filteredTabs.length;

      // Find top domain among open tabs
      const domainCounts = {};
      filteredTabs.forEach(tab => {
        try {
          let hostname = new URL(tab.url).hostname.toLowerCase();
          if (hostname.startsWith("www.")) hostname = hostname.substring(4);
          domainCounts[hostname] = (domainCounts[hostname] || 0) + 1;
        } catch(e) {}
      });
      
      let topDomain = "–";
      let maxCount = 0;
      for (const [domain, count] of Object.entries(domainCounts)) {
        if (count > maxCount) {
          maxCount = count;
          topDomain = domain;
        }
      }
      
      const topDomainEl = document.getElementById("statTopDomain");
      if (topDomainEl) {
        topDomainEl.textContent = topDomain;
      }
    });
  });
}

let sessions = [];

function loadSessions() {
  chrome.runtime.sendMessage({ action: "getSessions" }, (res) => {
    sessions = res.sessions || [];
    renderSessions(sessions);
    
    // Update stats
    const statSessionsEl = document.getElementById("statSessions");
    if (statSessionsEl) {
      statSessionsEl.textContent = sessions.length;
    }
    
    const totalTabs = sessions.reduce((acc, s) => acc + (s.tabs ? s.tabs.length : 0), 0);
    document.getElementById("statTabs").textContent = totalTabs;
    
    updateOpenTabsCount();
  });
}

document.getElementById("saveBtn").addEventListener("click", () => {
  const btn = document.getElementById("saveBtn");
  const nameInput = document.getElementById("newSessionName");
  const customName = nameInput.value.trim();

  btn.classList.add("loading");
  btn.innerHTML = `
    <svg class="animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 13px; height: 13px; animation: spin 1s linear infinite;">
      <line x1="12" y1="2" x2="12" y2="6"></line>
      <line x1="12" y1="18" x2="12" y2="22"></line>
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
      <line x1="2" y1="12" x2="6" y2="12"></line>
      <line x1="18" y1="12" x2="22" y2="12"></line>
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
    </svg>
    <span>${chrome.i18n.getMessage("saving")}</span>
  `;

  chrome.runtime.sendMessage({ action: "saveTabs", customName: customName }, (res) => {
    btn.classList.remove("loading");
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
        <polyline points="17 21 17 13 7 13 7 21"></polyline>
        <polyline points="7 3 7 8 15 8"></polyline>
      </svg>
      <span>${chrome.i18n.getMessage("btnSaveTabs")}</span>
    `;
    if (res?.success) {
      if (res.count > 0) {
        showToast(chrome.i18n.getMessage("toastSaveSuccess", [res.count.toString()]));
        nameInput.value = "";
        loadSessions();
      } else {
        showToast(chrome.i18n.getMessage("toastNoTabsToSave"), "#ff4444");
      }
    } else {
      showToast(chrome.i18n.getMessage("toastError"), "#ff4444");
    }
  });
});

document.getElementById("clearAll").addEventListener("click", () => {
  chrome.storage.local.get(["confirmDelete"], (result) => {
    const confirmDelete = result.confirmDelete !== false;
    if (confirmDelete && !confirm(chrome.i18n.getMessage("confirmClearAll"))) return;
    chrome.storage.local.set({ savedSessions: [] }, () => {
      loadSessions();
      showToast(chrome.i18n.getMessage("toastAllDeleted"), "#ff4444");
    });
  });
});

function initPreferences() {
  const confirmDeleteInput = document.getElementById("prefConfirmDelete");
  const ignoreEmptyInput = document.getElementById("prefIgnoreEmpty");

  chrome.storage.local.get(["confirmDelete", "ignoreEmpty"], (result) => {
    const confirmDelete = result.confirmDelete !== false;
    const ignoreEmpty = result.ignoreEmpty || false;

    confirmDeleteInput.checked = confirmDelete;
    ignoreEmptyInput.checked = ignoreEmpty;
  });

  confirmDeleteInput.addEventListener("change", () => {
    chrome.storage.local.set({ confirmDelete: confirmDeleteInput.checked });
  });

  ignoreEmptyInput.addEventListener("change", () => {
    chrome.storage.local.set({ ignoreEmpty: ignoreEmptyInput.checked }, () => {
      updateOpenTabsCount();
    });
  });
}

function renderExclusions(exclusions) {
  const listEl = document.getElementById("exclusionList");
  if (!exclusions.length) {
    listEl.innerHTML = `<div style="font-size: 9px; color: var(--text-dark); font-style: italic; margin-top: 4px;">${chrome.i18n.getMessage("noExclusions")}</div>`;
    return;
  }
  listEl.innerHTML = exclusions.map((domain, index) => `
    <div class="exclusion-chip" data-index="${index}">
      <span title="${domain}">${domain}</span>
      <div class="exclusion-chip-remove">&times;</div>
    </div>
  `).join("");

  listEl.querySelectorAll(".exclusion-chip-remove").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const chip = btn.closest(".exclusion-chip");
      const index = parseInt(chip.dataset.index);
      exclusions.splice(index, 1);
      chrome.storage.local.set({ excludedDomains: exclusions }, () => {
        renderExclusions(exclusions);
        updateOpenTabsCount();
      });
    });
  });
}

function initExclusions() {
  const input = document.getElementById("exclusionInput");
  const btn = document.getElementById("addExclusionBtn");

  chrome.storage.local.get(["excludedDomains"], (result) => {
    const exclusions = result.excludedDomains || [];
    renderExclusions(exclusions);
  });

  const addExclusion = () => {
    const domain = input.value.trim().toLowerCase();
    if (!domain) return;
    
    chrome.storage.local.get(["excludedDomains"], (result) => {
      const exclusions = result.excludedDomains || [];
      if (!exclusions.includes(domain)) {
        exclusions.push(domain);
        chrome.storage.local.set({ excludedDomains: exclusions }, () => {
          input.value = "";
          renderExclusions(exclusions);
          updateOpenTabsCount();
          showToast(chrome.i18n.getMessage("toastExclusionAdded"));
        });
      } else {
        showToast(chrome.i18n.getMessage("toastExclusionDuplicate"), "#ff4444");
      }
    });
  };

  btn.addEventListener("click", addExclusion);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      addExclusion();
    }
  });
}

// Canvas Particle Animation (hsynadil.com style)
function initParticles() {
  const canvas = document.getElementById("bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = canvas.width = canvas.offsetWidth;
  let height = canvas.height = canvas.offsetHeight;

  const particles = [];
  const particleCount = 20;
  const maxDistance = 75;

  let mouse = { x: null, y: null };

  const resizeCanvas = () => {
    width = canvas.width = canvas.offsetWidth;
    height = canvas.height = canvas.offsetHeight;
  };
  
  const resizeObserver = new ResizeObserver(() => {
    resizeCanvas();
  });
  resizeObserver.observe(document.body);

  window.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  window.addEventListener("mouseleave", () => {
    mouse.x = null;
    mouse.y = null;
  });

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.25;
      this.vy = (Math.random() - 0.5) * 0.25;
      this.radius = Math.random() * 1.0 + 0.5;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;

      // Mouse interactive pull
      if (mouse.x !== null && mouse.y !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 80) {
          const force = (80 - dist) / 1800;
          this.vx += (dx / dist) * force;
          this.vy += (dy / dist) * force;
          const speed = Math.hypot(this.vx, this.vy);
          if (speed > 0.6) {
            this.vx = (this.vx / speed) * 0.6;
            this.vy = (this.vy / speed) * 0.6;
          }
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fill();
    }
  }

  for (let i = 0; i < particleCount; i++) {
    particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    // Draw tech background grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.015)";
    ctx.lineWidth = 0.5;
    const gridSpacing = 40;
    for (let x = 0; x < width; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    particles.forEach(p => {
      p.update();
      p.draw();
    });

    // Connect particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.hypot(dx, dy);

        if (dist < maxDistance) {
          const alpha = (1 - dist / maxDistance) * 0.06;
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }

      // Connect to mouse with neon accent green lines
      if (mouse.x !== null && mouse.y !== null) {
        const dx = particles[i].x - mouse.x;
        const dy = particles[i].y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 70) {
          const alpha = (1 - dist / 70) * 0.08;
          ctx.strokeStyle = `rgba(204, 255, 0, ${alpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

// Helper function to dynamically translate HTML elements based on data attributes
function localizeHtml() {
  // Localize text content
  document.querySelectorAll('[data-i18n]').forEach(elem => {
    const message = chrome.i18n.getMessage(elem.getAttribute('data-i18n'));
    if (message) {
      elem.textContent = message;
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

// Initialise everything
localizeHtml();
loadSessions();
initParticles();
initPreferences();
initExclusions();
