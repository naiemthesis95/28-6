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

const WEB_CLIENT_ID = "43930809428-4j5fjpfst4eo8vg3g3a04niie7ukrgqs.apps.googleusercontent.com";
const GITHUB_PAGES_URL = "https://naiemthesis95.github.io/28-6/";
const OWNER_EMAIL = "naiem.thesis@gmail.com";
const PARTNER_EMAIL = "bazilajawaid40@gmail.com";
const ALLOWED_EMAILS = [OWNER_EMAIL, PARTNER_EMAIL];

const RATTLE_COOLDOWN_MS = 5.5 * 60 * 60 * 1000;
const ARCHIVE_DELAY_MS = 24 * 60 * 60 * 1000;
const MAX_POCKET_NOTES = 10;
const MET_DATE = new Date(2024, 5, 28); // June 28, 2024 local

const CORNER_FIELDS = {
  phool: [
    { key: "sizes", label: "Sizes & Fits", placeholder: "Ring, dress, shoe, bracelet, hoodie fit..." },
    { key: "orders", label: "Go-To Orders", placeholder: "Tea/coffee, comfort food, desserts, snacks..." },
    { key: "comfort", label: "Comfort Protocol", placeholder: "Heating pad, quiet company, what helps on hard days..." },
    { key: "beauty", label: "Hair, Nails & Glow", placeholder: "Nail shape/shades, hair oil/routine, skincare notes..." },
    { key: "scent", label: "Fragrance & Florals", placeholder: "Favorite perfumes, attars, flowers, candles..." },
    { key: "trivia", label: "Little Notes to Remember", placeholder: "Quotes, inside jokes, things mentioned on call..." }
  ],
  bliss: [
    { key: "sizes", label: "Sizes & Fits", placeholder: "Collar, chest, shoe, watch strap, hoodie fit..." },
    { key: "orders", label: "Go-To Orders", placeholder: "Coffee/chai, meals, post-shift snacks..." },
    { key: "comfort", label: "Comfort Protocol", placeholder: "Post-duty wind-down, quiet space, reset habits..." },
    { key: "gear", label: "Jacket, Watch & Carry", placeholder: "Outerwear cut, watch preference, everyday carry..." },
    { key: "grooming", label: "Grooming & Scent", placeholder: "Beard/hair trim notes, woody/fresh scents..." },
    { key: "trivia", label: "Little Notes to Remember", placeholder: "Quotes, inside jokes, things mentioned on call..." }
  ]
};

const PHASE_SIGNALS = {
  rest: {
    label: "Rest care",
    items: ["Heating pad & tea", "Quiet company", "No chores today", "Soft voice notes", "Extra gentle today"]
  },
  light: {
    label: "Clear care",
    items: ["Easy walk idea", "Light check-in", "Share a song", "Low-pressure plan", "Missing you"]
  },
  warm: {
    label: "Warm care",
    items: ["Date daydream", "Voice note please", "Warm compliment", "Distract me", "Closer call"]
  },
  cloudy: {
    label: "Sensitive care",
    items: ["Reassurance please", "Stay on call (quiet)", "No heavy talks", "Comfort snack", "Extra gentle today"]
  }
};

const LOVE_KEEPSAKES = [
  { id: "orbit", label: "Orbit", src: "./logo.png" },
  { id: "rose", label: "Rose", src: makeKeepsakeDataUrl("#FFF1F6", "#FF7BAC", "♥") },
  { id: "tea", label: "Warm Tea", src: makeKeepsakeDataUrl("#FBF5EE", "#C89D54", "☕") },
  { id: "moon", label: "Quiet Moon", src: makeKeepsakeDataUrl("#EEF3FA", "#6FA8DC", "☾") },
  { id: "blanket", label: "Blanket", src: makeKeepsakeDataUrl("#F5EFEA", "#8C6D53", "🧣") },
  { id: "rain", label: "Rainy Window", src: makeKeepsakeDataUrl("#EBF2F7", "#5B8FB9", "🌧") },
  { id: "candle", label: "Candlelight", src: makeKeepsakeDataUrl("#FDF4E7", "#D48C3B", "🕯") },
  { id: "note", label: "Paper Note", src: makeKeepsakeDataUrl("#FAF7F2", "#6E6A65", "✉") },
  { id: "hug", label: "Soft Hug", src: makeKeepsakeDataUrl("#FFF0F5", "#E06394", "🤍") },
  { id: "sun", label: "Morning Sun", src: makeKeepsakeDataUrl("#FFF9E8", "#D9A441", "☀") }
];

const LOVE_EMOJIS = [
  "🫶", "🥹", "🫂", "🫠", "😘", "🥰", "🩷", "💘",
  "🌷", "🌹", "✨", "🌙", "🧸", "🍯", "🍓", "🕊️"
];

function makeKeepsakeDataUrl(bg, accent, glyph) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="36" fill="${bg}"/>
    <circle cx="80" cy="80" r="48" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="14 8"/>
    <text x="80" y="98" font-size="48" text-anchor="middle" fill="${accent}">${glyph}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

let currentUserRole = "bliss";
let currentCornerTab = "mine";
let customNoteDest = "mine";
let stagedCornerNotes = [];
let milestoneExpanded = false;
let activeEmailKey = "";
let calViewDate = new Date();
let chatOpen = false;
let chatTemporaryOpen = false;
let chatPurgeTimer = null;
let lastDbErrorCode = "";
let lastSeenRattleTs = 0;
let authInitialized = false;
let authTriggerFn = null;

let presence = { bliss: { online: false, at: 0 }, phool: { online: false, at: 0 } };
let dbInstance = null;
let dbRef = null;
let presenceRef = null;
let myPresenceRef = null;
let chatRef = null;
let fbSet = null;
let fbRemove = null;
let fbOnDisconnect = null;
let authSignOut = null;
let unsubscribeDb = null;
let unsubscribePresence = null;
let unsubscribeChat = null;
let heartbeatTimer = null;
let cooldownTimer = null;
let insightTimer = null;
let archiveTimer = null;
let toastTimer = null;

let state = {
  cycleStart: new Date().toISOString().slice(0, 10),
  prevCycleStart: "",
  nextCycleStart: "",
  prevCycleConfirmedBy: [],
  cycleLength: 28,
  quietDays: 6,
  cycleConfirmedByPhool: false,
  cycleHistory: [],
  nextMeet: "",
  nextMeetBy: "",
  nextMeetConfirmedBy: "",
  lastSignal: null,
  rattle: { lastSentAt: 0, by: "", target: "", text: "" },
  notes: [
    {
      id: "1",
      tag: "Day 1",
      by: "Phool",
      text: "Warm tea, zero rush, tell me when you get a quiet minute.",
      at: "Pinned",
      pinned: true,
      reply: { by: "Bliss", text: "Right here with you—keeping it gentle.", at: "Today" }
    }
  ],
  profiles: {
    bliss: { sizes: "", orders: "", comfort: "", gear: "", grooming: "", trivia: "" },
    phool: { sizes: "", orders: "", comfort: "", beauty: "", scent: "", trivia: "" }
  },
  cornerPlacements: {
    bliss: {},
    phool: {}
  },
  cornerMarkedAt: {
    bliss: {},
    phool: {}
  },
  ourCornerConfirmed: {
    bliss: {},
    phool: {}
  },
  customCornerNotes: [],
  cornerArchives: []
};

let chatMessages = [];

