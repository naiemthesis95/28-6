//@ts-nocheck
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBBxuvfUMQxVAiRHHUjDA5C2jcOMZouYzc",
  authDomain: "project-350370307057127078.firebaseapp.com",
  databaseURL: "https://project-350370307057127078-default-rtdb.firebaseio.com",
  projectId: "project-350370307057127078",
  storageBucket: "project-350370307057127078.firebasestorage.app",
  messagingSenderId: "43930809428",
  appId: "1:43930809428:web:03b1791a3a9b90c02de9c1"
};

const OWNER_EMAIL = "naiem.thesis@gmail.com";
const PARTNER_EMAIL = "bazilajawaid40@gmail.com";
const ALLOWED_EMAILS = [OWNER_EMAIL, PARTNER_EMAIL];

const CARE_SIGNALS = [
  "Voice note please",
  "Stay on call (quiet)",
  "Distract me",
  "Extra gentle today",
  "Missing you"
];

const MET_DATE = new Date("2024-06-28T00:00:00");
const MILESTONES = [
  { label: "Bliss's birthday", month: 9, day: 20 },
  { label: "Phool's birthday", month: 4, day: 10 }
];

const LOVE_KEEPSAKES = [
  { id: "orbit", label: "Orbit", src: "./logo.png" },
  { id: "rose", label: "Rose", src: makeKeepsakeDataUrl("#FFF1F6", "#FF7BAC", "♥") },
  { id: "tea", label: "Warm Tea", src: makeKeepsakeDataUrl("#FBF5EE", "#C89D54", "☕") },
  { id: "moon", label: "Quiet Moon", src: makeKeepsakeDataUrl("#EEF3FA", "#6FA8DC", "☾") }
];

function makeKeepsakeDataUrl(bg, accent, glyph) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="36" fill="${bg}"/>
    <circle cx="80" cy="80" r="48" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="14 8"/>
    <text x="80" y="98" font-size="48" text-anchor="middle" fill="${accent}">${glyph}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

let currentUserRole = "bliss"; // "bliss" | "phool"
let currentCorner = "bliss";   // "bliss" | "phool" | "shared"
let activeEmailKey = "";
let calViewDate = new Date();
let chatOpen = false;
let lastDbErrorCode = "";

let presence = {
  bliss: { online: false, at: 0 },
  phool: { online: false, at: 0 }
};

let dbInstance = null;
let dbRef = null;
let presenceRef = null;
let myPresenceRef = null;
let chatRef = null;
let fbSet = null;
let fbPush = null;
let fbOnDisconnect = null;
let authSignOut = null;
let unsubscribeDb = null;
let unsubscribePresence = null;
let unsubscribeChat = null;
let heartbeatTimer = null;
let toastTimer = null;

let state = {
  cycleStart: new Date().toISOString().slice(0, 10),
  cycleLength: 28,
  quietDays: 6,
  cycleHistory: [],
  nextMeet: "",
  lastSignal: null,
  notes: [
    { id: "1", tag: "Day 1", by: "Shared", text: "Warm tea, zero rush, I'm right here.", at: "Pinned", pinned: true }
  ],
  profiles: {
    bliss: { sizes: "", orders: "", comfort: "", trivia: "" },
    phool: { sizes: "", orders: "", comfort: "", trivia: "" },
    shared: { sizes: "", orders: "", comfort: "", trivia: "" }
  }
};

let chatMessages = [];

// Original canvas 28.6 emblem fallback (never swaps to text SVG)
document.querySelectorAll("img[data-logo]").forEach((img) => {
  img.addEventListener("error", () => {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = "1";
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 240;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 240, 240);
    ctx.strokeStyle = "#FF7BAC";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(120, 120, 88, Math.PI * 0.78, Math.PI * 0.62, false);
    ctx.stroke();
    ctx.fillStyle = "#E60000";
    ctx.beginPath();
    ctx.arc(120, 120, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FF7BAC";
    ctx.beginPath();
    ctx.arc(186, 61, 16, 0, Math.PI * 2);
    ctx.fill();
    img.src = c.toDataURL("image/png");
  });
});

