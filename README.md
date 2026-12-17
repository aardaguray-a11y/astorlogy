# Astrology app: public frontend

The web app people use: birth details, account, today's reading, the natal chart, compatibility and the live sky.
It runs entirely in the browser and talks to:

- **Supabase (EU, Frankfurt)**: accounts and email confirmation, the person's own profile and birth data
  (protected by row-level security), and the `engine` function that writes every reading on the server.
- **Birthplace search Worker** (Cloudflare, free plan): place search through Geoapify, GeoNames and Photon.

The editorial engine (writing rules, corpus, interpretations) is **not** in this repository and is never
sent to the browser: the app only receives finished readings for the signed-in person.

## What runs where

| In this repository (public) | On the server only (private) |
|---|---|
| Astronomy (Astronomy Engine), chart wheel, dial, sky view | Daily reading, moments, long view |
| Historical time zones, birthplace field, share cards | Natal and compatibility interpretations |
| Account screens, settings, data export and deletion | Rate limits, caching, event log |

The project address and **publishable** key in `src/js/api.js` are public by design. No secret keys,
passwords or tokens belong in this repository.

## Develop

```
python3 tools/bundle.py          # builds index.html from src/ (one file, no build tools)
python3 -m http.server 8000      # then open http://localhost:8000/
```

`src/index.html` also works directly from `http://localhost:8000/src/` (ES modules, no bundling).

Tests: `node tests/tzdb.test.mjs`, `tests/tzgeo.test.mjs`, `tests/xinjiang.test.mjs`, `tests/geosearch.test.mjs`.

## Privacy

- Birth details typed before registering stay on the device until the email address is confirmed.
- People added under Together stay on the device; their birth moment is sent only to calculate a reading and is never stored.
- You → Account: download all your data, or delete the account and everything in it.

Astrology is presented as entertainment and reflection, not prediction.
