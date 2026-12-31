// Enriching, filtering, searching and sorting specials. Pure functions (testable in Node).
import { appliesOn, liveStatus, dayOf, addDays, daysBetween, DAY_NAMES, nextDate } from './time.js';
import { freshness, perPerson, valueScore, badges, priceDisplay, savingPct, includesDrink } from './value.js';

export const CATEGORIES = [
  { id: 'burger', label: 'Burgers', match: ['burger'] },
  { id: 'pizza', label: 'Pizza', match: ['pizza'] },
  { id: 'steak', label: 'Steak & grill', match: ['steak', 'grill'] },
  { id: 'sushi', label: 'Sushi', match: ['sushi'] },
  { id: 'seafood', label: 'Seafood', match: ['seafood'] },
  { id: 'pasta', label: 'Pasta', match: ['pasta'] },
  { id: 'mexican', label: 'Tacos & Mexican', match: ['mexican'] },
  { id: 'breakfast', label: 'Breakfast & brunch', match: ['breakfast', 'brunch'] },
  { id: 'lunch', label: 'Lunch', match: ['lunch'] },
  { id: 'dinner', label: 'Dinner', match: ['dinner'] },
  { id: 'sunday-lunch', label: 'Sunday lunch', match: ['sunday-lunch'] },
  { id: 'buffet', label: 'Buffets & all-you-can-eat', match: ['buffet', 'all-you-can-eat'] },
  { id: 'two-for-one', label: '2-for-1', match: ['two-for-one'], test: (s) => s.deal?.type === 'bogo' },
  { id: 'set-menu', label: 'Set menus', match: ['set-menu'] },
  { id: 'date-night', label: 'Date night', match: ['date-night'] },
  { id: 'family', label: 'Family & kids', match: ['family', 'kids'] },
  { id: 'happy-hour', label: 'Happy hour', match: ['happy-hour'] },
  { id: 'beer', label: 'Beer', match: ['beer'] },
  { id: 'cocktails', label: 'Cocktails & spirits', match: ['cocktails', 'spirits'] },
  { id: 'wine', label: 'Wine', match: ['wine'] },
  { id: 'coffee', label: 'Coffee', match: ['coffee'] },
  { id: 'pairing', label: 'Tastings & pairings', match: ['tasting', 'pairing'] },
  { id: 'food-and-drink', label: 'Food + drink deals', match: ['food-and-drink'] },
  { id: 'takeaway', label: 'Takeaway', match: ['takeaway'] },
  { id: 'vegetarian', label: 'Vegetarian', match: ['vegetarian'] },
  { id: 'dessert', label: 'Dessert & treats', match: ['dessert'] },
  { id: 'events', label: 'Events & seasonal', match: ['events', 'seasonal'] },
];
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function matchesCategory(sp, id) {
  const c = CAT[id];
  if (!c) return true;
  return c.match.some((t) => sp.tags.includes(t)) || (c.test ? c.test(sp) : false);
}