document.querySelectorAll("img[data-logo]").forEach((img) => {
  img.addEventListener("error", () => {
    if (img.dataset.fallbackApplied) return;
    img.dataset.fallbackApplied = "1";
    const c = document.createElement("canvas");
    c.width = 240; c.height = 240;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, 240, 240);
    ctx.strokeStyle = "#FF7BAC"; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(120, 120, 74, Math.PI * 0.78, Math.PI * 0.62, false); ctx.stroke();
    ctx.fillStyle = "#E60000"; ctx.beginPath(); ctx.arc(120, 120, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FF7BAC"; ctx.beginPath(); ctx.arc(174, 72, 13, 0, Math.PI * 2); ctx.fill();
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
  const history = Array.isArray(safe.cycleHistory) ? safe.cycleHistory.filter((item) => item && item.date).slice(0, 24) : [];
  const notes = Array.isArray(safe.notes)
    ? safe.notes.filter((n) => n && typeof n.text === "string").slice(0, MAX_POCKET_NOTES)
    : state.notes;
  return {
    cycleStart: safe.cycleStart || new Date().toISOString().slice(0, 10),
    prevCycleStart: safe.prevCycleStart || "",
    nextCycleStart: safe.nextCycleStart || "",
    prevCycleConfirmedBy: Array.isArray(safe.prevCycleConfirmedBy) ? safe.prevCycleConfirmedBy : [],
    cycleLength: Math.min(45, Math.max(18, Number(safe.cycleLength) || 28)),
    quietDays: Number(safe.quietDays) || 6,
    cycleConfirmedByPhool: Boolean(safe.cycleConfirmedByPhool),
    cycleHistory: history,
    nextMeet: safe.nextMeet || "",
    nextMeetBy: safe.nextMeetBy || "",
    nextMeetConfirmedBy: safe.nextMeetConfirmedBy || "",
    lastSignal: safe.lastSignal || null,
    rattle: {
      lastSentAt: Number(safe.rattle?.lastSentAt) || 0,
      by: safe.rattle?.by || "",
      target: safe.rattle?.target || "",
      text: safe.rattle?.text || ""
    },
    notes,
    profiles: {
      bliss: { sizes: "", orders: "", comfort: "", gear: "", grooming: "", trivia: "", ...(safe.profiles?.bliss || {}) },
      phool: { sizes: "", orders: "", comfort: "", beauty: "", scent: "", trivia: "", ...(safe.profiles?.phool || {}) }
    },
    cornerPlacements: {
      bliss: { ...(safe.cornerPlacements?.bliss || {}) },
      phool: { ...(safe.cornerPlacements?.phool || {}) }
    },
    cornerMarkedAt: {
      bliss: { ...(safe.cornerMarkedAt?.bliss || {}) },
      phool: { ...(safe.cornerMarkedAt?.phool || {}) }
    },
    ourCornerConfirmed: {
      bliss: { ...(safe.ourCornerConfirmed?.bliss || {}) },
      phool: { ...(safe.ourCornerConfirmed?.phool || {}) }
    },
    customCornerNotes: Array.isArray(safe.customCornerNotes) ? safe.customCornerNotes.slice(0, 60) : [],
    cornerArchives: Array.isArray(safe.cornerArchives) ? safe.cornerArchives.slice(0, 100) : []
  };
}

function promoteExpiredArchives(silent = true) {
  const now = Date.now();
  let changed = false;
  const archives = Array.isArray(state.cornerArchives) ? [...state.cornerArchives] : [];
  const existingKeys = new Set(archives.map((a) => a.archiveKey).filter(Boolean));

  ["bliss", "phool"].forEach((role) => {
    const label = role === "phool" ? "Phool" : "Bliss";
    const fields = CORNER_FIELDS[role] || [];
    const prof = state.profiles?.[role] || {};
    const places = state.cornerPlacements?.[role] || {};
    const marked = state.cornerMarkedAt?.[role] || {};

    fields.forEach((f) => {
      const markedTs = Number(marked[f.key] || 0);
      const val = String(prof[f.key] || "").trim();
      if (!markedTs || !val) return;
      if (now - markedTs >= ARCHIVE_DELAY_MS) {
        const dest = places[f.key] === "our" ? "our" : "mine";
        const archiveKey = `field_${role}_${f.key}_${markedTs}`;
        if (!existingKeys.has(archiveKey)) {
          existingKeys.add(archiveKey);
          archives.unshift({
            archiveKey,
            byRole: role,
            by: label,
            title: f.label,
            text: val,
            dest,
            at: new Date(markedTs + ARCHIVE_DELAY_MS).toLocaleString()
          });
          changed = true;
        }
      }
    });
  });

  const remainingCustom = [];
  (state.customCornerNotes || []).forEach((n) => {
    const markedTs = Number(n.markedAt || 0);
    if (markedTs && now - markedTs >= ARCHIVE_DELAY_MS) {
      const archiveKey = `custom_${n.id || markedTs}`;
      if (!existingKeys.has(archiveKey)) {
        existingKeys.add(archiveKey);
        archives.unshift({
          archiveKey,
          byRole: n.byRole || "bliss",
          by: n.by || "Bliss",
          title: n.title || "Custom Note",
          text: n.text || "",
          dest: n.dest === "our" ? "our" : "mine",
          at: new Date(markedTs + ARCHIVE_DELAY_MS).toLocaleString()
        });
      }
      changed = true;
    } else {
      remainingCustom.push(n);
    }
  });

  if (changed) {
    state.customCornerNotes = remainingCustom.slice(0, 60);
    state.cornerArchives = archives.slice(0, 100);
    writeLocalCache();
    if (!silent && dbRef && fbSet) {
      fbSet(dbRef, sanitizeForFirebase(state)).catch(() => {});
    }
  }
  return changed;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function setAuthStatus(msg) { const el = document.getElementById("authStatus"); if (el) el.textContent = msg; }
function setSyncBanner(msg) {
  const el = document.getElementById("syncBanner");
  if (!el) return;
  if (!msg) { el.classList.add("hidden"); el.textContent = ""; return; }
  el.classList.remove("hidden"); el.textContent = msg;
}

function cacheKey(key) { return `28_6_cache_${key}`; }
function writeLocalCache() { if (!activeEmailKey) return; try { localStorage.setItem(cacheKey(activeEmailKey), JSON.stringify(state)); } catch {} }
function readLocalCache(key) {
  try { const raw = localStorage.getItem(cacheKey(key)); return raw ? normalizeState(JSON.parse(raw)) : null; } catch { return null; }
}

function saveState(toastMsg = "Saved") {
  state = normalizeState(state);
  promoteExpiredArchives(true);
  writeLocalCache();
  if (dbRef && fbSet) {
    fbSet(dbRef, sanitizeForFirebase(state))
      .then(() => { lastDbErrorCode = ""; setSyncBanner(""); showToast(toastMsg); })
      .catch((err) => {
        const code = err?.code || "permission-denied";
        lastDbErrorCode = code;
        setSyncBanner(`Sync error (${code}). Check Realtime Database Rules for ${activeEmailKey}.`);
        showToast(`Sync error: ${code}`);
      });
  }
}

function getRattleRemainingMs() {
  const elapsed = Date.now() - (Number(state.rattle?.lastSentAt) || 0);
  return Math.max(0, RATTLE_COOLDOWN_MS - elapsed);
}
function formatCooldown(ms) {
  const totalMin = Math.ceil(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function renderRattleCooldown() {
  const btn = document.getElementById("rattleBtn");
  const tag = document.getElementById("rattleCooldownLabel");
  if (!btn || !tag) return;
  const rem = getRattleRemainingMs();
  if (rem > 0) { btn.disabled = true; tag.textContent = formatCooldown(rem); tag.classList.remove("hidden"); }
  else { btn.disabled = false; tag.classList.add("hidden"); }
}
function triggerRattle() {
  const rem = getRattleRemainingMs();
  if (rem > 0) { showToast(`Rattle refills in ${formatCooldown(rem)}`); return; }
  const target = currentUserRole === "phool" ? "bliss" : "phool";
  const byLabel = currentUserRole === "phool" ? "Phool" : "Bliss";
  const targetLabel = target === "phool" ? "Phool" : "Bliss";
  const now = Date.now();
  state.rattle = { lastSentAt: now, by: byLabel, target, text: `Missing you — rattle from ${byLabel}` };
  lastSeenRattleTs = now;
  const btn = document.getElementById("rattleBtn");
  btn?.classList.remove("rattle-anim"); void btn?.offsetWidth; btn?.classList.add("rattle-anim");
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification("28.6", { body: `Missing you (${targetLabel})` }); } catch {}
  }
  saveState(`Rattle sent to ${targetLabel}: Missing you`);
  renderRattleCooldown();
}
function checkIncomingRattle() {
  const r = state.rattle;
  if (!r || !r.lastSentAt || r.lastSentAt <= lastSeenRattleTs) return;
  lastSeenRattleTs = r.lastSentAt;
  if (r.target === currentUserRole) {
    showToast(`${r.by || "Partner"} rattled: Missing you`);
    const btn = document.getElementById("rattleBtn");
    btn?.classList.remove("rattle-anim"); void btn?.offsetWidth; btn?.classList.add("rattle-anim");
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification("28.6", { body: `${r.by}: Missing you` }); } catch {}
    }
  }
}

function isOnlineFresh(entry) {
  if (!entry || !entry.online) return false;
  return Date.now() - Number(entry.at || 0) < 90000;
}
function bothOnline() { return isOnlineFresh(presence.bliss) && isOnlineFresh(presence.phool); }

function getUnseenFrom(role) {
  return chatMessages.filter((m) => m.byRole === role && !(m.seenBy && m.seenBy[currentUserRole]));
}

function hasAnyPendingIncoming() {
  return chatMessages.some((m) => m.byRole !== currentUserRole && !(m.repliedBy && m.repliedBy[currentUserRole]));
}

function renderPresence() {
  const blissOn = isOnlineFresh(presence.bliss);
  const phoolOn = isOnlineFresh(presence.phool);
  const both = blissOn && phoolOn;
  document.getElementById("dotBliss").className = `status-dot ${blissOn ? "online" : "offline"}`;
  document.getElementById("dotPhool").className = `status-dot ${phoolOn ? "online" : "offline"}`;
  document.getElementById("presenceBlissBtn").classList.toggle("can-chat", both && currentUserRole !== "bliss");
  document.getElementById("presencePhoolBtn").classList.toggle("can-chat", both && currentUserRole !== "phool");

  ["bliss", "phool"].forEach((role) => {
    const cap = role === "bliss" ? "Bliss" : "Phool";
    const badge = document.getElementById(`badge${cap}`);
    const bubble = document.getElementById(`bubble${cap}`);
    const unseen = role === currentUserRole ? [] : getUnseenFrom(role);
    if (unseen.length > 0) {
      badge.textContent = String(unseen.length);
      badge.classList.remove("hidden");
      const latest = unseen[unseen.length - 1];
      bubble.textContent = latest.text || latest.imageLabel || "New message";
      bubble.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
      bubble.classList.add("hidden");
    }
  });

  if (both) {
    chatOpen = true;
    chatTemporaryOpen = false;
    document.getElementById("chatDrawer").classList.remove("hidden");
    const otherRole = currentUserRole === "bliss" ? "phool" : "bliss";
    document.getElementById("chatTitle").textContent = `Chat with ${otherRole === "phool" ? "Phool" : "Bliss"}`;
    renderKeepsakeTray();
    renderEmojiTray();
    renderChatMessages();
  } else if (!chatTemporaryOpen || !hasAnyPendingIncoming()) {
    chatOpen = false;
    chatTemporaryOpen = false;
    document.getElementById("chatDrawer").classList.add("hidden");
  }
}

function deleteChatMessageForBoth(msgKey) {
  if (!msgKey) return;
  chatMessages = chatMessages.filter((m) => m.key !== msgKey);
  if (dbInstance) {
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, remove }) => remove(ref(dbInstance, `our_space/chat/${msgKey}`)).catch(() => {}))
      .catch(() => {});
  }
  renderPresence();
  if (chatOpen) renderChatMessages();
}

