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

const TODAY_ISO = formatIsoDate(new Date());
const RATTLE_COOLDOWN_MS = 5.5 * 60 * 60 * 1000;
const ARCHIVE_DELAY_MS = 24 * 60 * 60 * 1000;
const CHAT_BOTH_SEEN_TTL_MS = 10 * 1000;
const MAX_POCKET_NOTES = 10;
const MET_DATE = new Date(2024, 5, 28);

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

const DAILY_SIGNAL_POOLS = {
  rest: [
    "Heating pad & tea", "Quiet company", "No chores today", "Soft voice notes",
    "Extra gentle today", "Warm blanket check", "Early sleep reminder", "Favorite soup or chai"
  ],
  light: [
    "Easy walk idea", "Light check-in", "Share a song", "Low-pressure plan",
    "Missing you", "Coffee date daydream", "Send a random photo", "Small laugh break"
  ],
  warm: [
    "Date daydream", "Voice note please", "Warm compliment", "Distract me",
    "Closer call", "Plan our next meet", "Favorite memory", "Flirty little note"
  ],
  cloudy: [
    "Reassurance please", "Stay on call (quiet)", "No heavy talks", "Comfort snack",
    "Extra gentle today", "Tell me I'm safe", "Soft playlist share", "Zero expectations"
  ]
};

const LOVE_KEEPSAKES = [
  { id: "orbit", label: "Orbit", src: "./logo.png" },
  { id: "rose", label: "Rose", src: makeKeepsakeDataUrl("#FFF1F6", "#FF7BAC", "♥") },
  { id: "tea", label: "Warm Tea", src: makeKeepsakeDataUrl("#FBF5EE", "#C89D54", "☕") },
  { id: "moon", label: "Quiet Moon", src: makeKeepsakeDataUrl("#EEF3FA", "#6FA8DC", "☾") },
  { id: "blanket", label: "Blanket", src: makeKeepsakeDataUrl("#F5EFEA", "#8C6D53", "🧣") },
  { id: "hug", label: "Soft Hug", src: makeKeepsakeDataUrl("#FFF0F5", "#E06394", "🤍") }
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
let tempOfflineChatOpen = false;
let lastDbErrorCode = "";
let lastSeenRattleTs = 0;
let authInitialized = false;
let authTriggerFn = null;

let presence = { bliss: { online: false, at: 0 }, phool: { online: false, at: 0 } };
let offlineBubbles = { bliss: "", phool: "" };
let dbInstance = null;
let dbRef = null;
let presenceRef = null;
let myPresenceRef = null;
let chatRef = null;
let offlineBubblesRef = null;
let fbSet = null;
let fbRemove = null;
let fbOnDisconnect = null;
let authSignOut = null;
let unsubscribeDb = null;
let unsubscribePresence = null;
let unsubscribeChat = null;
let unsubscribeBubbles = null;
let heartbeatTimer = null;
let cooldownTimer = null;
let insightTimer = null;
let archiveTimer = null;
let chatTickTimer = null;
let toastTimer = null;

let state = {
  cycleStart: TODAY_ISO,
  monthlyEntries: [{ month: TODAY_ISO.slice(0, 7), date: TODAY_ISO }],
  cycleLength: 28,
  quietDays: 6,
  cycleApprovedByPhool: false,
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
  cornerPlacements: { bliss: {}, phool: {} },
  cornerMarkedAt: { bliss: {}, phool: {} },
  ourCornerConfirmed: { bliss: {}, phool: {} },
  customCornerNotes: [],
  cornerArchives: []
};

let chatMessages = [];
let serverState = null;
let fbUpdate = null;

function pushChanges() {
  if (!dbRef || !fbUpdate || !serverState) return Promise.reject({ code: "not-synced-yet" });
  const next = sanitizeForFirebase(state), changes = {};
  const split = ["profiles", "cornerPlacements", "cornerMarkedAt", "ourCornerConfirmed"];
  const diff = (path, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) changes[path] = a ?? null; };
  Object.keys(next).forEach((k) => {
    if (split.includes(k)) ["bliss", "phool"].forEach((r) => diff(`${k}/${r}`, next[k]?.[r], serverState[k]?.[r]));
    else diff(k, next[k], serverState[k]);
  });
  return Object.keys(changes).length ? fbUpdate(dbRef, changes) : Promise.resolve();
}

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

