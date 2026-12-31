# Data field guide

Golden rule: **never invent anything.** If a source doesn't state a price, time, branch or end date, leave the field out (or `null`). The site shows unknowns honestly.

## Venue

```js
{ id: 'blowfish', name: 'Blowfish', branch: 'Table View',          // branch optional
  area: 'ct-blouberg',                                               // id from data/areas.js
  addr: '1 Marine Drive, Table View',
  geo: [-33.82560, 18.48770],                                        // [lat, lng]
  pin: 'street',                                                     // 'street' = on the address, 'area' = approximate
  kind: 'Seafood & sushi', web: 'https://…', phone: '+27…' }
```

Keep venues even after their specials end — history and old share links still resolve.

## Special

| Field | Meaning |
|---|---|
| `id` | Unique, stable slug. Never reuse an id for a different deal. |
| `venue` | Venue id. One venue = one branch. Chain deals need a source naming that branch. |
| `title`, `desc` | Short headline; plain description of what you get. |
| `kind` | `food`, `drink`, `combo` (food + drink), `experience`. |
| `tags` | From: burger, pizza, steak, grill, sushi, seafood, pasta, mexican, breakfast, brunch, lunch, dinner, sunday-lunch, buffet, all-you-can-eat, two-for-one, set-menu, date-night, family, kids, happy-hour, beer, cocktails, spirits, wine, coffee, tasting, pairing, food-and-drink, takeaway, vegetarian, dessert, events, seasonal, student, pensioners, sharing, groups. |
| `days` | `['daily']` or any of `mon`…`sun`. |
| `nth` | Optional: `2` = only the 2nd such weekday of the month. |
| `from`, `to` | `'HH:MM'` (24h, `'24:00'` = midnight). Omit both for all day; `from` alone = “from 18:00”. |
| `extraWindow` | Optional second window `{ from, to }` (e.g. late-night happy hour). |
| `price` | Rand amount you pay for the bundle, if published. |
| `priceFrom` | `true` if the price is a “from” price. |
| `serves` | How many people the price feeds. **Required whenever `price` is set** (`null` if the source doesn't say). |
| `unit` | Optional wording: `'per cocktail'`, `'for 2'`, `'per 100g'`, `'per jug'`. |
| `was` | Normal price, only if verifiable. Enables real saving maths. |
| `deal` | When there's no fixed price: `{ type: 'bogo', on }`, `{ type: 'pct', pct, on }` (`pct: null` if not published), `{ type: 'free', item, with }`, `{ type: 'second-half', on }`. |
| `includes` | List of what's included (drives “Drink included” and deal strength). |
| `minSpend` | Rand minimum spend. |
| `conds` | Conditions as written. Include “Not on public holidays” when stated – the site uses it. |
| `booking` | `'required'` or `'recommended'`. |
| `elig` | `'loyalty'` (app/members), `'students'`, `'pensioners'`. |
| `validFrom`, `until` | ISO dates. After `until`, the special is archived automatically. |
| `branchUnconfirmed` | `true` when a chain deal's branch participation is assumed. Costs certainty points. |
| `src` | Sources: `{ ref: 'off-blowfish' }` (from data/sources.js), optionally with `checked: 'YYYY-MM-DD'`, or a full inline `{ label, url, kind: 'official'|'listing'|'press', checked }`. |
| `note` | Anything a diner should know about the evidence (conflicting prices, undated source…). |
| `tip` | Only for a deal with a real lead that can't be confirmed. Two or three plain sentences on where we saw it and what might have changed. Makes the status “Unconfirmed” whatever the source dates say. Remove it once confirmed. |
| `added` | Date first added (drives “New this week”). |

When sources disagree, use the venue's own figure and explain the conflict in `note`.
