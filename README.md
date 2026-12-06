# Wayfinder Social

AI posting for small businesses. Keep your socials on course.

## What's here

| File | What it is |
| --- | --- |
| `index.html` | The public website at wayfindersocial.com: features, pricing, FAQ, sign in |
| `app.html` | The clickable demo of the app. Sign-in is simulated and nothing posts anywhere |
| `CNAME` | Tells GitHub Pages to serve the site at wayfindersocial.com |
| `.nojekyll` | Serves the files as-is, without Jekyll processing |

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

## Next

- Move the app to Firebase (Auth, Firestore, Functions, Hosting) at `app.wayfindersocial.com`
- Admin access for the founder account through a Firebase custom claim
- Privacy policy, terms and account deletion pages