function parseIsoDate(iso) {
  const [y, m, d] = String(iso || "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}

function formatIsoDate(dateObj) {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`;
}

function normalizeState(raw) {
  const safe = raw && typeof raw === "object" ? raw : {};
  const cycleStart = safe.cycleStart || TODAY_ISO;
  const entries = Array.isArray(safe.monthlyEntries) && safe.monthlyEntries.length
    ? safe.monthlyEntries.filter((e) => e && e.month && e.date).slice(0, 60)
    : [{ month: cycleStart.slice(0, 7), date: cycleStart }];
  const notes = Array.isArray(safe.notes)
    ? safe.notes.filter((n) => n && typeof n.text === "string").slice(0, MAX_POCKET_NOTES)
    : (safe.cycleStart ? [] : state.notes);
  return {
    cycleStart,
    monthlyEntries: entries,
    cycleLength: Math.min(45, Math.max(18, Number(safe.cycleLength) || 28)),
    quietDays: Number(safe.quietDays) || 6,
    cycleApprovedByPhool: Boolean(safe.cycleApprovedByPhool ?? safe.cycleConfirmedByPhool),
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
    cornerPlacements: { bliss: { ...(safe.cornerPlacements?.bliss || {}) }, phool: { ...(safe.cornerPlacements?.phool || {}) } },
    cornerMarkedAt: { bliss: { ...(safe.cornerMarkedAt?.bliss || {}) }, phool: { ...(safe.cornerMarkedAt?.phool || {}) } },
    ourCornerConfirmed: { bliss: { ...(safe.ourCornerConfirmed?.bliss || {}) }, phool: { ...(safe.ourCornerConfirmed?.phool || {}) } },
    customCornerNotes: Array.isArray(safe.customCornerNotes) ? safe.customCornerNotes.slice(0, 60) : [],
    cornerArchives: Array.isArray(safe.cornerArchives) ? safe.cornerArchives.slice(0, 100) : []
  };
}

function computeCalculatedLength() {
  const entries = (state.monthlyEntries || [])
    .map((e) => ({ ...e, t: parseIsoDate(e.date)?.getTime() || 0 }))
    .filter((e) => e.t > 0)
    .sort((a, b) => a.t - b.t);
  if (entries.length < 2) return 28;
  const spans = [];
  for (let i = 1; i < entries.length; i++) {
    const diff = Math.round((entries[i].t - entries[i - 1].t) / 86400000);
    if (diff >= 18 && diff <= 45) spans.push(diff);
  }
  return spans.length ? Math.round(spans.reduce((a, b) => a + b, 0) / spans.length) : 28;
}

function getEnteredMonthsSet() {
  const set = new Set();
  (state.monthlyEntries || []).forEach((e) => { if (e.month) set.add(e.month); });
  const d = parseIsoDate(state.cycleStart);
  if (d) set.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  return set;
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
            archiveKey, byRole: role, by: label, title: f.label, text: val, dest,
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
          archiveKey, byRole: n.byRole || "bliss", by: n.by || "Bliss",
          title: n.title || "Custom Note", text: n.text || "", dest: n.dest === "our" ? "our" : "mine",
          at: new Date(markedTs + ARCHIVE_DELAY_MS).toLocaleString()
        });
      }
      changed = true;
    } else remainingCustom.push(n);
  });

  if (changed) {
    state.customCornerNotes = remainingCustom.slice(0, 60);
    state.cornerArchives = archives.slice(0, 100);
    writeLocalCache();
    if (!silent) pushChanges().catch(() => {});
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
  if (dbRef) {
    pushChanges()
      .then(() => { lastDbErrorCode = ""; setSyncBanner(""); showToast(toastMsg); })
      .catch((err) => {
        const code = err?.code || "permission-denied";
        lastDbErrorCode = code;
        setSyncBanner(`Sync error (${code}). Check Realtime Database Rules for ${activeEmailKey}.`);
        showToast(`Sync error: ${code}`);
      });
  }
}

function getRattleRemainingMs() { return Math.max(0, RATTLE_COOLDOWN_MS - (Date.now() - (Number(state.rattle?.lastSentAt) || 0))); }
function formatCooldown(ms) {
  const totalMin = Math.ceil(ms / 60000);
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
function renderRattleCooldown() {
  const btn = document.getElementById("rattleBtn"), tag = document.getElementById("rattleCooldownLabel");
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
  }
}

function isOnlineFresh(entry) { return Boolean(entry && entry.online && (Date.now() - Number(entry.at || 0) < 90000)); }
function bothOnline() { return isOnlineFresh(presence.bliss) && isOnlineFresh(presence.phool); }

function getUnseenFrom(role) {
  return chatMessages.filter((m) => m.byRole === role && !(m.seenBy && m.seenBy[currentUserRole]));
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
    } else badge.classList.add("hidden");

    const floatText = role !== currentUserRole ? (offlineBubbles[role] || "") : "";
    if (floatText) {
      bubble.textContent = floatText;
      bubble.classList.remove("hidden");
    } else bubble.classList.add("hidden");
  });

  const partnerRole = currentUserRole === "phool" ? "bliss" : "phool";
  if (both || tempOfflineChatOpen) {
    chatOpen = true;
    document.getElementById("chatDrawer").classList.remove("hidden");
    document.getElementById("chatTitle").textContent = both
      ? `Chat with ${partnerRole === "phool" ? "Phool" : "Bliss"}`
      : "Temporary Offline Chat (hides after send)";
    renderKeepsakeTray();
    renderEmojiTray();
    renderChatMessages();
  } else {
    chatOpen = false;
    document.getElementById("chatDrawer").classList.add("hidden");
  }
}

function purgeExpiredSeenChats() {
  const now = Date.now();
  const expired = chatMessages.filter((m) => m.bothSeenAt && (now - Number(m.bothSeenAt) >= CHAT_BOTH_SEEN_TTL_MS));
  if (!expired.length || !dbInstance) return;
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
    .then(({ ref, remove }) => {
      expired.forEach((m) => {
        if (m.key) remove(ref(dbInstance, `our_space/chat/${m.key}`)).catch(() => {});
      });
    })
    .catch(() => {});
}

function markIncomingSeenAndTick() {
  const drawer = document.getElementById("chatDrawer");
  if (appLocked || document.hidden || !drawer.getClientRects().length) return;
  const partner = currentUserRole === "phool" ? "bliss" : "phool";
  if (offlineBubbles[partner] && dbInstance) {
    offlineBubbles[partner] = "";
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, set }) => set(ref(dbInstance, `our_space/offlineBubbles/${partner}`), ""))
      .catch(() => {});
  }
  const now = Date.now();
  const unseen = chatMessages.filter((m) => !(m.seenBy && m.seenBy[currentUserRole]));
  if (!unseen.length || !dbInstance) return;
  import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
    .then(({ ref, set }) => {
      unseen.forEach((m) => {
        const nextSeen = { ...(m.seenBy || {}), [currentUserRole]: true };
        m.seenBy = nextSeen;
        set(ref(dbInstance, `our_space/chat/${m.key}/seenBy/${currentUserRole}`), true).catch(() => {});
        if (nextSeen.bliss && nextSeen.phool && !m.bothSeenAt) {
          m.bothSeenAt = now;
          set(ref(dbInstance, `our_space/chat/${m.key}/bothSeenAt`), now).catch(() => {});
        }
      });
    })
    .catch(() => {});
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
    box.innerHTML = `<div class="empty-state">No active messages—vanishes 10s after both see it.</div>`;
    return;
  }
  const now = Date.now();
  chatMessages.slice(-40).forEach((m) => {
    const mine = m.byRole === currentUserRole;
    const div = document.createElement("div"); div.className = `chat-bubble ${mine ? "mine" : ""}`;
    const imgHtml = m.imageSrc ? `<img class="chat-img" src="${escapeHtml(m.imageSrc)}" alt="${escapeHtml(m.imageLabel || "Keepsake")}" />` : "";
    const textHtml = m.text ? `<div class="${m.isEmojiOnly ? "chat-emoji-only" : ""}">${escapeHtml(m.text)}</div>` : "";
    const seenStatus = m.bothSeenAt
      ? `Seen by both · clears in ${Math.max(0, Math.ceil((CHAT_BOTH_SEEN_TTL_MS - (now - Number(m.bothSeenAt))) / 1000))}s`
      : `Seen: Bliss=${m.seenBy?.bliss ? "✓" : "·"} Phool=${m.seenBy?.phool ? "✓" : "·"}`;
    div.innerHTML = `${imgHtml}${textHtml}<div class="chat-meta">${escapeHtml(m.by || "")} · ${escapeHtml(m.time || "")} · ${seenStatus}</div>`;
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}

function sendChatMessage(text, keepsake = null) {
  const clean = String(text || "").trim();
  if (!clean && !keepsake) return;
  const partnerRole = currentUserRole === "phool" ? "bliss" : "phool";

  if (!bothOnline()) {
    const bubbleText = clean || (keepsake ? keepsake.label : "");
    offlineBubbles[currentUserRole] = bubbleText;
    tempOfflineChatOpen = false;
    if (dbInstance) {
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
        .then(({ ref, set }) => set(ref(dbInstance, `our_space/offlineBubbles/${currentUserRole}`), bubbleText).catch(() => {}))
        .catch(() => {});
    }
    showToast(`Bubble set for ${partnerRole === "phool" ? "Phool" : "Bliss"}`);
    renderPresence();
    return;
  }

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
    bothSeenAt: null
  };
  if (dbInstance) {
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, set }) => set(ref(dbInstance, `our_space/chat/${msg.key}`), sanitizeForFirebase(msg)))
      .catch((err) => showToast(`Chat error: ${err?.code || "permission-denied"}`));
  }
}

function sendEmojiReaction(emoji) {
  if (!bothOnline()) { sendChatMessage(emoji, null); return; }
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
    bothSeenAt: null
  };
  if (dbInstance) {
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js")
      .then(({ ref, set }) => set(ref(dbInstance, `our_space/chat/${msg.key}`), sanitizeForFirebase(msg)))
      .catch((err) => showToast(`Chat error: ${err?.code || "permission-denied"}`));
  }
}

function getCycleLength() { return Math.min(45, Math.max(18, Number(state.cycleLength) || 28)); }
function getCycleDayForDate(targetDate) {
  const start = parseIsoDate(state.cycleStart) || parseIsoDate(TODAY_ISO);
  const diff = Math.floor((new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()) - new Date(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000);
  const len = getCycleLength();
  return (((diff % len) + len) % len) + 1;
}
function phaseMeta(day, quietDays) {
  const len = getCycleLength();
  if (day <= quietDays) return { key: "rest", label: "Quiet / Rest Mode", window: `Days 1–${quietDays}`, desc: "Slow down, keep it warm and easy." };
  if (day <= 12) return { key: "light", label: "Light / Clear", window: `Days ${quietDays + 1}–12`, desc: "Energy is gradually returning." };
  if (day <= 17) return { key: "warm", label: "Ovulation / Warm", window: "Days 13–17", desc: "Mid-rhythm window—warm and open." };
  return { key: "cloudy", label: "Cloudy / Sensitive", window: `Days 18–${len}`, desc: "Extra patience, softer plans, zero pressure." };
}

function getDailySignals(phaseKey, day) {
  const pool = DAILY_SIGNAL_POOLS[phaseKey] || DAILY_SIGNAL_POOLS.rest;
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  const offset = (dayOfYear + day) % pool.length;
  return [0, 1, 2, 3].map((i) => pool[(offset + i * 2) % pool.length]);
}

function describeMathNumber(n) {
  const reasons = [];
  if (n === 1024) reasons.push("a power of 2 (2^10)");
  if (n % 100 === 0) reasons.push("a clean hundred milestone");
  const sqrt = Math.round(Math.sqrt(n));
  if (sqrt * sqrt === n && n >= 100) reasons.push(`a perfect square (${sqrt} × ${sqrt})`);
  return reasons.length ? reasons.join(" and ") : "a special number milestone";
}

function getNextMathMilestone(daysTogether) {
  for (let d = daysTogether + 1; d <= daysTogether + 600; d++) {
    const desc = describeMathNumber(d);
    if (desc !== "a special number milestone") {
      return { label: `${d}`, reason: `${d} days together is ${desc} (${d - daysTogether}d away).` };
    }
  }
  return { label: "—", reason: "Next milestone pending." };
}

function renderMonthEntriesList() {
  const box = document.getElementById("monthEntriesList");
  const entries = [...(state.monthlyEntries || [])].sort((a, b) => String(b.month).localeCompare(String(a.month)));
  if (!entries.length) { box.innerHTML = `<div class="empty-state">No monthly entries yet.</div>`; return; }
  box.innerHTML = entries.map((e) => `
    <div class="month-entry-item">
      <div><strong>${escapeHtml(e.month)}</strong> · Day 1: ${escapeHtml(e.date)}</div>
      <button type="button" class="mini-btn" data-del-month="${escapeHtml(e.month)}">Remove</button>
    </div>
  `).join("");
  box.querySelectorAll("[data-del-month]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mKey = btn.dataset.delMonth;
      state.monthlyEntries = (state.monthlyEntries || []).filter((x) => x.month !== mKey);
      state.cycleLength = computeCalculatedLength();
      state.cycleApprovedByPhool = false;
      saveState(`Removed ${mKey} — needs Phool's approval`);
      renderCycleTab();
    });
  });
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

  startInput.value = state.cycleStart || TODAY_ISO;
  startInput.disabled = state.cycleApprovedByPhool;
  saveCycleBtn.disabled = state.cycleApprovedByPhool;

  if (state.cycleApprovedByPhool) {
    confirmRow.classList.add("locked");
    confirmStatus.textContent = "Approved by Phool · active on entered months";
    confirmBtn.textContent = "Approved"; confirmBtn.disabled = true;
    unlockBtn.classList.toggle("hidden", currentUserRole !== "phool");
  } else {
    confirmRow.classList.remove("locked");
    confirmStatus.textContent = "Awaiting Phool's approval";
    confirmBtn.textContent = "Approve";
    confirmBtn.disabled = currentUserRole !== "phool";
    unlockBtn.classList.add("hidden");
  }

  renderMonthEntriesList();
  document.getElementById("calcSpanText").textContent = `${computeCalculatedLength()} days`;
  document.getElementById("prevApprovalBadge").textContent = state.cycleApprovedByPhool ? "Approved" : "Pending Phool";
  const prevConfBtn = document.getElementById("confirmPrevCycleBtn");
  prevConfBtn.disabled = state.cycleApprovedByPhool || currentUserRole !== "phool";
  prevConfBtn.classList.toggle("active", state.cycleApprovedByPhool);
  document.getElementById("prevConfirmStatus").textContent = state.cycleApprovedByPhool
    ? "Approved by Phool · only months with entries are colorized."
    : "Needs Phool's approval to colorize entered months.";

  renderCalendar();
  renderSignals(phase.key, day);
}

