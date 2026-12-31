// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { sastFromMs, appliesOn, liveStatus, daysLabel, nthOfMonth, dayOf, nextDate } from '../src/lib/time.js';
import { perPerson, savingPct, valueScore, priceDisplay, freshness, outlayLine } from '../src/lib/value.js';
import { enrich, applyFilters, parseQuery, plan } from '../src/lib/query.js';

const holidays = { '2026-12-16': 'Day of Reconciliation', '2026-12-25': 'Christmas Day' };
const base = { id: 't', venue: 'v', title: 'T', desc: 'd', kind: 'food', tags: ['burger'], sources: [], conds: [] };

test('SAST clock is UTC+2 regardless of device zone', () => {
  const n = sastFromMs(Date.UTC(2026, 11, 15, 22, 30)); // 22:30 UTC Tue = 00:30 Wed SAST
  assert.equal(n.date, '2026-12-16');
  assert.equal(n.day, 'wed');
  assert.equal(n.minutes, 30);
});

test('day-of-week and nth-of-month', () => {
  assert.equal(dayOf('2026-12-15'), 'tue');
  assert.equal(nthOfMonth('2026-12-13'), 2); // second Sunday
  assert.equal(nthOfMonth('2026-12-06'), 1);
});

test('appliesOn respects days, validity window, nth week and public holidays', () => {
  const sp = { ...base, days: ['wed'], conds: ['Not on public holidays'] };
  assert.equal(appliesOn(sp, '2026-12-23', holidays).ok, true);
  assert.equal(appliesOn(sp, '2026-12-22', holidays).reason, 'not-this-day');
  assert.equal(appliesOn(sp, '2026-12-16', holidays).reason, 'public-holiday');
  const noExcl = { ...base, days: ['wed'] };
  assert.equal(appliesOn(noExcl, '2026-12-16', holidays).ok, true);
  const windowed = { ...base, days: ['daily'], validFrom: '2026-12-20', until: '2026-12-24' };
  assert.equal(appliesOn(windowed, '2026-12-19').reason, 'not-started');
  assert.equal(appliesOn(windowed, '2026-12-24').ok, true);
  assert.equal(appliesOn(windowed, '2026-12-25').reason, 'expired');
  const second = { ...base, days: ['sun'], nth: 2 };
  assert.equal(appliesOn(second, '2026-12-13').ok, true);
  assert.equal(appliesOn(second, '2026-12-20').reason, 'not-this-week');
});

test('liveStatus: on now, ending, later, finished, open-ended and second window', () => {
  const hh = { ...base, days: ['daily'], from: '16:30', to: '18:30' };
  const at = (h, m) => ({ date: '2026-12-15', day: 'tue', minutes: h * 60 + m });
  assert.equal(liveStatus(hh, at(17, 0)).state, 'now');
  assert.equal(liveStatus(hh, at(18, 0)).state, 'ending');
  assert.equal(liveStatus(hh, at(15, 0)).state, 'later');
  assert.equal(liveStatus(hh, at(19, 0)).state, 'ended');
  assert.equal(liveStatus({ ...base, days: ['daily'] }, at(9, 0)).state, 'allday');
  assert.equal(liveStatus({ ...base, days: ['daily'], from: '18:00' }, at(20, 0)).state, 'now');
  const twice = { ...hh, from: '15:00', to: '18:00', extraWindow: { from: '22:00', to: '24:00' } };
  assert.equal(liveStatus(twice, at(19, 0)).state, 'later');
  assert.equal(liveStatus(twice, at(23, 0)).state, 'now');
});

test('daysLabel compresses runs', () => {
  assert.equal(daysLabel({ days: ['mon', 'tue', 'wed', 'thu', 'fri'] }), 'Weekdays');
  assert.equal(daysLabel({ days: ['mon', 'tue', 'wed', 'thu'] }), 'Mon–Thu');
  assert.equal(daysLabel({ days: ['wed', 'sun'] }), 'Wed, Sun');
  assert.equal(daysLabel({ days: ['tue'] }), 'Tuesdays');
  assert.equal(daysLabel({ days: ['sun'], nth: 2 }), 'Second Sunday of the month');
});

