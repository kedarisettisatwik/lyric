// Admin page: edit the event, and view / edit / delete check-ins live.
import {
  doc, setDoc, updateDoc, deleteDoc, getDoc, onSnapshot, collection, query, orderBy, getDocs, writeBatch, Timestamp,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  db, EVENT_PATH, ATTENDEES, DEFAULT_EVENT, pad, nameKey, mapLink, eventStart, eventEnd, fmtTime, duration, ms,
} from "./firebase.js";

const $ = (id) => document.getElementById(id);
const COLORS = ["#8A5CF6", "#2FBF96", "#FF6B57", "#FFB547", "#5BB8FF", "#FF8FA3"];
let attendees = [];
let formDirty = false;
let editingId = null;

function toast(text) {
  const t = $("toast"); t.textContent = text; t.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 3000);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const toDate = (t) => (t ? (t.toDate ? t.toDate() : new Date(t)) : null);
const hm = (t) => { const d = toDate(t); return d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : ""; };
const cleanName = (s) => s.trim().replace(/\s+/g, " ");

// ---------- event form ----------
const FIELDS = { tag: "a-tag", heading: "a-heading", name: "a-name", location: "a-loc", mapUrl: "a-map", date: "a-date", from: "a-from", to: "a-to" };
Object.values(FIELDS).forEach((id) => $(id).addEventListener("input", () => { formDirty = true; updateMapTest(); }));
function updateMapTest() {
  const href = mapLink({ location: $("a-loc").value.trim(), mapUrl: $("a-map").value.trim() });
  const t = $("a-map-test");
  t.style.display = href ? "" : "none";
  if (href) t.href = href;
}

