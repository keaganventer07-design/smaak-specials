#!/usr/bin/env node
// Validates the specials database and writes public/data.json for the site.
// Exits non-zero on any error so a broken data change can never reach the live site.
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { regions, areas, landmarks, publicHolidays } from '../data/areas.js';
import { sources as sourceRefs } from '../data/sources.js';
import * as stb from '../data/stellenbosch.js';
import * as ct from '../data/capetown.js';
import * as gr from '../data/gardenroute.js';
import * as geo from '../data/george.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const today = process.env.SMAAK_TODAY || new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const DAYS = new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'daily']);
const KINDS = new Set(['food', 'drink', 'combo', 'experience']);
const DEALS = new Set(['bogo', 'pct', 'free', 'second-half']);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-4]):[0-5]\d$/;
const BOUNDS = {
  stellenbosch: { lat: [-34.06, -33.80], lng: [18.68, 19.02] },
  'cape-town': { lat: [-34.25, -33.74], lng: [18.30, 18.95] },
  'garden-route': { lat: [-34.12, -33.88], lng: [22.35, 23.65] },
};

const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
const venues = [...stb.venues, ...ct.venues, ...gr.venues, ...geo.venues];
const specials = [...stb.specials, ...ct.specials, ...gr.specials, ...geo.specials];
const venueById = {};

for (const v of venues) {
  if (venueById[v.id]) err(`Duplicate venue id ${v.id}`);
  venueById[v.id] = v;
  const area = areaById[v.area];
  if (!area) { err(`Venue ${v.id}: unknown area ${v.area}`); continue; }
  v.region = area.region;
  if (!Array.isArray(v.geo) || v.geo.length !== 2) err(`Venue ${v.id}: geo missing`);
  else {
    const b = BOUNDS[v.region];
    if (v.geo[0] < b.lat[0] || v.geo[0] > b.lat[1] || v.geo[1] < b.lng[0] || v.geo[1] > b.lng[1]) err(`Venue ${v.id}: coordinates ${v.geo} outside ${v.region}`);
  }
  if (!['street', 'area'].includes(v.pin)) err(`Venue ${v.id}: pin must be street|area`);
  if (!v.addr) err(`Venue ${v.id}: address missing`);
}

const seen = new Set();
const out = [];
const archived = [];
for (const sp of specials) {
  const where = `Special ${sp.id}`;
  if (!sp.id || seen.has(sp.id)) err(`${where}: missing or duplicate id`);
  seen.add(sp.id);
  if (!venueById[sp.venue]) err(`${where}: unknown venue ${sp.venue}`);
  if (!sp.title || !sp.desc) err(`${where}: title and desc required`);
  if (!KINDS.has(sp.kind)) err(`${where}: bad kind ${sp.kind}`);
  if (!Array.isArray(sp.days) || !sp.days.length || sp.days.some((d) => !DAYS.has(d))) err(`${where}: bad days ${sp.days}`);
  for (const k of ['from', 'to']) if (sp[k] && !HHMM.test(sp[k])) err(`${where}: bad ${k} time ${sp[k]}`);
  if (sp.extraWindow) for (const k of ['from', 'to']) if (!HHMM.test(sp.extraWindow[k] || '')) err(`${where}: bad extraWindow.${k}`);
  for (const k of ['validFrom', 'until', 'added']) if (sp[k] && !ISO.test(sp[k])) err(`${where}: bad date ${k}=${sp[k]}`);
  if (sp.validFrom && sp.until && sp.validFrom > sp.until) err(`${where}: validFrom after until`);
  if (sp.price != null && (typeof sp.price !== 'number' || sp.price < 0)) err(`${where}: bad price`);
  if (sp.price == null && !sp.deal) err(`${where}: needs a price or a deal`);
  if (sp.deal && !DEALS.has(sp.deal.type)) err(`${where}: bad deal type ${sp.deal.type}`);
  if (sp.serves != null && !(sp.serves >= 1)) err(`${where}: serves must be ≥1 or null`);
  if (sp.price != null && sp.serves === undefined) err(`${where}: priced specials must say how many people they serve (use null if unknown)`);
  if (sp.was != null && sp.price != null && sp.was <= sp.price) err(`${where}: normal price must exceed special price`);
  if (!Array.isArray(sp.src) || !sp.src.length) err(`${where}: at least one source required`);

  // `tip` = a real lead we couldn't confirm. It has to say, in plain words, where we saw it and what might be wrong.
  if (sp.tip !== undefined && (typeof sp.tip !== 'string' || sp.tip.trim().length < 60)) err(`${where}: tip must explain where we saw the deal and what might have changed`);

  // Resolve sources
  sp.sources = (sp.src || []).map((s) => {
    const ref = s.ref ? sourceRefs[s.ref] : null;
    if (s.ref && !ref) err(`${where}: unknown source ref ${s.ref}`);
    const merged = { ...(ref || {}), ...s };
    delete merged.ref;
    if (!merged.url || !merged.label || !merged.kind) err(`${where}: incomplete source`);
    if (merged.checked && !ISO.test(merged.checked)) err(`${where}: bad source date ${merged.checked}`);
    if (merged.checked && merged.checked > today) err(`${where}: source date ${merged.checked} is in the future`);
    return merged;
  });
  delete sp.src;
  if (!sp.sources.some((s) => s.checked)) warn(`${where}: no dated source – will show as "check before you go"`);

  if (sp.until && sp.until < today) { archived.push({ ...sp, archivedReason: 'expired' }); continue; }
  out.push(sp);
}

// Duplicate detection: same venue, same kind, overlapping days, near-identical title.
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
for (let i = 0; i < out.length; i++) {
  for (let j = i + 1; j < out.length; j++) {
    const a = out[i]; const b = out[j];
    if (a.venue !== b.venue) continue;
    const overlap = a.days.includes('daily') || b.days.includes('daily') || a.days.some((d) => b.days.includes(d));
    if (overlap && norm(a.title) === norm(b.title)) err(`Possible duplicate: ${a.id} / ${b.id}`);
  }
}

// Unused venues are fine (closures keep history) but worth knowing.
const used = new Set(out.map((s) => s.venue));
for (const v of venues) if (!used.has(v.id)) warn(`Venue ${v.id} has no active specials`);

let changelog = [];
const clPath = resolve(root, 'data/changelog.json');
if (existsSync(clPath)) changelog = JSON.parse(readFileSync(clPath, 'utf8'));

for (const w of warnings) console.warn('warn:', w);
if (errors.length) {
  for (const e of errors) console.error('ERROR:', e);
  console.error(`\n${errors.length} data error(s). Nothing was written.`);
  process.exit(1);
}

const payload = {
  builtAt: new Date().toISOString(),
  dataDate: today,
  regions, areas, landmarks, publicHolidays,
  venues: venues.filter((v) => used.has(v.id) || archived.some((a) => a.venue === v.id)),
  specials: out,
  archived: archived.map(({ id, venue, title, until, archivedReason }) => ({ id, venue, title, until, archivedReason })),
  changelog: changelog.slice(-200),
};

if (!args.has('--check')) {
  mkdirSync(resolve(root, 'public'), { recursive: true });
  writeFileSync(resolve(root, 'public/data.json'), JSON.stringify(payload));
}
console.log(`OK: ${out.length} active specials, ${archived.length} archived, ${payload.venues.length} venues, ${warnings.length} warnings (data date ${today}).`);