test('per-person maths is honest', () => {
  assert.equal(perPerson({ price: 305, serves: 2 }), 152.5);
  assert.equal(perPerson({ price: 980, serves: null }), null);
  assert.equal(perPerson({ price: 29, serves: 1, unit: 'per 100g' }), null);
  assert.equal(perPerson({ deal: { type: 'bogo' } }), null);
});

test('a free item with a purchase never shows as a R0 meal', () => {
  const sp = { ...base, days: ['daily'], deal: { type: 'free', item: 'glass of wine', with: 'any pizza' } };
  const p = priceDisplay(sp);
  assert.equal(p.main, 'Free');
  assert.match(p.sub, /with any pizza/);
  assert.equal(perPerson(sp), null);
  assert.match(outlayLine(sp), /still pay for any pizza/);
  const v = valueScore({ ...sp, sources: [] }, 'verified');
  assert.equal(v.parts.price, null);
  assert.ok(v.score < 72, 'unpriced deals cannot reach top value');
});

test('2-for-1 counts as 50% only when buying two', () => {
  assert.equal(savingPct({ deal: { type: 'bogo' } }), 50);
  assert.equal(savingPct({ deal: { type: 'second-half' } }), 25);
  assert.equal(savingPct({ price: 350, was: 500 }), 30);
});

test('value score: cheaper, more certain specials rank higher; friction costs points', () => {
  const cheap = valueScore({ ...base, price: 89, serves: 1 }, 'verified');
  const pricey = valueScore({ ...base, price: 900, serves: 1 }, 'verified');
  const unsure = valueScore({ ...base, price: 89, serves: 1 }, 'check');
  const app = valueScore({ ...base, price: 89, serves: 1, elig: 'loyalty' }, 'verified');
  assert.ok(cheap.score > pricey.score);
  assert.ok(cheap.score > unsure.score);
  assert.ok(cheap.score > app.score);
  assert.ok(cheap.parts.price >= 80 && cheap.parts.price <= 90);
});

test('freshness ages over time', () => {
  const sp = { sources: [{ kind: 'official', checked: '2026-12-15' }] };
  assert.equal(freshness(sp, '2026-12-20').status, 'verified');
  assert.equal(freshness(sp, '2027-01-20').status, 'listed');
  assert.equal(freshness(sp, '2027-03-01').status, 'check');
  assert.equal(freshness({ sources: [{ kind: 'press', checked: null }] }, '2026-12-15').status, 'check');
});

test('parseQuery understands days, budgets and "now"', () => {
  assert.deepEqual(parseQuery('pizza under R100 friday'), { terms: ['pizza'], maxPP: 100, day: 'fri', now: false });
  assert.deepEqual(parseQuery('burgers tonight'), { terms: ['burger'], maxPP: null, day: 'today', now: false });
  assert.equal(parseQuery('happy hour now').now, true);
});

// Integration against the real dataset
const data = JSON.parse(readFileSync(new URL('../public/data.json', import.meta.url)));
const DB = enrich(data, '2026-12-15');
const F = (o = {}) => ({ region: 'stellenbosch', areas: new Set(), when: 'any', onlyNow: false, q: '', cats: new Set(), kinds: new Set(), maxPP: null, elig: new Set(), hideApp: false, minStatus: 'all', sort: 'value', near: null, nearKm: null, endingWithin: null, newWithin: null, ...o });
const ctx = { now: { date: '2026-12-15', day: 'tue', minutes: 19 * 60 }, holidays: data.publicHolidays };

test('every special has a resolvable venue inside its region', () => {
  for (const s of DB.specials) {
    assert.ok(s.venueObj, s.id);
    assert.ok(['stellenbosch', 'cape-town', 'garden-route'].includes(s.region));
  }
});

test('every special shows a photo of food or drink, and every photo file exists', async () => {
  const { photoOf } = await import('../src/ui/render.js');
  for (const s of DB.specials) {
    const ph = photoOf(s);
    assert.ok(ph, `${s.id} has no photo`);
    assert.ok(existsSync(new URL(`../public${ph.src}`, import.meta.url)), `${s.id}: ${ph.src} is missing`);
  }
});

