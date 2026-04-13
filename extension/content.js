/**
 * MeetScribe Content Script
 * Runs inside meet.google.com — reads live captions from the DOM
 * and POSTs transcript chunks to the MeetScribe backend.
 */

const API_BASE = "https://meetscribe.vercel.app"; // update after deploy
const CAPTION_SELECTORS = [
  '[jsname="tgaKEf"]',           // Primary caption container
  '.a4cQT',                      // Alternative caption div
  '[data-message-text]',         // Data attribute approach
  '.CNusmb span',                // Span within caption bubble
];

let sessionId = null;
let sequenceNo = 0;
let lastText = "";
let sendBuffer = [];
let sendTimer = null;
let observer = null;
let startTime = Date.now();

// ── Init ──────────────────────────────────────────────────────────────────────
chrome.storage.local.get(["sessionId", "apiBase"], (data) => {
  if (!data.sessionId) {
    console.log("[MeetScribe] No session ID set. Open the extension popup.");
    return;
  }
  sessionId = data.sessionId;
  const base = data.apiBase || API_BASE;
  init(base);
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "SET_SESSION") {
    sessionId = msg.sessionId;
    init(msg.apiBase || API_BASE);
  }
  if (msg.type === "STOP_SESSION") {
    stopCapturing();
    flushBuffer(msg.apiBase || API_BASE);
  }
  if (msg.type === "GET_STATUS") {
    chrome.runtime.sendMessage({
      type: "STATUS",
      active: !!observer,
      chunks: sequenceNo,
      elapsed: Math.floor((Date.now() - startTime) / 1000),
    });
  }
});

// ── Core ──────────────────────────────────────────────────────────────────────
function init(apiBase) {
  console.log("[MeetScribe] Starting caption capture for session:", sessionId);
  startTime = Date.now();
  observeCaptions(apiBase);
  scheduleFlush(apiBase);
}

function observeCaptions(apiBase) {
  observer = new MutationObserver(() => {
    const text = extractCaptionText();
    if (text && text !== lastText && text.trim().length > 5) {
      lastText = text;
      const speaker = extractSpeaker();
      sendBuffer.push({ content: text, speaker, sequenceNo: sequenceNo++ });
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

function extractCaptionText() {
  for (const selector of CAPTION_SELECTORS) {
    const el = document.querySelector(selector);
    if (el && el.textContent?.trim()) return el.textContent.trim();
  }
  return null;
}

function extractSpeaker() {
  // Try to find speaker name near caption
  const speakerEl = document.querySelector('[jsname="r4nke"]') ||
                    document.querySelector('.zs7s8d') ||
                    document.querySelector('[data-sender-name]');
  return speakerEl?.textContent?.trim() || null;
}

function scheduleFlush(apiBase) {
  sendTimer = setInterval(() => flushBuffer(apiBase), 8000); // send every 8s
}

async function flushBuffer(apiBase) {
  if (!sendBuffer.length || !sessionId) return;
  const toSend = [...sendBuffer];
  sendBuffer = [];

  for (const chunk of toSend) {
    try {
      await fetch(`${apiBase}/api/sessions/${sessionId}/chunks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(chunk),
      });
    } catch (e) {
      console.warn("[MeetScribe] Failed to send chunk:", e);
      sendBuffer.unshift(chunk); // re-queue on failure
    }
  }
}

function stopCapturing() {
  if (observer) { observer.disconnect(); observer = null; }
  if (sendTimer) { clearInterval(sendTimer); sendTimer = null; }
}

// Auto-detect meeting end
const leaveButtonSelectors = ['[jsname="CQylAd"]', '[data-call-ended]'];
const leaveObserver = new MutationObserver(() => {
  const ended = leaveButtonSelectors.some(s => {
    const el = document.querySelector(s);
    return el && (el.getAttribute("aria-label") || "").toLowerCase().includes("left");
  });
  if (ended) {
    stopCapturing();
    chrome.runtime.sendMessage({ type: "MEETING_ENDED", sessionId, chunks: sequenceNo });
  }
});
leaveObserver.observe(document.body, { childList: true, subtree: true });