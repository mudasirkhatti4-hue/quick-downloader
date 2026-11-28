const urlInput = document.getElementById("urlInput");
const clearBtn = document.getElementById("clearBtn");
const pasteBtn = document.getElementById("pasteBtn");
const analyzeBtn = document.getElementById("analyzeBtn");

const livePlatformRow = document.getElementById("livePlatformRow");
const livePlatformBadge = document.getElementById("livePlatformBadge");
const livePlatformHint = document.getElementById("livePlatformHint");

const loadingBox = document.getElementById("loadingBox");
const errorBox = document.getElementById("errorBox");
const errorTitle = document.getElementById("errorTitle");
const errorMessage = document.getElementById("errorMessage");

const resultPanel = document.getElementById("resultPanel");
const mediaThumb = document.getElementById("mediaThumb");
const thumbFallback = document.getElementById("thumbFallback");
const mediaDuration = document.getElementById("mediaDuration");
const mediaPlatformTag = document.getElementById("mediaPlatformTag");
const mediaTitle = document.getElementById("mediaTitle");
const mediaSourceText = document.getElementById("mediaSourceText");
const optionsCount = document.getElementById("optionsCount");
const optionsList = document.getElementById("optionsList");

const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const serverStatusBadge = document.getElementById("serverStatusBadge");
const serverStatusText = document.getElementById("serverStatusText");
const toastEl = document.getElementById("toast");

const HISTORY_KEY = "quick_downloader_web_history";
const THEME_KEY = "quick_downloader_web_theme";