onSnapshot(doc(db, ...EVENT_PATH), (snap) => {
  if (formDirty) return; // don't overwrite what the admin is typing
  const e = { ...DEFAULT_EVENT, ...(snap.exists() ? snap.data() : {}) };
  if (!e.date) { const d = new Date(); e.date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  for (const [k, id] of Object.entries(FIELDS)) $(id).value = e[k] ?? "";
  updateMapTest();
}, (err) => toast("Couldn't load event: " + err.code));

$("a-save").onclick = async () => {
  const e = {};
  for (const [k, id] of Object.entries(FIELDS)) e[k] = $(id).value.trim();
  e.tag ||= DEFAULT_EVENT.tag;
  e.heading ||= DEFAULT_EVENT.heading;
  e.name ||= DEFAULT_EVENT.name;
  if (!e.date || !e.from || !e.to) return toast("Please fill in date, from and to.");
  if (e.mapUrl && !/^https?:\/\//i.test(e.mapUrl)) return toast("Map link must start with https://");
  // Exact start/end instants, used by the security rules to time-box guest check-ins.
  e.startAt = Timestamp.fromDate(eventStart(e));
  e.endAt = Timestamp.fromDate(eventEnd(e));
  $("a-save").disabled = true;
  try {
    await setDoc(doc(db, ...EVENT_PATH), e);
    formDirty = false;
    const s = $("a-saved"); s.classList.add("on"); setTimeout(() => s.classList.remove("on"), 1800);
  } catch (err) {
    toast("Save failed: " + err.code);
  } finally { $("a-save").disabled = false; }
};

// ---------- QR code ----------
const guestUrl = new URL("./", location.href).href; // index.html in the same folder
$("guest-link").href = guestUrl;
$("guest-link").textContent = guestUrl;
if (window.QRCode) new QRCode($("qr"), { text: guestUrl, width: 130, height: 130, colorDark: "#1F1B2D", colorLight: "#ffffff" });
$("a-print").onclick = () => {
  if (!window.QRCode) return toast("QR library didn't load. Refresh and try again.");
  // Render a large, sharp QR off-screen, then lay it out on a white card with the restaurant name.
  const tmp = document.createElement("div");
  new QRCode(tmp, { text: guestUrl, width: 900, height: 900, colorDark: "#1F1B2D", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.H });
  const qr = tmp.querySelector("canvas");
  const W = 1100, H = 1400, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#1F1B2D"; g.textAlign = "center";
  g.font = "600 64px Fredoka, Inter, sans-serif";
  g.fillText(($("a-name").value.trim() || "Team Outing").slice(0, 28), W / 2, 130);
  g.fillStyle = "#77727F"; g.font = "400 38px Inter, sans-serif";
  g.fillText("Scan to check in / check out", W / 2, 195);
  g.drawImage(qr, 100, 260, 900, 900);
  g.fillStyle = "#77727F"; g.font = "400 28px Inter, sans-serif";
  g.fillText(guestUrl, W / 2, 1260);
  c.toBlob((blob) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "lyric-checkin-qr.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }, "image/png");
};

// ---------- attendees (live) ----------
onSnapshot(query(collection(db, ATTENDEES), orderBy("checkIn")), (snap) => {
  attendees = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
  if (editingId && !attendees.some((a) => a.id === editingId)) editingId = null;
  // Don't wipe an open edit row while the admin is typing; stats still refresh.
  if (editingId) renderStats(); else renderRows();
}, (err) => toast("Couldn't load attendees: " + err.code));

function setEditError(text) {
  $("edit-err").textContent = text || "";
  $("edit-err").classList.toggle("on", !!text);
}

function renderStats() {
  const done = attendees.filter((a) => a.checkOut);
  $("s-total").textContent = attendees.length;
  $("s-here").textContent = attendees.length - done.length;
  $("s-left").textContent = done.length;
  $("s-avg").textContent = done.length
    ? duration(0, done.reduce((s, a) => s + (ms(a.checkOut) - ms(a.checkIn)), 0) / done.length)
    : "—";
}

function renderRows() {
  const q = $("a-search").value.trim().toLowerCase();
  const rows = attendees.filter((a) => a.name.toLowerCase().includes(q));
  $("a-rows").innerHTML = rows.length
    ? rows.map((a, i) => {
        if (a.id === editingId) return `<tr class="editing">
          <td>${i + 1}</td>
          <td><input class="cell-in name" id="e-name" value="${esc(a.name)}" maxlength="60"></td>
          <td><input class="cell-in" type="time" id="e-in" value="${hm(a.checkIn)}"></td>
          <td><input class="cell-in" type="time" id="e-out" value="${hm(a.checkOut)}"></td>
          <td class="num">—</td><td></td>
          <td><div class="act"><button class="ibtn ok" data-save="${esc(a.id)}">Save</button><button class="ibtn" data-cancel>Cancel</button></div></td></tr>`;
        const initials = esc(a.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase());
        return `<tr>
          <td>${i + 1}</td>
          <td><span class="avatar" style="background:${COLORS[a.name.length % COLORS.length]}">${initials}</span>${esc(a.name)}</td>
          <td class="num">${fmtTime(a.checkIn)}</td>
          <td class="num">${fmtTime(a.checkOut)}</td>
          <td class="num">${duration(a.checkIn, a.checkOut)}</td>
          <td>${a.checkOut ? '<span class="pill left">Checked out</span>' : '<span class="pill here">At event</span>'}</td>
          <td><div class="act"><button class="ibtn" data-edit="${esc(a.id)}">Edit</button><button class="ibtn del" data-del="${esc(a.id)}">Delete</button></div></td></tr>`;
      }).join("")
    : `<tr><td colspan="7" class="empty">${attendees.length ? "No one matches that search." : "No check-ins yet. Share the QR code to get started!"}</td></tr>`;
  renderStats();
}
$("a-search").oninput = () => { editingId = null; setEditError(""); renderRows(); };

// ---------- edit / delete a row ----------
$("a-rows").addEventListener("click", async (ev) => {
  const b = ev.target.closest("button"); if (!b) return;

  if (b.dataset.edit) {
    editingId = b.dataset.edit; setEditError(""); renderRows(); $("e-name").focus();
  } else if (b.hasAttribute("data-cancel")) {
    editingId = null; setEditError(""); renderRows();
  } else if (b.dataset.del) {
    const a = attendees.find((x) => x.id === b.dataset.del); if (!a) return;
    if (!confirm(`Delete ${a.name}'s check-in? They'll be able to check in again.`)) return;
    try { await deleteDoc(doc(db, ATTENDEES, a.id)); toast(`Deleted ${a.name}.`); }
    catch (err) { toast("Delete failed: " + err.code); }
  } else if (b.dataset.save) {
    await saveEdit(b.dataset.save, b);
  }
});
$("a-rows").addEventListener("keydown", (ev) => {
  if (!editingId) return;
  if (ev.key === "Enter") document.querySelector("[data-save]")?.click();
  if (ev.key === "Escape") document.querySelector("[data-cancel]")?.click();
});

async function saveEdit(id, btn) {
  const a = attendees.find((x) => x.id === id); if (!a) return;
  const name = cleanName($("e-name").value), tin = $("e-in").value, tout = $("e-out").value;
  const day = toDate(a.checkIn) || new Date();
  const at = (t) => { const [h, m] = t.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d; };

  if (name.length < 2) return setEditError("Name must be at least 2 characters.");
  if (!tin) return setEditError("Check-in time is required.");
  if (tout && at(tout) < at(tin)) return setEditError("Check-out can't be before check-in.");
  const newKey = nameKey(name);
  if (newKey !== id && attendees.some((x) => x.id === newKey)) return setEditError("Someone with this name is already on the list.");

  const record = {
    name, nameKey: newKey,
    checkIn: Timestamp.fromDate(at(tin)),
    checkOut: tout ? Timestamp.fromDate(at(tout)) : null,
    edited: true,
  };
  btn.disabled = true;
  try {
    if (newKey === id) {
      await updateDoc(doc(db, ATTENDEES, id), { name: record.name, checkIn: record.checkIn, checkOut: record.checkOut, edited: true });
    } else {
      // The document ID is the name, so a rename moves the record to a new ID.
      if ((await getDoc(doc(db, ATTENDEES, newKey))).exists()) { btn.disabled = false; return setEditError("Someone with this name is already on the list."); }
      const batch = writeBatch(db);
      batch.set(doc(db, ATTENDEES, newKey), record);
      batch.delete(doc(db, ATTENDEES, id));
      await batch.commit();
    }
    editingId = null; setEditError(""); renderRows(); toast("Saved.");
  } catch (err) {
    btn.disabled = false;
    setEditError("Save failed: " + err.code);
  }
}

// ---------- export / clear ----------
$("a-csv").onclick = () => {
  const dateStr = (t) => (t ? toDate(t).toLocaleDateString() : "");
  const lines = [["Name", "Date", "Check-in", "Check-out", "Time spent"]].concat(
    attendees.map((a) => [a.name, dateStr(a.checkIn), fmtTime(a.checkIn), fmtTime(a.checkOut), duration(a.checkIn, a.checkOut)]));
  const csv = lines.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
  link.download = "outing-attendance.csv";
  link.click();
};

$("a-reset").onclick = async () => {
  if (!attendees.length) return toast("The list is already empty.");
  if (!confirm(`Delete all ${attendees.length} check-ins? Export a CSV first if you need them. This can't be undone.`)) return;
  try {
    const snap = await getDocs(collection(db, ATTENDEES));
    for (let i = 0; i < snap.docs.length; i += 450) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 450).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    toast("List cleared.");
  } catch (err) { toast("Clear failed: " + err.code); }
};