function renderCalendar() {
  const year = calViewDate.getFullYear(), month = calViewDate.getMonth();
  const ym = `${year}-${String(month + 1).padStart(2, "0")}`;
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const shouldColor = state.cycleApprovedByPhool && getEnteredMonthsSet().has(ym);

  document.getElementById("calMonthTitle").textContent = firstDay.toLocaleDateString([], { month: "long", year: "numeric" });
  document.getElementById("calModeNote").textContent = shouldColor
    ? "Colorized (entry present & approved)"
    : state.cycleApprovedByPhool ? "No entry for this month — neutral" : "Awaiting Phool's approval";

  const todayIso = formatIsoDate(new Date());
  const quiet = Number(state.quietDays) || 6;
  const grid = document.getElementById("calGrid"); grid.innerHTML = "";
  for (let i = 0; i < firstDay.getDay(); i++) grid.appendChild(Object.assign(document.createElement("div"), { className: "cal-day empty" }));

  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const iso = formatIsoDate(dateObj);
    const cycleDay = getCycleDayForDate(dateObj);
    const phase = phaseMeta(cycleDay, quiet);

    const btn = document.createElement("button"); btn.type = "button";
    const classes = ["cal-day"];
    if (shouldColor) classes.push("colored", `phase-${phase.key}`);
    if (iso === state.cycleStart) classes.push("is-logged-start");
    if (iso === todayIso) classes.push("is-today");
    btn.className = classes.join(" "); btn.textContent = String(d);
    btn.addEventListener("click", () => {
      document.getElementById("calSelectedInfo").textContent = `${iso} → Day ${cycleDay} (${phase.label})`;
    });
    grid.appendChild(btn);
  }
}