function sanitizeForFirebase(val) {
  if (val === undefined || val === null) return null;
  if (Array.isArray(val)) return val.map(sanitizeForFirebase).filter((x) => x !== undefined);
  if (typeof val === "object") {
    const out = {};
    Object.keys(val).forEach((k) => {
      const clean = sanitizeForFirebase(val[k]);
      if (clean !== undefined) out[k] = clean;
    });
    return out;
  }
  return val;
}

function normalizeState(raw) {
  const safe = raw && typeof raw === "object" ? raw : {};
  const history = Array.isArray(safe.cycleHistory)
    ? safe.cycleHistory.filter((item) => item && item.date).slice(0, 24)
    : [];
  const notes = Array.isArray(safe.notes)
    ? safe.notes.filter((n) => n && typeof n.text === "string").slice(0, 100)
    : state.notes;

  return {
    cycleStart: safe.cycleStart || new Date().toISOString().slice(0, 10),
    cycleLength: Number(safe.cycleLength) || 28,
    quietDays: Number(safe.quietDays) || 6,
    cycleHistory: history,
    nextMeet: safe.nextMeet || "",
    lastSignal: safe.lastSignal || null,
    notes,
    profiles: {
      bliss: { sizes: "", orders: "", comfort: "", trivia: "", ...(safe.profiles?.bliss || {}) },
      phool: { sizes: "", orders: "", comfort: "", trivia: "", ...(safe.profiles?.phool || {}) },
      shared: { sizes: "", orders: "", comfort: "", trivia: "", ...(safe.profiles?.shared || {}) }
    }
  };
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2400);
}

function setAuthStatus(msg) {
  const el = document.getElementById("authStatus");
  if (el) el.textContent = msg;
}

function setSyncBanner(msg) {
  const el = document.getElementById("syncBanner");
  if (!el) return;
  if (!msg) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.classList.remove("hidden");
  el.textContent = msg;
}

function cacheKey(email) {
  return `28_6_cache_${email}`;
}

function writeLocalCache() {
  if (!activeEmailKey) return;
  try {
    localStorage.setItem(cacheKey(activeEmailKey), JSON.stringify(state));
  } catch {}
}

function readLocalCache(email) {
  try {
    const raw = localStorage.getItem(cacheKey(email));
    return raw ? normalizeState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function clearLocalCaches() {
  try {
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith("28_6_cache_")) localStorage.removeItem(k);
    });
  } catch {}
}

function saveState(toastMsg = "Saved") {
  state = normalizeState(state);
  writeLocalCache();

  if (dbRef && fbSet) {
    fbSet(dbRef, sanitizeForFirebase(state))
      .then(() => {
        lastDbErrorCode = "";
        setSyncBanner("");
        showToast(toastMsg);
      })
      .catch((err) => {
        const code = err?.code || "permission-denied";
        lastDbErrorCode = code;
        setSyncBanner(
          `Sync error (${code}). Firebase Realtime Database Rules are rejecting writes to /our_space/state for ${activeEmailKey || "your account"}.`
        );
        const saveEl = document.getElementById("saveStatus");
        if (saveEl) saveEl.textContent = `Sync error: ${code}`;
        showToast(`Sync error: ${code}`);
      });
  } else {
    showToast(toastMsg);
  }
}

function isOnlineFresh(entry) {
  if (!entry || !entry.online) return false;
  return Date.now() - Number(entry.at || 0) < 90000;
}

function bothOnline() {
  return isOnlineFresh(presence.bliss) && isOnlineFresh(presence.phool);
}