function markIncomingSeenAndPurge() {
  const incoming = chatMessages.filter((m) => m.byRole !== currentUserRole);
  if (!incoming.length) return;
  incoming.forEach((m) => {
    m.seenBy = { ...(m.seenBy || {}), [currentUserRole]: true };
    if (dbInstance && m.key) {
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
        .then(({ ref, set }) => set(ref(dbInstance, `our_space/chat/${m.key}/seenBy/${currentUserRole}`), true).catch(() => {}))
        .catch(() => {});
    }
  });
  clearTimeout(chatPurgeTimer);
  chatPurgeTimer = setTimeout(() => {
    const toDelete = chatMessages.filter((m) => m.byRole !== currentUserRole && (m.seenBy?.[currentUserRole] || m.repliedBy?.[currentUserRole]));
    toDelete.forEach((m) => deleteChatMessageForBoth(m.key));
  }, 1600);
}

function renderKeepsakeTray() {
  const tray = document.getElementById("keepsakeTray"); tray.innerHTML = "";
  LOVE_KEEPSAKES.forEach((k) => {
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "keepsake-btn";
    btn.innerHTML = `<img src="${k.src}" alt="${escapeHtml(k.label)}" /><span>${escapeHtml(k.label)}</span>`;
    btn.addEventListener("click", () => sendChatMessage("", k)); tray.appendChild(btn);
  });
}
function renderEmojiTray() {
  const tray = document.getElementById("emojiTray"); if (!tray) return; tray.innerHTML = "";
  LOVE_EMOJIS.forEach((emoji) => {
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "emoji-btn"; btn.textContent = emoji;
    btn.addEventListener("click", () => sendEmojiReaction(emoji)); tray.appendChild(btn);
  });
}
function renderChatMessages() {
  const box = document.getElementById("chatMessages"); box.innerHTML = "";
  if (!chatMessages.length) {
    box.innerHTML = `<div class="empty-state">No active messages—seen or replied messages clear for both.</div>`;
    return;
  }
  chatMessages.slice(-40).forEach((m) => {
    const mine = m.byRole === currentUserRole;
    const div = document.createElement("div"); div.className = `chat-bubble ${mine ? "mine" : ""}`;
    const imgHtml = m.imageSrc ? `<img class="chat-img" src="${escapeHtml(m.imageSrc)}" alt="${escapeHtml(m.imageLabel || "Keepsake")}" />` : "";
    const textHtml = m.text ? `<div class="${m.isEmojiOnly ? "chat-emoji-only" : ""}">${escapeHtml(m.text)}</div>` : "";
    const replyBtnHtml = !mine
      ? `<button type="button" class="chat-reply-btn" data-reply-key="${escapeHtml(m.key)}">Reply &amp; Clear</button>`
      : "";
    div.innerHTML = `${imgHtml}${textHtml}<div class="chat-meta">${escapeHtml(m.by || "")} · ${escapeHtml(m.time || "")}</div>${replyBtnHtml}`;
    div.querySelector("[data-reply-key]")?.addEventListener("click", () => {
      const replyText = window.prompt(`Reply to ${m.by || "partner"}:`);
      if (replyText === null) return;
      const clean = replyText.trim();
      if (clean && bothOnline()) sendChatMessage(`↳ ${clean}`, null);
      m.repliedBy = { ...(m.repliedBy || {}), [currentUserRole]: true };
      deleteChatMessageForBoth(m.key);
      showToast(clean && !bothOnline() ? "Cleared (partner offline for reply)" : "Replied & cleared for both");
    });
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}
function sendChatMessage(text, keepsake = null) {
  if (!bothOnline()) { showToast("Both must be online to send new messages"); return; }
  const clean = String(text || "").trim(); if (!clean && !keepsake) return;
  const msg = {
    key: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    byRole: currentUserRole,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    text: clean,
    isEmojiOnly: false,
    imageSrc: keepsake ? keepsake.src : "",
    imageLabel: keepsake ? keepsake.label : "",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    ts: Date.now(),
    seenBy: { [currentUserRole]: true },
    repliedBy: {}
  };
  if (dbInstance) {
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, set }) => set(ref(dbInstance, `our_space/chat/${msg.key}`), sanitizeForFirebase(msg)))
      .catch((err) => showToast(`Chat error: ${err?.code || "permission-denied"}`));
  }
}
function sendEmojiReaction(emoji) {
  if (!bothOnline()) { showToast("Both must be online to send new messages"); return; }
  const msg = {
    key: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    byRole: currentUserRole,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    text: emoji,
    isEmojiOnly: true,
    imageSrc: "",
    imageLabel: "",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    ts: Date.now(),
    seenBy: { [currentUserRole]: true },
    repliedBy: {}
  };
  if (dbInstance) {
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, set }) => set(ref(dbInstance, `our_space/chat/${msg.key}`), sanitizeForFirebase(msg)))
      .catch((err) => showToast(`Chat error: ${err?.code || "permission-denied"}`));
  }
}