test('regions never leak into each other', () => {
  const stb = applyFilters(DB.specials, F(), ctx).results;
  assert.ok(stb.length > 0);
  assert.ok(stb.every((r) => r.sp.region === 'stellenbosch'));
  const ct = applyFilters(DB.specials, F({ region: 'cape-town' }), ctx).results;
  assert.ok(ct.every((r) => r.sp.region === 'cape-town'));
});

test('Garden Route: every town has specials, and none come from outside it', () => {
  const gr = applyFilters(DB.specials, F({ region: 'garden-route' }), ctx).results;
  assert.ok(gr.every((r) => r.sp.region === 'garden-route'));
  for (const a of data.areas.filter((x) => x.region === 'garden-route')) assert.ok(gr.some((r) => r.sp.area === a.id), a.id);
});

test('unconfirmed deals are labelled, rank lower and can be hidden', () => {
  const sp = { price: 89, serves: 1, tags: [], kind: 'food', sources: [{ kind: 'official', checked: '2026-12-15' }] };
  assert.equal(freshness({ ...sp, tip: 'We saw it once.' }, '2026-12-16').status, 'unconfirmed');
  assert.ok(valueScore(sp, 'unconfirmed').score < valueScore(sp, 'check').score);
  const sure = applyFilters(DB.specials, F({ region: 'garden-route', minStatus: 'listed' }), ctx).results;
  assert.ok(sure.length && sure.every((r) => !r.sp.tip));
  const tips = data.specials.filter((s) => s.tip).map((s) => s.tip);
  assert.equal(new Set(tips).size, tips.length, 'each tip is written for its own deal');
});

test('the weekly issue composes for every region', async () => {
  const { weekPool, compose } = await import('../src/ui/issue.js');
  const now = { date: '2026-12-31', day: 'thu', minutes: 17 * 60 };
  const db = enrich(JSON.parse(JSON.stringify(data)), now.date);
  for (const scope of ['all', ...data.regions.map((r) => r.id)]) {
    const { blocks } = compose(weekPool(db, { scope, area: '', now }), { DB: db, budget: null, scope, area: '', now });
    assert.ok(blocks.length > 3, scope);
    for (const b of blocks.filter((x) => x.type === 'lead' || x.type === 'quote')) assert.notEqual(b.item.sp.fresh.status, 'unconfirmed');
  }
});

test('budget filter only admits priced specials at or under the limit', () => {
  const res = applyFilters(DB.specials, F({ maxPP: 100, region: 'cape-town' }), ctx).results;
  assert.ok(res.length > 0);
  for (const { sp } of res) assert.ok((sp.pp ?? sp.price) <= 100, sp.id);
});

test('Wednesday 16 Dec is a public holiday: holiday-excluded specials are flagged', () => {
  const res = applyFilters(DB.specials, F({ region: 'cape-town', when: '2026-12-16' }), ctx).results;
  const extrablatt = res.find((r) => r.sp.id === 'extrablatt-lunch');
  assert.equal(extrablatt?.live?.state, 'holiday');
});

test('Tuesday results only include specials that run on Tuesday', () => {
  const res = applyFilters(DB.specials, F({ region: 'cape-town', when: 'today' }), ctx).results;
  for (const { sp } of res) assert.ok(sp.days.includes('daily') || sp.days.includes('tue'), sp.id);
});

test('planner multiplies bundles and respects the budget', () => {
  const out = plan(DB.specials, { region: 'cape-town', people: 4, budget: 500, date: null, holidays: data.publicHolidays, kind: 'food' });
  assert.ok(out.length > 0);
  for (const p of out) {
    assert.ok(p.total <= 500, p.sp.id);
    assert.equal(p.units, Math.ceil(4 / p.sp.serves));
    assert.equal(p.total, Math.round(p.units * p.sp.price * 100) / 100);
  }
});

test('nextDate finds the next valid occurrence', () => {
  const tgim = DB.specials.find((s) => s.id === 'blowfish-tgim');
  assert.equal(nextDate(tgim, '2026-12-15', data.publicHolidays), '2026-12-21');
});