function renderPresence() {
  const blissOn = isOnlineFresh(presence.bliss);
  const phoolOn = isOnlineFresh(presence.phool);
  const both = blissOn && phoolOn;

  const dotB = document.getElementById("dotBliss");
  const dotP = document.getElementById("dotPhool");
  const btnB = document.getElementById("presenceBlissBtn");
  const btnP = document.getElementById("presencePhoolBtn");
  const hint = document.getElementById("presenceHint");

  dotB.className = `status-dot ${blissOn ? "online" : "offline"}`;
  dotP.className = `status-dot ${phoolOn ? "online" : "offline"}`;

  btnB.classList.toggle("can-chat", both && currentUserRole !== "bliss");
  btnP.classList.toggle("can-chat", both && currentUserRole !== "phool");

  if (lastDbErrorCode === "permission-denied") {
    hint.textContent = "Rules blocked presence write";
  } else if (!both) {
    chatOpen = false;
    document.getElementById("chatDrawer").classList.add("hidden");
    hint.textContent = "Both online to chat";
  } else {
    const other = currentUserRole === "phool" ? "Bliss" : "Phool";
    hint.textContent = chatOpen ? `Chatting with ${other}` : `Tap ${other} to chat`;
  }
}

function renderKeepsakeTray() {
  const tray = document.getElementById("keepsakeTray");
  tray.innerHTML = "";
  LOVE_KEEPSAKES.forEach((k) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "keepsake-btn";
    btn.innerHTML = `<img src="${k.src}" alt="${escapeHtml(k.label)}" /><span>${escapeHtml(k.label)}</span>`;
    btn.addEventListener("click", () => sendChatMessage("", k));
    tray.appendChild(btn);
  });
}

