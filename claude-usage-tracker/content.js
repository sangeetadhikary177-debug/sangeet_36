// Claude Usage Tracker - content script (runs on claude.ai pages only)
//
// Three independent jobs:
//   1. Heartbeat while the tab is visible & focused -> background turns
//      elapsed time into "time spent" for today.
//   2. Best-effort detection of a sent message (Enter-to-send or clicking
//      the send button), verified by checking the composer actually cleared.
//   3. Detect SPA navigation into a conversation (/chat/<id>) to count
//      distinct conversations touched per day.
//
// Claude.ai's class names are generated/obfuscated and change often, so this
// deliberately avoids relying on any of them. It only uses stable, generic
// signals (contenteditable, aria-label, URL shape) that are unlikely to
// break on a redesign. If the send-detection heuristic ever stops matching,
// time tracking (job 1) keeps working regardless.

function safeSendMessage(payload) {
  try {
    chrome.runtime.sendMessage(payload, () => {
      // Swallow "Receiving end does not exist" style errors, e.g. right
      // after an extension reload while an old content script is still
      // attached to the page.
      void chrome.runtime.lastError;
    });
  } catch (_err) {
    // Extension context can be invalidated (e.g. during an update); ignore.
  }
}

// ---- 1. Heartbeat / active-time tracking -----------------------------

const HEARTBEAT_INTERVAL_MS = 10000;

function isPageActive() {
  return document.visibilityState === "visible" && document.hasFocus();
}

function sendHeartbeatIfActive() {
  if (isPageActive()) {
    safeSendMessage({ type: "heartbeat" });
  }
}

setInterval(sendHeartbeatIfActive, HEARTBEAT_INTERVAL_MS);
document.addEventListener("visibilitychange", sendHeartbeatIfActive);
window.addEventListener("focus", sendHeartbeatIfActive);
sendHeartbeatIfActive();

// ---- 2. Message-sent detection ----------------------------------------

function getComposer() {
  const candidates = document.querySelectorAll('div[contenteditable="true"]');
  for (const el of candidates) {
    if (el.offsetParent !== null) return el; // first visible one
  }
  return candidates[0] || null;
}

function composerText(el) {
  return el ? el.innerText.trim() : "";
}

let pendingSendCheck = false;

function verifyAndRecordSend(textBefore) {
  if (pendingSendCheck || !textBefore) return;
  pendingSendCheck = true;
  setTimeout(() => {
    pendingSendCheck = false;
    const composer = getComposer();
    const textAfter = composerText(composer);
    // A real send clears the composer; a plain newline (Shift+Enter) or a
    // no-op click would leave text in place.
    if (textAfter.length === 0) {
      safeSendMessage({ type: "messageSent" });
    }
  }, 500);
}

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    const composer = getComposer();
    if (!composer || !composer.contains(document.activeElement)) return;
    verifyAndRecordSend(composerText(composer));
  },
  true
);

document.addEventListener(
  "click",
  (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const label = (button.getAttribute("aria-label") || button.textContent || "").trim();
    if (!/send/i.test(label)) return;
    const composer = getComposer();
    verifyAndRecordSend(composerText(composer));
  },
  true
);

// ---- 3. Conversation-visit detection -----------------------------------

function currentConversationId() {
  const match = location.pathname.match(/\/chat\/([a-f0-9-]{8,})/i);
  return match ? match[1] : null;
}

let lastConversationId = null;
function checkConversation() {
  const id = currentConversationId();
  if (id && id !== lastConversationId) {
    lastConversationId = id;
    safeSendMessage({ type: "conversationVisited", id });
  }
}

for (const fnName of ["pushState", "replaceState"]) {
  const original = history[fnName];
  history[fnName] = function patched(...args) {
    const result = original.apply(this, args);
    window.dispatchEvent(new Event("claude-usage-tracker:locationchange"));
    return result;
  };
}
window.addEventListener("popstate", () =>
  window.dispatchEvent(new Event("claude-usage-tracker:locationchange"))
);
window.addEventListener("claude-usage-tracker:locationchange", checkConversation);

checkConversation();