function sendSignal(label) {
  state.lastSignal = { label, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), by: currentUserRole === "phool" ? "Phool" : "Bliss" };
  saveState("Signal sent"); renderCycleTab();
}
function renderSignals(phaseKey, day) {
  document.getElementById("signalPhaseLabel").textContent = `${phaseKey} care · rotates daily`;
  const box = document.getElementById("signalsBox"); box.innerHTML = "";
  getDailySignals(phaseKey, day).forEach((label) => {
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
    item.innerHTML = `<div>${escapeHtml(n.text)}</div>${replyHtml}<div class="note-footer"><div class="note-meta">${escapeHtml((n.pinned ? "Pinned · " : "") + (n.by || "Shared") + " · " + (n.tag || "Anytime") + " · " + (n.at || ""))}</div><div class="note-actions"><button type="button" class="mini-btn" data-reply="${escapeHtml(n.id)}">${n.reply?.text ? "Edit reply" : "Respond"}</button><button type="button" class="mini-btn ${n.pinned ? "active" : ""}" data-pin="${escapeHtml(n.id)}">${n.pinned ? "Unpin" : "Pin"}</button><button type="button" class="mini-btn" data-del="${escapeHtml(n.id)}">Delete</button></div></div>`;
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
  const targetDate = state.nextMeet ? parseIsoDate(state.nextMeet) : null;
  if (!targetDate) {
    confirmRow.classList.add("hidden");
    document.getElementById("meetCountdown").textContent = "No date planned yet.";
    renderNotes(); return;
  }
  confirmRow.classList.remove("hidden");
  const confirmBtn = document.getElementById("confirmMeetBtn");
  const confirmText = document.getElementById("meetConfirmText");
  if (state.nextMeetConfirmedBy) {
    confirmRow.classList.add("locked");
    confirmText.textContent = `Confirmed by ${state.nextMeetConfirmedBy === "phool" ? "Phool" : "Bliss"}`;
    confirmBtn.textContent = "Confirmed"; confirmBtn.disabled = true;
  } else {
    confirmRow.classList.remove("locked");
    confirmText.textContent = "Awaiting confirmation";
    confirmBtn.textContent = "Confirm Date"; confirmBtn.disabled = state.nextMeetBy === currentUserRole;
  }
  const diffMs = Math.max(0, new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime() - now.getTime());
  document.getElementById("meetCountdown").textContent = `${Math.floor(diffMs / 86400000)}d · ${Math.floor((diffMs % 86400000) / 3600000)}h · ${Math.floor((diffMs % 3600000) / 60000)}m`;
  renderNotes();
}

function renderStagedNotes() {
  const box = document.getElementById("stagedNotesList"); box.innerHTML = "";
  stagedCornerNotes.forEach((n, idx) => {
    const div = document.createElement("div"); div.className = "staged-note-item";
    div.innerHTML = `<div><strong>${escapeHtml(n.title || "Custom Note")}</strong><div>${escapeHtml(n.text)}</div></div><button type="button" class="mini-btn" data-rm="${idx}">Remove</button>`;
    div.querySelector("[data-rm]")?.addEventListener("click", () => { stagedCornerNotes.splice(idx, 1); renderStagedNotes(); });
    box.appendChild(div);
  });
}

function renderPreviousArchives() {
  const box = document.getElementById("previousArchivesList");
  const list = Array.isArray(state.cornerArchives) ? state.cornerArchives : [];
  box.innerHTML = list.length ? "" : `<div class="empty-state">Marked entries shift here automatically after 24 hours.</div>`;
  list.slice(0, 30).forEach((item) => {
    const div = document.createElement("div"); div.className = "archive-item";
    div.innerHTML = `<div><div><span class="shared-author">${escapeHtml(item.by || "Bliss")}:</span> <strong>${escapeHtml(item.title || "Note")}</strong> — ${escapeHtml(item.text || "")}</div><div class="archive-meta">${escapeHtml(item.at || "")}</div></div>`;
    box.appendChild(div);
  });
}

function appendCustomNotes(box, match) {
  (state.customCornerNotes || []).filter(match).forEach((n) => {
    const card = document.createElement("div"); card.className = "shared-entry-card";
    card.innerHTML = `<div class="shared-entry-title">${escapeHtml(n.title || "Custom Note")}</div><div class="shared-entry-line"><span class="shared-author">${escapeHtml(n.by || "")}:</span> ${escapeHtml(n.text || "")}</div>`;
    box.appendChild(card);
  });
}

let cornerData = {};
const cornerDrafts = {}, cornerOpen = new Set();
const KEEP = [["1","1 day"],["7","1 week"],["30","1 month"],["365","1 year"],["0","Lifetime"]];
const DAY_MS = 864e5;

// new entries plus everything saved by the older version (kept for lifetime)
function cornerEntries() {
  const all = {}, who = (r) => r === "phool" ? "phool" : "bliss";
  (state.cornerArchives || []).forEach((a, i) => {
    const key = a.archiveKey || `old_${i}`, ts = Number((String(key).match(/\d{13}/) || [])[0]) || Date.parse(a.at) || 0;
    all[key] = { byRole: who(a.byRole), title: a.title, text: a.text, dest: a.dest, at: ts };
  });
  ["bliss", "phool"].forEach((r) => CORNER_FIELDS[r].forEach((f) => {
    const text = String(state.profiles?.[r]?.[f.key] || "").trim(), ts = Number(state.cornerMarkedAt?.[r]?.[f.key] || 0);
    if (text) all[`field_${r}_${f.key}_${ts}`] = { byRole: r, title: f.label, text, dest: state.cornerPlacements?.[r]?.[f.key], at: ts };
  }));
  (state.customCornerNotes || []).forEach((n) => { all[`custom_${n.id || n.markedAt}`] = { byRole: who(n.byRole), title: n.title, text: n.text, dest: n.dest, at: Number(n.markedAt) || 0 }; });
  Object.entries(cornerData).forEach(([id, e]) => { all[id] = { ...e, id }; });
  const now = Date.now();
  return Object.values(all).filter((e) => !e.expiresAt || e.expiresAt > now).sort((a, b) => b.at - a.at);
}

function entryCard(e) {
  const card = document.createElement("div"); card.className = "shared-entry-card"; card.style.marginTop = "8px";
  const until = e.expiresAt ? `until ${new Date(e.expiresAt).toLocaleDateString()}` : "lifetime";
  card.innerHTML = `<div class="shared-entry-title">${escapeHtml(e.title || "Note")}</div><div class="shared-entry-line"><span class="shared-author">${nameOf(e.byRole)}:</span> ${escapeHtml(e.text || "")}</div><div class="small-muted">Kept ${until}</div>`;
  if (e.id && e.byRole === currentUserRole) {
    const rm = document.createElement("button"); rm.type = "button"; rm.className = "mini-btn"; rm.textContent = "Remove";
    rm.onclick = () => { if (rm.textContent === "Remove") { rm.textContent = "Tap again to remove"; return; } write(`corner/${e.id}`, null).catch(() => showToast("Not removed")); };
    card.appendChild(rm);
  }
  return card;
}

function renderByDate(box, list, empty) {
  box.innerHTML = list.length ? "" : `<div class="empty-state">${empty}</div>`;
  const groups = new Map();
  list.forEach((e) => {
    const day = e.at ? new Date(e.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Earlier";
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(e);
  });
  groups.forEach((items, day) => {
    const det = document.createElement("details"), key = `${currentCornerTab}_${day}`;
    det.open = cornerOpen.has(key);
    det.innerHTML = `<summary>${escapeHtml(day)} (${items.length})<span>+</span></summary>`;
    det.addEventListener("toggle", () => det.open ? cornerOpen.add(key) : cornerOpen.delete(key));
    items.forEach((e) => det.appendChild(entryCard(e)));
    box.appendChild(det);
  });
}

function entryBox(key, label, placeholder, custom) {
  const d = cornerDrafts[`${currentUserRole}_${key}`] ??= { title: "", text: "", keep: "0", open: false };
  const det = document.createElement("details"); det.open = d.open;
  det.innerHTML = `<summary>${escapeHtml(label)}<span>+</span></summary>${custom ? '<input data-t type="text" maxlength="60" placeholder="Heading">' : ""}<textarea rows="2" maxlength="300" placeholder="${escapeHtml(placeholder)}"></textarea><div class="small-muted">Keep for</div><select>${KEEP.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="btn secondary" data-to="mine">Save to My Corner</button><button type="button" class="btn" data-to="our">Share to Our Corner</button></div>`;
  const ta = det.querySelector("textarea"), sel = det.querySelector("select"), t = det.querySelector("[data-t]");
  ta.value = d.text; sel.value = d.keep; if (t) { t.value = d.title; t.oninput = () => { d.title = t.value; }; }
  ta.oninput = () => { d.text = ta.value; }; sel.onchange = () => { d.keep = sel.value; };
  det.addEventListener("toggle", () => { d.open = det.open; });
  det.querySelectorAll("[data-to]").forEach((b) => { b.onclick = () => {
    const text = d.text.trim(); if (!text) return showToast("Write something first");
    const at = Date.now(), days = Number(d.keep);
    const entry = { byRole: currentUserRole, title: custom ? d.title.trim() || "Custom Note" : label, text, dest: b.dataset.to, at, expiresAt: days ? at + days * DAY_MS : 0 };
    d.text = d.title = "";
    write(`corner/${at}_${currentUserRole}`, entry).catch(() => { d.text = text; renderProfile(); showToast("Not saved"); });
    renderProfile();
  }; });
  return det;
}

function renderProfile() {
  document.querySelectorAll("#profileSeg button").forEach((b) => b.classList.toggle("active", b.dataset.who === currentCornerTab));
  const banner = document.getElementById("cornerBanner"), acc = document.getElementById("accordions");
  const list = document.getElementById("previousArchivesList"), title = list.parentElement.querySelector(".section-title");
  ["saveProfileBtn", "customNoteBox", "saveStatus"].forEach((id) => document.getElementById(id).classList.add("hidden"));
  const entries = cornerEntries(), shared = entries.filter((e) => e.dest === "our");
  acc.innerHTML = "";
  if (currentCornerTab === "shared") {
    banner.textContent = "Our Corner — new entries stay here for 24 hours, then move to the archive.";
    const fresh = shared.filter((e) => Date.now() - e.at < DAY_MS);
    if (!fresh.length) acc.innerHTML = `<div class="empty-state">Nothing new in the last 24 hours.</div>`;
    fresh.forEach((e) => acc.appendChild(entryCard(e)));
    title.textContent = "Our Corner Archive";
    renderByDate(list, shared.filter((e) => Date.now() - e.at >= DAY_MS), "Nothing archived yet.");
    return;
  }
  banner.textContent = `My Corner (${nameOf(currentUserRole)})`;
  (CORNER_FIELDS[currentUserRole] || CORNER_FIELDS.bliss).forEach((f) => acc.appendChild(entryBox(f.key, f.label, f.placeholder)));
  acc.appendChild(entryBox("custom", "Custom Note", "Write your custom note...", true));
  title.textContent = "Saved in My Corner";
  renderByDate(list, entries.filter((e) => e.dest !== "our" && e.byRole === currentUserRole), "Nothing saved yet.");
}

function escapeHtml(str) { return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }

function switchTab(tab) {
  document.querySelectorAll("#bottomNav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.getElementById("tabCycle").classList.toggle("hidden", tab !== "cycle");
  document.getElementById("tabInsight").classList.toggle("hidden", tab !== "insight");
  document.getElementById("tabCorner").classList.toggle("hidden", tab !== "corner");
  if (tab === "cycle") renderCycleTab();
  if (tab === "insight") { renderInsightTab(); markIncomingSeenAndTick(); }
  if (tab === "corner") renderProfile();
}

function openChatWithPartner(targetRole) {
  if (targetRole === currentUserRole) return;
  switchTab("insight");
  tempOfflineChatOpen = !bothOnline();
  chatOpen = true;
  renderPresence();
  markIncomingSeenAndTick();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && chatOpen) markIncomingSeenAndTick(); });

function enterApp(role) {
  currentUserRole = role;
  currentCornerTab = "mine";
  customNoteDest = "mine";
  stagedCornerNotes = [];
  milestoneExpanded = false;
  chatOpen = false;
  tempOfflineChatOpen = false;
  presence[role] = { online: true, at: Date.now() };

  document.getElementById("authView").classList.add("hidden");
  ["mainView", "bottomNav", "signOutBtn", "rattleBtn", "presenceBar"].forEach((id) => document.getElementById(id).classList.remove("hidden"));
  document.getElementById("chatDrawer").classList.add("hidden");

  const label = role === "phool" ? "Phool" : "Bliss";
  document.getElementById("modeBadge").textContent = label;
  document.getElementById("roleSubtitle").textContent = `Signed in as ${label}`;
  setAuthStatus("");

  clearInterval(cooldownTimer); cooldownTimer = setInterval(renderRattleCooldown, 30000);
  clearInterval(insightTimer); insightTimer = setInterval(() => { if (!document.getElementById("tabInsight").classList.contains("hidden")) renderInsightTab(); }, 30000);
  clearInterval(archiveTimer); archiveTimer = setInterval(() => { if (promoteExpiredArchives(false) && !document.getElementById("tabCorner").classList.contains("hidden")) renderProfile(); }, 60000);
  clearInterval(chatTickTimer); chatTickTimer = setInterval(() => {
    purgeExpiredSeenChats();
    if (chatOpen) renderChatMessages();
  }, 1000);

  promoteExpiredArchives(false);
  switchTab("cycle"); renderPresence(); renderRattleCooldown();
  showLock();
  watchExtras();
}

// App lock (PIN is kept only on this phone, as a salted hash)
const PIN_KEY = "28_6_pin", FAIL_KEY = "28_6_pin_fail";
let appLocked = false;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
async function hashPin(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return Array.from(new Uint8Array(bits)).join(".");
}
const lockEl = document.createElement("div");
lockEl.style.cssText = "position:fixed;inset:0;z-index:99999;background:#F7F5F2;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center";
lockEl.innerHTML = `<img src="./logo.png" alt="" width="84" height="84"><div id="lockTitle" class="auth-heading"></div><input id="lockInput" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••" style="max-width:180px;text-align:center;font-size:24px;letter-spacing:10px"><div id="lockMsg" class="small-muted"></div>`;
document.body.appendChild(lockEl);
const lockInput = lockEl.querySelector("#lockInput");
let firstPin = "";
function lockText(title, msg = "") { lockEl.querySelector("#lockTitle").textContent = title; lockEl.querySelector("#lockMsg").textContent = msg; }
function showLock() {
  appLocked = true; firstPin = ""; lockInput.value = "";
  document.activeElement?.blur();
  document.querySelector(".app").inert = true;
  lockEl.style.display = "flex";
  lockText(store.get(PIN_KEY) ? "Enter your PIN" : "Create a 4-digit PIN");
}
function unlock() {
  appLocked = false; lockInput.blur(); lockEl.style.display = "none";
  document.querySelector(".app").inert = false;
  if (chatOpen) markIncomingSeenAndTick();
  if (pendingHearts) hearts();
}
lockInput.addEventListener("input", async () => {
  lockInput.value = lockInput.value.replace(/\D/g, "");
  const pin = lockInput.value;
  if (pin.length < 4) return;
  lockInput.value = "";
  const saved = store.get(PIN_KEY);
  if (!saved) {
    if (!firstPin) { firstPin = pin; lockText("Enter it again"); return; }
    if (pin !== firstPin) { firstPin = ""; lockText("Create a 4-digit PIN", "PINs didn't match"); return; }
    const salt = String(Math.random()).slice(2);
    store.set(PIN_KEY, { salt, hash: await hashPin(pin, salt) });
    unlock(); return;
  }
  const fail = store.get(FAIL_KEY) || { n: 0, until: 0 };
  if (Date.now() < fail.until) { lockText("Enter your PIN", `Wait ${Math.ceil((fail.until - Date.now()) / 1000)}s`); return; }
  if (await hashPin(pin, saved.salt) === saved.hash) { store.set(FAIL_KEY, { n: 0, until: 0 }); unlock(); return; }
  const n = fail.n + 1;
  store.set(FAIL_KEY, { n, until: n >= 5 ? Date.now() + 30000 : 0 });
  lockText("Enter your PIN", n >= 5 ? "Too many tries. Wait 30s" : "Wrong PIN");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !document.getElementById("mainView").classList.contains("hidden")) showLock();
});

// Android back gesture: other tabs return to Cycle; Cycle, lock and sign-in screens minimize the app
const NativeApp = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.App : null;
NativeApp?.addListener("backButton", () => {
  const signedIn = !document.getElementById("mainView").classList.contains("hidden");
  const onCycle = !document.getElementById("tabCycle").classList.contains("hidden");
  if (signedIn && !appLocked && !onCycle) switchTab("cycle");
  else NativeApp.minimizeApp();
});

// Question of the day, Thinking of you, Open-later letters
const QUESTIONS = ["When did you first know you were falling for me?", "What is your favourite way to be kissed?", "Which touch of mine would you miss the most?", "What did you notice about me first?", "Where on your neck or shoulders do you melt?", "Describe our dream night in, start to finish.", "What do I do that you secretly find irresistible?", "Which song would you slow dance with me to?", "What outfit of mine makes you look twice?", "What would you whisper to me right now?", "Which memory of us still gives you butterflies?", "Slow morning or late night with me: which, and why?", "What scent makes you think of being close to me?", "How do you like to be held when you're tired?", "What compliment from me stays with you longest?", "What is a daydream about us you keep returning to?", "Where would you want our most romantic trip to be?", "What does my voice do to you late at night?", "Which part of my face do you love most?", "What small gesture makes you feel most wanted?", "If we had one rainy evening alone, what happens?", "What should I do the moment we next meet?", "Which look of mine tells you I want you close?", "What makes you feel most attractive around me?", "What kind of flirting works on you every time?", "What would our perfect date after dark look like?", "Which habit of mine do you find adorably attractive?", "When do you crave my closeness the most?", "What love letter line do you wish I'd say aloud?", "Forehead kiss, hand kiss or neck kiss: which wins?", "What is the boldest thing you want to tell me?", "How would you like to be woken up by me?", "What have I said that made you blush?", "Which of your features should I praise more?", "What would you cook for a candlelit night with me?", "What feels most intimate to you besides kissing?", "Where do you imagine us sitting close at sunset?", "What promise would you like us to make tonight?", "What do you want more of from me this month?", "Describe the hug you need from me in three words.", "What playful dare would you give me on our next date?", "What makes a moment between us feel electric?", "Which colour would you love to see me wear, and why?", "What is your favourite thing about our chemistry?", "What would you do with ten uninterrupted minutes with me?", "How can I make you feel more desired?", "What is one romantic first you still want with me?", "What do you think about just before sleeping beside your phone?", "Which pet name from me makes you weak?", "What would you want me to remember about tonight?", "What part of loving me surprised you?", "If you wrote our love story, how does chapter one start?", "What is your idea of a perfect slow dance?", "What makes you want to pull me closer?", "Which photo of us feels most romantic to you?", "What should our anniversary night feel like?", "What is something sweet you've wanted to ask for?", "When did you last catch yourself smiling about me?", "What kind of surprise would leave you breathless?", "What do you love about the way we look at each other?"];
const FB_DB = () => import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js");
const other = () => currentUserRole === "phool" ? "bliss" : "phool";
const nameOf = (r) => r === "phool" ? "Phool" : "Bliss";
const dayKey = () => formatIsoDate(new Date());
async function write(path, value) {
  if (!dbInstance) throw new Error("offline");
  const { ref, set } = await FB_DB();
  await set(ref(dbInstance, `our_space/${path}`), value);
}
const makeCard = (html) => { const c = document.createElement("div"); c.className = "card"; c.innerHTML = html; return c; };
const field = 'style="width:100%;box-sizing:border-box;margin-top:8px"';
const btn = 'type="button" style="margin-top:8px;padding:10px 16px;border:0;border-radius:14px;background:var(--pink);color:#fff;font-weight:700"';
let qotd = {}, letters = {}, pendingHearts = false, lastPoke = 0, extraUnsubs = [];
const opened = {};

const pokeBtn = document.createElement("button");
pokeBtn.className = "icon-btn"; pokeBtn.type = "button"; pokeBtn.title = "Thinking of you";
pokeBtn.setAttribute("aria-label", "Thinking of you");
pokeBtn.style.cssText = "display:none;color:#FF4F93";
pokeBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>';
document.getElementById("rattleBtn").before(pokeBtn);
const qCard = makeCard(`<div style="font-weight:700">Question of the day</div><div data-q style="margin-top:6px"></div><div data-a class="small-muted" style="margin-top:8px"></div><div data-form><input ${field} placeholder="Your answer" maxlength="200"><button ${btn}>Answer</button></div>`);
document.getElementById("tabInsight").prepend(qCard);
const letterCard = makeCard(`<div style="font-weight:700">Open-later letters 💌</div><input data-title ${field} placeholder="Title (you both see this)" maxlength="60"><textarea data-body ${field} rows="4" placeholder="Your letter"></textarea><div class="small-muted" style="margin-top:8px">Opens on</div><input data-date type="date" ${field}><button ${btn} data-seal>Seal letter</button><div data-list></div>`);
document.getElementById("tabCorner").appendChild(letterCard);
document.getElementById("profileSeg").addEventListener("click", () => renderLetters());

// same shuffled order on both phones; every question is used once before any returns
function questionFor(day) {
  let seed = Math.floor(day / QUESTIONS.length) * 7919 + 286;
  const order = [...QUESTIONS];
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1); [order[i], order[j]] = [order[j], order[i]];
  }
  return order[day % order.length];
}
function renderQ() {
  const q = questionFor(Math.floor(Date.parse(dayKey()) / 864e5));
  const a = qotd[dayKey()] || {}, mine = a[currentUserRole], theirs = a[other()];
  qCard.querySelector("[data-q]").textContent = q;
  qCard.querySelector("[data-form]").style.display = mine ? "none" : "";
  qCard.querySelector("[data-a]").innerText = mine ? `You: ${mine}\n${nameOf(other())}: ${theirs || "waiting…"}` : theirs ? `${nameOf(other())} has answered. Answer to reveal.` : "";
}
qCard.querySelector("button").addEventListener("click", () => {
  const input = qCard.querySelector("input"), text = input.value.trim();
  if (text) write(`qotd/${dayKey()}/${currentUserRole}`, text).then(() => { input.value = ""; }).catch(() => showToast("Not saved"));
});

