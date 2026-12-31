// The weekly issue: picks a lead, then lays the week's specials out in
// numbered sections with different layouts, like a magazine.
// Pure composition. Nothing here changes the data.
import { appliesOn, liveStatus, nextDate, daysBetween, addDays, dayOf, DAY_NAMES, fmtDate, toMinutes } from '../lib/time.js';
import { haversineKm } from '../lib/query.js';
import { costOf, esc, photoOf, leadCard, pairCard, tileCard, quoteCard, featureCard, listItem } from './render.js';
import { ui } from './icons.js';

const DRIVE = new Set(['stb-estates-east', 'stb-estates-north', 'stb-estates-south', 'ct-constantia', 'ct-houtbay', 'ct-south', 'ct-helderberg', 'gr-sedgefield', 'gr-wilderness', 'gr-keurbooms']);
const CAMPUS = {
  'cape-town': { landmark: 'uct', km: 3, title: 'Near UCT', dek: 'Within 3 km of upper campus.' },
  'garden-route': { landmark: 'nmu-george', km: 8.5, title: 'Near campus', dek: 'In George, a short drive from Nelson Mandela University.' },
  stellenbosch: { landmark: 'su', km: 1.5, title: 'Near campus', dek: 'A short walk from the Rooiplein.' },
};
// Doubtful deals stay in the issue, but never as its headline picks.
const doubtful = (sp) => sp.fresh.status === 'check' || sp.fresh.status === 'unconfirmed';
const GROUP_TAGS = ['sharing', 'family', 'groups', 'buffet', 'all-you-can-eat'];

export const fits = (sp, budget) => {
  if (budget == null) return true;
  const c = costOf(sp);
  return c != null && c <= budget;
};

/** Every special in scope that runs at least once in the next seven days. */
export function weekPool(DB, { scope, area, now }) {
  const out = [];
  for (const sp of DB.specials) {
    if (scope !== 'all' && sp.region !== scope) continue;
    if (area && sp.area !== area) continue;
    const next = nextDate(sp, now.date, DB.publicHolidays);
    if (!next || daysBetween(now.date, next) > 6) continue;
    const today = appliesOn(sp, now.date, DB.publicHolidays);
    out.push({ sp, next, live: today.ok ? liveStatus(sp, now) : null, cost: costOf(sp) });
  }
  return out;
}

const byValue = (a, b) => b.sp.value.score - a.sp.value.score;
const byCost = (a, b) => (a.cost ?? 1e9) - (b.cost ?? 1e9) || byValue(a, b);
// Something you'd go out for in the evening. Cafés with all-day deals are often shut by then.
const eveningFit = (sp) => sp.tags.includes('dinner') || sp.tags.includes('happy-hour') || sp.kind === 'drink'
  || (sp.from && toMinutes(sp.from) >= 15 * 60) || (sp.to && toMinutes(sp.to) >= 19 * 60) || (sp.extraWindow && toMinutes(sp.extraWindow.to || '24:00') >= 19 * 60);
const isMeal = (sp) => sp.kind !== 'drink' && !(sp.tags.includes('coffee') && !sp.tags.some((t) => ['lunch', 'dinner', 'breakfast', 'brunch'].includes(t)));

