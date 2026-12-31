// The value engine. Shared by the build script (Node) and the browser.
// Principle: only compute what the evidence supports. Unknowns stay unknown.
import { daysBetween } from './time.js';

const DRINK_WORDS = /\b(wine|beer|lager|ale|draught|cocktail|margarita|spritz|bubbly|sparkling|mimosa|coffee|cappuccino|drink|soft drink|red bull|corona|g&t|mcc|chenin|rosé)\b/i;

export const STATUS = {
  verified: { label: 'Verified', short: 'Verified', explain: "Checked on the venue's own website or menu within the last 30 days." },
  listed: { label: 'Recently listed', short: 'Listed', explain: 'Seen within the last 60 days in a specials directory, a local publication or a copy of the venue’s own post, but not on the venue’s own site.' },
  check: { label: 'Check before you go', short: 'Check first', explain: 'Our most recent source is older than 60 days or undated. The deal may have changed.' },
  unconfirmed: { label: 'Unconfirmed', short: 'Unconfirmed', explain: 'We have a real lead for this one but couldn’t confirm it’s still on. Open it to read where we saw it and what might have changed.' },
};

/** Most recent checked date across a special's sources, and whether any official source is fresh. */
export function freshness(special, today) {
  let newest = null;
  let newestOfficial = null;
  for (const s of special.sources) {
    if (!s.checked) continue;
    if (!newest || s.checked > newest) newest = s.checked;
    if (s.kind === 'official' && (!newestOfficial || s.checked > newestOfficial)) newestOfficial = s.checked;
  }
  const age = newest ? daysBetween(newest, today) : null;
  const officialAge = newestOfficial ? daysBetween(newestOfficial, today) : null;
  let status = 'check';
  if (special.tip) status = 'unconfirmed';
  else if (officialAge !== null && officialAge <= 30) status = 'verified';
  else if (age !== null && age <= 60) status = 'listed';
  return { status, checked: newest, age, officialChecked: newestOfficial };
}

/** Per-person outlay where the evidence allows it, else null. */
export function perPerson(sp) {
  if (sp.price == null || !sp.serves || sp.unit === 'per 100g') return null;
  return Math.round((sp.price / sp.serves) * 100) / 100;
}

export function includesDrink(sp) {
  if (sp.includes && sp.includes.some((i) => DRINK_WORDS.test(i))) return true;
  if (sp.kind === 'combo' && sp.price != null && DRINK_WORDS.test(sp.title)) return true;
  return false;
}

/** Percentage saving where it can be stated honestly. */
export function savingPct(sp) {
  if (sp.was && sp.price) return Math.round(((sp.was - sp.price) / sp.was) * 100);
  if (sp.deal?.type === 'pct' && sp.deal.pct) return sp.deal.pct;
  if (sp.deal?.type === 'bogo') return 50; // when you buy two
  if (sp.deal?.type === 'second-half') return 25; // when you buy two
  return null;
}

export function isConditional(sp) {
  return sp.deal?.type === 'free' || sp.deal?.type === 'bogo' || sp.deal?.type === 'second-half' || !!sp.minSpend || sp.elig === 'loyalty';
}

export function frictions(sp) {
  const f = [];
  if (sp.elig === 'loyalty') f.push({ key: 'app', label: 'Loyalty app / members only', weight: 15 });
  if (sp.minSpend) f.push({ key: 'min', label: `Minimum spend R${sp.minSpend}`, weight: 10 });
  if (sp.booking === 'required') f.push({ key: 'book', label: 'Booking required', weight: 5 });
  if (sp.branchUnconfirmed) f.push({ key: 'branch', label: 'Branch participation not confirmed', weight: 15 });
  if (sp.elig === 'students') f.push({ key: 'student', label: 'Students only', weight: 5 });
  if (sp.elig === 'pensioners') f.push({ key: 'pension', label: 'Pensioners only', weight: 5 });
  return f;
}

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/**
 * Value score 0–100 with an explainable breakdown.
 *  price     – how little you pay per person (log scale: R40 ≈ 100, R200 ≈ 68, R1000 ≈ 37)
 *  deal      – evidence of a real discount or generous bundle
 *  certainty – how sure we are that it's on, minus hoops you must jump through
 */
