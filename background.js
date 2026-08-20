// No network requests or content scripts are used by this extension.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "healthCheck") {
    sendResponse({ ok: true, localOnly: true });
  }
});