/**
 * MeetScribe Background Service Worker
 */
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === "MEETING_ENDED") {
    chrome.storage.local.get(["sessionId", "apiBase"], async (data) => {
      if (!data.sessionId) return;
      // Trigger summarization
      try {
        await fetch(`${data.apiBase || "https://meetscribe.vercel.app"}/api/sessions/${data.sessionId}/summarize`, {
          method: "POST", credentials: "include",
        });
        chrome.notifications.create({
          type: "basic", iconUrl: "icons/icon48.png",
          title: "MeetScribe", message: "✅ Your meeting summary is ready!",
        });
      } catch (e) {
        console.error("[MeetScribe BG] Summarize failed", e);
      }
    });
  }
});
EOF