function hearts() {
  if (appLocked || document.hidden) { pendingHearts = true; return; }
  pendingHearts = false;
  showToast(`${nameOf(other())} is thinking of you 💗`);
  for (let i = 0; i < 24; i++) {
    const h = document.createElement("div");
    h.textContent = "💗";
    h.style.cssText = `position:fixed;left:${Math.random() * 90}vw;bottom:-40px;font-size:${20 + Math.random() * 24}px;pointer-events:none;z-index:9999`;
    document.body.appendChild(h);
    h.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-105vh)", opacity: 0 }], { duration: 2200 + Math.random() * 1500, delay: Math.random() * 600, fill: "forwards" }).onfinish = () => h.remove();
  }
}
pokeBtn.addEventListener("click", (e) => {
  const b = e.currentTarget; b.disabled = true; setTimeout(() => { b.disabled = false; }, 5000);
  write(`poke/${currentUserRole}`, { at: Date.now() }).then(() => showToast("Sent 💗")).catch(() => showToast("Not sent"));
});

const b64 = (u) => btoa(Array.from(u, (c) => String.fromCharCode(c)).join(""));
const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const aes = (raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
async function node(path) { const { ref } = await FB_DB(); return ref(dbInstance, path); }
letterCard.querySelector("[data-seal]").addEventListener("click", async (e) => {
  const seal = e.currentTarget;
  const [t, body, date] = ["title", "body", "date"].map((k) => letterCard.querySelector(`[data-${k}]`));
  if (!body.value.trim() || !date.value) return showToast("Write a letter and pick a date");
  let msg = letterCard.querySelector("[data-msg]");
  if (!msg) { msg = document.createElement("div"); msg.dataset.msg = ""; msg.className = "small-muted"; msg.style.marginTop = "6px"; seal.after(msg); }
  if (!seal.dataset.armed) {
    seal.dataset.armed = "1"; seal.textContent = "Tap again to seal";
    msg.textContent = "A sealed letter can't be edited or deleted.";
    setTimeout(() => { delete seal.dataset.armed; seal.textContent = "Seal letter"; }, 5000);
    return;
  }
  delete seal.dataset.armed; seal.textContent = "Sealing…"; seal.disabled = true;
  msg.textContent = "";
  try {
    const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(raw), new TextEncoder().encode(body.value));
    const id = `${Date.now()}_${currentUserRole}`, openAt = new Date(`${date.value}T00:00`).getTime();
    const { set } = await FB_DB();
    const { getAuth } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
    const from = getAuth().currentUser?.email || currentUserRole;
    await set(await node(`letter_keys/${id}`), { k: b64(raw), openAt, from });
    await set(await node(`letters/${id}`), { by: currentUserRole, title: t.value.trim() || "A letter", openOn: date.value, openAt, iv: b64(iv), data: b64(new Uint8Array(data)) });
    t.value = body.value = date.value = "";
    msg.textContent = "Letter sealed 💌";
  } catch (err) { msg.textContent = `Not saved: ${err.code || err.message || err}`; }
  seal.disabled = false; seal.textContent = "Seal letter";
});
function renderLetters() {
  letterCard.style.display = currentCornerTab === "shared" ? "" : "none";
  const list = letterCard.querySelector("[data-list]");
  list.innerHTML = "";
  Object.entries(letters).forEach(([id, l]) => {
    const days = Math.ceil((l.openAt - Date.now()) / 864e5), ready = days <= 0, own = l.by === currentUserRole;
    const status = ready ? (own ? "ready for " + nameOf(other()) : "ready to open") : `🔒 opens ${escapeHtml(l.openOn)} · ${days} day${days === 1 ? "" : "s"} to go`;
    const row = document.createElement("div"); row.className = "shared-entry-card"; row.style.marginTop = "10px";
    row.innerHTML = `<div class="shared-entry-title">${escapeHtml(l.title)}</div><div class="small-muted">From ${nameOf(l.by)} · ${status}</div>${opened[id] ? `<div style="white-space:pre-wrap;margin-top:8px">${escapeHtml(opened[id])}</div>` : ready && !own ? `<button ${btn}>Open</button>` : ""}`;
    row.querySelector("button")?.addEventListener("click", async () => {
      try {
        const { get } = await FB_DB();
        const key = (await get(await node(`letter_keys/${id}`))).val();
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(l.iv) }, await aes(unb64(key.k)), unb64(l.data));
        opened[id] = new TextDecoder().decode(plain);
        renderLetters();
      } catch { showToast("Couldn't open yet"); }
    });
    list.appendChild(row);
  });
}
function clearExtras() {
  pokeBtn.style.display = "none"; document.getElementById("modeBadge").style.display = ""; extraUnsubs.forEach((u) => u()); extraUnsubs = []; qotd = {}; letters = {}; cornerData = {}; moodLog = {}; moodPick = ""; lastPoke = 0; pendingHearts = false;
  Object.keys(opened).forEach((k) => delete opened[k]);
}
async function watchExtras() {
  renderQ(); renderLetters();
  if (!dbInstance) return;
  const { ref, onValue } = await FB_DB();
  clearExtras();
  pokeBtn.style.display = "";
  document.getElementById("modeBadge").style.display = "none";
  const on = (path, fn) => extraUnsubs.push(onValue(ref(dbInstance, `our_space/${path}`), (snap) => fn(snap.val())));
  on("corner", (v) => { cornerData = v || {}; renderProfile(); });
  on("moods", (v) => { moodLog = v || {}; renderMood(); });
  on("qotd", (v) => { qotd = v || {}; renderQ(); });
  extraUnsubs.push(onValue(ref(dbInstance, "letters"), (snap) => { letters = snap.val() || {}; renderLetters(); }));
  on(`poke/${other()}`, (v) => { if (v && v.at > lastPoke && Date.now() - v.at < 600000) { lastPoke = v.at; hearts(); } });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { Object.keys(opened).forEach((k) => delete opened[k]); renderLetters(); }
  else { renderQ(); renderLetters(); }
});