function renderChatMessages() {
  const box = document.getElementById("chatMessages");
  box.innerHTML = "";
  if (!chatMessages.length) {
    box.innerHTML = `<div class="empty-state">Both online—send a quiet word or a keepsake image.</div>`;
    return;
  }
  chatMessages.slice(-40).forEach((m) => {
    const mine = m.byRole === currentUserRole;
    const div = document.createElement("div");
    div.className = `chat-bubble ${mine ? "mine" : ""}`;
    const imgHtml = m.imageSrc
      ? `<img class="chat-img" src="${escapeHtml(m.imageSrc)}" alt="${escapeHtml(m.imageLabel || "Keepsake")}" />`
      : "";
    const textHtml = m.text ? `<div>${escapeHtml(m.text)}</div>` : "";
    div.innerHTML = `${imgHtml}${textHtml}<div class="chat-meta">${escapeHtml(m.by || "")} · ${escapeHtml(m.time || "")}</div>`;
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}

function sendChatMessage(text, keepsake = null) {
  if (!bothOnline()) {
    showToast("Both must be online to chat");
    return;
  }
  const clean = String(text || "").trim();
  if (!clean && !keepsake) return;

  const msg = {
    byRole: currentUserRole,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    text: clean,
    imageSrc: keepsake ? keepsake.src : "",
    imageLabel: keepsake ? keepsake.label : "",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    ts: Date.now()
  };

  if (chatRef && fbPush) {
    fbPush(chatRef, sanitizeForFirebase(msg)).catch((err) => {
      showToast(`Chat error: ${err?.code || "permission-denied"}`);
    });
  }
}

function parseIsoDate(iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getAverageCycleLength() {
  const dates = [...new Set((state.cycleHistory || []).map((x) => x.date).filter(Boolean))].sort();
  if (dates.length < 2) return Number(state.cycleLength) || 28;
  const gaps = [];
  for (let i = 1; i < dates.length; i++) {
    const a = parseIsoDate(dates[i - 1]);
    const b = parseIsoDate(dates[i]);
    if (!a || !b) continue;
    const diff = Math.round((b - a) / 86400000);
    if (diff >= 18 && diff <= 45) gaps.push(diff);
  }
  if (!gaps.length) return Number(state.cycleLength) || 28;
  return Math.round(gaps.reduce((sum, n) => sum + n, 0) / gaps.length);
}

function getCycleDayForDate(targetDate) {
  const start = parseIsoDate(state.cycleStart) || new Date();
  const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const dayTarget = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const diff = Math.floor((dayTarget - dayStart) / 86400000);
  const len = getAverageCycleLength();
  return (((diff % len) + len) % len) + 1;
}

function phaseMeta(day, quietDays) {
  if (day <= quietDays) return { key: "rest", label: "Quiet / Rest Mode", desc: "Slow down, keep it warm and easy." };
  if (day <= 12) return { key: "light", label: "Light / Clear", desc: "Energy is gradually returning." };
  if (day <= 17) return { key: "warm", label: "Ovulation / Warm", desc: "Mid-rhythm window—warm and open." };
  return { key: "cloudy", label: "Cloudy / Sensitive", desc: "Extra patience, softer plans, zero pressure." };
}

function getNextMilestoneText() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const candidates = [];

  let monthCheck = new Date(today.getFullYear(), today.getMonth(), 28);
  if (monthCheck < today) monthCheck = new Date(today.getFullYear(), today.getMonth() + 1, 28);
  candidates.push({ label: "Monthly 28th check-in", date: monthCheck });

  MILESTONES.forEach((m) => {
    let d = new Date(today.getFullYear(), m.month, m.day);
    if (d < today) d = new Date(today.getFullYear() + 1, m.month, m.day);
    candidates.push({ label: m.label, date: d });
  });

  candidates.sort((a, b) => a.date - b.date);
  const next = candidates[0];
  const days = Math.round((next.date - today) / 86400000);
  return days === 0 ? `Today: ${next.label}` : `Next milestone: ${next.label} in ${days}d`;
}

function recordCycleStart(isoDate, toastMsg = "Day 1 logged") {
  if (!parseIsoDate(isoDate)) return;
  const who = currentUserRole === "phool" ? "Phool" : "Bliss";
  const existing = (state.cycleHistory || []).filter((x) => x.date !== isoDate);
  existing.unshift({ date: isoDate, by: who });
  existing.sort((a, b) => b.date.localeCompare(a.date));

  state.cycleStart = isoDate;
  state.cycleHistory = existing.slice(0, 24);
  state.cycleLength = getAverageCycleLength();

  saveState(toastMsg);
  renderOrbit();
  renderCycleHistory();
  renderCalendar();
}

function renderCycleHistory() {
  const list = document.getElementById("cycleHistoryList");
  const avgEl = document.getElementById("cycleAvgLabel");
  const avg = getAverageCycleLength();
  avgEl.textContent = `Avg ${avg}d`;

  const items = state.cycleHistory || [];
  list.innerHTML = "";

  if (!items.length) {
    list.innerHTML = `<div class="empty-state">No previous Day 1 entries saved yet. Use Log Day 1 above to build history.</div>`;
    return;
  }

  items.slice(0, 6).forEach((entry) => {
    const row = document.createElement("div");
    row.className = "history-row";
    row.innerHTML = `
      <div><strong>${escapeHtml(entry.date)}</strong><span class="small-muted"> · ${escapeHtml(entry.by || "Shared")}</span></div>
      <button type="button" class="mini-btn" data-remove="${escapeHtml(entry.date)}">Remove</button>
    `;
    row.querySelector("[data-remove]")?.addEventListener("click", () => {
      state.cycleHistory = (state.cycleHistory || []).filter((x) => x.date !== entry.date);
      if (state.cycleStart === entry.date && state.cycleHistory[0]) {
        state.cycleStart = state.cycleHistory[0].date;
      }
      state.cycleLength = getAverageCycleLength();
      saveState("Entry removed");
      renderOrbit();
      renderCycleHistory();
      renderCalendar();
    });
    list.appendChild(row);
  });
}

function renderOrbit() {
  const len = getAverageCycleLength();
  const day = getCycleDayForDate(new Date());
  const quiet = Number(state.quietDays) || 6;
  const phase = phaseMeta(day, quiet);

  document.getElementById("cycleDayVal").textContent = `Day ${day} of ${len}`;
  const daysTogether = Math.max(0, Math.floor((Date.now() - MET_DATE.getTime()) / 86400000));
  document.getElementById("togetherVal").textContent = `${daysTogether} days`;
  document.getElementById("milestoneBanner").textContent = getNextMilestoneText();

  const deg = ((day - 1) / len) * 360;
  document.getElementById("orbitLogo").style.transform = `rotate(${deg.toFixed(1)}deg)`;

  document.getElementById("weatherTitle").textContent = phase.label;
  document.getElementById("weatherDesc").textContent = phase.desc;
  document.getElementById("cycleStartInput").value = state.cycleStart || "";
  document.getElementById("nextMeetInput").value = state.nextMeet || "";

  const meetEl = document.getElementById("meetCountdown");
  if (state.nextMeet) {
    const target = parseIsoDate(state.nextMeet);
    if (target) {
      const left = Math.ceil((target.getTime() - Date.now()) / 86400000);
      meetEl.textContent = left > 0 ? `${left} days until we meet` : left === 0 ? "Today" : "Together recently";
    }
  } else {
    meetEl.textContent = "Set your next date together";
  }

  const sigText = document.getElementById("lastSignalText");
  if (state.lastSignal) {
    const sender = state.lastSignal.by ? `${state.lastSignal.by} · ` : "";
    sigText.textContent = `Latest: ${sender}"${state.lastSignal.label}" (${state.lastSignal.time})`;
  }
}

function sendSignal(label) {
  const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const who = currentUserRole === "phool" ? "Phool" : "Bliss";
  state.lastSignal = { label, time: now, by: who };
  saveState("Signal sent");
  renderSignals();
  renderOrbit();
}

function renderSignals() {
  const box = document.getElementById("signalsBox");
  box.innerHTML = "";
  CARE_SIGNALS.forEach((label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "signal-btn" + (state.lastSignal?.label === label ? " active" : "");
    btn.textContent = label;
    btn.addEventListener("click", () => sendSignal(label));
    box.appendChild(btn);
  });

  const customBtn = document.createElement("button");
  customBtn.type = "button";
  customBtn.className = "signal-btn";
  customBtn.textContent = "Custom...";
  customBtn.addEventListener("click", () => {
    const row = document.getElementById("customSignalRow");
    row.classList.toggle("hidden");
    if (!row.classList.contains("hidden")) {
      document.getElementById("customSignalInput").focus();
    }
  });
  box.appendChild(customBtn);
}

function sortedNotes() {
  const list = Array.isArray(state.notes) ? [...state.notes] : [];
  return list.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}

function renderNotes() {
  const list = document.getElementById("notesList");
  const countEl = document.getElementById("notesCount");
  const notes = sortedNotes();
  countEl.textContent = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;
  list.innerHTML = "";

  if (!notes.length) {
    list.innerHTML = `<div class="empty-state">Nothing pinned or saved yet—leave a quiet note for hard days.</div>`;
    return;
  }

  notes.forEach((n) => {
    const item = document.createElement("div");
    item.className = "note-item" + (n.pinned ? " pinned" : "");
    const who = n.by ? `${n.by} · ` : "";
    const pinPrefix = n.pinned ? "Pinned · " : "";
    item.innerHTML = `
      <div>${escapeHtml(n.text)}</div>
      <div class="note-footer">
        <div class="note-meta">${escapeHtml(pinPrefix + who + n.tag)} · ${escapeHtml(n.at || "")}</div>
        <div class="note-actions">
          <button type="button" class="mini-btn ${n.pinned ? "active" : ""}" data-pin="${escapeHtml(n.id)}">${n.pinned ? "Unpin" : "Pin"}</button>
          <button type="button" class="mini-btn" data-del="${escapeHtml(n.id)}">Delete</button>
        </div>
      </div>
    `;
    item.querySelector("[data-pin]")?.addEventListener("click", () => {
      state.notes = (state.notes || []).map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x));
      saveState(n.pinned ? "Unpinned" : "Pinned");
      renderNotes();
    });
    item.querySelector("[data-del]")?.addEventListener("click", () => {
      state.notes = (state.notes || []).filter((x) => x.id !== n.id);
      saveState("Note deleted");
      renderNotes();
    });
    list.appendChild(item);
  });
}

