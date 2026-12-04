// Firebase setup shared by the guest page and the admin page.
// The web config below is meant to be public; access is controlled by firestore.rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDi5by1I56qz-A7Np2i7L-WVXoVrxiM3LM",
  authDomain: "lyricouting.firebaseapp.com",
  projectId: "lyricouting",
  storageBucket: "lyricouting.firebasestorage.app",
  messagingSenderId: "365505727332",
  appId: "1:365505727332:web:0ce3c591a2c09f5c690871"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// ---------- shared helpers ----------
export const EVENT_PATH = ["events", "current"];
export const ATTENDEES = "attendees";

export const DEFAULT_EVENT = {
  tag: "🎉 Team Outing",
  heading: "Let's eat at",
  name: "Restaurant to be announced",
  location: "",
  mapUrl: "",
  date: "",
  from: "19:00",
  to: "22:00",
};

export const pad = (n) => String(n).padStart(2, "0");

/** One document per person. The ID is the name, lowercased, with spaces collapsed. */
export function nameKey(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase().replace(/\//g, "-").slice(0, 60);
}

export function eventStart(e) {
  return e.date ? new Date(`${e.date}T${e.from}`) : null;
}
export function eventEnd(e) {
  const s = eventStart(e);
  if (!s) return null;
  let end = new Date(`${e.date}T${e.to}`);
  if (end <= s) end = new Date(end.getTime() + 864e5); // ends after midnight
  return end;
}

const toDate = (t) => (t ? (t.toDate ? t.toDate() : new Date(t)) : null);
export const fmtTime = (t) =>
  t ? toDate(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—";
export const fmtDay = (d) =>
  d ? d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) : "";
export function duration(a, b) {
  if (!a || !b) return "—";
  const m = Math.round((toDate(b) - toDate(a)) / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
/** The map link guests open: the admin's link if it's a real http(s) URL, else a Google Maps search for the label. */
export function mapLink(e) {
  const url = (e.mapUrl || "").trim();
  if (/^https?:\/\//i.test(url)) return url;
  return e.location ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(e.location) : "";
}

export const ms = (t) => (t ? toDate(t).getTime() : 0);