// Mood diary: our_space/moods/{date}/{role}
const MOODS = [["😊","Happy"],["🥰","Loved"],["😌","Calm"],["😴","Tired"],["😔","Low"],["🤤","Craving"],["🥺","Missing you"],["😍","Romantic"],["😏","Playful"],["🤩","Excited"],["🤗","Need a hug"],["😣","Stressed"],["🤒","Unwell"],["😤","Annoyed"],["😭","Emotional"],["🙏","Grateful"]];
let moodLog = {}, moodPick = "";
const moodCard = makeCard(`<details data-mood-box><summary>Mood diary<span>+</span></summary><div data-faces style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px"></div><input data-note ${field} maxlength="200" placeholder="A line about today (optional)"><button ${btn} data-log>Log today</button><div data-history style="margin-top:10px"></div></details>`);
document.querySelector("#tabCycle .orbit-hero").after(moodCard);
const moodLine = (r, m) => `<div><strong>${nameOf(r)}:</strong> ${m ? escapeHtml(`${m.emoji} ${m.label}${m.note ? " — " + m.note : ""}`) : "no entry"}</div>`;
function renderFaces() {
  const mine = moodPick || moodLog[dayKey()]?.[currentUserRole]?.label;
  moodCard.querySelector("[data-faces]").innerHTML = MOODS.map(([e, l]) => `<button type="button" data-mood="${l}" style="min-width:0;padding:8px 0;border-radius:14px;border:2px solid ${mine === l ? "var(--pink)" : "transparent"};background:rgba(255,123,172,0.12);color:inherit"><div style="font-size:24px">${e}</div><div style="font-size:11px">${l}</div></button>`).join("");
}
function renderMood() {
  renderFaces();
  const box = moodCard.querySelector("[data-history]"), wasOpen = box.querySelector("details")?.open;
  const today = moodLog[dayKey()] || {}, past = Object.keys(moodLog).filter((d) => d !== dayKey()).sort().reverse();
  box.innerHTML = moodLine("bliss", today.bliss) + moodLine("phool", today.phool) + (past.length ? `<details ${wasOpen ? "open" : ""}><summary>Past days (${past.length})<span>+</span></summary>${past.map((d) => `<div style="margin-top:8px"><div class="small-muted">${escapeHtml(d)}</div>${moodLine("bliss", moodLog[d].bliss)}${moodLine("phool", moodLog[d].phool)}</div>`).join("")}</details>` : "");
}
moodCard.addEventListener("click", (ev) => {
  const face = ev.target.closest("[data-mood]");
  if (face) { moodPick = face.dataset.mood; renderFaces(); return; }
  if (!ev.target.closest("[data-log]")) return;
  const label = moodPick || moodLog[dayKey()]?.[currentUserRole]?.label;
  if (!label) return showToast("Pick a mood first");
  const note = moodCard.querySelector("[data-note]");
  const text = note.value.trim() || moodLog[dayKey()]?.[currentUserRole]?.note || "";
  write(`moods/${dayKey()}/${currentUserRole}`, { emoji: MOODS.find((m) => m[1] === label)[0], label, note: text })
    .then(() => { note.value = ""; moodPick = ""; renderFaces(); showToast("Mood logged"); }).catch(() => showToast("Mood not saved"));
});

