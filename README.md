# Smaak

**Food and drink specials in Cape Town, Stellenbosch and the Garden Route: what's on tonight, what it really costs, and how sure we are it's still running.**

Smaak is a fast static site (vanilla JS + Vite, no framework, no backend). All specials live in plain JavaScript files under `data/`, are validated at build time, and ship as one `data.json`.

## What it does

- **Three regions**, switchable from the top bar, each with its own areas (13 in Cape Town, 8 in Stellenbosch, 6 Garden Route towns).
- **Today / any day of the next week / any day**, with live “On now · until 18:30”, “Starts in 20 min” and “Finished for today” states in South African time.
- **Public-holiday aware**: specials that exclude public holidays are marked as not running on SA public holidays (e.g. 16 Dec).
- **Search that understands plain language**: `pizza under R100 friday`, `sushi tonight`, `happy hour now`.
- **Quick answers**: On right now, Under R100, Date night, Happy hour, Steak for less, Food + drink, Near the university / UCT, Best this weekend, Ending soon, New this week, Feed 4 for R500.
- **Filters**: type, 27 cravings, budget per person, neighbourhood, students / pensioners / families, hide loyalty-app deals, confidence level, distance from you.
- **Sorting**: best value, lowest price per person, biggest saving, ending soonest, newest, nearest.
- **Value score (0–100)** with a visible breakdown: price per person, deal strength and certainty (see *How it works* in the app).
- **“The maths” receipt** on every special: what you pay, how many it serves, per-person cost, normal price, saving, inclusions, minimum spend. Unknowns are shown as unknown.
- **Verification labels** that age by themselves: *Verified* (venue's own site ≤30 days), *Recently listed* (dated directory ≤60 days), *Check before you go*. *Unconfirmed* marks a deal we have a real lead for but can't confirm, with a plain explanation of where we saw it.
- **Planner**: “What can 4 people get for R500?” multiplies bundles honestly.
- **Map** with price pins (solid = street address, dashed = approximate).
- **Venue pages** with a week-at-a-glance table.
- **Saved specials** (on-device, no account), **share links**, **add to calendar (.ics)**, **directions**.
- **Updates page**: data age, verification counts per region, ending soon, change log, recently ended.

## Run it

```bash
npm install
npm run dev        # validate data + local dev server
npm test           # data validation + 18 logic/data tests
npm run build      # production build into dist/
```

## Project layout

```
data/areas.js          regions, neighbourhoods, landmarks, public holidays
data/sources.js        reusable source records (URL, kind, date checked)
data/stellenbosch.js   Stellenbosch venues + specials
data/capetown.js       Cape Town venues + specials
data/gardenroute.js    Knysna, Sedgefield, Wilderness, Plett and Keurbooms venues + specials
data/george.js         George venues + specials
data/gardenroute-shared.js  source helpers and chain deals used by both
data/changelog.json    release notes shown on the Updates page
data/snapshot.json     last released state (used to work out what changed)
scripts/build-data.mjs validates everything → public/data.json (fails the build on bad data)
scripts/release-notes.mjs  diff vs snapshot → changelog entry
src/lib/               time logic, value engine, search/filter/planner (pure, tested)
src/ui/                rendering, icons, map
tests/                 node:test suite
MAINTENANCE.md         how the data stays fresh
data/README.md         field guide for adding or editing a special
```

## Deploy

The site is hosted free on Cloudflare Pages at https://smaak-specials.pages.dev. Cloudflare builds every push to `main` with `npm run build`, which validates the data first. **If validation fails, the build fails and the previous version stays live.** Cache and security headers are in `public/_headers`.

Older addresses forward to it, keeping the `#/...` part of shared links:

- https://smaak-specials.keagan-venter07.workers.dev is a Cloudflare Worker built from the same repo. A small script at the top of `index.html` sends visitors on to the main address.
- https://smaak-specials.netlify.app forwards to the Worker address (`netlify.toml`), which forwards again. Netlify skips builds unless `netlify.toml` changes, because each Netlify production deploy uses credits from a capped free plan, so leave that file alone.

## Credits

Map data and tiles © OpenStreetMap contributors. Fonts: Fraunces and Inter (SIL OFL). Photos come from each venue’s own website or booking page where it has one; otherwise they are real photos of the same kind of dish or drink from another restaurant’s page or Wikimedia Commons. Each is credited on its special.
