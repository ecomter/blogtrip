let lastQuote;
function mountSiteContent() {
  const APP_CONFIG = window.SiteConfig;
  const { showSnackbar } = window.SiteUI;
  const quoteText = document.getElementById("card-quote-text");
  const author = document.getElementById("card-quote-author");
  const refresh = document.getElementById("btn-refresh-quote");

  const loading = document.getElementById("quote-loading");
  const copy = document.getElementById("btn-copy-quote");

  async function fetchQuote(reuse=false) {
    loading.hidden = false;
    quoteText.textContent = "";
    author.hidden = true;
    author.textContent = "";
    refresh.disabled = copy.disabled = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), APP_CONFIG.quoteTimeoutMs);
    try {
      let data = reuse && lastQuote?.until > Date.now() ? lastQuote.data : null;
      if (!data) {
        const response = await fetch(APP_CONFIG.quoteApi, {
          signal: controller.signal,
          cache: "no-store"
        });
        if (!response.ok) throw new Error();
        data = await response.json();
        if (typeof data.hitokoto !== "string" || !data.hitokoto.trim()) throw new Error();
        lastQuote = {data, until: Date.now()+60000};
      }
      quoteText.textContent = data.hitokoto.trim();
      author.textContent = (data.from_who || "") + (data.from ? "《" + data.from + "》" : "");
      author.hidden = !author.textContent;
      copy.disabled = false;
    } catch {
      quoteText.textContent = "暂时无法获取一言，点击刷新重试。";
    } finally {
      clearTimeout(timeout);
      loading.hidden = true;
      refresh.disabled = false;
      refresh.title = copy.disabled ? "重试" : "换一句";
      refresh.setAttribute("aria-label", refresh.title);
    }
  }

  if (refresh && copy) {
    refresh.onclick = () => fetchQuote();
    copy.onclick = async () => {
      try {
        const source = author.hidden ? "" : " — " + author.textContent;
        await navigator.clipboard.writeText(quoteText.textContent + source);
        showSnackbar("一言已复制");
      } catch {
        showSnackbar("无法访问剪贴板，请手动复制");
      }
    };

    // Give the homepage a paint after its startup indicator is removed.
    const startQuote = () => {
      requestAnimationFrame(() => requestAnimationFrame(()=>{ if (refresh.isConnected) fetchQuote(true); }));
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startQuote, {once:true});
    else startQuote();
  }

  const toolFrame = document.querySelector("#tool-frame");
  const toolStatus = document.querySelector("#tool-status");
  if (toolFrame && toolStatus) {
    const toolTimeout = setTimeout(() => {
      toolStatus.querySelector("mdui-circular-progress").hidden = true;
      toolStatus.querySelector("span").hidden = false;
    }, 8000);
    function revealTools() {
      if (location.protocol !== "file:" && !toolFrame.contentDocument?.querySelector(".embedded")) return;
      clearTimeout(toolTimeout);
      toolStatus.hidden = true;
      toolFrame.classList.add("ready");
    }
    toolFrame.addEventListener("load", revealTools);
    if (toolFrame.contentDocument?.readyState === "complete") revealTools();
  }
}
mountSiteContent();
