/**
 * MeetScribe Content Script
 * Injected into meet.google.com
 */

let sessionId = null;
let apiBase = "https://meet-scribe-1gmw.vercel.app" || "http://localhost:3000";
let sequenceNo = 0;
let lastText = "";
let sendBuffer = [];
let sendTimer = null;
let observer = null;

// ✅ CONFIRMED April 2026 — .ygicle is the actual spoken caption text
const CAPTION_SELECTORS = [
  '.ygicle',           // ✅ confirmed: actual spoken words div
  '.VbkSUe',          // same element, alternate class
];

const SPEAKER_SELECTORS = [
  '.NWpY1d',          // ✅ confirmed: speaker name
  '.zs7s8d',
  '.KF4T6b',
];

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "PING") { sendResponse({ alive: true }); return true; }
  if (msg.type === "SET_SESSION") {
    sessionId = msg.sessionId;
    apiBase = msg.apiBase || "http://localhost:3000";
    console.log("[MeetScribe] Session set:", sessionId);
    startCapturing();
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === "STOP_SESSION") {
    stopCapturing();
    flushBuffer().then(() => sendResponse({ ok: true, chunks: sequenceNo }));
    return true;
  }
  if (msg.type === "GET_STATUS") {
    sendResponse({ active: !!observer, chunks: sequenceNo, sessionId });
    return true;
  }
});

function startCapturing() {
  if (observer) return;
  console.log("[MeetScribe] Starting...");

  observer = new MutationObserver(() => {
    const text = extractCaptionText();
    if (!text || text === lastText || text.trim().length < 2) return;
    lastText = text;
    const speaker = extractSpeaker();
    console.log("[MeetScribe] Captured:", speaker, "->", text);
    sendBuffer.push({ content: text, speaker: speaker || null, sequenceNo: sequenceNo++ });
  });

  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  sendTimer = setInterval(flushBuffer, 8000);
  console.log("[MeetScribe] Listening for captions...");
}

function stopCapturing() {
  if (observer) { observer.disconnect(); observer = null; }
  if (sendTimer) { clearInterval(sendTimer); sendTimer = null; }
}

function extractCaptionText() {
  for (const selector of CAPTION_SELECTORS) {
    try {
      const els = document.querySelectorAll(selector);
      if (els.length > 0) {
        const text = Array.from(els)
          .map(el => el.textContent?.trim())
          .filter(t => t && t.length > 1)
          .join(" ");
        if (text) return text;
      }
    } catch {}
  }
  return null;
}

function extractSpeaker() {
  for (const sel of SPEAKER_SELECTORS) {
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
  chrome.runtime.sendMessage({ type: "SEND_CHUNKS", chunks: toSend, sessionId, apiBase }, (response) => {
    if (!response?.ok) sendBuffer.unshift(...toSend);
  });
}