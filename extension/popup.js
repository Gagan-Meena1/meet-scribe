const sessionIdInput = document.getElementById("sessionId");
const apiBaseInput = document.getElementById("apiBase");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const statusBox = document.getElementById("statusBox");
const statusDot = document.getElementById("statusDot");

// Load saved values
chrome.storage.local.get(["sessionId", "apiBase", "capturing"], (data) => {
  if (data.sessionId) sessionIdInput.value = data.sessionId;
  if (data.apiBase) apiBaseInput.value = data.apiBase;
  if (data.capturing) setActive(true);
});

startBtn.addEventListener("click", () => {
  const sessionId = sessionIdInput.value.trim();
  const apiBase = apiBaseInput.value.trim() || "https://meetscribe.vercel.app";
  if (!sessionId) { statusBox.textContent = "Please paste your Session ID"; return; }

  chrome.storage.local.set({ sessionId, apiBase, capturing: true });

  // Send message to content script in active Meet tab
  chrome.tabs.query({ url: "https://meet.google.com/*" }, (tabs) => {
    if (!tabs.length) {
      statusBox.textContent = "⚠️ No Google Meet tab found. Open your Meet first.";
      return;
    }
    chrome.tabs.sendMessage(tabs[0].id, { type: "SET_SESSION", sessionId, apiBase });
    setActive(true);
  });
});

stopBtn.addEventListener("click", () => {
  chrome.storage.local.get(["sessionId", "apiBase"], (data) => {
    chrome.tabs.query({ url: "https://meet.google.com/*" }, (tabs) => {
      if (tabs.length) {
        chrome.tabs.sendMessage(tabs[0].id, { type: "STOP_SESSION", apiBase: data.apiBase });
      }
      // Trigger summarize
      fetch(`${data.apiBase || "https://meetscribe.vercel.app"}/api/sessions/${data.sessionId}/summarize`, {
        method: "POST", credentials: "include",
      }).then(() => {
        statusBox.textContent = "✅ Summary generated! Check your dashboard.";
      }).catch(() => {
        statusBox.textContent = "Summary triggered — check dashboard.";
      });
    });
    chrome.storage.local.set({ capturing: false });
    setActive(false);
  });
});

function setActive(active) {
  startBtn.style.display = active ? "none" : "block";
  stopBtn.style.display = active ? "block" : "none";
  statusDot.className = active ? "dot active" : "dot";
  statusBox.className = active ? "status active" : "status";
  statusBox.textContent = active ? "🔴 Capturing captions…" : "Not active. Paste your session ID and start.";
}