export function valueScore(sp, status) {
  const pp = perPerson(sp);
  const parts = {};
  parts.price = pp == null ? null : Math.round(clamp(100 - 45 * Math.log10(Math.max(pp, 10) / 40)));

  const pct = savingPct(sp);
  let deal;
  let dealWhy;
  if (sp.was && sp.price) { deal = pct * 1.6; dealWhy = `${pct}% below the normal price`; }
  else if (sp.deal?.type === 'bogo') { deal = 75; dealWhy = 'Second item free (50% off when you buy two)'; }
  else if (sp.deal?.type === 'second-half') { deal = 40; dealWhy = 'Second item half price (25% off two)'; }
  else if (sp.deal?.type === 'pct' && pct) { deal = pct * 1.6; dealWhy = `${pct}% off ${sp.deal.on}`; }
  else if (sp.deal?.type === 'pct') { deal = 30; dealWhy = 'Discount size not published'; }
  else if (sp.deal?.type === 'free') { deal = 45; dealWhy = `Free ${sp.deal.item}${sp.deal.with ? ` with ${sp.deal.with}` : ''} (value not published)`; }
  else {
    const n = sp.includes?.length || 0;
    deal = 40 + Math.min(n, 5) * 4 + (includesDrink(sp) ? 8 : 0);
    dealWhy = n ? `Fixed-price bundle with ${n} item${n > 1 ? 's' : ''}${includesDrink(sp) ? ', drink included' : ''}` : 'Fixed price; normal price not published';
  }
  parts.deal = Math.round(clamp(deal));

  const base = { verified: 100, listed: 75, check: 35, unconfirmed: 20 }[status];
  const fr = frictions(sp);
  parts.certainty = Math.round(clamp(base - fr.reduce((a, f) => a + f.weight, 0)));

  const score = parts.price == null
    ? Math.round(0.55 * parts.deal + 0.45 * parts.certainty) * 0.9 // unknown outlay can't rank top
    : Math.round(0.4 * parts.price + 0.35 * parts.deal + 0.25 * parts.certainty);
  return { score: Math.round(score), parts, dealWhy, frictions: fr };
}

/** Badges are deliberately few and evidence-based. */
export function badges(sp, v, pp) {
  const b = [];
  if (pp != null && pp <= 100 && !sp.priceFrom) b.push({ key: 'cheap', label: 'Under R100' });
  if (sp.priceFrom && sp.price <= 100) b.push({ key: 'cheap', label: 'From under R100' });
  const pct = savingPct(sp);
  if (pct >= 40) b.push({ key: 'saving', label: sp.deal?.type === 'bogo' ? '2-for-1' : `${pct}% off` });
  if (includesDrink(sp)) b.push({ key: 'drink', label: 'Drink included' });
  if (sp.serves >= 2) b.push({ key: 'group', label: sp.serves === 2 ? 'For two' : `Feeds ${sp.serves}` });
  if (v.score >= 72) b.push({ key: 'top', label: 'Top value' });
  return b;
}

/** Human, honest price line. */
export function priceDisplay(sp) {
  const pp = perPerson(sp);
  const r = (n) => `R${Number.isInteger(n) ? n : n.toFixed(2)}`;
  if (sp.price != null) {
    let sub = '';
    if (sp.unit === 'per 100g') sub = 'per 100g';
    else if (sp.unit && sp.unit.startsWith('per ')) sub = sp.unit;
    else if (sp.serves === 1) sub = sp.kind === 'drink' ? (sp.unit || 'each') : 'per person';
    else if (sp.serves >= 2) sub = `${sp.unit || `for ${sp.serves}`}${pp ? ` · ${r(pp)} each` : ''}`;
    else if (sp.unit) sub = sp.unit;
    return { main: `${sp.priceFrom ? 'From ' : ''}${r(sp.price)}`, sub };
  }
  const d = sp.deal || {};
  if (d.type === 'bogo') return { main: '2 for 1', sub: `pay for one of the ${d.on}` };
  if (d.type === 'second-half') return { main: '2nd ½ price', sub: d.on };
  if (d.type === 'pct' && d.pct) return { main: `${d.pct}% off`, sub: d.on };
  if (d.type === 'pct') return { main: 'Special', sub: 'price not published' };
  if (d.type === 'free') return { main: 'Free', sub: d.with ? `${d.item} with ${d.with}` : d.item };
  return { main: '—', sub: '' };
}

/** "What you actually pay" sentence for the receipt. */
export function outlayLine(sp) {
  const d = sp.deal || {};
  if (sp.price != null) {
    if (sp.unit === 'per 100g') return `R${sp.price} per 100g – total depends on what you take`;
    return null;
  }
  if (d.type === 'bogo') return `Menu price of one ${singular(d.on)} – the second is free`;
  if (d.type === 'second-half') return `Full price for the first, half price for the second`;
  if (d.type === 'pct') return d.pct ? `Menu price less ${d.pct}%` : 'Discounted menu price (discount not published)';
  if (d.type === 'free') return d.with ? `You still pay for ${d.with}` : 'Nothing – it’s on the house';
  return null;
}

function singular(s = '') {
  return s.replace(/\(.*?\)/g, '').trim().replace(/ies$/, 'y').replace(/(?<!s)s$/, '');
}