/** Attach venue, area and computed value fields. Run once after loading. */
export function enrich(data, today) {
  const areaById = Object.fromEntries(data.areas.map((a) => [a.id, a]));
  const venueById = Object.fromEntries(data.venues.map((v) => [v.id, { ...v, areaObj: areaById[v.area] }]));
  const specials = data.specials.map((sp) => {
    const venue = venueById[sp.venue];
    const fresh = freshness(sp, today);
    const pp = perPerson(sp);
    const value = valueScore(sp, fresh.status);
    const s = {
      ...sp,
      venueObj: venue,
      region: venue.region,
      area: venue.area,
      fresh,
      pp,
      value,
      savePct: savingPct(sp),
      hasDrink: includesDrink(sp),
      priceShow: priceDisplay(sp),
    };
    s.badges = badges(s, value, pp);
    s.haystack = [sp.title, sp.desc, venue.name, venue.branch, venue.kind, areaById[venue.area]?.name, sp.tags.join(' '), sp.kind, (sp.includes || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
    return s;
  });
  return { ...data, specials, venueById, areaById };
}

const DAY_WORDS = { monday: 'mon', mon: 'mon', tuesday: 'tue', tue: 'tue', tues: 'tue', wednesday: 'wed', wed: 'wed', thursday: 'thu', thu: 'thu', thurs: 'thu', friday: 'fri', fri: 'fri', saturday: 'sat', sat: 'sat', sunday: 'sun', sun: 'sun' };
const SYNONYMS = { cheap: [], drinks: ['drink'], booze: ['drink'], chips: ['fries'], prawns: ['prawn'], kids: ['kids'], students: ['student'], sushi: ['sushi'], vegan: ['vegan', 'plant-based', 'vegetarian'], veg: ['vegetarian', 'plant-based'] };

/**
 * Light natural-language parsing of the search box:
 *  "pizza under R100 friday" → { terms:['pizza'], maxPP:100, day:'fri' }
 *  "tonight", "today", "now" → day:'today' (and onlyNow for "now")
 */
export function parseQuery(q) {
  const out = { terms: [], maxPP: null, day: null, now: false };
  let text = (q || '').toLowerCase();
  const under = text.match(/(?:under|below|less than|<|max)\s*r?\s*(\d{2,4})/);
  if (under) { out.maxPP = Number(under[1]); text = text.replace(under[0], ' '); }
  for (const raw of text.split(/[\s,]+/)) {
    const w = raw.replace(/[^\w&'-]/g, '');
    if (!w) continue;
    if (DAY_WORDS[w]) { out.day = DAY_WORDS[w]; continue; }
    if (['tonight', 'today'].includes(w)) { out.day = 'today'; continue; }
    if (w === 'now') { out.day = 'today'; out.now = true; continue; }
    if (['the', 'a', 'an', 'in', 'at', 'near', 'with', 'and', 'of', 'specials', 'special', 'deals', 'deal', 'cheap', 'best', 'where', 'can', 'i', 'get', 'eat'].includes(w)) continue;
    out.terms.push(w.replace(/s$/, '').length > 2 ? w.replace(/(?<!s)s$/, '') : w);
  }
  return out;
}

export function textMatch(sp, terms) {
  return terms.every((t) => {
    if (sp.haystack.includes(t)) return true;
    const syn = SYNONYMS[t];
    return syn ? syn.some((x) => sp.haystack.includes(x)) : false;
  });
}

export function haversineKm(a, b) {
  const R = 6371;
  const toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b[0] - a[0]);
  const dLng = toR(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Filter state:
 * { region, areas:Set, when:'today'|'any'|'mon'..|ISO date, onlyNow, q, cats:Set, kinds:Set,
 *   maxPP, elig:Set('students'|'pensioners'|'kids'), hideApp, minStatus:'all'|'listed'|'verified',
 *   sort:'value'|'price'|'saving'|'ending'|'new'|'distance', near:[lat,lng]|null, nearKm, endingWithin, newWithin }
 */
export function applyFilters(all, f, ctx) {
  const { now, holidays } = ctx;
  const pq = parseQuery(f.q);
  const when = pq.day || f.when;
  const date = when === 'today' ? now.date : /^\d{4}-/.test(when) ? when : when === 'any' ? null : dateForDay(now.date, when);
  const onlyNow = f.onlyNow || pq.now;
  const maxPP = pq.maxPP ?? f.maxPP;

  const results = [];
  for (const sp of all) {
    if (sp.region !== f.region) continue;
    if (f.areas.size && !f.areas.has(sp.area)) continue;
    if (sp.validFrom && date === null && sp.validFrom > addDays(now.date, 30)) continue;
    let applies = null;
    if (date) {
      applies = appliesOn(sp, date, holidays);
      if (!applies.ok && applies.reason !== 'public-holiday') continue;
    } else {
      if (sp.until && sp.until < now.date) continue;
    }
    if (pq.terms.length && !textMatch(sp, pq.terms)) continue;
    if (f.cats.size && ![...f.cats].every((c) => matchesCategory(sp, c))) continue;
    if (f.kinds.size && !f.kinds.has(sp.kind)) continue;
    if (maxPP != null) {
      const cost = sp.pp ?? (sp.priceFrom ? sp.price : null);
      if (cost == null || cost > maxPP) continue;
    }
    if (f.elig.size) {
      const ok = [...f.elig].some((e) => (e === 'students' ? sp.tags.includes('student') || sp.elig === 'students' : e === 'pensioners' ? sp.elig === 'pensioners' || sp.tags.includes('pensioners') : e === 'kids' ? sp.tags.includes('kids') || sp.tags.includes('family') : false));
      if (!ok) continue;
    }
    if (f.hideApp && sp.elig === 'loyalty') continue;
    if (f.minStatus === 'verified' && sp.fresh.status !== 'verified') continue;
    if (f.minStatus === 'listed' && ['check', 'unconfirmed'].includes(sp.fresh.status)) continue;
    if (f.endingWithin != null && !(sp.until && daysBetween(now.date, sp.until) <= f.endingWithin && sp.until >= now.date)) continue;
    if (f.newWithin != null && !(sp.added && daysBetween(sp.added, now.date) <= f.newWithin)) continue;

    let live = null;
    if (date === now.date) {
      live = applies && !applies.ok ? { state: 'holiday', label: `Not today – ${applies.holiday}` } : liveStatus(sp, now);
      if (onlyNow && !['now', 'ending', 'allday'].includes(live.state)) continue;
    } else if (applies && !applies.ok) {
      live = { state: 'holiday', label: `Not on ${applies.holiday}` };
    }
    let distance = null;
    if (f.near) {
      distance = haversineKm(f.near, sp.venueObj.geo);
      if (f.nearKm && distance > f.nearKm) continue;
    }
    results.push({ sp, live, distance, date });
  }
  sortResults(results, f.sort, now);
  return { results, date, when, parsed: pq };
}

export function dateForDay(today, day) {
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i);
    if (dayOf(d) === day) return d;
  }
  return today;
}

const LIVE_RANK = { now: 0, ending: 0, allday: 1, later: 2, ended: 4, holiday: 5 };

export function sortResults(list, sort, now) {
  const by = {
    value: (a, b) => b.sp.value.score - a.sp.value.score,
    price: (a, b) => cost(a.sp) - cost(b.sp),
    saving: (a, b) => (b.sp.savePct ?? -1) - (a.sp.savePct ?? -1) || b.sp.value.score - a.sp.value.score,
    ending: (a, b) => (a.sp.until || '9999') .localeCompare(b.sp.until || '9999') || b.sp.value.score - a.sp.value.score,
    new: (a, b) => (b.sp.added || '').localeCompare(a.sp.added || '') || b.sp.value.score - a.sp.value.score,
    distance: (a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9),
  }[sort] || ((a, b) => b.sp.value.score - a.sp.value.score);
  list.sort((a, b) => {
    // On "today", things you can still go to come first.
    if (a.live && b.live && sort !== 'distance') {
      const d = (LIVE_RANK[a.live.state] ?? 3) - (LIVE_RANK[b.live.state] ?? 3);
      if (d && (a.live.state === 'ended' || b.live.state === 'ended' || a.live.state === 'holiday' || b.live.state === 'holiday')) return d;
    }
    return by(a, b);
  });
}

function cost(sp) {
  if (sp.pp != null) return sp.pp;
  if (sp.priceFrom && sp.price != null) return sp.price;
  return 1e6; // unknown outlay sorts last
}

/**
 * Group planner: what can N people get within a total budget?
 * Only specials with a known price qualify; bundles are multiplied up honestly.
 */
export function plan(all, { region, people, budget, date, holidays, areas, kind }) {
  const out = [];
  for (const sp of all) {
    if (sp.region !== region || sp.price == null || sp.priceFrom || sp.unit === 'per 100g' || !sp.serves) continue;
    if (sp.kind === 'drink') continue;
    if (kind && kind !== 'any' && sp.kind !== kind && !(kind === 'food' && sp.kind === 'combo')) continue;
    if (kind === 'food' && !sp.tags.some((t) => ['lunch', 'dinner', 'sunday-lunch', 'set-menu', 'buffet', 'sharing'].includes(t)) && sp.tags.some((t) => ['coffee', 'dessert'].includes(t))) continue;
    if (areas?.size && !areas.has(sp.area)) continue;
    if (date && !appliesOn(sp, date, holidays).ok) continue;
    if (sp.minPeople && people < sp.minPeople) continue;
    if ((sp.conds || []).some((c) => /minimum (\d+) guests/i.test(c) && people < Number(c.match(/minimum (\d+)/i)[1]))) continue;
    const units = Math.ceil(people / sp.serves);
    const total = Math.round(units * sp.price * 100) / 100;
    if (total > budget) continue;
    out.push({ sp, units, total, perHead: Math.round((total / people) * 100) / 100, spare: Math.round((budget - total) * 100) / 100 });
  }
  out.sort((a, b) => b.sp.value.score - a.sp.value.score || a.total - b.total);
  return out;
}

export function upcomingDays(today, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i);
    return { date, day: dayOf(date), label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[dayOf(date)].slice(0, 3) };
  });
}

export { nextDate };
