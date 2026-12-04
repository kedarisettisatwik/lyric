// Guest page: live event details, countdown, one check-in and one check-out per person.
import {
  doc, getDoc, setDoc, updateDoc, onSnapshot, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  db, EVENT_PATH, ATTENDEES, DEFAULT_EVENT, pad, nameKey, mapLink,
  eventStart, eventEnd, fmtTime, fmtDay,
} from "./firebase.js";

const $ = (id) => document.getElementById(id);
const ME_KEY = "lyric_me";
const store = {
  get() { try { return localStorage.getItem(ME_KEY); } catch { return null; } },
  set(v) { try { localStorage.setItem(ME_KEY, v); } catch {} },
  del() { try { localStorage.removeItem(ME_KEY); } catch {} },
};

let ev = { ...DEFAULT_EVENT };
let me = null;          // my attendee record, if this phone has checked in
let unsubMe = null;
let busy = false;

// ---------- event details (live) ----------
onSnapshot(doc(db, ...EVENT_PATH), (snap) => {
  ev = { ...DEFAULT_EVENT, ...(snap.exists() ? snap.data() : {}) };
  $("u-tag").textContent = ev.tag || DEFAULT_EVENT.tag;
  $("u-heading").textContent = ev.heading || DEFAULT_EVENT.heading;
  $("u-name").textContent = ev.name;
  const loc = $("u-loc"), href = mapLink(ev);
  loc.textContent = ev.location || "Location coming soon";
  if (href) { loc.href = href; loc.classList.remove("off"); } else { loc.removeAttribute("href"); loc.classList.add("off"); }
  const s = eventStart(ev), e = eventEnd(ev);
  $("u-time").textContent = s ? `${fmtDay(s)} · ${fmtTime(s)} – ${fmtTime(e)}` : "Time coming soon";
  tick();
}, (err) => showMsg("Couldn't load the event. Please refresh. (" + err.code + ")", "err"));

// ---------- my record (live) ----------
function watchMe(key) {
  if (unsubMe) unsubMe();
  unsubMe = null; me = null;
  if (!key) return render();
  unsubMe = onSnapshot(doc(db, ATTENDEES, key), (snap) => {
    if (!snap.exists()) { store.del(); me = null; }       // list was cleared by admin
    else me = snap.data({ serverTimestamps: "estimate" });
    render();
  });
}
watchMe(store.get());

// ---------- countdown ----------
function tick() {
  const s = eventStart(ev), e = eventEnd(ev), now = Date.now();
  const before = s && s - now > 0;
  $("cd-card").style.display = before ? "block" : "none";
  $("ci-card").style.display = before ? "none" : "block";
  if (before) {
    const t = Math.floor((s - now) / 1000);
    $("cd-d").textContent = Math.floor(t / 86400);
    $("cd-h").textContent = pad(Math.floor((t % 86400) / 3600));
    $("cd-m").textContent = pad(Math.floor((t % 3600) / 60));
    $("cd-s").textContent = pad(t % 60);
  }
  if (!me) {
    const closed = !s || (e && now > e);
    $("btn-in").disabled = busy || closed;
    if (!s) $("ci-title").textContent = "Event details coming soon ✨";
    else if (closed) $("ci-title").textContent = "This outing has wrapped up 🌙";
    else $("ci-title").textContent = "Hey there! What's your name?";
  }
}
setInterval(tick, 1000);

// ---------- UI state ----------
function showMsg(text, kind) { const m = $("msg"); m.className = "msg " + kind; m.textContent = text; }
function clearMsg() { $("msg").className = "msg"; }

function render() {
  const input = $("guest-name"), bi = $("btn-in"), bo = $("btn-out");
  if (!me) {
    input.disabled = false; bo.disabled = true;
    $("stamp").style.display = "none";
    tick();
    return;
  }
  const first = me.name.split(" ")[0];
  input.value = me.name; input.disabled = true; bi.disabled = true;
  $("stamp").style.display = "flex";
  $("st-in").textContent = fmtTime(me.checkIn);
  $("st-out").textContent = fmtTime(me.checkOut);
  if (!me.checkOut) {
    bo.disabled = busy;
    $("ci-title").textContent = `Enjoy the music & food, ${first}! 🎶🍕`;
  } else {
    bo.disabled = true;
    $("ci-title").textContent = `Thanks for coming, ${first}! 💛`;
    showMsg("You're all checked in and out. See you at the next outing!", "info");
  }
}

// ---------- actions ----------
$("btn-in").onclick = async () => {
  const name = $("guest-name").value.trim().replace(/\s+/g, " ");
  if (name.length < 2) return showMsg("Please enter your full name first 🙂", "err");
  if (me) return showMsg("You have already checked in from this phone.", "err");
  const s = eventStart(ev), e = eventEnd(ev), now = Date.now();
  if (!s || now < s) return showMsg("Check-in opens when the event starts.", "err");
  if (now > e) return showMsg("Sorry, this outing has ended.", "err");

  const key = nameKey(name);
  busy = true; render();
  try {
    const ref = doc(db, ATTENDEES, key);
    if ((await getDoc(ref)).exists()) {
      busy = false; render();
      return showMsg(`"${name}" has already checked in. Check-in works only once per person. If you share a name with someone, add your surname or initial.`, "err");
    }
    await setDoc(ref, { name, nameKey: key, checkIn: serverTimestamp(), checkOut: null });
    store.set(key);
    busy = false;
    watchMe(key);
    showMsg(`You're in! Checked in at ${fmtTime(new Date())} 🎉`, "ok");
    confetti();
  } catch (err) {
    busy = false; render();
    showMsg(err.code === "permission-denied"
      ? "Check-in isn't allowed right now (already used, or outside event time)."
      : "Something went wrong. Please check your internet and try again.", "err");
  }
};

$("btn-out").onclick = async () => {
  if (!me || me.checkOut) return;
  busy = true; render();
  try {
    await updateDoc(doc(db, ATTENDEES, me.nameKey), { checkOut: serverTimestamp() });
    busy = false;
    showMsg(`Checked out at ${fmtTime(new Date())}. Get home safe! 👋`, "ok");
    confetti(40);
  } catch (err) {
    busy = false; render();
    showMsg(err.code === "permission-denied"
      ? "You have already checked out."
      : "Something went wrong. Please check your internet and try again.", "err");
  }
};

$("guest-name").addEventListener("keydown", (e) => { if (e.key === "Enter" && !$("btn-in").disabled) $("btn-in").click(); });
$("guest-name").addEventListener("input", clearMsg);

function confetti(n = 80) {
  const c = ["#FF6B57", "#FFB547", "#3CC6A0", "#8A5CF6", "#5BB8FF", "#FF8FA3"];
  for (let i = 0; i < n; i++) {
    const p = document.createElement("div");
    p.className = "confetti";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = c[i % c.length];
    p.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
    p.style.animationDelay = Math.random() * 0.4 + "s";
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4500);
  }
}