export function compose(all, { DB, budget, scope, area, now }) {
  const pool = all.filter((x) => fits(x.sp, budget));
  const used = new Set();
  const take = (list, n) => {
    const out = [];
    const venues = new Set();
    for (const x of list) {
      if (used.has(x.sp.id) || venues.has(x.sp.venue)) continue;
      venues.add(x.sp.venue);
      used.add(x.sp.id);
      out.push(x);
      if (out.length >= n) break;
    }
    return out;
  };
  const blocks = [];
  if (!pool.length) return { blocks: [{ type: 'empty' }], count: 0, total: all.length };

  // Today, tonight, or tomorrow once the evening is over.
  const evening = now.minutes >= 15 * 60;
  let day = null;
  let word = evening ? 'tonight' : 'today';
  let todays = pool.filter((x) => x.live && x.live.state !== 'ended' && (!evening || eveningFit(x.sp)));
  if (todays.length < 3) {
    const tmr = addDays(now.date, 1);
    todays = pool.filter((x) => appliesOn(x.sp, tmr, DB.publicHolidays).ok).map((x) => ({ ...x, live: null }));
    word = 'tomorrow';
    day = 'Tomorrow';
  }
  todays.sort(byValue);
  const sure = todays.filter((x) => x.sp.fresh.status !== 'unconfirmed');
  if (sure.length >= 5) todays = sure;

  const leadPick = take(todays.filter((x) => !doubtful(x.sp) && x.cost != null && isMeal(x.sp)), 1)[0]
    || take(todays.filter((x) => !doubtful(x.sp) && x.cost != null), 1)[0]
    || take(todays, 1)[0]
    || take([...pool].sort(byValue), 1)[0];
  const leadIsToday = todays.some((x) => x.sp.id === leadPick.sp.id);
  blocks.push({ type: 'lead', item: leadPick, label: leadIsToday ? `Best value ${word}` : 'Best value this week', day: leadIsToday ? day : null });

  const tonight = take(todays, 4);
  if (tonight.length >= 2) {
    const tmr = addDays(now.date, 1);
    const hol = DB.publicHolidays[day ? tmr : now.date];
    blocks.push({
      type: 'section', key: 'today', layout: 'pairs', items: tonight, day, today: !day,
      title: word === 'tonight' ? 'Tonight' : word === 'today' ? 'Today' : 'Tomorrow',
      dek: `${word === 'tomorrow' ? `On ${DAY_NAMES[dayOf(tmr)]} ${fmtDate(tmr, { day: 'numeric', month: 'long' })}` : word === 'tonight' ? 'Still on this evening' : 'On today'}, best value first.${hol ? ` It’s ${hol}, so some regulars are off.` : ''}`,
    });
  }

  if (budget == null || budget >= 50) {
    const cheap = take(pool.filter((x) => x.cost != null && x.cost < 50).sort(byCost), 10);
    if (cheap.length >= 3) blocks.push({ type: 'section', key: 'under50', layout: 'strip', items: cheap, title: 'Under R50', dek: 'The cheapest specials this week, cheapest first. Prices per person.' });
  }

  const deals = pool.filter((x) => x.sp.fresh.status !== 'unconfirmed' && (x.sp.deal?.type === 'bogo' || (x.sp.savePct ?? 0) >= 40)).sort(byValue);
  const dealPick = take(deals, 1)[0];
  if (dealPick) blocks.push({ type: 'quote', item: dealPick, label: dealPick.sp.deal?.type === 'bogo' ? 'The 2-for-1 of the week' : 'The discount of the week' });
  else {
    const low = take(pool.filter((x) => x.cost != null && isMeal(x.sp) && !doubtful(x.sp)).sort(byCost), 1)[0];
    if (low) blocks.push({ type: 'quote', item: low, label: 'Lowest-priced meal this week' });
  }

  if (scope === 'all') {
    const stb = take(pool.filter((x) => x.sp.region === 'stellenbosch').sort(byValue), 5);
    if (stb.length >= 2) blocks.push({ type: 'section', key: 'stellenbosch', layout: 'list', items: stb, wide: false, title: 'Stellenbosch', dek: 'The best of town and the winelands this week.' });
    const gr = take(pool.filter((x) => x.sp.region === 'garden-route' && x.sp.fresh.status !== 'unconfirmed').sort(byValue), 5);
    if (gr.length >= 2) blocks.push({ type: 'section', key: 'garden-route', layout: 'list', items: gr, wide: false, title: 'Garden Route', dek: 'Knysna, Plett, George and the towns between them.' });
  } else {
    const c = CAMPUS[scope];
    const lm = DB.landmarks.find((l) => l.id === c.landmark);
    const near = pool.map((x) => ({ ...x, distance: haversineKm(lm.coords, x.sp.venueObj.geo) })).filter((x) => x.distance <= c.km).sort(byValue);
    const list = take(near, 5);
    if (list.length >= 2) blocks.push({ type: 'section', key: 'campus', layout: 'list', items: list, title: c.title, dek: c.dek });
  }

  const destination = (sp) => sp.kind === 'experience' || sp.tags.some((t) => ['lunch', 'dinner', 'sunday-lunch', 'set-menu', 'tasting', 'pairing', 'seafood', 'steak', 'wine', 'date-night'].includes(t));
  const drive = take(pool.filter((x) => DRIVE.has(x.sp.area) && (scope !== 'all' || x.sp.region !== 'garden-route') && x.sp.kind !== 'drink' && destination(x.sp) && !x.sp.tags.includes('breakfast')).sort(byValue), 3);
  if (drive.length) {
    blocks.push({
      type: 'section', key: 'drive', layout: 'trio', items: drive, title: 'Worth the drive',
      dek: scope === 'stellenbosch' ? 'Wine-farm lunches and tastings outside town.' : scope === 'cape-town' ? 'Constantia, Hout Bay, False Bay and the Helderberg.' : scope === 'garden-route' ? 'Sedgefield, Wilderness and the road past Keurbooms.' : 'Out of town, and worth the trip.',
    });
  }

  const hh = take(pool.filter((x) => x.sp.tags.includes('happy-hour') || x.sp.kind === 'drink').sort(byValue), 6);
  if (hh.length >= 2) blocks.push({ type: 'section', key: 'happy-hour', layout: 'times', items: hh, title: 'Happy hour', dek: 'Drinks deals and the hours they run.' });

  const weekendDates = Array.from({ length: 7 }, (_, i) => addDays(now.date, i)).filter((d) => ['sat', 'sun'].includes(dayOf(d)));
  const weekend = take(pool.filter((x) => !x.sp.days.includes('daily') && weekendDates.some((d) => appliesOn(x.sp, d, DB.publicHolidays).ok)).sort(byValue), 8);
  if (weekend.length >= 3) {
    blocks.push({ type: 'section', key: 'weekend', layout: 'strip', items: weekend, title: 'This weekend', dek: weekendDates.map((d) => `${DAY_NAMES[dayOf(d)]} ${fmtDate(d, { day: 'numeric', month: 'long' })}`).join(' and ') + '.' });
  }

  const group = take(pool.filter((x) => x.sp.serves >= 2 || x.sp.tags.some((t) => GROUP_TAGS.includes(t))).sort(byCost), 4);
  if (group.length >= 2) blocks.push({ type: 'section', key: 'group', layout: 'pairs', items: group, title: 'For the group', dek: 'Deals for two or more. Where the venue says how many it feeds, the price per person is shown.' });

  // With a budget set, make sure everything that fits is somewhere in the issue.
  if (budget != null) {
    const rest = take([...pool].sort(byValue), 12);
    if (rest.length) blocks.push({ type: 'section', key: 'rest', layout: 'pairs', items: rest, title: 'Also this week', dek: `Everything else up to R${budget}.` });
  }

  return { blocks, count: pool.length, total: all.length };
}

