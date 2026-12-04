// Admin page: edit the event and watch check-ins live.
import {
  doc, setDoc, onSnapshot, collection, query, orderBy, getDocs, writeBatch, Timestamp,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  db, EVENT_PATH, ATTENDEES, DEFAULT_EVENT, pad, eventStart, eventEnd, fmtTime, duration, ms,
} from "./firebase.js";

const $ = (id) => document.getElementById(id);
const COLORS = ["#8A5CF6", "#3CC6A0", "#FF6B57", "#FFB547", "#5BB8FF", "#FF8FA3"];
let attendees = [];
let formDirty = false;

function toast(text) {
  const t = $("toast"); t.textContent = text; t.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 3000);
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- event form ----------
const FIELDS = { tag: "a-tag", heading: "a-heading", name: "a-name", location: "a-loc", date: "a-date", from: "a-from", to: "a-to" };
Object.values(FIELDS).forEach((id) => $(id).addEventListener("input", () => (formDirty = true)));

onSnapshot(doc(db, ...EVENT_PATH), (snap) => {
  if (formDirty) return; // don't overwrite what the admin is typing
  const e = { ...DEFAULT_EVENT, ...(snap.exists() ? snap.data() : {}) };
  if (!e.date) { const d = new Date(); e.date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  for (const [k, id] of Object.entries(FIELDS)) $(id).value = e[k] ?? "";
}, (err) => toast("Couldn't load event: " + err.code));

$("a-save").onclick = async () => {
  const e = {};
  for (const [k, id] of Object.entries(FIELDS)) e[k] = $(id).value.trim();
  e.tag ||= DEFAULT_EVENT.tag;
  e.heading ||= DEFAULT_EVENT.heading;
  e.name ||= DEFAULT_EVENT.name;
  if (!e.date || !e.from || !e.to) return toast("Please fill in date, from and to.");
  // Exact start/end instants, used by the security rules to time-box check-ins.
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
if (window.QRCode) new QRCode($("qr"), { text: guestUrl, width: 130, height: 130, colorDark: "#2B2340", colorLight: "#ffffff" });
$("a-print").onclick = () => {
  const w = window.open("", "_blank"); if (!w) return;
  w.document.write(`<body style="font-family:sans-serif;text-align:center;padding:40px"><h1>${esc($("a-name").value)}</h1><p>Scan to check in / check out</p>${$("qr").innerHTML}<p style="font-size:12px;color:#777">${esc(guestUrl)}</p></body>`);
  w.document.close(); setTimeout(() => w.print(), 300);
};

// ---------- attendees (live) ----------
onSnapshot(query(collection(db, ATTENDEES), orderBy("checkIn")), (snap) => {
  attendees = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
  renderRows();
}, (err) => toast("Couldn't load attendees: " + err.code));

function renderRows() {
  const q = $("a-search").value.trim().toLowerCase();
  const rows = attendees.filter((a) => a.name.toLowerCase().includes(q));
  $("a-rows").innerHTML = rows.length
    ? rows.map((a, i) => `<tr>
        <td>${i + 1}</td>
        <td><span class="avatar" style="background:${COLORS[a.name.length % COLORS.length]}">${esc(a.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase())}</span>${esc(a.name)}</td>
        <td class="num">${fmtTime(a.checkIn)}</td>
        <td class="num">${fmtTime(a.checkOut)}</td>
        <td class="num">${duration(a.checkIn, a.checkOut)}</td>
        <td>${a.checkOut ? '<span class="pill left">Checked out</span>' : '<span class="pill here">At event</span>'}</td>
      </tr>`).join("")
    : `<tr><td colspan="6" class="empty">${attendees.length ? "No one matches that search." : "No check-ins yet. Share the QR code to get started!"}</td></tr>`;
  const done = attendees.filter((a) => a.checkOut);
  $("s-total").textContent = attendees.length;
  $("s-here").textContent = attendees.length - done.length;
  $("s-left").textContent = done.length;
  $("s-avg").textContent = done.length
    ? duration(0, done.reduce((s, a) => s + (ms(a.checkOut) - ms(a.checkIn)), 0) / done.length)
    : "—";
}
$("a-search").oninput = renderRows;

// ---------- export / clear ----------
$("a-csv").onclick = () => {
  const dateStr = (t) => (t ? (t.toDate ? t.toDate() : new Date(t)).toLocaleDateString() : "");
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