// Event bindings
document.getElementById("rattleBtn").addEventListener("click", triggerRattle);
document.getElementById("presenceBlissBtn").addEventListener("click", () => openChatWithPartner("bliss"));
document.getElementById("presencePhoolBtn").addEventListener("click", () => openChatWithPartner("phool"));
document.getElementById("chatCollapseBtn").addEventListener("click", () => { tempOfflineChatOpen = false; chatOpen = false; document.getElementById("chatDrawer").classList.add("hidden"); renderPresence(); });
document.getElementById("chatSendBtn").addEventListener("click", () => { const i = document.getElementById("chatInput"); const t = i.value.trim(); if (!t) return; i.value = ""; sendChatMessage(t, null); });

document.getElementById("toggleManualEditBtn").addEventListener("click", () => document.getElementById("manualEditPanel").classList.toggle("hidden"));
document.getElementById("addMonthEntryBtn").addEventListener("click", () => {
  const mVal = document.getElementById("monthEntryMonthInput").value;
  const dVal = document.getElementById("monthEntryDateInput").value;
  if (!mVal || !dVal) { showToast("Pick both month and Day 1 date"); return; }
  const list = (state.monthlyEntries || []).filter((x) => x.month !== mVal);
  list.push({ month: mVal, date: dVal });
  state.monthlyEntries = list;
  state.cycleLength = computeCalculatedLength();
  state.cycleApprovedByPhool = false;
  document.getElementById("monthEntryDateInput").value = "";
  saveState(`Added ${mVal} — awaiting Phool's approval`);
  renderCycleTab();
});
document.getElementById("submitEntriesBtn").addEventListener("click", () => {
  state.cycleLength = computeCalculatedLength();
  state.cycleApprovedByPhool = false;
  saveState(`Submitted (${state.cycleLength}d) for Phool's approval`);
  renderCycleTab();
});
document.getElementById("saveCycleBtn").addEventListener("click", () => {
  const v = document.getElementById("cycleStartInput").value;
  if (!v || state.cycleApprovedByPhool) return;
  state.cycleStart = v;
  const mKey = v.slice(0, 7);
  const list = (state.monthlyEntries || []).filter((x) => x.month !== mKey);
  list.push({ month: mKey, date: v });
  state.monthlyEntries = list;
  state.cycleApprovedByPhool = false;
  saveState("Day 1 proposed — awaiting Phool's approval");
  renderCycleTab();
});
const approveCycle = () => { if (currentUserRole !== "phool") return; state.cycleApprovedByPhool = true; saveState("Approved by Phool"); renderCycleTab(); };
document.getElementById("confirmCycleBtn").addEventListener("click", approveCycle);
document.getElementById("confirmPrevCycleBtn").addEventListener("click", approveCycle);
document.getElementById("resetPhoolLockBtn").addEventListener("click", () => { if (currentUserRole !== "phool") return; state.cycleApprovedByPhool = false; saveState("Unlocked"); renderCycleTab(); });

document.getElementById("calPrevBtn").addEventListener("click", () => { calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1); renderCalendar(); });
document.getElementById("calNextBtn").addEventListener("click", () => { calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1); renderCalendar(); });
document.querySelectorAll("#bottomNav button").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
document.querySelectorAll("#profileSeg button").forEach((btn) => btn.addEventListener("click", () => { currentCornerTab = btn.dataset.who; renderProfile(); }));

document.getElementById("customNoteDestBtn").addEventListener("click", (e) => { customNoteDest = customNoteDest === "our" ? "mine" : "our"; e.currentTarget.textContent = customNoteDest === "our" ? "Shift to Our Corner" : "Keep in My Corner"; });
document.getElementById("addCustomNoteBtn").addEventListener("click", () => {
  const t = document.getElementById("customNoteTextInput").value.trim(); if (!t) return;
  stagedCornerNotes.push({ id: String(Date.now() + Math.random()), title: document.getElementById("customNoteTitleInput").value.trim() || "Custom Note", text: t, dest: customNoteDest, byRole: currentUserRole, by: currentUserRole === "phool" ? "Phool" : "Bliss", markedAt: Date.now(), at: new Date().toLocaleDateString() });
  document.getElementById("customNoteTitleInput").value = ""; document.getElementById("customNoteTextInput").value = "";
  renderStagedNotes();
});
document.getElementById("milestoneBoxBtn").addEventListener("click", () => { milestoneExpanded = !milestoneExpanded; renderInsightTab(); });
document.getElementById("sendCustomSignalBtn").addEventListener("click", () => { const i = document.getElementById("customSignalInput"); const t = i.value.trim(); if (!t) return; i.value = ""; document.getElementById("customSignalRow").classList.add("hidden"); sendSignal(t); });
document.getElementById("saveMeetBtn").addEventListener("click", () => { const val = document.getElementById("nextMeetInput").value; if (!val) return; state.nextMeet = val; state.nextMeetBy = currentUserRole; state.nextMeetConfirmedBy = ""; saveState("Next date logged"); renderInsightTab(); });
document.getElementById("confirmMeetBtn").addEventListener("click", () => { if (!state.nextMeet) return; state.nextMeetConfirmedBy = currentUserRole; saveState("Date confirmed"); renderInsightTab(); });
document.getElementById("addNoteBtn").addEventListener("click", () => {
  const i = document.getElementById("noteInput"), t = i.value.trim(); if (!t) return;
  state.notes.unshift({ id: String(Date.now()), tag: document.getElementById("noteTag").value, by: currentUserRole === "phool" ? "Phool" : "Bliss", text: t, at: new Date().toLocaleDateString(), pinned: false, reply: null });
  state.notes = state.notes.slice(0, MAX_POCKET_NOTES); i.value = ""; saveState("Note sent"); renderInsightTab();
});
document.getElementById("saveProfileBtn").addEventListener("click", () => {
  const now = Date.now();
  const nextObj = { ...(state.profiles[currentUserRole] || {}) };
  const nextMarked = { ...(state.cornerMarkedAt[currentUserRole] || {}) };
  document.querySelectorAll("#accordions textarea[data-field]").forEach((ta) => {
    const k = ta.dataset.field;
    if (ta.value !== String(nextObj[k] || "")) nextMarked[k] = now;
    nextObj[k] = ta.value;
    if (state.cornerPlacements?.[currentUserRole]?.[k] === "our") state.ourCornerConfirmed[currentUserRole][k] = Boolean(ta.value.trim());
  });
  state.profiles[currentUserRole] = nextObj; state.cornerMarkedAt[currentUserRole] = nextMarked;
  if (stagedCornerNotes.length) {
    state.customCornerNotes = [...stagedCornerNotes.map((n) => ({ ...n, markedAt: now })), ...state.customCornerNotes].slice(0, 60);
    stagedCornerNotes = [];
  }
  saveState("Corner saved — archives after 24h"); renderProfile();
});