function renderCalendar() {
  const modal = document.getElementById("calendarModal");
  if (!modal || modal.classList.contains("hidden")) return;

  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = firstDay.getDay();

  document.getElementById("calMonthTitle").textContent = firstDay.toLocaleDateString([], { month: "long", year: "numeric" });

  const loggedDates = new Set((state.cycleHistory || []).map((x) => x.date));
  if (state.cycleStart) loggedDates.add(state.cycleStart);
  const todayIso = formatIsoDate(new Date());
  const quiet = Number(state.quietDays) || 6;
  const grid = document.getElementById("calGrid");
  grid.innerHTML = "";

  for (let i = 0; i < startWeekday; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day empty";
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const iso = formatIsoDate(dateObj);
    const cycleDay = getCycleDayForDate(dateObj);
    const phase = phaseMeta(cycleDay, quiet);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `cal-day phase-${phase.key}${loggedDates.has(iso) ? " is-logged-start" : ""}${iso === todayIso ? " is-today" : ""}`;
    btn.textContent = String(d);
    btn.addEventListener("click", () => {
      document.getElementById("calSelectedInfo").textContent = `${iso} → Day ${cycleDay} (${phase.label})`;
      recordCycleStart(iso, `Set ${iso} as Day 1`);
    });
    grid.appendChild(btn);
  }
}

