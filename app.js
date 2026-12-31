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

let currentUserRole = "bliss"; // "bliss" | "phool"
let currentCorner = "bliss";   // "bliss" | "phool" | "shared"
let dbRef = null;
let fbSet = null;
let authSignOut = null;
let unsubscribeDb = null;

let state = {
  cycleStart: new Date().toISOString().slice(0, 10),
  cycleLength: 28,
  quietDays: 6,
  nextMeet: "",
  lastSignal: null,
  notes: [
    { id: "1", tag: "Day 1", by: "Shared", text: "Warm tea, zero rush, I'm right here.", at: "Pinned" }
  ],
  profiles: {
    bliss: { sizes: "", orders: "", comfort: "", trivia: "" },
    phool: { sizes: "", orders: "", comfort: "", trivia: "" },
    shared: { sizes: "", orders: "", comfort: "", trivia: "" }
  }
};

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

function setAuthStatus(msg) {
  const el = document.getElementById("authStatus");
  if (el) el.textContent = msg;
}

function saveState() {
  if (dbRef && fbSet) {
    fbSet(dbRef, state).catch((err) => {
      const saveEl = document.getElementById("saveStatus");
      if (saveEl) saveEl.textContent = `Sync error: ${err?.code || "permission-denied"}`;
    });
  }
}

function getCycleDay() {
  const start = new Date((state.cycleStart || "2026-01-01") + "T00:00:00");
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
    const sender = state.lastSignal.by ? `${state.lastSignal.by} · ` : "";
    sigText.textContent = `Latest: ${sender}"${state.lastSignal.label}" (${state.lastSignal.time})`;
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
      state.lastSignal = { label, time: now, by: currentUserRole === "phool" ? "Phool" : "Bliss" };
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
    const who = n.by ? `${n.by} · ` : "";
    item.innerHTML = `
      <div>${escapeHtml(n.text)}</div>
      <div class="note-meta">${escapeHtml(who + n.tag)} · ${escapeHtml(n.at || "")}</div>
    `;
    list.appendChild(item);
  });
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
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

function enterApp(role) {
  currentUserRole = role;
  currentCorner = role;

  document.getElementById("authView").classList.add("hidden");
  document.getElementById("mainView").classList.remove("hidden");
  document.getElementById("bottomNav").classList.remove("hidden");
  document.getElementById("signOutBtn").classList.remove("hidden");

  const label = role === "phool" ? "Phool" : "Bliss";
  document.getElementById("modeBadge").textContent = label;
  document.getElementById("roleSubtitle").textContent = `Signed in as ${label}`;
  setAuthStatus("");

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
    currentCorner = btn.dataset.who;
    document.getElementById("saveStatus").textContent = "";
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
  state.notes = Array.isArray(state.notes) ? state.notes : [];
  state.notes.unshift({
    id: String(Date.now()),
    tag,
    by: currentUserRole === "phool" ? "Phool" : "Bliss",
    text,
    at: new Date().toLocaleDateString()
  });
  input.value = "";
  saveState();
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
  saveState();
  document.getElementById("saveStatus").textContent = "Saved to Realtime Database.";
});

document.getElementById("signOutBtn").addEventListener("click", async () => {
  if (typeof unsubscribeDb === "function") {
    unsubscribeDb();
    unsubscribeDb = null;
  }
  dbRef = null;
  if (authSignOut) {
    await authSignOut().catch(() => {});
  }
  document.getElementById("mainView").classList.add("hidden");
  document.getElementById("bottomNav").classList.add("hidden");
  document.getElementById("signOutBtn").classList.add("hidden");
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("modeBadge").textContent = "Private";
  document.getElementById("roleSubtitle").textContent = "Bliss & Phool";
  setAuthStatus("");
});

async function initAuthAndSync() {
  const { initializeApp } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js");
  const {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    signOut,
    onAuthStateChanged
  } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js");
  const { getDatabase, ref, set, onValue } = await import("https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js");

  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = getDatabase(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  fbSet = set;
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
      dbRef = null;
      await signOut(auth).catch(() => {});
      setAuthStatus(`Not allowed: ${email || "unknown account"}`);
      return;
    }

    const role = email === PARTNER_EMAIL ? "phool" : "bliss";
    dbRef = ref(db, "our_space");
    if (typeof unsubscribeDb === "function") unsubscribeDb();

    unsubscribeDb = onValue(
      dbRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.val() || {};
          state = {
            ...state,
            ...remote,
            profiles: {
              ...state.profiles,
              ...(remote.profiles || {})
            }
          };
          renderOrbit();
          renderSignals();
          renderNotes();
          renderProfile();
        }
      },
      (err) => {
        document.getElementById("saveStatus").textContent = `Read error: ${err?.code || "permission-denied"}`;
      }
    );

    enterApp(role);
  });
}

initAuthAndSync();
