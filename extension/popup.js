const sessionIdInput = document.getElementById("sessionId");
const apiBaseInput   = document.getElementById("apiBase");
const startBtn       = document.getElementById("startBtn");
const stopBtn        = document.getElementById("stopBtn");
const statusBox      = document.getElementById("statusBox");
const liveBadge      = document.getElementById("liveBadge");
const chunksCounter  = document.getElementById("chunksCounter");
const chunkCount     = document.getElementById("chunkCount");

let chunkPollInterval = null;

// ── Load saved state ──────────────────────────────────────────────────────────
chrome.storage.local.get(["sessionId", "apiBase", "capturing"], (data) => {
  if (data.sessionId) sessionIdInput.value = data.sessionId;
  apiBaseInput.value = data.apiBase || "https://meet-scribe-1gmw.vercel.app";
  if (data.capturing) setActive(true);
});

// ── Start ─────────────────────────────────────────────────────────────────────
startBtn.addEventListener("click", async () => {
  const sessionId = sessionIdInput.value.trim();
  const apiBase   = apiBaseInput.value.trim() || "http://localhost:3000";

  if (!sessionId) {
    setStatus("⚠️ Please paste your Session ID first.", "error");
    return;
  }

  // Find the active Meet tab
  const tabs = await chrome.tabs.query({ url: "https://meet.google.com/*" });
  if (!tabs.length) {
    setStatus("⚠️ No Google Meet tab found. Open your meeting first, then click Start.", "error");
    return;
  }

  const tab = tabs[0];

  // Inject content script if not already there
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
  } catch {}

  // Send session to content script
  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "SET_SESSION",
      sessionId,
      apiBase,
    });

    if (response?.ok) {
      chrome.storage.local.set({ sessionId, apiBase, capturing: true });
      setActive(true);
      setStatus("🔴 Capturing captions from your meeting...\n\nSpeak naturally — chunks are sent every 8 seconds.", "active");
    }
  } catch (e) {
    setStatus("⚠️ Could not connect to Meet tab. Try refreshing the Meet page, then click Start again.", "error");
  }
});

// ── Stop ──────────────────────────────────────────────────────────────────────
stopBtn.addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ url: "https://meet.google.com/*" });
  const data = await chrome.storage.local.get(["sessionId", "apiBase"]);

  // Tell content script to stop
  if (tabs.length) {
    try {
      await chrome.tabs.sendMessage(tabs[0].id, { type: "STOP_SESSION" });
    } catch {}
  }

  // Trigger summarization
  setStatus("⚡ Generating AI summary with Gemini...", "active");
  try {
    const res = await fetch(`${data.apiBase}/api/sessions/${data.sessionId}/summarize`, {
      method: "POST",
    });
    if (res.ok) {
      setStatus("✅ Summary generated! Open the dashboard to view it.", "success");
    } else {
      setStatus("Summary request sent — check the dashboard in a few seconds.", "success");
    }
  } catch {
    setStatus("Summary triggered — check the dashboard.", "success");
  }

  chrome.storage.local.set({ capturing: false });
  setActive(false);
  if (chunkPollInterval) clearInterval(chunkPollInterval);
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function setActive(active) {
  startBtn.style.display = active ? "none" : "block";
  stopBtn.className = active ? "btn btn-stop show" : "btn btn-stop";
  liveBadge.className = active ? "live-badge show" : "live-badge";
  chunksCounter.style.display = active ? "block" : "none";

  if (active) {
    // Poll chunk count every 5s
    chunkPollInterval = setInterval(async () => {
      const tabs = await chrome.tabs.query({ url: "https://meet.google.com/*" });
      if (!tabs.length) return;
      try {
        const res = await chrome.tabs.sendMessage(tabs[0].id, { type: "GET_STATUS" });
        if (res?.chunks !== undefined) chunkCount.textContent = res.chunks;
      } catch {}
    }, 5000);
  } else {
    if (chunkPollInterval) clearInterval(chunkPollInterval);
  }
}

function setStatus(msg, type = "") {
  statusBox.textContent = msg;
  statusBox.className = "status-box" + (type ? " " + type : "");
}