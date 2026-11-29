# Sid's Christmas List 2026

A small static page for my Christmas list, built from the same template as the pickleball deals page. Gift-givers can mark items as bought so nobody doubles up.

**Live site:** https://sidyadav3.github.io/christmas-list/

## Features

- A pastel Christmas palette, with light and dark mode
- Shared check-offs: anyone with the link can mark an item as bought, and everyone sees it live
- A spoiler cover: purchases stay hidden until a visitor presses **Show what's been bought**, so I can open the list without seeing what I'm getting (the choice is remembered per browser)
- A one-tap copy button for the Vuori discount code
- No build step or frameworks. Check-offs are stored in Firebase Firestore (free tier).

## Project structure

```
christmas-list/
├── index.html          # The page: HTML, CSS, theme toggle, and copy buttons
├── checkoff.js         # Check-off and spoiler-cover logic
├── firebase-config.js  # Your Firebase config (null until set up)
├── firestore.rules     # Security rules to paste into Firebase
├── images/             # Product photos (resized JPEGs)
└── README.md
```

## Setting up check-offs (about 5 minutes)

Until this is done, check-offs only save in each visitor's own browser.

1. Go to https://console.firebase.google.com and click **Create a project** (Google Analytics can be turned off).
2. In the left menu, open **Build → Firestore Database → Create database**. Pick a location near you and start in **production mode**.
3. Open the **Rules** tab, replace everything with the contents of `firestore.rules`, and click **Publish**.
4. Go to **Project settings** (gear icon) → **Your apps** → the **Web** icon (`</>`). Name it anything and skip Firebase Hosting.
5. Copy the `firebaseConfig` object it shows and paste it into `firebase-config.js`, replacing `null`.

The Firebase web config isn't a secret. It's meant to be public, and the rules in step 3 are what limit what visitors can do.

## Editing the list

- **Add an item:** copy an `<article data-id="...">` block in `index.html` and give it a new, unique `data-id`. Then add the same id to the `ITEMS()` list in `firestore.rules` and republish the rules in Firebase.
- **Colors:** the palette is in the `:root` CSS variables at the top of `index.html`. Dark mode values are in the two blocks below it.
- **Clear a check-off:** press **Bought** on the item to unmark it, or delete its document under `claims` in the Firestore console.

## Hosting

Serve it with GitHub Pages like the pickleball site: push to a repo, then Settings → Pages → Deploy from a branch → `main`, root folder.

&copy; 2026 Sid Yadav
