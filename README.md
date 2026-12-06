# Wayfinder Social

AI posting for small businesses. Keep your socials on course.

## What's here

| File | What it is |
| --- | --- |
| `index.html` | The public website at wayfindersocial.com: features, pricing, FAQ, sign in |
| `app.html` | The clickable demo of the app. Sign-in is simulated and nothing posts anywhere |
| `CNAME` | Tells GitHub Pages to serve the site at wayfindersocial.com |
| `.nojekyll` | Serves the files as-is, without Jekyll processing |
| `app/` | The real app on Firebase Hosting, with live sign-in (`fb.js` is built from `tools/fb-entry.js`) |
| `functions/` | Cloud Functions: first sign-in setup, private-test access, the post sender and daily stats |
| `firestore.rules` | Database security rules |
| `firebase.json`, `.firebaserc` | Firebase project settings for `wayfinder-social` |

## Hosting

GitHub Pages serves the `main` branch from the repository root.

DNS at Squarespace for `wayfindersocial.com`:

| Type | Host | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | neonamagashi.github.io |

## Deploying the app

One-time setup on your computer (Node 22):

```
npm install -g firebase-tools
git clone https://github.com/neonamagashi/wayfinder-social
cd wayfinder-social
firebase login
npm --prefix functions install
firebase deploy
```

The first deploy turns on the Google Cloud services it needs and takes a few minutes. After that, run `firebase deploy` whenever the app, functions or rules change. To rebuild `app/fb.js` after changing `tools/fb-entry.js`, run `npm install` then `npm run build`.

The app goes live at https://wayfinder-social.web.app. Sign in there with Google as the admin account, then open Bridge → Access to add testers.

## Private test

- Only invited emails (and the admin) can sign in. Everyone else is added to the waitlist and sees "Sign-ins are coming soon."
- Sign-in is Google or an emailed link, so every email address is verified.
- Paid plans show "Coming soon" until Stripe is connected.

## Next

- Point `app.wayfindersocial.com` at Firebase Hosting
- Save posts, brands and results to the database (the app still shows sample data)
- Connect Upload-Post and Stripe
- Privacy policy, terms and account deletion pages
