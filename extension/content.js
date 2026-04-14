/**
 * MeetScribe Content Script
 * Injected into meet.google.com
 * Waits for session ID from popup before capturing anything
 */

let sessionId = null;
let apiBase = "http://localhost:3000";
let sequenceNo = 0;
let lastText = "";
let sendBuffer = [];
let sendTimer = null;
let observer = null;

// Caption selectors - try multiple since Google changes these
const CAPTION_SELECTORS = [
  '[jsname="tgaKEf"]',
  '.a4cQT',
  '.TBMuR',
  '[class*="caption"]',
  '.CNusmb',
  '[data-message-text]',
];

// ── Listen for messages from popup ───────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "PING") {
    sendResponse({ alive: true });
    return true;
  }

  if (msg.type === "SET_SESSION") {
    sessionId = msg.sessionId;
    apiBase = msg.apiBase || "http://localhost:3000";
    console.log("[MeetScribe] Session set:", sessionId, "API:", apiBase);
    startCapturing();
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === "STOP_SESSION") {
    stopCapturing();
    flushBuffer().then(() => {
      sendResponse({ ok: true, chunks: sequenceNo });
    });
    return true; // async response
  }

  if (msg.type === "GET_STATUS") {
    sendResponse({ active: !!observer, chunks: sequenceNo, sessionId });
    return true;
  }
});

// ── Core capture logic ────────────────────────────────────────────────────────
function startCapturing() {
  if (observer) {
    console.log("[MeetScribe] Already capturing");
    return;
  }
  console.log("[MeetScribe] Starting caption capture...");

  observer = new MutationObserver(() => {
    const text = extractCaptionText();
    if (!text || text === lastText || text.trim().length < 3) return;
    lastText = text;
    const speaker = extractSpeaker();
    sendBuffer.push({ content: text, speaker: speaker || null, sequenceNo: sequenceNo++ });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  // Flush buffer every 8 seconds
  sendTimer = setInterval(flushBuffer, 8000);
  console.log("[MeetScribe] Capture started. Listening for captions...");
}

function stopCapturing() {
  if (observer) { observer.disconnect(); observer = null; }
  if (sendTimer) { clearInterval(sendTimer); sendTimer = null; }
  console.log("[MeetScribe] Capture stopped. Total chunks:", sequenceNo);
}

function extractCaptionText() {
  for (const selector of CAPTION_SELECTORS) {
    try {
      const els = document.querySelectorAll(selector);
      if (els.length > 0) {
        const text = Array.from(els).map(el => el.textContent?.trim()).filter(Boolean).join(" ");
        if (text) return text;
      }
    } catch {}
  }
  return null;
}

function extractSpeaker() {
  const selectors = ['[jsname="r4nke"]', '.zs7s8d', '.KF4T6b', '[data-sender-name]'];
  for (const sel of selectors) {
    try {
      const el = document.querySelector(sel);
      if (el?.textContent?.trim()) return el.textContent.trim();
    } catch {}
  }
  return null;
}

async function flushBuffer() {
  if (!sendBuffer.length || !sessionId) return;
  const toSend = [...sendBuffer];
  sendBuffer = [];

  chrome.runtime.sendMessage({
    type: "SEND_CHUNKS",
    chunks: toSend,
    sessionId,
    apiBase,
  }, (response) => {
    if (!response?.ok) {
      // re-queue failed chunks
      sendBuffer.unshift(...toSend);
    }
  });
}