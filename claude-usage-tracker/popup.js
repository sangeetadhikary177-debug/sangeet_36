function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function lastNDayKeys(n) {
  const keys = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(d);
    day.setDate(d.getDate() - i);
    keys.push(todayKey(day));
  }
  return keys;
}

function formatDuration(totalSeconds) {
  const seconds = Math.round(totalSeconds || 0);
  if (seconds < 60) return `${seconds}s`;
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

function pluralize(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function dayLabel(key) {
  const [, m, d] = key.split("-");
  return `${d}/${m}`;
}

async function loadDays() {
  const { days = {} } = await chrome.storage.local.get("days");
  return days;
}

function emptyDay() {
  return { timeSec: 0, messages: 0, conversations: [] };
}

function summarize(days, keys) {
  const summary = emptyDay();
  const conversationSet = new Set();
  let activeDays = 0;
  for (const key of keys) {
    const day = days[key];
    if (!day) continue;
    summary.timeSec += day.timeSec || 0;
    summary.messages += day.messages || 0;
    for (const c of day.conversations || []) conversationSet.add(c);
    if ((day.timeSec || 0) > 0 || (day.messages || 0) > 0) activeDays += 1;
  }
  return { ...summary, conversations: [...conversationSet], activeDays };
}

function renderChart(days, keys) {
  const chart = document.getElementById("chart");
  chart.innerHTML = "";
  const maxSec = Math.max(1, ...keys.map((k) => (days[k]?.timeSec || 0)));

  for (const key of keys) {
    const day = days[key] || emptyDay();
    const pct = Math.max(2, Math.round((day.timeSec / maxSec) * 100));

    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.title = `${dayLabel(key)}: ${formatDuration(day.timeSec)}, ${pluralize(day.messages, "message")}`;

    const fill = document.createElement("div");
    fill.className = "chart-bar-fill";
    fill.style.height = `${day.timeSec > 0 ? pct : 0}%`;

    const label = document.createElement("span");
    label.className = "chart-bar-label";
    label.textContent = dayLabel(key);

    bar.appendChild(fill);
    bar.appendChild(label);
    chart.appendChild(bar);
  }
}

async function render() {
  const days = await loadDays();

  const todayK = todayKey();
  const weekKeys = lastNDayKeys(7);
  const allKeys = Object.keys(days);

  const today = days[todayK] || emptyDay();
  const week = summarize(days, weekKeys);
  const all = summarize(days, allKeys.length ? allKeys : weekKeys);

  document.getElementById("today-time").textContent = formatDuration(today.timeSec);
  document.getElementById("today-detail").textContent = `${pluralize(today.messages, "message")} · ${pluralize((today.conversations || []).length, "chat")}`;

  document.getElementById("week-time").textContent = formatDuration(week.timeSec);
  document.getElementById("week-detail").textContent = `${pluralize(week.messages, "message")} · ${pluralize(week.conversations.length, "chat")}`;

  document.getElementById("alltime-time").textContent = formatDuration(all.timeSec);
  document.getElementById("alltime-detail").textContent = `${pluralize(all.messages, "message")} · ${pluralize(all.activeDays, "active day")}`;

  renderChart(days, weekKeys);
}

document.getElementById("reset-btn").addEventListener("click", async () => {
  const confirmed = window.confirm(
    "This clears all locally stored Claude usage stats (time, messages, conversations). Continue?"
  );
  if (!confirmed) return;
  await chrome.storage.local.remove("days");
  await render();
});

render();
