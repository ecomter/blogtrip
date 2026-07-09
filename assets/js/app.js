const APP_CONFIG = window.SiteConfig || {
  quoteApi: "https://v1.hitokoto.cn?c=a&c=b&c=c&c=d&c=i",
  quoteTimeoutMs: 6000,
  masonryDesktopMinWidth: 700,
  masonryResizeDebounceMs: 120,
  loaderHideDelayMs: 350,
  quoteCacheKey: "cached-quote"
};

const showSnackbar = window.SiteUI?.showSnackbar || (() => {});
window.SiteUI?.bindCommonActions?.();

// Curated list of vibrant Material Design 3 colors.
  // Removed red/orange heavy colors to ensure the "Maintenance/Error" states (usually red) stand out.
  const materialColors = window.SiteThemeColors || [
    "#6750A4", // M3 Default Purple
    "#7B1FA2", // Deep Purple
    "#512DA8", // Dark Deep Purple
    "#303F9F", // Indigo
    "#1976D2", // Blue
    "#0288D1", // Light Blue
    "#0097A7", // Cyan
    "#00796B", // Teal
    "#00695C", // Dark Teal
    "#2E7D32", // Green
    "#388E3C", // Light Green
    "#558B2F", // Light Green Shade
    "#AFB42B", // Lime
    "#FBC02D", // Yellow
    "#FFA000", // Amber
    "#FFB300", // Honey
    "#5D4037", // Brown
    "#455A64", // Blue Grey
    "#546E7A"  // Slate
  ];
  
  // Load saved color or use random
  const savedColor = localStorage.getItem("theme-color");
  const randomColor = materialColors[Math.floor(Math.random() * materialColors.length)];
  const initialColor = savedColor || randomColor;
  mdui.setColorScheme(initialColor);

  // --- Color Picker Logic ---
  const colorPickerDialog = document.querySelector(".color-picker-dialog");
  const btnThemeColor = document.getElementById("btn-theme-color");
  const closeColorPickerBtn = document.querySelector(".close-color-picker");
  const resetColorPickerBtn = document.querySelector(".reset-color-picker");
  const colorGrid = document.querySelector(".color-grid");

  if (colorGrid) {
    materialColors.forEach(color => {
      const colorItem = document.createElement("div");
      // Use inline flex for centering checkmark if needed, but simple circle is fine
      colorItem.style.cssText = `
        width: 36px; 
        height: 36px; 
        border-radius: 50%; 
        background-color: ${color}; 
        cursor: pointer; 
        border: 2px solid transparent; 
        transition: transform 0.2s, border-color 0.2s;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      `;
      colorItem.title = color;

      // Mark active
      if (initialColor && color.toUpperCase() === initialColor.toUpperCase()) {
         colorItem.style.border = "2px solid rgb(var(--mdui-color-primary))";
         colorItem.style.transform = "scale(1.1)";
      }
      
      colorItem.addEventListener("click", () => {
        mdui.setColorScheme(color);
        localStorage.setItem("theme-color", color);
        
        // Visual feedback
        Array.from(colorGrid.children).forEach(c => {
           c.style.border = "2px solid transparent";
           c.style.transform = "scale(1)";
        });
        colorItem.style.border = "2px solid rgb(var(--mdui-color-primary))";
        colorItem.style.transform = "scale(1.1)";
        
        // Sync button color immediately if needed (optional)

        setTimeout(() => {
          if (colorPickerDialog) colorPickerDialog.open = false;
        }, 200);
      });
      
      colorItem.addEventListener("mouseenter", () => {
         if (colorItem.style.borderColor === "transparent") colorItem.style.transform = "scale(1.1)";
      });
      colorItem.addEventListener("mouseleave", () => {
         if (colorItem.style.borderColor === "transparent") colorItem.style.transform = "scale(1)";
      });

      colorGrid.appendChild(colorItem);
    });
  }

  if (btnThemeColor && colorPickerDialog) {
    btnThemeColor.addEventListener("click", () => colorPickerDialog.open = true);
  }
  
  if (closeColorPickerBtn && colorPickerDialog) {
      closeColorPickerBtn.addEventListener("click", () => colorPickerDialog.open = false);
  }

  if (resetColorPickerBtn && colorPickerDialog) {
      resetColorPickerBtn.addEventListener("click", () => {
        localStorage.removeItem("theme-color");
        // Reset to system default (or first color)
        const defaultColor = materialColors[0];
        mdui.setColorScheme(defaultColor);
        
        // Clear grid selection
        if (colorGrid) {
            Array.from(colorGrid.children).forEach(c => {
                c.style.border = "2px solid transparent";
                c.style.transform = "scale(1)";
                // Ideally check first one
                if (c.title.toUpperCase() === defaultColor.toUpperCase()) {
                    c.style.border = "2px solid rgb(var(--mdui-color-primary))";
                }
            });
        }
        
        colorPickerDialog.open = false;
        
           showSnackbar("已恢复默认主题色配置 (随机模式将在下次加载生效)");
      });
  }

  // Theme selector functionality (segmented button group)
  const themeSelector = document.querySelector(".theme-selector");
  let currentTheme = "auto";

  const applyTheme = (theme) => {
    document.body.classList.remove("mdui-theme-auto", "mdui-theme-light", "mdui-theme-dark");
    if (theme === "dark") {
      document.body.classList.add("mdui-theme-dark");
    } else if (theme === "light") {
      document.body.classList.add("mdui-theme-light");
    } else {
      document.body.classList.add("mdui-theme-auto");
    }
  };

  // Update selected button in theme selector
  const updateThemeSelector = (theme) => {
    if (themeSelector) {
      // Directly set value on the group component
      themeSelector.value = theme;
      
      // Also loop through buttons to ensure visual state is consistent
      const buttons = themeSelector.querySelectorAll("mdui-segmented-button");
      buttons.forEach(btn => {
        btn.selected = btn.value === theme;
      });
    }
  };

  // Flag to prevent snackbar on initial load
  let isInitialThemeLoad = true;

  // Check localStorage for saved theme preference on load
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) {
    currentTheme = savedTheme;
    applyTheme(currentTheme);
    // Move update call to after DOM works to ensure component readiness
    requestAnimationFrame(() => {
      updateThemeSelector(currentTheme);
      // Enable snackbar notifications after initialization
      setTimeout(() => isInitialThemeLoad = false, 300);
    });
  } else {
    // Ensure default state is correctly reflected
    requestAnimationFrame(() => {
      updateThemeSelector("auto");
      setTimeout(() => isInitialThemeLoad = false, 300);
    });
  }

  if (themeSelector) {
    themeSelector.addEventListener("change", () => {
      // For selects="single", the group's value matches the selected button's value
      currentTheme = themeSelector.value;
      
      applyTheme(currentTheme);
      localStorage.setItem("theme", currentTheme);
      
      // Show snackbar notification only if not initial load
      if (!isInitialThemeLoad) {
        const themeNames = { auto: "自动", light: "浅色", dark: "深色" };
        showSnackbar(`已切换到${themeNames[currentTheme] || currentTheme}主题`);
      }
    });
  }

  // --- Site Status Logic ---
  const lastUpdateEl = document.getElementById("last-update");
  const statusTargets = [
    {
      box: document.getElementById("status-blog-box"),
      icon: document.getElementById("status-blog-icon"),
      value: document.getElementById("status-blog-value"),
      url: "https://blog.cohelper.tech/"
    },
    {
      box: document.getElementById("status-forum-box"),
      icon: document.getElementById("status-forum-icon"),
      value: document.getElementById("status-forum-value"),
      url: APP_CONFIG.forumUrl || "https://forum.cohelper.tech/"
    }
  ].filter(item => item.box && item.icon && item.value);

  const updateLastCheckedTime = () => {
    if (!lastUpdateEl) return;
    const now = new Date();
    const options = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    };
    lastUpdateEl.textContent = now.toLocaleString("zh-CN", options);
  };

  const setStatusCardState = (target, state, latencyMs) => {
    const stateClasses = ["status-ok-bg", "status-warn-bg", "status-checking-bg"];
    target.box.classList.remove(...stateClasses);

    if (state === "checking") {
      target.box.classList.add("status-checking-bg");
      target.icon.name = "sync";
      target.icon.classList.add("is-spinning");
      target.value.textContent = "检测中...";
      return;
    }

    target.icon.classList.remove("is-spinning");

    if (state === "ok") {
      target.box.classList.add("status-ok-bg");
      target.icon.name = "check_circle";
      target.value.textContent = latencyMs != null ? `可访问 (${latencyMs} ms)` : "可访问";
      return;
    }

    target.box.classList.add("status-warn-bg");
    target.icon.name = "error";
    target.value.textContent = "不可访问";
  };

  const checkSiteAccessibility = async (url) => {
    const start = performance.now();
    const timeoutMs = APP_CONFIG.statusCheckTimeoutMs || 5000;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      await fetch(url, {
        method: "HEAD",
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal
      });
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start)
      };
    } catch {
      return {
        ok: false,
        latencyMs: null
      };
    } finally {
      clearTimeout(timeout);
    }
  };

  const refreshSiteStatus = async () => {
    if (!statusTargets.length) return;

    statusTargets.forEach(target => setStatusCardState(target, "checking"));

    const checks = await Promise.all(
      statusTargets.map(target => checkSiteAccessibility(target.url))
    );

    checks.forEach((result, index) => {
      const target = statusTargets[index];
      setStatusCardState(target, result.ok ? "ok" : "error", result.latencyMs);
    });

    updateLastCheckedTime();
  };

  updateLastCheckedTime();
  refreshSiteStatus();
  setInterval(refreshSiteStatus, APP_CONFIG.statusCheckIntervalMs || 60000);

  // --- Quote Card Logic ---
  const quoteText = document.getElementById("card-quote-text");
  const quoteAuthor = document.getElementById("card-quote-author");
  const quoteRefresh = document.getElementById("btn-refresh-quote");
  const quoteCopy = document.getElementById("btn-copy-quote");

  const getCachedQuote = () => {
    try {
      const cached = localStorage.getItem(APP_CONFIG.quoteCacheKey);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  };

  const setCachedQuote = (quote) => {
    try {
      localStorage.setItem(APP_CONFIG.quoteCacheKey, JSON.stringify(quote));
    } catch {
      // Ignore storage errors in private mode or quota limits.
    }
  };

  const applyQuote = (text, author) => {
    if (!quoteText || !quoteAuthor) return;
    quoteText.textContent = text;
    quoteAuthor.textContent = author;
    quoteText.style.opacity = "1";
    scheduleMasonry();
  };

  const fetchQuote = () => {
    if(!quoteText) return;
    quoteText.style.opacity = "0.5";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), APP_CONFIG.quoteTimeoutMs);

    fetch(APP_CONFIG.quoteApi, { signal: controller.signal }) 
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      const text = data.hitokoto || "生活原本沉闷，但跑起来就有风。";
      const author = data.from_who ? `${data.from_who} «${data.from}»` : `«${data.from || "网络"}»`;
      setCachedQuote({ text, author });
      applyQuote(text, author);
    })
    .catch(() => {
      const cached = getCachedQuote();
      if (cached?.text && cached?.author) {
        applyQuote(cached.text, cached.author);
        return;
      }
      applyQuote("生活原本沉闷，但跑起来就有风。", "网络");
    })
    .finally(() => {
      clearTimeout(timeout);
    });
  };

  if (quoteRefresh) {
    quoteRefresh.addEventListener("click", fetchQuote);
  }

  if (quoteCopy) {
    quoteCopy.addEventListener("click", () => {
      const text = `${quoteText.textContent} — ${quoteAuthor.textContent}`;
      navigator.clipboard.writeText(text).then(() => {
        showSnackbar("一言已复制到剪贴板");
      });
    });
  }
  
  fetchQuote();

  // --- Tool Card Logic ---
  const toolInput = document.getElementById("tool-input");
  const toolKey = document.getElementById("tool-key");
  const toolResult = document.getElementById("tool-result");
  const toolOutput = document.getElementById("tool-output");
  
  const showResult = (text) => {
    if(!toolResult || !toolOutput) return;
    toolResult.textContent = text;
    toolOutput.classList.add("is-visible");
    scheduleMasonry();
  };

  // Helper: Convert string to Hex for SM4 Key
  const strToHex = (str) => {
    let hex = '';
    for(let i = 0; i < str.length; i++) {
        hex += '' + str.charCodeAt(i).toString(16);
    }
    return hex;
  }

  // Lazy-load crypto libraries only when a tool button is first used.
  // Keeps ~56KB of JS off the critical path so the page loads fast even on poor networks.
  const scriptPromises = {};
  const loadScript = (src) => {
    if (scriptPromises[src]) return scriptPromises[src];
    scriptPromises[src] = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = () => {
        delete scriptPromises[src]; // allow retry on next click
        reject(new Error(`加载失败: ${src}`));
      };
      document.body.appendChild(el);
    });
    return scriptPromises[src];
  };

  const ensureCryptoJS = () =>
    typeof CryptoJS !== "undefined"
      ? Promise.resolve()
      : loadScript("lib/crypto-js.min.js");

  const ensureSmCrypto = () =>
    typeof smCrypto !== "undefined"
      ? Promise.resolve()
      : loadScript("lib/sm-crypto.js");

  const handleToolAction = async (action) => {
    const input = toolInput?.value || "";
    let key = toolKey?.value || "";
    
    // Normalize Key for SM4: sm-crypto requires hex string key (32 chars for 128 bit)
    // If user provides non-hex string, we treat it as utf8 and convert to hex
    const isHex = /^[0-9a-fA-F]+$/.test(key);
    if (key && !isHex) {
        key = strToHex(key);
    }
    // Pad key with 0 if length < 32 (rough fallback)
    if (key && key.length < 32) {
       key = key.padEnd(32, '0');
    }
    // Truncate if too long
    if (key && key.length > 32) {
       key = key.substring(0, 32);
    }

    if (!input) return;

    try {
      // Fetch the needed library on demand (no-op if already loaded).
      if (action === "md5" || action === "sha256") {
        await ensureCryptoJS();
      } else {
        await ensureSmCrypto();
      }
    } catch (e) {
      showResult("错误: 加密库加载失败，请检查网络后重试");
      return;
    }

    // Check if libraries loaded
    const hasSmCrypto = typeof smCrypto !== 'undefined';
    const hasCryptoJS = typeof CryptoJS !== 'undefined';

    try {
      let result = "";
      switch(action) {
        case 'md5':
            if(!hasCryptoJS) throw new Error("CryptoJS 未加载");
            result = CryptoJS.MD5(input).toString();
            break;
        case 'sha256':
            if(!hasCryptoJS) throw new Error("CryptoJS 未加载");
            result = CryptoJS.SHA256(input).toString();
            break;
        case 'sm3': 
            if(!hasSmCrypto) throw new Error("sm-crypto 未加载");
            result = smCrypto.sm3(input); 
            break;
        case 'sm4-en': 
            if(!hasSmCrypto) throw new Error("sm-crypto 未加载");
            if(!key) { showResult("错误: 请输入密钥"); return; }
            result = smCrypto.sm4.encrypt(input, key); 
            break;
        case 'sm4-de': 
            if(!hasSmCrypto) throw new Error("sm-crypto 未加载");
            if(!key) { showResult("错误: 请输入密钥"); return; }
            result = smCrypto.sm4.decrypt(input, key); 
            break;
      }
      showResult(result);
    } catch (e) {
      console.error(e);
      showResult("错误: " + (e.message || "处理失败"));
    }
  };

  document.getElementById("btn-md5")?.addEventListener("click", () => handleToolAction('md5'));
  document.getElementById("btn-sha256")?.addEventListener("click", () => handleToolAction('sha256'));
  document.getElementById("btn-sm3")?.addEventListener("click", () => handleToolAction('sm3'));
  document.getElementById("btn-sm4-en")?.addEventListener("click", () => handleToolAction('sm4-en'));
  document.getElementById("btn-sm4-de")?.addEventListener("click", () => handleToolAction('sm4-de'));

  if (toolOutput) {
    toolOutput.addEventListener("click", () => {
       const text = toolResult.textContent;
       if (text && !text.startsWith("错误")) {
         navigator.clipboard.writeText(text).then(() => {
           showSnackbar("结果已复制");
         });
       }
    });
  }
    
  // Navigation interception removed to improve SEO and prevent crawler issues.
  // Links now use standard href attributes for direct navigation.

  const dialogAb = document.querySelector(".about-me");
  const openButtonAb = document.querySelector(".open-about-me");
  const closeButtonAb = document.querySelector(".close-about");

  if (dialogAb && openButtonAb) {
    openButtonAb.addEventListener("click", () => dialogAb.open = true);
  }

  if (dialogAb && closeButtonAb) {
    closeButtonAb.addEventListener("click", () => dialogAb.open = false);
  }

  // --- Maintenance Logic ---
  const maintenanceDialog = document.querySelector(".maintenance-dialog");
  const cancelMaintenance = maintenanceDialog?.querySelector(".cancel-maintenance");
  const proceedMaintenance = maintenanceDialog?.querySelector(".proceed-maintenance");
  let maintenanceUrl = "";

  // Use capture phase (true) to intercept clicks before other handlers (like open-nav)
  document.body.addEventListener("click", (e) => {
    // Find closest anchor or mdui-button/chip with href pointing to forum
    // Note: e.target might be inside shadow DOM, so simple closest might need composed path, 
    // but for MDUI generic usage, checking the custom element host usually works if bubbling.
    // However, composedPath() is safer for custom elements.
    const path = e.composedPath();
    const forumUrl = APP_CONFIG.forumUrl || "https://forum.cohelper.tech/";
    const target = path.find(el => el.getAttribute && el.getAttribute("href") && el.getAttribute("href").includes("forum.cohelper.tech"));
    
    if (target) {
      const url = target.getAttribute("href");
      // Strict check to avoid intercepting blog.cohelper.tech
      if (url === forumUrl || url === forumUrl.replace(/\/$/, "")) {
         e.preventDefault();
         e.stopPropagation(); 
         e.stopImmediatePropagation(); // Stop other listeners on the same element or during phase
         maintenanceUrl = url;
         if (maintenanceDialog) maintenanceDialog.open = true;
      }
    }
  }, true);

  if (maintenanceDialog) {
    if (cancelMaintenance) {
      cancelMaintenance.addEventListener("click", () => maintenanceDialog.open = false);
    }
    if (proceedMaintenance) {
      proceedMaintenance.addEventListener("click", () => {
        maintenanceDialog.open = false;
        if (maintenanceUrl) {
          window.open(maintenanceUrl, "_blank");
        }
      });
    }
  }

  // --- Masonry Layout Algorithm ---
  function initMasonry() {
    const grid = document.querySelector('.cards-grid');
    if (!grid) return;
    
    const isDesktop = window.innerWidth >= APP_CONFIG.masonryDesktopMinWidth;

    // Restore to original state if not desktop or needing reset
    if (!isDesktop && grid.classList.contains('masonry-layout')) {
      const allCards = [];
      grid.querySelectorAll('.masonry-column').forEach(col => {
        Array.from(col.children).forEach(c => allCards.push(c));
      });
      // Sort by original index to maintain order
      allCards.sort((a, b) => (a.dataset.index || 0) - (b.dataset.index || 0));
      
      grid.innerHTML = '';
      allCards.forEach(card => grid.appendChild(card));
      grid.classList.remove('masonry-layout');
      return;
    }

    // Apply Masonry if desktop and not already applied
    if (isDesktop && !grid.classList.contains('masonry-layout')) {
      const cards = Array.from(grid.children);
      // Store original index
      cards.forEach((card, index) => {
        if (!card.dataset.index) card.dataset.index = index;
      });

      grid.classList.add('masonry-layout');
      grid.innerHTML = '';
      
      const col1 = document.createElement('div');
      col1.className = 'masonry-column';
      const col2 = document.createElement('div');
      col2.className = 'masonry-column';
      
      grid.appendChild(col1);
      grid.appendChild(col2);
      
      // Greedy distribution algorithm
      // Place each card into the shortest column
      cards.forEach((card) => {
        // Need to append to calculate height, or use estimated height?
        // Appending to DOM allows offsetHeight to update (triggering reflow)
        if (col1.offsetHeight <= col2.offsetHeight) {
           col1.appendChild(card);
        } else {
           col2.appendChild(card);
        }
      });
    }
  }

  let masonryFramePending = false;
  function scheduleMasonry() {
    if (masonryFramePending) return;
    masonryFramePending = true;
    requestAnimationFrame(() => {
      masonryFramePending = false;
      initMasonry();
    });
  }

  // Debounce resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(scheduleMasonry, APP_CONFIG.masonryResizeDebounceMs);
  });
  
  // Hide the page loader as soon as the UI is usable, without waiting for the
  // window "load" event (which would stall on slow Google Fonts, ads or remote images).
  const hidePageLoader = () => {
    const loader = document.getElementById("page-loader");
    if (loader) loader.classList.add("hidden");
  };

  const revealWhenReady = () => {
    scheduleMasonry();
    // Prefer hiding once mdui custom elements have upgraded, so the layout is stable.
    const whenDefined = window.customElements?.whenDefined?.("mdui-card");
    if (whenDefined) {
      whenDefined
        .then(() => setTimeout(hidePageLoader, APP_CONFIG.loaderHideDelayMs))
        .catch(hidePageLoader);
    } else {
      setTimeout(hidePageLoader, APP_CONFIG.loaderHideDelayMs);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", revealWhenReady, { once: true });
  } else {
    revealWhenReady();
  }

  // Safety net: never let the loader trap the user, even if scripts/fonts fail.
  setTimeout(hidePageLoader, 4000);

  // Recompute masonry once everything (fonts/images) has settled.
  window.addEventListener("load", scheduleMasonry);

  scheduleMasonry(); // Also run immediately