function syncCornerButtons() {
  document.querySelectorAll("#profileSeg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.who === currentCorner);
  });
  const banner = document.getElementById("cornerBanner");
  if (currentCorner === currentUserRole) {
    banner.textContent = `Your corner (${currentUserRole === "phool" ? "Phool" : "Bliss"}) — edits sync to our shared space.`;
  } else if (currentCorner === "shared") {
    banner.textContent = "Shared room — both of you can update this together.";
  } else {
    banner.textContent = `${currentCorner === "phool" ? "Phool's" : "Bliss's"} corner — viewing from your signed-in session.`;
  }
}

function renderProfile() {
  syncCornerButtons();
  const profiles = state.profiles || {};
  const p = profiles[currentCorner] || {};
  document.getElementById("field_sizes").value = p.sizes || "";
  document.getElementById("field_orders").value = p.orders || "";
  document.getElementById("field_comfort").value = p.comfort || "";
  document.getElementById("field_trivia").value = p.trivia || "";
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function openChatWithPartner(targetRole) {
  if (targetRole === currentUserRole) return;
  if (!bothOnline()) {
    showToast("Both Bliss and Phool must be green/online to chat");
    return;
  }
  chatOpen = !chatOpen;
  document.getElementById("chatDrawer").classList.toggle("hidden", !chatOpen);
  document.getElementById("chatTitle").textContent = `Chat with ${targetRole === "phool" ? "Phool" : "Bliss"}`;
  renderKeepsakeTray();
  renderChatMessages();
  renderPresence();
}

function enterApp(role) {
  currentUserRole = role;
  currentCorner = role;
  chatOpen = false;

  // Optimistic local dot so your own pill shows green immediately while RTDB confirms
  presence[role] = { online: true, at: Date.now() };

  document.getElementById("authView").classList.add("hidden");
  document.getElementById("mainView").classList.remove("hidden");
  document.getElementById("bottomNav").classList.remove("hidden");
  document.getElementById("signOutBtn").classList.remove("hidden");
  document.getElementById("openCalendarBtn").classList.remove("hidden");
  document.getElementById("presenceBar").classList.remove("hidden");
  document.getElementById("chatDrawer").classList.add("hidden");

  const label = role === "phool" ? "Phool" : "Bliss";
  document.getElementById("roleSubtitle").textContent = `Signed in as ${label}`;
  setAuthStatus("");

  renderPresence();
  renderOrbit();
  renderCycleHistory();
  renderSignals();
  renderNotes();
  renderProfile();
}

document.getElementById("presenceBlissBtn").addEventListener("click", () => openChatWithPartner("bliss"));
document.getElementById("presencePhoolBtn").addEventListener("click", () => openChatWithPartner("phool"));
document.getElementById("chatCollapseBtn").addEventListener("click", () => {
  chatOpen = false;
  document.getElementById("chatDrawer").classList.add("hidden");
  renderPresence();
});

document.getElementById("chatSendBtn").addEventListener("click", () => {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  sendChatMessage(text, null);
});

document.getElementById("openCalendarBtn").addEventListener("click", () => {
  calViewDate = new Date();
  document.getElementById("calendarModal").classList.remove("hidden");
  document.getElementById("calSelectedInfo").textContent = "";
  renderCalendar();
});

document.getElementById("calCloseBtn").addEventListener("click", () => document.getElementById("calendarModal").classList.add("hidden"));
document.getElementById("calendarModal").addEventListener("click", (e) => {
  if (e.target.id === "calendarModal") document.getElementById("calendarModal").classList.add("hidden");
});
document.getElementById("calPrevBtn").addEventListener("click", () => {
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById("calNextBtn").addEventListener("click", () => {
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
  renderCalendar();
});

document.querySelectorAll("#bottomNav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#bottomNav button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.tab;
    document.getElementById("tabOrbit").classList.toggle("hidden", tab !== "orbit");
    document.getElementById("tabNotes").classList.toggle("hidden", tab !== "notes");
    document.getElementById("tabUs").classList.toggle("hidden", tab !== "us");
  });
});

