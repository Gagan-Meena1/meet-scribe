chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "SEND_CHUNKS") {
    (async () => {
      const { chunks, sessionId, apiBase } = msg;
      const failed = [];

      for (const chunk of chunks) {
        try {
          const res = await fetch(`${apiBase}/api/sessions/${sessionId}/chunks`, {
            
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(chunk),
          });
          if (!res.ok) { failed.push(chunk); break; }
        } catch (e) {
          console.error("[MeetScribe BG] Fetch failed:", e.message);
          failed.push(chunk); break;
        }
      }

      sendResponse({ ok: failed.length === 0, failed });
    })();
    return true; // keep channel open for async response
  }

  if (msg.type === "MEETING_ENDED") {
    chrome.storage.local.get(["sessionId", "apiBase"], async (data) => {
      if (!data.sessionId) return;
      try {
        await fetch(`${data.apiBase || "https://meet-scribe-1gmw.vercel.app"}/api/sessions/${data.sessionId}/summarize`, {
          method: "POST",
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