async function cleanupListeners() {
  clearExtras();
  serverState = null;
  [heartbeatTimer, cooldownTimer, insightTimer, archiveTimer, chatTickTimer].forEach(clearInterval);
  if (typeof unsubscribeDb === "function") unsubscribeDb();
  if (typeof unsubscribePresence === "function") unsubscribePresence();
  if (typeof unsubscribeChat === "function") unsubscribeChat();
  if (typeof unsubscribeBubbles === "function") unsubscribeBubbles();
  if (myPresenceRef && fbSet) await fbSet(myPresenceRef, { online: false, at: Date.now() }).catch(() => {});
}

document.getElementById("signOutBtn").addEventListener("click", async () => {
  await cleanupListeners(); activeEmailKey = "";
  if (window.Capacitor?.isNativePlatform?.()) {
    const fbAuth = window.Capacitor?.Plugins?.FirebaseAuthentication;
    if (fbAuth?.signOut) await fbAuth.signOut().catch(() => {});
  }
  if (authSignOut) await authSignOut().catch(() => {});
  ["mainView", "bottomNav", "signOutBtn", "rattleBtn", "rattleCooldownLabel", "presenceBar", "chatDrawer"].forEach((id) => document.getElementById(id).classList.add("hidden"));
  document.getElementById("authView").classList.remove("hidden");
  setAuthStatus("Signed out.");
});

function formatAuthError(err) {
  const code = err?.code || err?.name || "auth-failed";
  const msg = err?.message ? ` (${err.message})` : "";
  return `Sign-in error: ${code}${msg}`;
}

function getCapacitorPlugins() {
  const cap = window.Capacitor || {};
  const plugins = cap.Plugins || {};
  return { FirebaseAuthentication: plugins.FirebaseAuthentication || window.CapacitorPlugins?.FirebaseAuthentication || null };
}

const fallbackSignInBtn = document.getElementById("googleSignInBtn");
if (fallbackSignInBtn) {
  fallbackSignInBtn.addEventListener("click", () => {
    if (authInitialized && typeof authTriggerFn === "function") authTriggerFn();
    else setAuthStatus("Auth module still loading...");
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
      signInWithRedirect,
      getRedirectResult,
      signInWithCredential,
      signOut,
      onAuthStateChanged
    } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
    const { getDatabase, ref, set, update, onValue, onDisconnect } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js");

    const app = initializeApp(FIREBASE_CONFIG);
    const auth = getAuth(app);
    await setPersistence(auth, browserLocalPersistence).catch(() => {});
    const db = getDatabase(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    dbInstance = db; fbSet = set; fbUpdate = update; fbOnDisconnect = onDisconnect; authSignOut = () => signOut(auth);

    getRedirectResult(auth).catch((err) => {
      setAuthStatus(formatAuthError(err));
    });

    authTriggerFn = async () => {
      signInBtn.disabled = true;
      setAuthStatus("Opening Google sign-in...");

      if (window.Capacitor?.isNativePlatform?.()) {
        const { FirebaseAuthentication } = getCapacitorPlugins();
        if (FirebaseAuthentication?.signInWithGoogle) {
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
              await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
              return;
            }
          } catch (err) {
            setAuthStatus(formatAuthError(err));
          } finally {
            signInBtn.disabled = false;
          }
          return;
        }
      }

      const isWebOrigin =
        window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";

      if (!isWebOrigin) {
        setAuthStatus("Google sign-in isn't supported in Acode preview. Open GitHub Pages or the APK.");
        showToast("Use GitHub Pages or APK for Google sign-in");
        signInBtn.disabled = false;
        return;
      }

      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        const code = err?.code || "";
        if (
          code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/cancelled-popup-request"
        ) {
          try {
            await signInWithRedirect(auth, provider);
            return;
          } catch (redirectErr) {
            setAuthStatus(formatAuthError(redirectErr));
          }
        } else {
          setAuthStatus(formatAuthError(err));
        }
      } finally {
        signInBtn.disabled = false;
      }
    };

    onAuthStateChanged(auth, async (user) => {
      if (!user) { signInBtn.disabled = false; return; }
      const email = (user.email || "").trim().toLowerCase();
      if (!ALLOWED_EMAILS.includes(email)) { setAuthStatus(`Not allowed: ${email}`); signInBtn.disabled = false; return; }
      activeEmailKey = email;
      const cached = readLocalCache(email); if (cached) state = cached;
      const role = email === PARTNER_EMAIL ? "phool" : "bliss";
      await cleanupListeners();

      dbRef = ref(dbInstance, "our_space/state");
      presenceRef = ref(dbInstance, "our_space/presence");
      myPresenceRef = ref(dbInstance, `our_space/presence/${role}`);
      chatRef = ref(dbInstance, "our_space/chat");
      offlineBubblesRef = ref(dbInstance, "our_space/offlineBubbles");

      const markOnline = () => { if (myPresenceRef) fbSet(myPresenceRef, { online: true, at: Date.now() }).catch(() => {}); };
      markOnline(); fbOnDisconnect(myPresenceRef).set({ online: false, at: Date.now() }).catch(() => {});
      heartbeatTimer = setInterval(markOnline, 30000);

      unsubscribeDb = onValue(dbRef, (snap) => {
        if (!snap.exists()) serverState = {};
        else {
          state = normalizeState(snap.val()); serverState = sanitizeForFirebase(state); writeLocalCache();
          checkIncomingRattle(); renderRattleCooldown(); renderCycleTab(); renderInsightTab(); renderProfile();
        }
      });

      unsubscribePresence = onValue(presenceRef, (snap) => {
        const val = snap.val() || {};
        presence = { bliss: val.bliss || presence.bliss, phool: val.phool || presence.phool };
        presence[role] = { online: true, at: Date.now() }; renderPresence();
      });

      unsubscribeBubbles = onValue(offlineBubblesRef, (snap) => {
        const val = snap.val() || {};
        offlineBubbles = { bliss: val.bliss || "", phool: val.phool || "" };
        renderPresence();
      });

      unsubscribeChat = onValue(chatRef, (snap) => {
        const raw = snap.val() || {};
        chatMessages = Object.entries(raw).map(([k, v]) => ({ ...(v || {}), key: v?.key || k })).sort((a, b) => (a.ts || 0) - (b.ts || 0));
        renderPresence();
        if (chatOpen) { renderChatMessages(); markIncomingSeenAndTick(); }
      });

      enterApp(role);
    });

    authInitialized = true;
  } catch (err) {
    signInBtn.disabled = false;
    setAuthStatus(formatAuthError(err));
  }
}

initAuthAndSync().catch((err) => setAuthStatus(formatAuthError(err)));