let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3200);
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "Size auto";
  const kb = 1024;
  const mb = kb * 1024;
  const gb = mb * 1024;
  if (bytes >= gb) return `${(bytes / gb).toFixed(2)} GB`;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)} MB`;
  if (bytes >= kb) return `${Math.round(bytes / kb)} KB`;
  return `${bytes} B`;
}

function formatDuration(sec) {
  if (!sec || sec <= 0) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function detectPlatform(rawUrl) {
  const value = rawUrl.trim();
  if (!value) return null;
  let parsed;
  try {
    parsed = new URL(value.startsWith("http") ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (/\.(mp4|webm|mkv|mp3|m4a|pdf|zip)(\?|$)/i.test(parsed.pathname)) {
    return { name: "Direct Media File", hint: "Streams directly at original quality." };
  }
  if (host.includes("youtube.com") || host.includes("youtu.be")) return { name: "YouTube", hint: "Video & Audio formats ready." };
  if (host.includes("instagram.com") || host.includes("instagr.am")) return { name: "Instagram", hint: "Public Reels & Video extraction." };
  if (host.includes("tiktok.com")) return { name: "TikTok", hint: "HD clip extraction." };
  if (host.includes("facebook.com") || host.includes("fb.watch")) return { name: "Facebook", hint: "Public video extraction." };
  if (host.includes("x.com") || host.includes("twitter.com")) return { name: "X (Twitter)", hint: "Public video post." };
  if (host.includes("reddit.com") || host.includes("redd.it")) return { name: "Reddit", hint: "Hosted video extraction." };
  if (host.includes("vimeo.com")) return { name: "Vimeo", hint: "Public HD stream." };
  if (host.includes("dailymotion.com") || host.includes("dai.ly")) return { name: "Dailymotion", hint: "Public stream." };
  return { name: "Web URL", hint: "Will inspect server headers & video streams." };
}

function updateLiveDetection() {
  const val = urlInput.value.trim();
  clearBtn.classList.toggle("hidden", !val);
  const detected = detectPlatform(val);
  if (detected) {
    livePlatformBadge.textContent = detected.name;
    livePlatformHint.textContent = detected.hint;
    livePlatformRow.classList.remove("hidden");
  } else {
    livePlatformRow.classList.add("hidden");
  }
}

async function checkServerHealth() {
  try {
    const res = await fetch("/api/v1/health");
    if (res.ok) {
      serverStatusBadge.className = "status-pill online";
      serverStatusText.textContent = "Engine Online";
      return;
    }
  } catch {}
  serverStatusBadge.className = "status-pill offline";
  serverStatusText.textContent = "Engine Offline";
}

function setLoading(isLoading) {
  analyzeBtn.disabled = isLoading;
  loadingBox.classList.toggle("hidden", !isLoading);
  if (isLoading) {
    errorBox.classList.add("hidden");
    resultPanel.classList.add("hidden");
  }
}

function showError(title, msg) {
  errorTitle.textContent = title;
  errorMessage.textContent = msg;
  errorBox.classList.remove("hidden");
  resultPanel.classList.add("hidden");
}

function renderResult(data, sourceUrl) {
  errorBox.classList.add("hidden");
  resultPanel.classList.remove("hidden");

  mediaPlatformTag.textContent = data.platformName || "Media";
  mediaTitle.textContent = data.title || "Downloaded Media";
  mediaSourceText.textContent = sourceUrl;

  if (data.thumbnailUrl) {
    mediaThumb.src = data.thumbnailUrl;
    mediaThumb.classList.remove("hidden");
    thumbFallback.classList.add("hidden");
  } else {
    mediaThumb.classList.add("hidden");
    thumbFallback.classList.remove("hidden");
  }

  const dur = formatDuration(data.durationSeconds);
  if (dur) {
    mediaDuration.textContent = dur;
    mediaDuration.classList.remove("hidden");
  } else {
    mediaDuration.classList.add("hidden");
  }

  const options = data.options || [];
  optionsCount.textContent = `${options.length} ${options.length === 1 ? "option" : "options"}`;
  optionsList.innerHTML = "";

  options.forEach((opt) => {
    const card = document.createElement("div");
    card.className = "option-card";

    const info = document.createElement("div");
    const titleEl = document.createElement("div");
    titleEl.className = "option-title";
    titleEl.textContent = opt.label || opt.resolution || "Download";

    const metaEl = document.createElement("div");
    metaEl.className = "option-meta";
    metaEl.textContent = `${(opt.extension || "mp4").toUpperCase()} • ${formatBytes(opt.estimatedSizeBytes)}`;

    info.appendChild(titleEl);
    info.appendChild(metaEl);

    const dlBtn = document.createElement("a");
    dlBtn.className = "btn btn-gradient dl-link-btn";
    dlBtn.href = `${opt.downloadUrl}?download=1`;
    dlBtn.textContent = "Download";
    dlBtn.addEventListener("click", () => {
      saveHistoryItem({
        title: data.title,
        url: sourceUrl,
        platform: data.platformName || "Media",
        quality: opt.label,
        time: new Date().toLocaleString(),
      });
      showToast(`Starting download: ${opt.label}`);
    });

    card.appendChild(info);
    card.appendChild(dlBtn);
    optionsList.appendChild(card);
  });
}

async function analyzeUrl() {
  let raw = urlInput.value.trim();
  if (!raw) {
    showError("Link Required", "Please paste a video URL first.");
    return;
  }
  if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
    urlInput.value = raw;
  }

  setLoading(true);
  try {
    const res = await fetch("/api/v1/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: raw, platform: "PUBLIC_WEB" }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok || data.error || !data.options || data.options.length === 0) {
      showError(data.title || "Could Not Extract Video", data.error || "No downloadable formats found for this link.");
      return;
    }

    renderResult(data, raw);
  } catch {
    setLoading(false);
    showError("Server Unreachable", "Make sure QuickDownloaderBackend server is running.");
  }
}

/* History (localStorage) */
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveHistoryItem(item) {
  const list = loadHistory().filter((x) => x.url !== item.url);
  list.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 15)));
  renderHistory();
}

function renderHistory() {
  const list = loadHistory();
  historyList.innerHTML = "";
  if (list.length === 0) {
    historyList.innerHTML = `<div class="history-item"><span class="muted">No downloads in browser history yet.</span></div>`;
    return;
  }

  list.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const info = document.createElement("div");
    info.className = "history-info";

    const t = document.createElement("div");
    t.className = "history-title";
    t.textContent = item.title;

    const m = document.createElement("div");
    m.className = "history-meta";
    m.textContent = `${item.platform} • ${item.quality} • ${item.time}`;

    info.appendChild(t);
    info.appendChild(m);

    const btn = document.createElement("button");
    btn.className = "btn btn-outline btn-sm";
    btn.textContent = "Re-Analyze";
    btn.addEventListener("click", () => {
      urlInput.value = item.url;
      updateLiveDetection();
      window.scrollTo({ top: 0, behavior: "smooth" });
      analyzeUrl();
    });

    row.appendChild(info);
    row.appendChild(btn);
    historyList.appendChild(row);
  });
}

/* Theme */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggleBtn.textContent = theme === "dark" ? "🌙" : "☀️";
  localStorage.setItem(THEME_KEY, theme);
}

/* Event Listeners */
urlInput.addEventListener("input", updateLiveDetection);
urlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") analyzeUrl();
});

clearBtn.addEventListener("click", () => {
  urlInput.value = "";
  updateLiveDetection();
  errorBox.classList.add("hidden");
  resultPanel.classList.add("hidden");
  urlInput.focus();
});

pasteBtn.addEventListener("click", async () => {
  try {
    const clip = await navigator.clipboard.readText();
    if (clip && clip.trim()) {
      urlInput.value = clip.trim();
      updateLiveDetection();
      showToast("Link pasted from clipboard.");
    } else {
      showToast("Clipboard is empty.");
    }
  } catch {
    showToast("Press Ctrl + V inside the input box to paste.");
  }
});

analyzeBtn.addEventListener("click", analyzeUrl);

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
  showToast("Browser history cleared.");
});

themeToggleBtn.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
});

/* Init */
applyTheme(localStorage.getItem(THEME_KEY) || "dark");
renderHistory();
checkServerHealth();