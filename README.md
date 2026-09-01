# PCTLS SkillBridge — Project Structure

```
skillbridge/
├── index.html              → homepage (static, no Supabase needed)
├── login.html               → login page
├── register.html            → registration page
├── css/
│   └── style.css            → shared styles for all pages
├── js/
│   ├── supabase-client.js   → the ONE place your Supabase URL + key live
│   ├── login.js             → login page logic
│   ├── register.js          → register page logic (signup + profile row)
│   └── auth-guard.js        → import into any page that requires login
└── assets/                  → images, icons, etc. go here
```

## Before running anything

1. Open `js/supabase-client.js` and replace `YOUR_PROJECT_URL` and
   `YOUR_PUBLISHABLE_KEY` with the real values from your Supabase
   dashboard → Project Settings → API.

2. In Supabase, make sure your `profiles` table exists with at least:
   `id` (uuid, references auth.users), `full_name` (text),
   `verified_status` (text).

## How to run it locally

`type="module"` scripts require a real server — don't just double-click
the HTML files. From inside the `skillbridge/` folder, run:

```
npx serve
```

then open the URL it gives you (usually `http://localhost:3000`).

## As you build new pages (per the build order roadmap)

- Add a new `.html` file at the root
- Add its logic as a new file in `js/` (e.g. `profile.js`)
- Load it with `<script type="module" src="js/profile.js"></script>`
- If the page should require login, add this at the top of that page's JS:
  ```js
  import { requireLogin } from './auth-guard.js'
  await requireLogin()
  ```
- Reuse `css/style.css` — add new classes there instead of inline styles

This structure is deliberately flat and framework-free so you (as the
only developer) never fight build tooling — every page is just HTML +
CSS + a JS file, connected to the same Supabase backend.
