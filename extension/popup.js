const EVENT_STORAGE_KEY = "taintlockEvents";
const siteHeading = document.querySelector("#site-heading");
const siteDescription = document.querySelector("#site-description");
const siteButton = document.querySelector("#site-access-button");
const siteStatus = document.querySelector("#site-status");
const list = document.querySelector("#event-list");
const emptyState = document.querySelector("#empty-state");
const countLabel = document.querySelector("#event-count");

let activeTabId;
let activeSite;

const getSite = (url) => {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    if (parsed.hostname === "chromewebstore.google.com" ||
        (parsed.hostname === "chrome.google.com" && parsed.pathname.startsWith("/webstore"))) return null;
    return {
      hostname: parsed.hostname,
      originPattern: `${parsed.protocol}//${parsed.hostname}/*`
    };
  } catch {
    return null;
  }
};

const getScriptId = (originPattern) => {
  let hash = 2166136261;
  for (let index = 0; index < originPattern.length; index += 1) {
    hash ^= originPattern.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `taintlock-site-${(hash >>> 0).toString(16)}`;
};

const setSiteStatus = (message, isError = false) => {
  siteStatus.textContent = message;
  siteStatus.dataset.kind = isError ? "error" : "info";
};

const updateSiteControl = async () => {
  const currentWindowTabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const [tab] = currentWindowTabs.length
    ? currentWindowTabs
    : await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  activeTabId = tab?.id;
  activeSite = getSite(tab?.url || tab?.pendingUrl);
  siteButton.disabled = !activeSite || !Number.isInteger(activeTabId);
  siteStatus.textContent = "";

  if (!activeSite) {
    const hasUrl = Boolean(tab?.url || tab?.pendingUrl);
    siteHeading.textContent = hasUrl ? "This page is unavailable" : "Could not read the active tab";
    siteDescription.textContent = hasUrl
      ? "Open a regular HTTP or HTTPS website to manage its protection."
      : "Close this popup, reload TaintLock in chrome://extensions, then open it again from your website tab.";
    siteButton.textContent = "Unavailable on this page";
    siteButton.disabled = true;
    return;
  }

  siteHeading.textContent = activeSite.hostname;
  siteDescription.textContent = "TaintLock checks supported form submissions on this site only.";
  const scriptId = getScriptId(activeSite.originPattern);
  const [hasAccess, scripts] = await Promise.all([
    chrome.permissions.contains({ origins: [activeSite.originPattern] }),
    chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] })
  ]);
  const isEnabled = hasAccess && scripts.length > 0;
  siteButton.textContent = isEnabled ? "Remove access from this site" : "Enable protection on this site";
  siteButton.dataset.mode = isEnabled ? "disable" : "enable";
};

const enableCurrentSite = async () => {
  if (!activeSite || !Number.isInteger(activeTabId)) return;
  setSiteStatus("Requesting access for this site…");

  try {
    const granted = await chrome.permissions.request({ origins: [activeSite.originPattern] });
    if (!granted) {
      setSiteStatus("Site access was not granted. TaintLock remains off here.", true);
      return;
    }

    const scriptId = getScriptId(activeSite.originPattern);
    const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
    if (!scripts.length) {
      await chrome.scripting.registerContentScripts([{
        id: scriptId,
        matches: [activeSite.originPattern],
        js: ["content.js"],
        runAt: "document_idle",
        persistAcrossSessions: true
      }]);
    }

    await chrome.scripting.executeScript({ target: { tabId: activeTabId }, files: ["content.js"] });
  } catch {
    setSiteStatus("Chrome could not start protection here. Try a regular website tab.", true);
    await updateSiteControl();
    return;
  }

  await updateSiteControl();
  setSiteStatus("Protection is on for this site. Form values stay in the page.");
};

const disableCurrentSite = async () => {
  if (!activeSite) return;
  const scriptId = getScriptId(activeSite.originPattern);
  try {
    const tabs = await chrome.tabs.query({ url: activeSite.originPattern });
    await Promise.all(tabs.filter((tab) => Number.isInteger(tab.id)).map((tab) =>
      chrome.tabs.sendMessage(tab.id, { type: "TAINTLOCK_SET_ENABLED", enabled: false }).catch(() => {})
    ));
  } catch {
    // Access removal still proceeds if a tab no longer has an active content script.
  }
  try {
    await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
  } catch {
    // The registration may already have been removed.
  }
  await chrome.permissions.remove({ origins: [activeSite.originPattern] });
  await updateSiteControl();
  setSiteStatus("TaintLock no longer has access to this site.");
};

const formatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
};

const renderEvents = (events) => {
  list.replaceChildren();
  const safeEvents = Array.isArray(events) ? events.slice(0, 10) : [];
  emptyState.hidden = safeEvents.length > 0;
  countLabel.textContent = `${safeEvents.length} ${safeEvents.length === 1 ? "event" : "events"}`;

  for (const event of safeEvents) {
    const item = document.createElement("li");
    item.className = "event";
    const top = document.createElement("div");
    top.className = "event-top";
    const title = document.createElement("span");
    title.className = "event-title";
    title.textContent = event.signals?.length ? event.signals.join(" · ") : "No supported pattern";
    const risk = document.createElement("span");
    risk.className = "event-risk";
    risk.textContent = event.risk || "low";
    const meta = document.createElement("p");
    meta.className = "event-meta";
    const action = { allowed: "Allowed", masked: "Masked then submitted", blocked: "Blocked" }[event.decision] || "Reviewed";
    meta.textContent = `${action} · ${event.source || "Website"} → ${event.destination || "unknown"} · ${formatTime(event.occurredAt)}`;
    top.append(title, risk);
    item.append(top, meta);
    list.append(item);
  }
};

siteButton.addEventListener("click", async () => {
  if (siteButton.dataset.mode === "disable") await disableCurrentSite();
  else await enableCurrentSite();
});

chrome.storage.local.get(EVENT_STORAGE_KEY).then((stored) => renderEvents(stored[EVENT_STORAGE_KEY]));
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[EVENT_STORAGE_KEY]) renderEvents(changes[EVENT_STORAGE_KEY].newValue);
});

updateSiteControl().catch(() => {
  siteHeading.textContent = "Could not read this tab";
  siteDescription.textContent = "Open an HTTP or HTTPS site and reopen the TaintLock popup.";
  siteButton.textContent = "Unavailable on this page";
  siteButton.disabled = true;
});
