# Lyric · Team Outing Check-in

Guests scan a QR code, type their name, and check in / check out once. The admin edits the event and sees everyone's times live. Data is stored in Firebase Firestore, and the site is hosted on GitHub Pages.

| Page | URL |
|---|---|
| Guest (QR code target) | https://kedarisettisatwik.github.io/lyric/ |
| Admin | https://kedarisettisatwik.github.io/lyric/admin.html |

## One-time setup

1. **Create the database.** Firebase console → project *lyricouting* → Build → **Firestore Database** → Create database → Production mode → location `asia-south1 (Mumbai)`.
2. **Add the security rules** (re-paste whenever `firestore.rules` changes). Firestore → **Rules** tab → replace everything with the contents of [`firestore.rules`](firestore.rules) → **Publish**.
3. **Turn on GitHub Pages.** GitHub repo → Settings → **Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)` → Save. The site is live about a minute later.
4. **Set the first event.** Open the admin URL, fill in the details, and click **Save changes**.

## How it works

- `events/current`: restaurant, heading, badge, date and times. Guests see changes instantly.
- `attendees/{name}`: one document per person (the name, lowercased). `checkIn` and `checkOut` are set by Firebase's server clock, so phone clocks can't fake them.
- The rules in `firestore.rules` enforce the following on the server, not just in the page:
  - one check-in per name, only between the event's start and end time
  - one check-out, and it can never be changed afterwards
- Each phone remembers who checked in on it, so it shows that person's status when the page is reopened.
- **Location:** guests see the label; tapping it opens the map link (or a Google Maps search for the label if no link is set).
- **Download QR (PNG)** on the admin page saves a print-ready QR card for the guest page.
- The admin can **edit** a person's name and check-in/check-out times, or **delete** a person (they can then check in again).
- **Clear list** on the admin page deletes all check-ins for the next outing. Export the CSV first if you need it.

## Files

```
index.html        guest page
admin.html        admin page
css/style.css     shared styles
js/firebase.js    Firebase config + helpers
js/guest.js       guest logic
js/admin.js       admin logic
js/scenes.js      rotating DJ / food / people animations
firestore.rules   database security rules (paste into Firebase console)
```

## Note

The admin page has no login, by choice. Anyone who knows the admin URL can edit the event, edit or delete people, or clear the list, so share it only with organisers. Guest check-in/check-out limits are still enforced by the rules.
