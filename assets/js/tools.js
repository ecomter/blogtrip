const { showSnackbar } = window.SiteUI;
const mode = document.getElementById("tool-mode");
const algorithm = document.getElementById("algorithm");
const options = document.getElementById("hash-options");
const input = document.getElementById("tool-input");
const key = document.getElementById("tool-key");
const run = document.getElementById("run-tool");
const output = document.getElementById("tool-output");
const result = document.getElementById("tool-result");
const error = document.getElementById("tool-error");
const labels = {
  hash: ["原文", "计算哈希", "tag"],
  encrypt: ["明文", "加密", "lock"],
  decrypt: ["密文（十六进制）", "解密", "lock_open"]
};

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


let revision = 0;
function resetResult() {
  revision++;
  error.hidden = true;
  output.hidden = true;
  result.textContent = "";
}

function updateMode() {
  const hash = mode.value === "hash";
  if (!hash && !output.hidden && key.value) {
    input.value = result.textContent;
  }
  resetResult();
  options.hidden = !hash;
  key.hidden = hash;
  if (hash) key.value = "";
  const [label, action, icon] = labels[mode.value];
  input.label = label;
  run.textContent = action;
  run.icon = icon;
}

function warn(message, field) {
  error.textContent = message;
  error.hidden = false;
  field?.focus();
}

mode.addEventListener("change", updateMode);
algorithm.addEventListener("change", resetResult);
input.addEventListener("input", resetResult);
key.addEventListener("input", resetResult);
updateMode();

run.addEventListener("click", async () => {
  resetResult();
  const current = revision;
  const text = input.value;
  const action = mode.value;
  const hash = algorithm.value;
  const decrypt = action === "decrypt";
  if (!text) return warn("请先输入" + labels[action][0], input);
  if (decrypt && (!/^[0-9a-f]+$/i.test(text) || text.length % 32 !== 0)) {
    return warn("密文应为十六进制，长度为 32 的倍数。", input);
  }
  let secret = key.value;
  if (action !== "hash") {
    if (!/^[\x20-\x7e]{16}$/.test(secret) && !/^[a-f0-9]{32}$/i.test(secret)) {
      return warn("请输入 16 个可打印 ASCII 字符或 32 位十六进制密钥。", key);
    }
    // Retain the original interpretation of 16-character hex keys for existing ciphertext.
    secret = /^[a-f0-9]+$/i.test(secret)
      ? secret.padEnd(32, "0")
      : Array.from(secret, ch => ch.charCodeAt(0).toString(16)).join("");
  }
  run.loading = true;
  try {
    const useCryptoJS = action === "hash" && hash !== "SM3";
    await (useCryptoJS ? ensureCryptoJS() : ensureSmCrypto());
    if (current !== revision) return;
    let caption;
    if (action === "hash") {
      result.textContent = useCryptoJS ? CryptoJS[hash](text).toString() : smCrypto.sm3(text);
      caption = (hash === "SHA256" ? "SHA-256" : hash) + " 摘要";
    } else {
      const value = smCrypto.sm4[action](text, secret);
      if (decrypt && !value) return warn("未得到明文，请检查密文和密钥。");
      result.textContent = value;
      caption = decrypt ? "解密后的明文" : "密文（十六进制）";
    }
    document.getElementById("result-label").textContent = caption;
    output.hidden = false;
  } catch (e) {
    if (current === revision) warn(e.message?.startsWith("加载失败") ? "组件加载失败，请重试。" : "处理失败，请检查输入内容和密钥。");
  } finally {
    run.loading = false;
  }
});

document.getElementById("clear-tool").onclick = () => {
  input.value = "";
  key.value = "";
  resetResult();
  input.focus();
};
document.getElementById("copy-result").onclick = async () => {
  try {
    await navigator.clipboard.writeText(result.textContent);
    showSnackbar("已复制结果");
  } catch {
    showSnackbar("无法访问剪贴板，请手动复制。");
  }
};

if (document.documentElement.classList.contains("embedded") && window.frameElement) {
  const panel = document.querySelector(".tools");
  new ResizeObserver(() => {
    window.frameElement.style.height = (Math.ceil(panel.getBoundingClientRect().height) + 2) + "px";
  }).observe(panel);

}
