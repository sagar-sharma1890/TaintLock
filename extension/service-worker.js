const EVENT_STORAGE_KEY = "taintlockEvents";
const ALLOWED_SIGNALS = new Set(["Email", "Phone", "API key"]);
const ALLOWED_RISKS = new Set(["low", "medium", "high", "critical"]);
const ALLOWED_DECISIONS = new Set(["allowed", "masked", "blocked"]);
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "TAINTLOCK_EVENT" || sender.id !== chrome.runtime.id || !sender.url) return;

  let senderUrl;
  try {
    senderUrl = new URL(sender.url);
  } catch {
    return;
  }

  if (!["http:", "https:"].includes(senderUrl.protocol)) return;

  const summary = message.summary || {};
  let destination = senderUrl.hostname;
  if (typeof summary.destination === "string") {
    try {
      destination = new URL(`https://${summary.destination}`).hostname || destination;
    } catch {
      destination = senderUrl.hostname;
    }
  }
  const event = {
    id: crypto.randomUUID(),
    occurredAt: new Date().toISOString(),
    signals: Array.isArray(summary.signals)
      ? [...new Set(summary.signals.filter((signal) => ALLOWED_SIGNALS.has(signal)))].slice(0, 3)
      : [],
    risk: ALLOWED_RISKS.has(summary.risk) ? summary.risk : "low",
    decision: ALLOWED_DECISIONS.has(summary.decision) ? summary.decision : "blocked",
    source: senderUrl.hostname,
    action: "Form submit",
    destination: destination.slice(0, 253)
  };

  chrome.storage.local.get(EVENT_STORAGE_KEY).then((stored) => {
    const previous = Array.isArray(stored[EVENT_STORAGE_KEY]) ? stored[EVENT_STORAGE_KEY] : [];
    return chrome.storage.local.set({ [EVENT_STORAGE_KEY]: [event, ...previous].slice(0, 20) });
  }).then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
  return true;
});