export function renderBlocks(blocks, ctx) {
  let n = 0;
  return blocks.map((b) => {
    if (b.type === 'lead') return leadCard(b.item, { ...ctx, label: b.label, day: b.day });
    if (b.type === 'quote') return quoteCard(b.item, { ...ctx, label: b.label });
    if (b.type === 'empty') return '';
    const num = String(++n).padStart(2, '0');
    const c = { ...ctx, day: b.day, today: b.today, wide: b.wide ?? ctx.wide, visual: b.layout !== 'list' && b.layout !== 'times' && b.items.some((x) => photoOf(x.sp)) };
    const head = `<header class="sec-h">
      <p class="sec-n">${num}</p>
      <p class="sec-c">${b.items.length} ${b.items.length === 1 ? 'special' : 'specials'}</p>
      <h2 class="sec-t" id="sec-${b.key}">${esc(b.title)}</h2>
      ${b.dek ? `<p class="sec-d">${esc(b.dek)}</p>` : ''}
      ${b.layout === 'strip' ? `<div class="sec-nav"><button type="button" data-strip="-1" aria-label="Scroll ${esc(b.title)} back">${ui.left}</button><button type="button" data-strip="1" aria-label="Scroll ${esc(b.title)} on">${ui.arrow}</button></div>` : ''}
    </header>`;
    let body = '';
    if (b.layout === 'pairs') body = `<div class="pairs">${b.items.map((x) => pairCard(x, c)).join('')}</div>`;
    else if (b.layout === 'strip') body = `<div class="strip" tabindex="0" role="group" aria-label="${esc(b.title)}">${b.items.map((x) => tileCard(x, c)).join('')}</div>`;
    else if (b.layout === 'list' || b.layout === 'times') body = `<ol class="list${b.layout === 'times' ? ' times' : ''}">${b.items.map((x, i) => listItem(x, { ...c, times: b.layout === 'times' }, i)).join('')}</ol>`;
    else if (b.layout === 'trio') body = `<div class="trio">${featureCard(b.items[0], c)}${b.items.slice(1).map((x) => pairCard(x, c)).join('')}</div>`;
    return `<section class="sec sec-${b.key}" aria-labelledby="sec-${b.key}">${head}${body}</section>`;
  }).join('');
}