document.querySelectorAll("#profileSeg button").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentCorner = btn.dataset.who;
    document.getElementById("saveStatus").textContent = "";
    renderProfile();
  });
});

document.getElementById("sendCustomSignalBtn").addEventListener("click", () => {
  const input = document.getElementById("customSignalInput");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  document.getElementById("customSignalRow").classList.add("hidden");
  sendSignal(text);
});

document.getElementById("saveCycleBtn").addEventListener("click", () => {
  const val = document.getElementById("cycleStartInput").value;
  if (val) recordCycleStart(val, "Day 1 logged");
});

document.getElementById("saveMeetBtn").addEventListener("click", () => {
  state.nextMeet = document.getElementById("nextMeetInput").value;
  saveState("Date saved");
  renderOrbit();
});

document.getElementById("addNoteBtn").addEventListener("click", () => {
  const input = document.getElementById("noteInput");
  const text = input.value.trim();
  if (!text) return;
  const tag = document.getElementById("noteTag").value;
  state.notes = Array.isArray(state.notes) ? state.notes : [];
  state.notes.unshift({
    id: String(Date.now()),
    tag,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    text,
    at: new Date().toLocaleDateString(),
    pinned: false
  });
  input.value = "";
  saveState("Note sent");
  renderNotes();
});

document.getElementById("saveProfileBtn").addEventListener("click", () => {
  state.profiles = state.profiles || { bliss: {}, phool: {}, shared: {} };
  state.profiles[currentCorner] = {
    sizes: document.getElementById("field_sizes").value,
    orders: document.getElementById("field_orders").value,
    comfort: document.getElementById("field_comfort").value,
    trivia: document.getElementById("field_trivia").value
  };
  saveState("Corner saved");
  document.getElementById("saveStatus").textContent = "Saved to Realtime Database.";
});

async function cleanupListeners() {
  clearInterval(heartbeatTimer);
  heartbeatTimer = null;
  if (typeof unsubscribeDb === "function") { unsubscribeDb(); unsubscribeDb = null; }
  if (typeof unsubscribePresence === "function") { unsubscribePresence(); unsubscribePresence = null; }
  if (typeof unsubscribeChat === "function") { unsubscribeChat(); unsubscribeChat = null; }
  if (myPresenceRef && fbSet) {
    await fbSet(myPresenceRef, { online: false, at: Date.now() }).catch(() => {});
  }
  dbRef = null;
  presenceRef = null;
  myPresenceRef = null;
  chatRef = null;
}

document.getElementById("signOutBtn").addEventListener("click", async () => {
  await cleanupListeners();
  activeEmailKey = "";
  lastDbErrorCode = "";
  clearLocalCaches();
  if (authSignOut) await authSignOut().catch(() => {});

  presence = { bliss: { online: false, at: 0 }, phool: { online: false, at: 0 } };
  chatOpen = false;
  document.getElementById("mainView").classList.add("hidden");
  document.getElementById("bottomNav").classList.add("hidden");
  document.getElementById("signOutBtn").classList.add("hidden");
  document.getElementById("openCalendarBtn").classList.add("hidden");
  document.getElementById("presenceBar").classList.add("hidden");
  document.getElementById("chatDrawer").classList.add("hidden");
  document.getElementById("calendarModal").classList.add("hidden");
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("roleSubtitle").textContent = "Bliss & Phool";
  setSyncBanner("");
  setAuthStatus("");
  showToast("Signed out");
});

