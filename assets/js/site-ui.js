window.SiteUI = (() => {
  const nav = document.querySelector("nav");
  function updateNavigation() {
    for (const link of nav.querySelectorAll("mdui-button")) {
      const active = link.getAttribute("href") === location.hash;
      link.variant = active ? "tonal" : "text";
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  if (nav) {
    window.addEventListener("hashchange", updateNavigation);
    window.addEventListener("pageshow", updateNavigation);
    updateNavigation();
  }

  const snackbar = document.querySelector(".app-snackbar");
  function showSnackbar(message) {
    snackbar.textContent = message;
    snackbar.open = true;
  }

  const read = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
  };

  const dialog = document.querySelector("#colors");
  const grid = dialog.querySelector(".swatches");
  const colors = window.SiteThemeColors;
  const embedded = document.documentElement.classList.contains("embedded");
  let activeColor;
  function randomColor(previous) {
    const choices = colors.filter(color => color !== previous);
    return choices[Math.floor(Math.random() * choices.length)] || colors[0];
  }
  function applyColor(color, alreadyApplied = false) {
    activeColor = color;
    if (!alreadyApplied) mdui.setColorScheme(color);
    for (const button of grid.children) {
      button.setAttribute("aria-pressed", button.title === color);
    }
    if (!embedded) {
      try { sessionStorage.setItem("last-theme-color", color); } catch {}
      document.getElementById("tool-frame")?.contentDocument?.dispatchEvent(
        new CustomEvent("site-color", { detail: color })
      );
    }
  }
  function choose(color) {
    if (window.emDefaults && !window.emDefaults.preview) save("em-color",color);
    applyColor(color);
    if (!dialog.matches("dialog")) dialog.open = false;
  }
  for (const color of colors) {
    const button = document.createElement("button");
    button.style.backgroundColor = color;
    button.title = color;
    button.setAttribute("aria-label", color);
    button.onclick = () => choose(color);
    grid.append(button);
  }
  if (embedded) {
    // The tool frame and parent can finish parsing in either order.
    applyColor(window.parent.SiteUI?.color || colors[0]);
    document.addEventListener("site-color", event => applyColor(event.detail));
  } else if (colors.includes(window.initialSiteColor)) {
    applyColor(window.initialSiteColor, true);
    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      let saved;
      try { saved = sessionStorage.getItem("last-theme-color"); } catch {}
      if (saved !== activeColor && colors.includes(saved)) applyColor(saved);
      const mode = modes.indexOf(read("theme"));
      if (mode >= 0 && mode !== current) {
        current = mode;
        applyMode();
      }
    });
  } else {
    let previous;
    try { previous = sessionStorage.getItem("last-theme-color"); } catch {}
    applyColor(randomColor(previous));
    window.addEventListener("pageshow", event => {
      if (event.persisted) applyColor(randomColor(activeColor));
    });
  }
  const palette = document.querySelector("#palette");
  const close = document.querySelector("#close");
  if (dialog.matches("dialog")) {
    // Anchor to the actual button, including the left rail and WP admin bar.
    const rail = matchMedia("(min-width:900px)");
    const reduced = matchMedia("(prefers-reduced-motion:reduce)");
    const intensity = dialog.querySelector("#em-motion");
    const root = document.documentElement;
    intensity.value = root.dataset.motion || "full";
    intensity.onchange = () => {
      root.dataset.motion = intensity.value;
      save("em-motion",intensity.value);
      window.dispatchEvent(new Event("em-motion-change"));
    };
    let motion;
    function position() {
      const rect = palette.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const top = rail.matches ? 12 : rect.bottom + 12;
      dialog.style.maxHeight = 'calc(100dvh - ' + (top + 12) + 'px)';
      const left = rail.matches ? rect.right + 14 : Math.max(12, rect.right - dialog.offsetWidth);
      const bottomLimit = document.documentElement.clientHeight - dialog.offsetHeight - 12;
      const start = rail.matches ? Math.max(top,Math.min(rect.bottom-dialog.offsetHeight,bottomLimit)) : top;
      dialog.style.left = left + 'px';
      dialog.style.top = start + 'px';
      dialog.style.transformOrigin = (x-left) + 'px ' + (y-start) + 'px';
    }
    function animate(reverse) {
      motion?.cancel();
      if (reduced.matches || intensity.value === "off") {
        if (reverse) dialog.close();
        return;
      }
      const light = intensity.value === "light";
      motion = dialog.animate(light ? [{opacity:0},{opacity:1}] : [
        {opacity:0,transform:"scale(.12)",borderRadius:"80px"},
        {opacity:1,transform:"scale(1)",borderRadius:"26px"}
      ], {duration:light ? 120 : reverse ? 145 : 295, direction:reverse ? "reverse" : "normal",
          easing:light ? "ease-out" : reverse ? "cubic-bezier(.4,0,1,1)" : "cubic-bezier(.18,.86,.26,1.055)"});
      if (reverse) motion.onfinish = () => dialog.close();
    }
    palette.onclick = () => {
      dialog.showModal();
      palette.setAttribute("aria-expanded","true");
      dialog.querySelector(".pref-body").scrollTop = 0;
      position();
      animate(false);
      window.addEventListener("resize",position);
    };
    close.onclick = () => animate(true);
    dialog.oncancel = e => { e.preventDefault(); close.click(); };
    dialog.onclick = e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close.click();
    };
    dialog.onclose = () => {
      motion?.cancel();
      palette.setAttribute("aria-expanded","false");
      window.removeEventListener("resize",position);
    };
    const font = dialog.querySelector("#em-font");
    const size = dialog.querySelector("#em-size");
    font.value = document.documentElement.dataset.font || "default";
    size.value = document.documentElement.style.getPropertyValue("--em-size");
    font.onchange = size.onchange = () => {
      document.documentElement.dataset.font = font.value;
      document.documentElement.style.setProperty("--em-size",size.value);
      save("em-font",font.value);
      save("em-size",size.value);
      window.dispatchEvent(new Event("resize"));
    };
  } else {
    // The standalone homepage and tool pages still use MDUI dialogs.
    palette.onclick = () => dialog.open = true;
    close.onclick = () => dialog.open = false;
  }
  document.querySelector("#reset").onclick = () => choose(randomColor(activeColor));

  const toggle = document.querySelector("#mode");
  const modes = window.emDefaults || embedded ? ["auto", "light", "dark", "oled"] : ["auto", "light", "dark"];
  const labels = ["跟随系统", "浅色", "深色", "纯黑"];
  let current = Math.max(0, modes.indexOf(read("theme")));
  function applyMode() {
    const oled = modes[current] === "oled";
    document.documentElement.toggleAttribute("data-oled", oled);
    mdui.setTheme(oled ? "dark" : modes[current]);
    toggle.icon = ["brightness_auto", "light_mode", "dark_mode", "brightness_1"][current];
    if (toggle.matches("mdui-button")) toggle.textContent = labels[current];
    toggle.title = labels[current] + "，点击切换到" + labels[(current + 1) % modes.length];
    toggle.setAttribute("aria-label", toggle.title);
  }
  toggle.onclick = () => {
    current = (current + 1) % modes.length;
    applyMode();
    save("theme", modes[current]);
    if (!dialog.matches("dialog")) showSnackbar("外观已设为" + labels[current]);
  };
  applyMode();
  if (embedded) {
    window.addEventListener("storage", ({ key, newValue }) => {
      if (key === "theme" && modes.includes(newValue)) {
        current = modes.indexOf(newValue);
        applyMode();
      }
    });
  }
  return { showSnackbar, get color() { return activeColor; } };
})();