function parseIsoDate(iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}
function formatIsoDate(dateObj) {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`;
}
function getCycleLength() { return Math.min(45, Math.max(18, Number(state.cycleLength) || 28)); }
function getCycleDayForDate(targetDate) {
  const start = parseIsoDate(state.cycleStart) || new Date();
  const diff = Math.floor((new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()) - new Date(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000);
  const len = getCycleLength();
  return (((diff % len) + len) % len) + 1;
}
function phaseMeta(day, quietDays) {
  if (day <= quietDays) return { key: "rest", label: "Quiet / Rest Mode", window: `Days 1–${quietDays}`, desc: "Slow down, keep it warm and easy." };
  if (day <= 12) return { key: "light", label: "Light / Clear", window: `Days ${quietDays + 1}–12`, desc: "Energy is gradually returning." };
  if (day <= 17) return { key: "warm", label: "Ovulation / Warm", window: "Days 13–17", desc: "Mid-rhythm window—warm and open." };
  return { key: "cloudy", label: "Cloudy / Sensitive", window: `Days 18–${getCycleLength()}`, desc: "Extra patience, softer plans, zero pressure." };
}

function isPrevCycleConfirmedByBoth() {
  const list = Array.isArray(state.prevCycleConfirmedBy) ? state.prevCycleConfirmedBy : [];
  return list.includes("bliss") && list.includes("phool");
}

function describeMathNumber(n) {
  const reasons = [];
  if (n === 1024) reasons.push("a power of 2 (2^10)");
  if (n === 1080) reasons.push("a highly composite angle/resolution milestone");
  if (n % 100 === 0) reasons.push("a clean hundred milestone");
  const sqrt = Math.round(Math.sqrt(n));
  if (sqrt * sqrt === n && n >= 100) reasons.push(`a perfect square (${sqrt} × ${sqrt})`);
  const cbrt = Math.round(Math.cbrt(n));
  if (cbrt * cbrt * cbrt === n && n >= 125) reasons.push(`a perfect cube (${cbrt}³)`);
  let a = 0, b = 1;
  while (b < n) { const t = a + b; a = b; b = t; }
  if (b === n && n >= 144) reasons.push("a Fibonacci sequence number");
  if (n >= 101) {
    let prime = true;
    for (let i = 2; i * i <= n; i++) { if (n % i === 0) { prime = false; break; } }
    if (prime) reasons.push("a prime number");
  }
  return reasons.length ? reasons.join(" and ") : "a special number milestone";
}

function getNextMathMilestone(daysTogether) {
  for (let d = daysTogether + 1; d <= daysTogether + 600; d++) {
    const desc = describeMathNumber(d);
    if (desc !== "a special number milestone") {
      return { label: `${d}`, reason: `${d} days together is ${desc} (${d - daysTogether}d away).` };
    }
  }
  const now = new Date();
  const monthsTogether = (now.getFullYear() - MET_DATE.getFullYear()) * 12 + (now.getMonth() - MET_DATE.getMonth());
  return { label: `${monthsTogether + 1}m`, reason: `${monthsTogether + 1} months together is the next calendar count.` };
}

function computeSpanFromDates(prevIso, nextIso) {
  const a = parseIsoDate(prevIso);
  const b = parseIsoDate(nextIso);
  if (!a || !b) return null;
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000);
  return diff >= 18 && diff <= 45 ? diff : null;
}

function logDay1(isoDate, toastMsg = "Day 1 logged") {
  if (state.cycleConfirmedByPhool) { showToast("Day 1 is locked after Phool's confirmation"); return; }
  if (!parseIsoDate(isoDate)) return;
  state.cycleStart = isoDate;
  saveState(toastMsg);
  renderCycleTab();
}

function renderCycleTab() {
  const len = getCycleLength();
  const now = new Date();
  const day = getCycleDayForDate(now);
  const phase = phaseMeta(day, Number(state.quietDays) || 6);

  document.getElementById("cycleDayVal").textContent = `Day ${day} of ${len}`;
  document.getElementById("phaseWindowVal").textContent = phase.window;
  document.getElementById("orbitLogo").style.transform = `rotate(${(((day - 1) / len) * 360).toFixed(1)}deg)`;
  document.getElementById("weatherTitle").textContent = phase.label;
  document.getElementById("weatherDesc").textContent = phase.desc;

  const startInput = document.getElementById("cycleStartInput");
  const saveCycleBtn = document.getElementById("saveCycleBtn");
  const confirmBtn = document.getElementById("confirmCycleBtn");
  const confirmStatus = document.getElementById("confirmStatusText");
  const confirmRow = confirmBtn.closest(".confirm-row");
  const unlockBtn = document.getElementById("resetPhoolLockBtn");

  startInput.value = state.cycleStart || "";
  startInput.disabled = state.cycleConfirmedByPhool;
  saveCycleBtn.disabled = state.cycleConfirmedByPhool;

  if (state.cycleConfirmedByPhool) {
    confirmRow.classList.add("locked");
    confirmStatus.textContent = "Confirmed by Phool · Day 1 locked";
    confirmBtn.textContent = "Locked"; confirmBtn.disabled = true;
    unlockBtn.classList.toggle("hidden", currentUserRole !== "phool");
  } else {
    confirmRow.classList.remove("locked");
    confirmStatus.textContent = "Awaiting Phool's confirmation";
    confirmBtn.textContent = "Confirm Day 1";
    confirmBtn.disabled = currentUserRole !== "phool";
    unlockBtn.classList.add("hidden");
  }

  document.getElementById("manualPrevStartInput").value = state.prevCycleStart || "";
  document.getElementById("manualNextStartInput").value = state.nextCycleStart || "";
  document.getElementById("manualCycleLenInput").value = len;
  document.getElementById("calcSpanText").textContent = `${len} days`;

  const confList = Array.isArray(state.prevCycleConfirmedBy) ? state.prevCycleConfirmedBy : [];
  const bothConf = isPrevCycleConfirmedByBoth();
  const prevConfBtn = document.getElementById("confirmPrevCycleBtn");
  const prevConfStatus = document.getElementById("prevConfirmStatus");
  if (bothConf) {
    prevConfBtn.textContent = "Confirmed by Both";
    prevConfBtn.classList.add("active");
    prevConfStatus.textContent = "Confirmed by Bliss & Phool · future months colorified.";
  } else {
    const alreadyMine = confList.includes(currentUserRole);
    prevConfBtn.textContent = alreadyMine ? "Confirmed by You" : "Confirm Pattern";
    prevConfBtn.classList.toggle("active", alreadyMine);
    prevConfStatus.textContent = confList.length
      ? `Confirmed by ${confList.map((r) => (r === "phool" ? "Phool" : "Bliss")).join(" & ")} · awaiting partner.`
      : "Needs confirmation from both Bliss & Phool to colorize future months.";
  }

  renderCalendar();
  renderSignals(phase.key);
}

function isFutureMonth(year, month) {
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth());
}

function renderCalendar() {
  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const futureMonth = isFutureMonth(year, month);
  const colorifyFuture = futureMonth && isPrevCycleConfirmedByBoth();

  document.getElementById("calMonthTitle").textContent = firstDay.toLocaleDateString([], { month: "long", year: "numeric" });
  document.getElementById("calModeNote").textContent = colorifyFuture
    ? `Future month · ${getCycleLength()}-day confirmed pattern`
    : futureMonth
      ? "Future month · awaiting both confirmations"
      : "Current & past months stay neutral";

  const todayIso = formatIsoDate(new Date());
  const quiet = Number(state.quietDays) || 6;
  const grid = document.getElementById("calGrid"); grid.innerHTML = "";

  for (let i = 0; i < firstDay.getDay(); i++) { const e = document.createElement("div"); e.className = "cal-day empty"; grid.appendChild(e); }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const iso = formatIsoDate(dateObj);
    const cycleDay = getCycleDayForDate(dateObj);
    const phase = phaseMeta(cycleDay, quiet);

    const btn = document.createElement("button"); btn.type = "button";
    const classes = ["cal-day"];
    if (colorifyFuture) classes.push("future-colored", `phase-${phase.key}`);
    if (iso === state.cycleStart) classes.push("is-logged-start");
    if (iso === todayIso) classes.push("is-today");
    btn.className = classes.join(" "); btn.textContent = String(d);
    btn.addEventListener("click", () => {
      document.getElementById("calSelectedInfo").textContent = `${iso} → Day ${cycleDay} (${phase.label})`;
      if (!state.cycleConfirmedByPhool) logDay1(iso, `Set ${iso} as Day 1`);
      else showToast("Day 1 is locked after Phool's confirmation");
    });
    grid.appendChild(btn);
  }
}

function sendSignal(label) {
  state.lastSignal = { label, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), by: currentUserRole === "phool" ? "Phool" : "Bliss" };
  saveState("Signal sent"); renderCycleTab();
}
function renderSignals(phaseKey) {
  const pack = PHASE_SIGNALS[phaseKey] || PHASE_SIGNALS.rest;
  document.getElementById("signalPhaseLabel").textContent = pack.label;
  const box = document.getElementById("signalsBox"); box.innerHTML = "";
  pack.items.forEach((label) => {
    const btn = document.createElement("button"); btn.type = "button";
    btn.className = "signal-btn" + (state.lastSignal?.label === label ? " active" : "");
    btn.textContent = label; btn.addEventListener("click", () => sendSignal(label)); box.appendChild(btn);
  });
  const customBtn = document.createElement("button"); customBtn.type = "button"; customBtn.className = "signal-btn"; customBtn.textContent = "Custom...";
  customBtn.addEventListener("click", () => {
    const row = document.getElementById("customSignalRow"); row.classList.toggle("hidden");
    if (!row.classList.contains("hidden")) document.getElementById("customSignalInput").focus();
  });
  box.appendChild(customBtn);
  const sigText = document.getElementById("lastSignalText");
  if (state.lastSignal) sigText.textContent = `Latest: ${state.lastSignal.by ? state.lastSignal.by + " · " : ""}"${state.lastSignal.label}" (${state.lastSignal.time})`;
}

function renderNotes() {
  const list = document.getElementById("notesList");
  const notes = (Array.isArray(state.notes) ? [...state.notes] : []).slice(0, MAX_POCKET_NOTES).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  document.getElementById("notesCount").textContent = `${notes.length} / ${MAX_POCKET_NOTES}`;
  list.innerHTML = "";
  if (!notes.length) { list.innerHTML = `<div class="empty-state">No pocket notes yet.</div>`; return; }
  notes.forEach((n) => {
    const item = document.createElement("div"); item.className = "note-item" + (n.pinned ? " pinned" : "");
    const replyHtml = n.reply?.text ? `<div class="note-reply"><div class="note-reply-meta">${escapeHtml(n.reply.by || "Bliss")} · ${escapeHtml(n.reply.at || "")}</div><div>${escapeHtml(n.reply.text)}</div></div>` : "";
    const replyBtnLabel = n.reply?.text ? "Edit reply" : "Respond";
    item.innerHTML = `<div>${escapeHtml(n.text)}</div>${replyHtml}<div class="note-footer"><div class="note-meta">${escapeHtml((n.pinned ? "Pinned · " : "") + (n.by || "Shared") + " · " + (n.tag || "Anytime") + " · " + (n.at || ""))}</div><div class="note-actions"><button type="button" class="mini-btn" data-reply="${escapeHtml(n.id)}">${replyBtnLabel}</button><button type="button" class="mini-btn ${n.pinned ? "active" : ""}" data-pin="${escapeHtml(n.id)}">${n.pinned ? "Unpin" : "Pin"}</button><button type="button" class="mini-btn" data-del="${escapeHtml(n.id)}">Delete</button></div></div>`;
    item.querySelector("[data-reply]")?.addEventListener("click", () => {
      const responder = currentUserRole === "phool" ? "Phool" : "Bliss";
      const draft = window.prompt(`Respond as ${responder}:`, n.reply?.text || "");
      if (draft === null) return;
      const clean = draft.trim();
      state.notes = (state.notes || []).map((x) => x.id === n.id ? { ...x, reply: clean ? { by: responder, text: clean, at: new Date().toLocaleDateString() } : null } : x);
      saveState(clean ? "Response saved" : "Response cleared"); renderNotes();
    });
    item.querySelector("[data-pin]")?.addEventListener("click", () => { state.notes = (state.notes || []).map((x) => x.id === n.id ? { ...x, pinned: !x.pinned } : x); saveState(n.pinned ? "Unpinned" : "Pinned"); renderNotes(); });
    item.querySelector("[data-del]")?.addEventListener("click", () => { state.notes = (state.notes || []).filter((x) => x.id !== n.id); saveState("Note deleted"); renderNotes(); });
    list.appendChild(item);
  });
}

function renderInsightTab() {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysTogether = Math.max(0, Math.floor((todayMidnight - MET_DATE.getTime()) / 86400000));
  const milestone = getNextMathMilestone(daysTogether);

  document.getElementById("togetherVal").textContent = `${daysTogether} days`;
  document.getElementById("milestoneVal").textContent = milestone.label;

  const explainEl = document.getElementById("milestoneExplain");
  explainEl.textContent = milestone.reason;
  explainEl.classList.toggle("hidden", !milestoneExpanded);
  document.getElementById("milestoneBoxBtn").setAttribute("aria-expanded", String(milestoneExpanded));

  const meetInput = document.getElementById("nextMeetInput"); meetInput.value = state.nextMeet || "";
  const confirmRow = document.getElementById("meetConfirmRow");
  const confirmText = document.getElementById("meetConfirmText");
  const confirmBtn = document.getElementById("confirmMeetBtn");
  const countdownEl = document.getElementById("meetCountdown");

  const targetDate = state.nextMeet ? parseIsoDate(state.nextMeet) : null;
  if (!targetDate) {
    confirmRow.classList.add("hidden");
    countdownEl.textContent = "No date planned yet — pick a day together and make something soft to look forward to.";
    renderNotes(); return;
  }

  confirmRow.classList.remove("hidden");
  const byLabel = state.nextMeetBy === "phool" ? "Phool" : "Bliss";
  const myLabel = currentUserRole === "phool" ? "phool" : "bliss";
  if (state.nextMeetConfirmedBy) {
    confirmRow.classList.add("locked");
    confirmText.textContent = `Logged by ${byLabel} · Confirmed by ${state.nextMeetConfirmedBy === "phool" ? "Phool" : "Bliss"}`;
    confirmBtn.textContent = "Confirmed"; confirmBtn.disabled = true;
  } else {
    confirmRow.classList.remove("locked");
    confirmText.textContent = `Logged by ${byLabel} · Awaiting confirmation`;
    confirmBtn.textContent = "Confirm Date"; confirmBtn.disabled = state.nextMeetBy === myLabel;
  }

  const todayIso = formatIsoDate(now);
  const targetMidnight = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime();
  const middayTarget = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 12, 0, 0).getTime();

  if (state.nextMeet === todayIso) {
    const diffMs = middayTarget - now.getTime();
    countdownEl.textContent = diffMs > 0 ? `Today · ${Math.floor(diffMs / 3600000)}h ${Math.floor((diffMs % 3600000) / 60000)}m until midday` : "Today · Midday reached";
  } else {
    const diffMs = Math.max(0, targetMidnight - now.getTime());
    countdownEl.textContent = `${Math.floor(diffMs / 86400000)}d · ${Math.floor((diffMs % 86400000) / 3600000)}h · ${Math.floor((diffMs % 3600000) / 60000)}m`;
  }
  renderNotes();
}

function renderStagedNotes() {
  const box = document.getElementById("stagedNotesList");
  box.innerHTML = "";
  stagedCornerNotes.forEach((n, idx) => {
    const div = document.createElement("div");
    div.className = "staged-note-item";
    div.innerHTML = `<strong>${escapeHtml(n.title || "Custom Note")}</strong> · <span class="small-muted">${n.dest === "our" ? "Shift to Our Corner" : "Keep in My Corner"} · archives in 24h</span><div>${escapeHtml(n.text)}</div><button type="button" class="mini-btn mt-8" data-rm="${idx}">Remove</button>`;
    div.querySelector("[data-rm]")?.addEventListener("click", () => {
      stagedCornerNotes.splice(idx, 1);
      renderStagedNotes();
    });
    box.appendChild(div);
  });
}

function renderPreviousArchives() {
  const box = document.getElementById("previousArchivesList");
  const list = Array.isArray(state.cornerArchives) ? state.cornerArchives : [];
  box.innerHTML = "";
  if (!list.length) {
    box.innerHTML = `<div class="empty-state">Marked entries shift here automatically after 24 hours.</div>`;
    return;
  }
  list.slice(0, 30).forEach((item) => {
    const div = document.createElement("div");
    div.className = "archive-item";
    div.innerHTML = `<div><span class="shared-author">${escapeHtml(item.by || "Bliss")}:</span> <strong>${escapeHtml(item.title || "Note")}</strong> — ${escapeHtml(item.text || "")}</div><div class="archive-meta">From ${item.dest === "our" ? "Our Corner" : "My Corner"} · ${escapeHtml(item.at || "")}</div>`;
    box.appendChild(div);
  });
}

function renderProfile() {
  promoteExpiredArchives(false);
  document.querySelectorAll("#profileSeg button").forEach((b) => b.classList.toggle("active", b.dataset.who === currentCornerTab));
  const banner = document.getElementById("cornerBanner");
  const acc = document.getElementById("accordions");
  const saveBtn = document.getElementById("saveProfileBtn");
  const customBox = document.getElementById("customNoteBox");
  acc.innerHTML = "";

  if (currentCornerTab === "shared") {
    banner.textContent = "Our Corner — entries shifted from My Corner by Bliss and Phool, each named individually.";
    saveBtn.classList.add("hidden");
    customBox.classList.add("hidden");

    const roles = [{ role: "bliss", label: "Bliss" }, { role: "phool", label: "Phool" }];
    let hasAny = false;

    roles.forEach(({ role, label }) => {
      const fields = CORNER_FIELDS[role] || [];
      const prof = state.profiles?.[role] || {};
      const places = state.cornerPlacements?.[role] || {};
      const confirmed = state.ourCornerConfirmed?.[role] || {};

      fields.forEach((f) => {
        const val = String(prof[f.key] || "").trim();
        if (places[f.key] === "our" && confirmed[f.key] && val) {
          hasAny = true;
          const card = document.createElement("div");
          card.className = "shared-entry-card";
          card.innerHTML = `<div class="shared-entry-title">${escapeHtml(f.label)}</div><div class="shared-entry-line"><span class="shared-author">${escapeHtml(label)}:</span> ${escapeHtml(val)}</div>`;
          acc.appendChild(card);
        }
      });
    });

    (state.customCornerNotes || []).filter((n) => n.dest === "our").forEach((n) => {
      hasAny = true;
      const card = document.createElement("div");
      card.className = "shared-entry-card";
      card.innerHTML = `<div class="shared-entry-title">${escapeHtml(n.title || "Custom Note")}</div><div class="shared-entry-line"><span class="shared-author">${escapeHtml(n.by || "Shared")}:</span> ${escapeHtml(n.text || "")}</div>`;
      acc.appendChild(card);
    });

    if (!hasAny) {
      acc.innerHTML = `<div class="empty-state">No entries shifted to Our Corner yet. Use My Corner to shift an entry here.</div>`;
    }
    renderPreviousArchives();
    return;
  }

  saveBtn.classList.remove("hidden");
  customBox.classList.remove("hidden");
  const fields = CORNER_FIELDS[currentUserRole] || CORNER_FIELDS.bliss;
  const prof = state.profiles?.[currentUserRole] || {};
  const places = state.cornerPlacements?.[currentUserRole] || {};

  banner.textContent = currentUserRole === "phool"
    ? "My Corner (Phool) — marked entries archive after 24 hours."
    : "My Corner (Bliss) — marked entries archive after 24 hours.";

  fields.forEach((f, idx) => {
    const mode = places[f.key] === "our" ? "our" : "mine";
    const det = document.createElement("details");
    if (idx === 0) det.open = true;
    det.innerHTML = `
      <summary>${escapeHtml(f.label)}<span>+</span></summary>
      <textarea data-field="${escapeHtml(f.key)}" rows="2" placeholder="${escapeHtml(f.placeholder)}">${escapeHtml(prof[f.key] || "")}</textarea>
      <div class="corner-mode-bar">
        <span class="small-muted">${mode === "our" ? "Shifted to Our Corner" : "Kept in My Corner"}</span>
        <button type="button" class="mini-btn ${mode === "our" ? "active" : ""}" data-place-toggle="${escapeHtml(f.key)}">
          ${mode === "our" ? "Keep in My Corner" : "Shift to Our Corner"}
        </button>
      </div>
    `;
    det.querySelector("[data-place-toggle]")?.addEventListener("click", () => {
      const ta = det.querySelector("textarea[data-field]");
      const textVal = ta ? ta.value : (prof[f.key] || "");
      state.profiles[currentUserRole] = { ...(state.profiles[currentUserRole] || {}), [f.key]: textVal };
      const nextMode = mode === "our" ? "mine" : "our";
      state.cornerPlacements[currentUserRole] = { ...(state.cornerPlacements[currentUserRole] || {}), [f.key]: nextMode };
      state.cornerMarkedAt[currentUserRole] = { ...(state.cornerMarkedAt[currentUserRole] || {}), [f.key]: Date.now() };
      state.ourCornerConfirmed[currentUserRole] = {
        ...(state.ourCornerConfirmed[currentUserRole] || {}),
        [f.key]: nextMode === "our" && Boolean(textVal.trim())
      };
      saveState(nextMode === "our" ? "Shifted to Our Corner (archives in 24h)" : "Kept in My Corner (archives in 24h)");
      renderProfile();
    });
    acc.appendChild(det);
  });

  (state.customCornerNotes || []).filter((n) => n.byRole === currentUserRole && n.dest === "mine").forEach((n) => {
    const card = document.createElement("div");
    card.className = "shared-entry-card";
    card.innerHTML = `<div class="shared-entry-title">${escapeHtml(n.title || "Custom Note")}</div><div class="shared-entry-line">${escapeHtml(n.text || "")}</div>`;
    acc.appendChild(card);
  });

  renderStagedNotes();
  renderPreviousArchives();
}

function escapeHtml(str) { return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }

function switchTab(tab) {
  document.querySelectorAll("#bottomNav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.getElementById("tabCycle").classList.toggle("hidden", tab !== "cycle");
  document.getElementById("tabInsight").classList.toggle("hidden", tab !== "insight");
  document.getElementById("tabCorner").classList.toggle("hidden", tab !== "corner");
  if (tab === "cycle") renderCycleTab();
  if (tab === "insight") renderInsightTab();
  if (tab === "corner") renderProfile();
}

function openChatWithPartner(targetRole) {
  if (targetRole === currentUserRole) return;
  const hasPending = chatMessages.some((m) => m.byRole === targetRole && !(m.repliedBy && m.repliedBy[currentUserRole]));
  if (!bothOnline() && !hasPending) { showToast("Both Bliss and Phool must be green/online to chat"); return; }
  switchTab("insight");
  chatOpen = true;
  chatTemporaryOpen = !bothOnline();
  document.getElementById("chatDrawer").classList.remove("hidden");
  document.getElementById("chatTitle").textContent = `Chat with ${targetRole === "phool" ? "Phool" : "Bliss"}`;
  renderKeepsakeTray();
  renderEmojiTray();
  renderChatMessages();
  markIncomingSeenAndPurge();
  renderPresence();
}

function enterApp(role) {
  currentUserRole = role;
  currentCornerTab = "mine";
  customNoteDest = "mine";
  stagedCornerNotes = [];
  milestoneExpanded = false;
  chatOpen = false;
  chatTemporaryOpen = false;
  presence[role] = { online: true, at: Date.now() };

  document.getElementById("authView").classList.add("hidden");
  ["mainView", "bottomNav", "signOutBtn", "rattleBtn", "presenceBar"].forEach((id) => document.getElementById(id).classList.remove("hidden"));
  document.getElementById("chatDrawer").classList.add("hidden");

  const label = role === "phool" ? "Phool" : "Bliss";
  document.getElementById("modeBadge").textContent = label;
  document.getElementById("roleSubtitle").textContent = `Signed in as ${label}`;
  setAuthStatus("");

  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  clearInterval(cooldownTimer); cooldownTimer = setInterval(renderRattleCooldown, 30000);
  clearInterval(insightTimer); insightTimer = setInterval(() => { if (!document.getElementById("tabInsight").classList.contains("hidden")) renderInsightTab(); }, 30000);
  clearInterval(archiveTimer); archiveTimer = setInterval(() => {
    if (promoteExpiredArchives(false)) {
      if (!document.getElementById("tabCorner").classList.contains("hidden")) renderProfile();
    }
  }, 60000);

  promoteExpiredArchives(false);
  switchTab("cycle"); renderPresence(); renderRattleCooldown();
}

document.getElementById("rattleBtn").addEventListener("click", triggerRattle);
document.getElementById("presenceBlissBtn").addEventListener("click", () => openChatWithPartner("bliss"));
document.getElementById("presencePhoolBtn").addEventListener("click", () => openChatWithPartner("phool"));
document.getElementById("chatCollapseBtn").addEventListener("click", () => {
  markIncomingSeenAndPurge();
  chatOpen = false;
  chatTemporaryOpen = false;
  document.getElementById("chatDrawer").classList.add("hidden");
  renderPresence();
});
document.getElementById("chatSendBtn").addEventListener("click", () => { const i = document.getElementById("chatInput"); const t = i.value.trim(); if (!t) return; i.value = ""; sendChatMessage(t, null); });

document.getElementById("toggleManualEditBtn").addEventListener("click", () => { document.getElementById("manualEditPanel").classList.toggle("hidden"); });

const syncManualSpan = () => {
  const prevIso = document.getElementById("manualPrevStartInput").value;
  const nextIso = document.getElementById("manualNextStartInput").value;
  const calc = computeSpanFromDates(prevIso, nextIso);
  if (calc) {
    document.getElementById("manualCycleLenInput").value = calc;
    document.getElementById("calcSpanText").textContent = `${calc} days`;
  } else {
    const len = Number(document.getElementById("manualCycleLenInput").value) || getCycleLength();
    document.getElementById("calcSpanText").textContent = `${len} days`;
  }
};
document.getElementById("manualPrevStartInput").addEventListener("change", syncManualSpan);
document.getElementById("manualNextStartInput").addEventListener("change", syncManualSpan);
document.getElementById("manualCycleLenInput").addEventListener("input", syncManualSpan);

document.getElementById("saveManualCycleBtn").addEventListener("click", () => {
  const prevIso = document.getElementById("manualPrevStartInput").value;
  const nextIso = document.getElementById("manualNextStartInput").value;
  const calc = computeSpanFromDates(prevIso, nextIso);
  const manualLen = Number(document.getElementById("manualCycleLenInput").value);
  state.prevCycleStart = prevIso;
  state.nextCycleStart = nextIso;
  state.cycleLength = Math.min(45, Math.max(18, calc || manualLen || 28));
  state.prevCycleConfirmedBy = [currentUserRole];
  if (nextIso && parseIsoDate(nextIso) && !state.cycleConfirmedByPhool) state.cycleStart = nextIso;
  saveState(`Pattern set: ${state.cycleLength} days`);
  renderCycleTab();
});

document.getElementById("confirmPrevCycleBtn").addEventListener("click", () => {
  const list = new Set(Array.isArray(state.prevCycleConfirmedBy) ? state.prevCycleConfirmedBy : []);
  list.add(currentUserRole);
  state.prevCycleConfirmedBy = Array.from(list);
  saveState(isPrevCycleConfirmedByBoth() ? "Pattern confirmed by both" : "Pattern confirmed");
  renderCycleTab();
});

document.getElementById("saveCycleBtn").addEventListener("click", () => { const v = document.getElementById("cycleStartInput").value; if (v) logDay1(v, "Day 1 logged"); });
document.getElementById("confirmCycleBtn").addEventListener("click", () => { if (currentUserRole !== "phool") return; state.cycleConfirmedByPhool = true; saveState("Day 1 confirmed & locked"); renderCycleTab(); });
document.getElementById("resetPhoolLockBtn").addEventListener("click", () => { state.cycleConfirmedByPhool = false; saveState("Day 1 unlocked"); renderCycleTab(); });

document.getElementById("calPrevBtn").addEventListener("click", () => { calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1); renderCalendar(); });
document.getElementById("calNextBtn").addEventListener("click", () => { calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1); renderCalendar(); });

document.querySelectorAll("#bottomNav button").forEach((btn) => { btn.addEventListener("click", () => switchTab(btn.dataset.tab)); });
document.querySelectorAll("#profileSeg button").forEach((btn) => { btn.addEventListener("click", () => { currentCornerTab = btn.dataset.who; document.getElementById("saveStatus").textContent = ""; renderProfile(); }); });

document.getElementById("customNoteDestBtn").addEventListener("click", (e) => {
  customNoteDest = customNoteDest === "our" ? "mine" : "our";
  const btn = e.currentTarget;
  btn.textContent = customNoteDest === "our" ? "Shift to Our Corner" : "Keep in My Corner";
  btn.classList.toggle("active", customNoteDest === "our");
});

document.getElementById("addCustomNoteBtn").addEventListener("click", () => {
  const titleEl = document.getElementById("customNoteTitleInput");
  const textEl = document.getElementById("customNoteTextInput");
  const text = textEl.value.trim();
  if (!text) { showToast("Write a custom note first"); return; }
  stagedCornerNotes.push({
    id: String(Date.now() + Math.random()),
    title: titleEl.value.trim() || "Custom Note",
    text,
    dest: customNoteDest,
    byRole: currentUserRole,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    markedAt: Date.now(),
    at: new Date().toLocaleDateString()
  });
  titleEl.value = "";
  textEl.value = "";
  renderStagedNotes();
  showToast("Note staged — archives 24h after Save Corner");
});

document.getElementById("milestoneBoxBtn").addEventListener("click", () => { milestoneExpanded = !milestoneExpanded; renderInsightTab(); });
document.getElementById("sendCustomSignalBtn").addEventListener("click", () => { const i = document.getElementById("customSignalInput"); const t = i.value.trim(); if (!t) return; i.value = ""; document.getElementById("customSignalRow").classList.add("hidden"); sendSignal(t); });
document.getElementById("saveMeetBtn").addEventListener("click", () => { const val = document.getElementById("nextMeetInput").value; if (!val) return; state.nextMeet = val; state.nextMeetBy = currentUserRole; state.nextMeetConfirmedBy = ""; saveState("Next date logged"); renderInsightTab(); });
document.getElementById("confirmMeetBtn").addEventListener("click", () => { if (!state.nextMeet) return; state.nextMeetConfirmedBy = currentUserRole; saveState("Date confirmed"); renderInsightTab(); });

document.getElementById("addNoteBtn").addEventListener("click", () => {
  const i = document.getElementById("noteInput"), t = i.value.trim(); if (!t) return;
  state.notes = Array.isArray(state.notes) ? state.notes : [];
  state.notes.unshift({ id: String(Date.now()), tag: document.getElementById("noteTag").value, by: currentUserRole === "phool" ? "Phool" : "Bliss", text: t, at: new Date().toLocaleDateString(), pinned: false, reply: null });
  state.notes = state.notes.slice(0, MAX_POCKET_NOTES);
  i.value = ""; saveState("Note sent"); renderInsightTab();
});

document.getElementById("saveProfileBtn").addEventListener("click", () => {
  const now = Date.now();
  state.profiles = state.profiles || { bliss: {}, phool: {} };
  state.cornerMarkedAt = state.cornerMarkedAt || { bliss: {}, phool: {} };
  state.ourCornerConfirmed = state.ourCornerConfirmed || { bliss: {}, phool: {} };
  state.customCornerNotes = Array.isArray(state.customCornerNotes) ? [...state.customCornerNotes] : [];
  state.cornerArchives = Array.isArray(state.cornerArchives) ? [...state.cornerArchives] : [];

  const nextObj = { ...(state.profiles[currentUserRole] || {}) };
  const nextMarked = { ...(state.cornerMarkedAt[currentUserRole] || {}) };
  document.querySelectorAll("#accordions textarea[data-field]").forEach((ta) => {
    const k = ta.dataset.field;
    const prevVal = String(nextObj[k] || "");
    nextObj[k] = ta.value;
    if (ta.value.trim() && ta.value !== prevVal) {
      nextMarked[k] = now;
    }
    if (state.cornerPlacements?.[currentUserRole]?.[k] === "our") {
      state.ourCornerConfirmed[currentUserRole][k] = Boolean(ta.value.trim());
    }
  });
  state.profiles[currentUserRole] = nextObj;
  state.cornerMarkedAt[currentUserRole] = nextMarked;

  if (stagedCornerNotes.length) {
    const stamped = stagedCornerNotes.map((n) => ({ ...n, markedAt: now }));
    state.customCornerNotes = [...stamped, ...state.customCornerNotes].slice(0, 60);
    stagedCornerNotes = [];
  }

  saveState("Corner saved — archives after 24h");
  renderProfile();
  document.getElementById("saveStatus").textContent = "Saved to Realtime Database · shifts to Previous Archives after 24h.";
});

async function cleanupListeners() {
  clearInterval(heartbeatTimer); heartbeatTimer = null; clearInterval(cooldownTimer); cooldownTimer = null; clearInterval(insightTimer); insightTimer = null; clearInterval(archiveTimer); archiveTimer = null; clearTimeout(chatPurgeTimer); chatPurgeTimer = null;
  if (typeof unsubscribeDb === "function") { unsubscribeDb(); unsubscribeDb = null; }
  if (typeof unsubscribePresence === "function") { unsubscribePresence(); unsubscribePresence = null; }
  if (typeof unsubscribeChat === "function") { unsubscribeChat(); unsubscribeChat = null; }
  if (myPresenceRef && fbSet) await fbSet(myPresenceRef, { online: false, at: Date.now() }).catch(() => {});
  dbRef = null; presenceRef = null; myPresenceRef = null; chatRef = null;
}

document.getElementById("signOutBtn").addEventListener("click", async () => {
  await cleanupListeners(); activeEmailKey = ""; lastDbErrorCode = "";
  if (isNativeCapacitor()) {
    const { FirebaseAuthentication } = getCapacitorPlugins();
    if (FirebaseAuthentication?.signOut) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
  }
  if (authSignOut) await authSignOut().catch(() => {});
  presence = { bliss: { online: false, at: 0 }, phool: { online: false, at: 0 } }; chatOpen = false; chatTemporaryOpen = false; chatMessages = [];
  ["mainView", "bottomNav", "signOutBtn", "rattleBtn", "rattleCooldownLabel", "presenceBar", "chatDrawer"].forEach((id) => document.getElementById(id).classList.add("hidden"));
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("modeBadge").textContent = "28.6"; document.getElementById("roleSubtitle").textContent = "Bliss & Phool";
  setSyncBanner(""); setAuthStatus("Signed out."); showToast("Signed out");
});

function formatAuthError(err) {
  const code = err?.code || err?.name || "auth-failed";
  if (code === "auth/unauthorized-domain") return "Domain not authorized in Firebase Auth settings.";
  if (code === "auth/network-request-failed") return "Network error during sign-in. Check connection/VPN.";
  if (code === "auth/web-storage-unsupported") return "Browser/WebView blocked local storage for login.";
  return `Sign-in error: ${code}`;
}

function isNativeCapacitor() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

function getCapacitorPlugins() {
  const cap = window.Capacitor || {};
  const plugins = cap.Plugins || {};
  const globalPlugins = window.CapacitorPlugins || {};
  const fbAuth =
    plugins.FirebaseAuthentication ||
    globalPlugins.FirebaseAuthentication ||
    (typeof cap.registerPlugin === "function"
      ? (window.__cornerFbAuthPlugin ||= cap.registerPlugin("FirebaseAuthentication"))
      : null);

  return {
    Browser: plugins.Browser || globalPlugins.Browser || null,
    App: plugins.App || globalPlugins.App || null,
    FirebaseAuthentication: fbAuth
  };
}

function getPagesAuthUrl() {
  const isLocalOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(window.location.origin);
  const base = isLocalOrigin
    ? GITHUB_PAGES_URL
    : `${window.location.origin}${window.location.pathname}`;
  const normalized = base.endsWith("/") ? base : `${base}/`;
  return `${normalized}?apk_auth=1`;
}

const fallbackSignInBtn = document.getElementById("googleSignInBtn");
if (fallbackSignInBtn) {
  fallbackSignInBtn.disabled = false;
  fallbackSignInBtn.addEventListener("click", () => {
    if (authInitialized && typeof authTriggerFn === "function") {
      authTriggerFn();
      return;
    }
    setAuthStatus("Auth module still loading or blocked (check network/WebView).");
  });
}

async function initAuthAndSync() {
  const signInBtn = document.getElementById("googleSignInBtn");
  try {
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js");
    const {
      getAuth,
      GoogleAuthProvider,
      setPersistence,
      browserLocalPersistence,
      signInWithPopup,
      signInWithCredential,
      signOut,
      onAuthStateChanged
    } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
    const { getDatabase, ref, set, remove, onValue, onDisconnect } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js");

    const app = initializeApp(FIREBASE_CONFIG);
    const auth = getAuth(app);
    await setPersistence(auth, browserLocalPersistence).catch((err) => {
      setAuthStatus(formatAuthError(err));
    });
    const db = getDatabase(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    dbInstance = db; fbSet = set; fbRemove = remove; fbOnDisconnect = onDisconnect; authSignOut = () => signOut(auth);

    const { App } = getCapacitorPlugins();
    if (isNativeCapacitor() && App?.addListener && !window.__cornerAppUrlListenerAdded) {
      window.__cornerAppUrlListenerAdded = true;
      App.addListener("appUrlOpen", async ({ url }) => {
        try {
          const parsed = new URL(url);
          const hashParams = new URLSearchParams((parsed.hash || "").replace(/^#/, ""));
          const idToken = hashParams.get("id_token") || parsed.searchParams.get("id_token");
          if (idToken) {
            setAuthStatus("Completing Google Sign-In...");
            const cred = GoogleAuthProvider.credential(idToken);
            await signInWithCredential(auth, cred);
          }
        } catch (e) {
          setAuthStatus(formatAuthError(e));
        }
      });
    }

    authTriggerFn = async () => {
      if (!signInBtn) return;
      signInBtn.disabled = true;
      await setPersistence(auth, browserLocalPersistence).catch(() => {});

      if (isNativeCapacitor()) {
        const { FirebaseAuthentication } = getCapacitorPlugins();
        if (FirebaseAuthentication?.signInWithGoogle) {
          setAuthStatus("Opening native Google Sign-In...");
          try {
            const nativeResult = await FirebaseAuthentication.signInWithGoogle({
              clientId: WEB_CLIENT_ID,
              skipNativeAuth: false
            });
            const idToken =
              nativeResult?.credential?.idToken ||
              nativeResult?.user?.credential?.idToken ||
              nativeResult?.idToken ||
              "";
            if (idToken) {
              setAuthStatus("Completing Firebase session...");
              const cred = GoogleAuthProvider.credential(idToken);
              await signInWithCredential(auth, cred);
              return;
            }
            if (auth.currentUser) {
              return;
            }
            throw new Error("Native Google Sign-In did not return an ID token.");
          } catch (err) {
            setAuthStatus(formatAuthError(err));
          } finally {
            signInBtn.disabled = false;
          }
          return;
        }

        // Stay inside the app: do NOT bounce to Chrome if the native plugin isn't bridged yet.
        setAuthStatus("Native Google Sign-In plugin not available in this APK build.");
        signInBtn.disabled = false;
        return;
      }

      setAuthStatus("Opening Google Sign-In...");
      try {
        await signInWithPopup(auth, provider);
      } catch (popupErr) {
        const code = popupErr?.code || "";
        if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
          setAuthStatus("Sign-in cancelled. Tap Continue with Google to try again.");
        } else {
          setAuthStatus(formatAuthError(popupErr));
        }
      } finally {
        signInBtn.disabled = false;
      }
    };

    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (signInBtn) signInBtn.disabled = false;
        return;
      }
      const email = (user.email || "").trim().toLowerCase();
      if (!ALLOWED_EMAILS.includes(email)) {
        setAuthStatus(`Not allowed: ${email || "unknown account"}`);
        if (signInBtn) signInBtn.disabled = false;
        return;
      }
      await user.getIdToken(false).catch(() => {});
      activeEmailKey = email;
      const cached = readLocalCache(email); if (cached) state = cached;
      const role = email === PARTNER_EMAIL ? "phool" : "bliss";
      await cleanupListeners();

      dbRef = ref(dbInstance, "our_space/state"); presenceRef = ref(dbInstance, "our_space/presence");
      myPresenceRef = ref(dbInstance, `our_space/presence/${role}`); chatRef = ref(dbInstance, "our_space/chat");

      const markOnline = () => {
        if (!myPresenceRef) return;
        fbSet(myPresenceRef, { online: true, at: Date.now() }).catch((err) => { lastDbErrorCode = err?.code || "permission-denied"; setSyncBanner(`Presence sync error (${lastDbErrorCode}) for ${email}.`); renderPresence(); });
      };
      markOnline(); fbOnDisconnect(myPresenceRef).set({ online: false, at: Date.now() }).catch(() => {});
      heartbeatTimer = setInterval(markOnline, 30000);

      unsubscribeDb = onValue(dbRef, (snap) => {
        if (snap.exists()) {
          state = normalizeState(snap.val()); lastDbErrorCode = ""; setSyncBanner("");
          promoteExpiredArchives(false);
          writeLocalCache();
          checkIncomingRattle(); renderRattleCooldown(); renderCycleTab(); renderInsightTab(); renderProfile();
        }
      }, (err) => { lastDbErrorCode = err?.code || "permission-denied"; setSyncBanner(`Read error (${lastDbErrorCode}). Verify Realtime Database Rules for ${email}.`); renderPresence(); });

      unsubscribePresence = onValue(presenceRef, (snap) => {
        const val = snap.val() || {};
        presence = { bliss: val.bliss || presence.bliss || { online: false, at: 0 }, phool: val.phool || presence.phool || { online: false, at: 0 } };
        presence[role] = { online: true, at: Date.now() }; renderPresence();
      });

      unsubscribeChat = onValue(chatRef, (snap) => {
        const raw = snap.val() || {};
        chatMessages = Object.entries(raw)
          .map(([k, v]) => ({ ...(v || {}), key: v?.key || k }))
          .sort((a, b) => (a.ts || 0) - (b.ts || 0));
        renderPresence();
        if (chatOpen) {
          renderChatMessages();
          markIncomingSeenAndPurge();
        }
      });

      enterApp(role);
    });

    authInitialized = true;
    window.__authReady = true;
  } catch (err) {
    authInitialized = false;
    window.__authReady = false;
    if (signInBtn) signInBtn.disabled = false;
    setAuthStatus(formatAuthError(err));
  }
}

initAuthAndSync().catch((err) => {
  setAuthStatus(formatAuthError(err));
});