async function initAuthAndSync() {
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js");
  const {
    getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged
  } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
  const { getDatabase, ref, set, push, onValue, onDisconnect } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js");

  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getDatabase(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  dbInstance = db;
  fbSet = set;
  fbPush = push;
  fbOnDisconnect = onDisconnect;
  authSignOut = () => signOut(auth);

  getRedirectResult(auth).catch((err) => {
    if (err?.code) setAuthStatus(`Sign-in error: ${err.code}`);
  });

  document.getElementById("googleSignInBtn").addEventListener("click", async () => {
    setAuthStatus("Opening Google Sign-In...");
    try {
      await signInWithPopup(auth, provider);
    } catch (popupErr) {
      try {
        await signInWithRedirect(auth, provider);
      } catch (redirErr) {
        setAuthStatus(`Sign-in error: ${redirErr?.code || popupErr?.code || "auth-failed"}`);
      }
    }
  });

  onAuthStateChanged(auth, async (user) => {
    if (!user) return;
    const email = (user.email || "").trim().toLowerCase();
    if (!user.emailVerified || !ALLOWED_EMAILS.includes(email)) {
      await cleanupListeners();
      activeEmailKey = "";
      clearLocalCaches();
      await signOut(auth).catch(() => {});
      setAuthStatus(`Not allowed: ${email || "unknown account"}`);
      return;
    }

    // Force fresh ID token so RTDB rules immediately see email_verified + email
    await user.getIdToken(true).catch(() => {});

    activeEmailKey = email;
    const cached = readLocalCache(email);
    if (cached) state = cached;

    const role = email === PARTNER_EMAIL ? "phool" : "bliss";
    await cleanupListeners();

    dbRef = ref(dbInstance, "our_space/state");
    presenceRef = ref(dbInstance, "our_space/presence");
    myPresenceRef = ref(dbInstance, `our_space/presence/${role}`);
    chatRef = ref(dbInstance, "our_space/chat");

    const markOnline = () => {
      if (!myPresenceRef) return;
      fbSet(myPresenceRef, { online: true, at: Date.now() }).catch((err) => {
        const code = err?.code || "permission-denied";
        lastDbErrorCode = code;
        setSyncBanner(`Presence sync error (${code}) for ${email}.`);
        renderPresence();
      });
    };
    markOnline();
    fbOnDisconnect(myPresenceRef).set({ online: false, at: Date.now() }).catch(() => {});
    heartbeatTimer = setInterval(markOnline, 30000);

    unsubscribeDb = onValue(
      dbRef,
      (snap) => {
        if (snap.exists()) {
          state = normalizeState(snap.val());
          lastDbErrorCode = "";
          setSyncBanner("");
          writeLocalCache();
          renderOrbit();
          renderCycleHistory();
          renderSignals();
          renderNotes();
          renderProfile();
          renderCalendar();
        }
      },
      (err) => {
        const code = err?.code || "permission-denied";
        lastDbErrorCode = code;
        setSyncBanner(`Read error (${code}). Verify Realtime Database Rules allow ${email} on /our_space.`);
        renderPresence();
      }
    );

    unsubscribePresence = onValue(
      presenceRef,
      (snap) => {
        const val = snap.val() || {};
        presence = {
          bliss: val.bliss || presence.bliss || { online: false, at: 0 },
          phool: val.phool || presence.phool || { online: false, at: 0 }
        };
        // Keep your own dot green while signed in even if RTDB write is blocked
        presence[role] = { online: true, at: Date.now() };
        renderPresence();
      },
      (err) => {
        lastDbErrorCode = err?.code || "permission-denied";
        presence[role] = { online: true, at: Date.now() };
        renderPresence();
      }
    );

    unsubscribeChat = onValue(chatRef, (snap) => {
      const raw = snap.val() || {};
      chatMessages = Object.values(raw).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      if (chatOpen) renderChatMessages();
    });

    enterApp(role);
  });
}

initAuthAndSync();
