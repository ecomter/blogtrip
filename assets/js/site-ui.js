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
    applyColor(color);
    dialog.open = false;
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
  document.querySelector("#palette").onclick = () => dialog.open = true;
  document.querySelector("#close").onclick = () => dialog.open = false;
  document.querySelector("#reset").onclick = () => choose(randomColor(activeColor));

  const toggle = document.querySelector("#mode");
  const modes = ["auto", "light", "dark"];
  const labels = ["跟随系统", "浅色", "深色"];
  let current = Math.max(0, modes.indexOf(read("theme")));
  function applyMode() {
    mdui.setTheme(modes[current]);
    toggle.icon = ["brightness_auto", "light_mode", "dark_mode"][current];
    toggle.title = labels[current] + "，点击切换到" + labels[(current + 1) % modes.length];
    toggle.setAttribute("aria-label", toggle.title);
  }
  toggle.onclick = () => {
    current = (current + 1) % modes.length;
    applyMode();
    save("theme", modes[current]);
    showSnackbar("外观已设为" + labels[current]);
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
