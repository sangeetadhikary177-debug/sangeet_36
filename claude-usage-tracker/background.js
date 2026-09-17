// Claude Usage Tracker - background service worker
//
// Everything here is local-only: data lives in chrome.storage.local on this
// device and is never sent anywhere. The service worker itself is ephemeral
// (Manifest V3 kills it after ~30s idle), so anything that must survive a
// restart is persisted immediately instead of kept in a plain variable.

const MAX_GAP_SEC = 20; // cap a single heartbeat delta (covers sleep/suspend gaps)
const MAX_DAYS_KEPT = 365;

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function emptyDay() {
  return { timeSec: 0, messages: 0, conversations: [] };
}

// Serialize all storage read-modify-write cycles so overlapping events
// (a heartbeat and a messageSent firing close together) can't clobber
// each other.
let writeQueue = Promise.resolve();
function enqueue(task) {
  writeQueue = writeQueue.then(task, task);
  return writeQueue;
}

async function mutateDay(key, mutator) {
  return enqueue(async () => {
    const { days = {} } = await chrome.storage.local.get("days");
    const day = days[key] || emptyDay();
    mutator(day);
    days[key] = day;

    const keys = Object.keys(days).sort();
    if (keys.length > MAX_DAYS_KEPT) {
      for (const oldKey of keys.slice(0, keys.length - MAX_DAYS_KEPT)) {
        delete days[oldKey];
      }
    }

    await chrome.storage.local.set({ days });
  });
}

async function addTime(deltaSec) {
  if (!(deltaSec > 0)) return;
  await mutateDay(todayKey(), (day) => {
    day.timeSec += deltaSec;
  });
}

async function addMessage() {
  await mutateDay(todayKey(), (day) => {
    day.messages += 1;
  });
}

async function addConversation(convId) {
  if (!convId) return;
  await mutateDay(todayKey(), (day) => {
    if (!day.conversations.includes(convId)) {
      day.conversations.push(convId);
    }
  });
}

async function getLastHeartbeat() {
  const { lastHeartbeat } = await chrome.storage.session.get("lastHeartbeat");
  return lastHeartbeat || null;
}

async function setLastHeartbeat(ts) {
  await chrome.storage.session.set({ lastHeartbeat: ts });
}

async function handleHeartbeat() {
  const now = Date.now();
  const last = await getLastHeartbeat();
  if (last) {
    const deltaSec = Math.min((now - last) / 1000, MAX_GAP_SEC);
    await addTime(deltaSec);
  }
  await setLastHeartbeat(now);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== "string") return;

  switch (message.type) {
    case "heartbeat":
      handleHeartbeat().then(() => sendResponse({ ok: true }));
      return true;
    case "messageSent":
      addMessage().then(() => sendResponse({ ok: true }));
      return true;
    case "conversationVisited":
      addConversation(message.id).then(() => sendResponse({ ok: true }));
      return true;
    default:
      return false;
  }
});

// If no heartbeat arrives for a while (tab closed, browser closed), the next
// heartbeat should start a fresh interval rather than counting the gap.
chrome.alarms.create("staleness-check", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "staleness-check") return;
  const last = await getLastHeartbeat();
  if (last && Date.now() - last > MAX_GAP_SEC * 1000) {
    await chrome.storage.session.remove("lastHeartbeat");
  }
});
