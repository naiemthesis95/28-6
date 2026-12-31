//@ts-nocheck
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBBxuvfUMQxVAiRHHUjDA5C2jcOMZouYzc",
  authDomain: "project-350370307057127078.firebaseapp.com",
  databaseURL: "PASTE_YOUR_REALTIME_DATABASE_URL_HERE",
  projectId: "project-350370307057127078",
  storageBucket: "project-350370307057127078.firebasestorage.app",
  messagingSenderId: "43930809428",
  appId: "1:43930809428:web:03b1791a3a9b90c02de9c1"
};

// Replace with your and Phool's exact Gmail addresses
const ALLOWED_EMAILS = [
  "naiem.thesis@gmail.com",
  "bazilajawaid40@gmail.com"
];

// Updated Firebase v13.5.1 CDN imports (replaces the 10.12.2 URLs inside initFirebaseIfReady)
// https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js
// https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js
// https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js

const CARE_SIGNALS = [
  "Voice note please",
  "Stay on call (quiet)",
  "Distract me",
  "Extra gentle today",
  "Missing you"
];

const STORAGE_KEY = "28_6_state_v1";
const MET_DATE = new Date("2024-06-28T00:00:00");

let currentWho = "phool";
let dbRef = null;
let isCloud = false;
let fbSet = null;

let state = loadLocal() || {
  cycleStart: new Date().toISOString().slice(0, 10),
  cycleLength: 28,
  quietDays: 6,
  nextMeet: "",
  lastSignal: null,
  notes: [
    { id: "1", tag: "Day 1", text: "Warm tea, zero rush, I'm right here.", at: "Pinned" }
  ],
  profiles: {
    phool: { sizes: "", orders: "", comfort: "", trivia: "" },
    bliss: { sizes: "", orders: "", comfort: "", trivia: "" },
    shared: { sizes: "", orders: "", comfort: "", trivia: "" }
  }
};

// Keep logo rendering reliable if logo.png is missing in local preview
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

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  if (isCloud && dbRef && fbSet) {
    fbSet(dbRef, state).catch(() => {});
  }
}

function getCycleDay() {
  const start = new Date(state.cycleStart + "T00:00:00");
  const now = new Date();
  const diff = Math.floor((now - start) / 86400000);
  const len = state.cycleLength || 28;
  return ((diff % len) + len) % len + 1;
}

function renderOrbit() {
  const day = getCycleDay();
  const len = state.cycleLength || 28;
  const quiet = state.quietDays || 6;

  document.getElementById("cycleDayVal").textContent = `Day ${day} of ${len}`;

  const daysTogether = Math.max(0, Math.floor((Date.now() - MET_DATE.getTime()) / 86400000));
  document.getElementById("togetherVal").textContent = `${daysTogether} days`;

  const deg = ((day - 1) / len) * 360;
  document.getElementById("orbitLogo").style.transform = `rotate(${deg.toFixed(1)}deg)`;

  const titleEl = document.getElementById("weatherTitle");
  const descEl = document.getElementById("weatherDesc");

  if (day <= quiet) {
    titleEl.textContent = "Quiet / Rest Mode";
    descEl.textContent = "Slow down, keep it warm and easy.";
  } else if (day <= 12) {
    titleEl.textContent = "Light / Clear";
    descEl.textContent = "Energy is gradually returning.";
  } else if (day <= 18) {
    titleEl.textContent = "Bright / Warm";
    descEl.textContent = "Usually a little more open and energized.";
  } else {
    titleEl.textContent = "Cloudy / Sensitive";
    descEl.textContent = "Extra patience, softer plans, zero pressure.";
  }

  document.getElementById("cycleStartInput").value = state.cycleStart || "";
  document.getElementById("nextMeetInput").value = state.nextMeet || "";

  const meetEl = document.getElementById("meetCountdown");
  if (state.nextMeet) {
    const target = new Date(state.nextMeet + "T00:00:00");
    const left = Math.ceil((target.getTime() - Date.now()) / 86400000);
    meetEl.textContent = left > 0 ? `${left} days until we meet` : left === 0 ? "Today" : "Together recently";
  } else {
    meetEl.textContent = "Set your next date together";
  }

  const sigText = document.getElementById("lastSignalText");
  if (state.lastSignal) {
    sigText.textContent = `Latest: "${state.lastSignal.label}" (${state.lastSignal.time})`;
  }
}

function renderSignals() {
  const box = document.getElementById("signalsBox");
  box.innerHTML = "";
  CARE_SIGNALS.forEach((label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "signal-btn" + (state.lastSignal?.label === label ? " active" : "");
    btn.textContent = label;
    btn.addEventListener("click", () => {
      const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      state.lastSignal = { label, time: now };
      saveState();
      renderSignals();
      renderOrbit();
    });
    box.appendChild(btn);
  });
}

function renderNotes() {
  const list = document.getElementById("notesList");
  list.innerHTML = "";
  (state.notes || []).forEach((n) => {
    const item = document.createElement("div");
    item.className = "note-item";
    item.innerHTML = `
      <div>${escapeHtml(n.text)}</div>
      <div class="note-meta">${escapeHtml(n.tag)} · ${escapeHtml(n.at || "")}</div>
    `;
    list.appendChild(item);
  });
}

function renderProfile() {
  const p = state.profiles[currentWho] || {};
  document.getElementById("field_sizes").value = p.sizes || "";
  document.getElementById("field_orders").value = p.orders || "";
  document.getElementById("field_comfort").value = p.comfort || "";
  document.getElementById("field_trivia").value = p.trivia || "";
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

function enterApp(label) {
  document.getElementById("authView").classList.add("hidden");
  document.getElementById("mainView").classList.remove("hidden");
  document.getElementById("bottomNav").classList.remove("hidden");
  document.getElementById("modeBadge").textContent = label;
  renderOrbit();
  renderSignals();
  renderNotes();
  renderProfile();
}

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
    document.querySelectorAll("#profileSeg button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentWho = btn.dataset.who;
    renderProfile();
  });
});

document.getElementById("saveCycleBtn").addEventListener("click", () => {
  const val = document.getElementById("cycleStartInput").value;
  if (val) {
    state.cycleStart = val;
    saveState();
    renderOrbit();
  }
});

document.getElementById("saveMeetBtn").addEventListener("click", () => {
  state.nextMeet = document.getElementById("nextMeetInput").value;
  saveState();
  renderOrbit();
});

document.getElementById("addNoteBtn").addEventListener("click", () => {
  const input = document.getElementById("noteInput");
  const text = input.value.trim();
  if (!text) return;
  const tag = document.getElementById("noteTag").value;
  state.notes.unshift({
    id: String(Date.now()),
    tag,
    text,
    at: new Date().toLocaleDateString()
  });
  input.value = "";
  saveState();
  renderNotes();
});

document.getElementById("saveProfileBtn").addEventListener("click", () => {
  state.profiles[currentWho] = {
    sizes: document.getElementById("field_sizes").value,
    orders: document.getElementById("field_orders").value,
    comfort: document.getElementById("field_comfort").value,
    trivia: document.getElementById("field_trivia").value
  };
  saveState();
});

document.getElementById("previewBtn").addEventListener("click", () => enterApp("Local"));

async function initFirebaseIfReady() {
  const hasFirebase = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL);
  if (!hasFirebase) {
    document.getElementById("googleSignInBtn").addEventListener("click", () => {
      alert("Add your Firebase config inside FIREBASE_CONFIG first, or tap Open Local Preview.");
    });
    return;
  }

  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  const { getDatabase, ref, set, onValue } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js");

  fbSet = set;
  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getDatabase(app);
  const provider = new GoogleAuthProvider();

  document.getElementById("googleSignInBtn").addEventListener("click", async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch {
      await signInWithRedirect(auth, provider);
    }
  });

  onAuthStateChanged(auth, (user) => {
    if (!user) return;
    const email = (user.email || "").toLowerCase();
    const allowed = ALLOWED_EMAILS.map((e) => e.toLowerCase());
    if (!allowed.includes(email)) {
      alert("This space is restricted to two accounts.");
      return;
    }
    isCloud = true;
    dbRef = ref(db, "our_space");
    onValue(dbRef, (snap) => {
      if (snap.exists()) {
        state = { ...state, ...snap.val() };
        renderOrbit();
        renderSignals();
        renderNotes();
        renderProfile();
      }
    });
    enterApp("Synced");
  });
}

initFirebaseIfReady();
