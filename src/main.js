import '@fontsource-variable/inter';
import './styles.css';
import { sastNow, DAY_NAMES, daysBetween, fmtDate, addDays, dayOf } from './lib/time.js';
import { enrich, applyFilters, CATEGORIES, upcomingDays, plan, haversineKm } from './lib/query.js';
import { renderRow, renderDetail, renderVenue, esc, statusChip, money } from './ui/render.js';
import { ui } from './ui/icons.js';
import { artFor, artByKey, CRAVINGS } from './ui/art.js';
import { scene, partOfDay } from './ui/scene.js';
import { STATUS } from './lib/value.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const sheet = $('#sheet');
const scrim = $('#scrim');

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('smaak:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('smaak:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

let DB = null;
let now = sastNow();
const saved = new Set(store.get('saved', []));

const defaultFilters = () => ({
  region: store.get('region', 'cape-town'),
  areas: new Set(),
  when: 'today',
  onlyNow: false,
  q: '',
  cats: new Set(),
  kinds: new Set(),
  maxPP: null,
  elig: new Set(),
  hideApp: false,
  minStatus: 'all',
  sort: 'value',
  near: null,
  nearKm: null,
  nearLabel: '',
  endingWithin: null,
  newWithin: null,
  preset: null,
});
let F = defaultFilters();
let mapMod = null;
let planState = { people: 2, budget: 400, when: 'today', kind: 'food' };

// ── Boot ───────────────────────────────────────────────────────────
async function boot() {
  app.innerHTML = `<div class="loading"><span class="brand">smaak<span class="brand-dot">.</span></span><p>Loading today's specials…</p></div>`;
  try {
    const res = await fetch('/data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const raw = await res.json();
    DB = enrich(raw, now.date);
    builtAt = raw.builtAt;
    // "New" means added after launch, so the first release doesn't flag everything.
    const launch = (raw.changelog || []).map((c) => c.date).sort()[0] || '0000';
    for (const sp of DB.specials) sp.isNew = !!(sp.added && sp.added > launch && daysBetween(sp.added, now.date) <= 7);
  } catch (e) {
    app.innerHTML = `<div class="empty"><h2>We couldn't load the specials.</h2><p>Check your connection and <a href="">try again</a>.</p></div>`;
    return;
  }
  wireChrome();
  route();
  window.addEventListener('hashchange', route);
  // Keep "on now" honest while the page stays open.
  setInterval(checkForUpdate, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
  setInterval(() => { const n = sastNow(); if (n.minutes !== now.minutes) { now = n; if (currentView() === 'discover') renderDiscover(true); } }, 60000);
}

function currentView() {
  const h = location.hash.replace(/^#\/?/, '');
  return h.split('/')[0] || 'discover';
}

function wireChrome() {
  document.querySelectorAll('[data-region]').forEach((b) => b.addEventListener('click', () => setRegion(b.dataset.region)));
  scrim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });
  syncRegionButtons();
}

function setRegion(r) {
  if (F.region === r) return;
  F.region = r;
  F.areas.clear();
  F.near = null; F.nearLabel = ''; F.nearKm = null;
  if (F.sort === 'distance') F.sort = 'value';
  store.set('region', r);
  syncRegionButtons();
  const v = currentView();
  if (v === 'v') location.hash = '#/';
  else rerender();
}

function syncRegionButtons() {
  document.querySelectorAll('[data-region]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.region === F.region)));
  document.body.dataset.region = F.region;
}

function rerender() { route(true); }

function route(soft = false) {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const view = parts[0] || 'discover';
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (view === 's' || view === 'v' ? 'discover' : view)));
  if (view === 's' && parts[1]) {
    const sp = DB.specials.find((s) => s.id === parts[1]);
    if (sp && sp.region !== F.region) { F.region = sp.region; syncRegionButtons(); }
    if (!soft || !app.dataset.view) renderDiscover();
    openSpecial(parts[1]);
    return;
  }
  if (!sheet.hidden && view !== 's') closeSheet(true);
  document.body.dataset.view = view;
  if (view === 'map') return renderMapView();
  if (view === 'plan') return renderPlan();
  if (view === 'saved') return renderSaved();
  if (view === 'updates') return renderUpdates();
  if (view === 'about') return renderAbout();
  if (view === 'v' && parts[1]) return renderVenuePage(parts[1]);
  return renderDiscover(soft);
}

// ── Discover ───────────────────────────────────────────────────────
const PRESETS = {
  stellenbosch: [
    { id: 'now', label: 'On right now' },
    { id: 'under100', label: 'Under R100' },
    { id: 'near-su', label: 'Near the university' },
    { id: 'date', label: 'Date night' },
    { id: 'hh', label: 'Happy hour' },
    { id: 'combo', label: 'Food + drink' },
    { id: 'wine', label: 'Wine farms' },
    { id: 'group', label: 'Feed 4 for R500' },
    { id: 'weekend', label: 'Best this weekend' },
    { id: 'ending', label: 'Ending soon' },
    { id: 'new', label: 'New this week' },
  ],
  'cape-town': [
    { id: 'now', label: 'On right now' },
    { id: 'under100', label: 'Under R100' },
    { id: 'date', label: 'Date night' },
    { id: 'hh', label: 'Happy hour' },
    { id: 'steak', label: 'Steak for less' },
    { id: 'combo', label: 'Food + drink' },
    { id: 'group', label: 'Feed 4 for R500' },
    { id: 'near-uct', label: 'Near UCT' },
    { id: 'weekend', label: 'Best this weekend' },
    { id: 'ending', label: 'Ending soon' },
    { id: 'new', label: 'New this week' },
  ],
};

function applyPreset(id) {
  const keepRegion = F.region;
  if (F.preset === id) { F = { ...defaultFilters(), region: keepRegion }; return rerender(); }
  F = { ...defaultFilters(), region: keepRegion, preset: id };
  switch (id) {
    case 'now': F.onlyNow = true; break;
    case 'under100': F.maxPP = 100; F.sort = 'price'; break;
    case 'date': F.cats.add('date-night'); F.when = 'any'; break;
    case 'hh': F.cats.add('happy-hour'); break;
    case 'combo': F.cats.add('food-and-drink'); break;
    case 'steak': F.cats.add('steak'); F.when = 'any'; break;
    case 'wine': F.areas = new Set(['stb-estates-east', 'stb-estates-north', 'stb-estates-south', 'stb-techno']); F.when = 'any'; break;
    case 'weekend': { F.when = dateForWeekend(); break; }
    case 'ending': F.when = 'any'; F.endingWithin = 14; F.sort = 'ending'; break;
    case 'new': F.when = 'any'; F.newWithin = 7; F.sort = 'new'; break;
    case 'near-su': case 'near-uct': {
      const lm = DB.landmarks.find((l) => l.id === (id === 'near-su' ? 'su' : 'uct'));
      F.near = lm.coords; F.nearKm = id === 'near-su' ? 1.5 : 3; F.nearLabel = lm.name; F.sort = 'distance'; break;
    }
    case 'group': location.hash = '#/plan'; planState = { ...planState, people: 4, budget: 500 }; return;
    default: break;
  }
  rerender();
}

function dateForWeekend() {
  // The coming Saturday (or today if it's the weekend)
  for (let i = 0; i < 7; i++) { const d = addDays(now.date, i); if (['sat', 'sun'].includes(dayOf(d))) return d; }
  return 'today';
}

function activeFilterCount() {
  return F.areas.size + F.cats.size + F.kinds.size + F.elig.size + (F.maxPP != null ? 1 : 0) + (F.hideApp ? 1 : 0) + (F.minStatus !== 'all' ? 1 : 0) + (F.near ? 1 : 0);
}

function renderDiscover(soft = false) {
  app.dataset.view = 'discover';
  const regionName = DB.regions.find((r) => r.id === F.region).name;
  const { results, date, when, parsed } = applyFilters(DB.specials, F, { now, holidays: DB.publicHolidays });
  const todayCount = applyFilters(DB.specials, { ...defaultFilters(), region: F.region }, { now, holidays: DB.publicHolidays }).results;
  const onNow = todayCount.filter((r) => ['now', 'ending', 'allday'].includes(r.live?.state)).length;
  const holiday = DB.publicHolidays[now.date];
  const days = upcomingDays(now.date);
  const areas = DB.areas.filter((a) => a.region === F.region);
  const part = now.minutes < 11 * 60 ? 'morning' : now.minutes < 17 * 60 ? 'afternoon' : 'evening';
  const scroll = soft ? window.scrollY : 0;
  const listScroll = soft ? $('.results')?.scrollTop : 0;

  const isHome = !F.preset && !parsed.terms.length && !activeFilterCount() && F.when === 'today' && !F.q;
  const heading = F.preset || parsed.terms.length || activeFilterCount() || F.when !== 'today' ? resultHeading(results.length, when, date) : `${DAY_NAMES[now.day]} ${part} in ${regionName}`;

  app.innerHTML = `
  <div class="discover">
    <section class="hero" data-part="${partOfDay(now.minutes)}">
      ${scene(F.region, now.minutes)}
      <div class="hero-inner">
        <p class="eyebrow">${esc(fmtDate(now.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${holiday ? ` · <b>${esc(holiday)}</b>` : ''}</p>
        <h1 class="headline">${isHome ? `${esc(DAY_NAMES[now.day])} ${part}.<br><span class="hl-2">${onNow ? 'Here’s what’s on.' : 'Here’s what’s good.'}</span>` : esc(heading)}</h1>
        <p class="lede">${onNow ? `<span class="pulse" aria-hidden="true"></span><b>${onNow}</b> special${onNow === 1 ? '' : 's'} on right now · ${todayCount.length} today` : `${todayCount.length} specials today`}</p>
        <form class="search" role="search" id="searchform">
          ${ui.search}
          <input id="q" type="search" placeholder="Try “pizza under R100”" value="${esc(F.q)}" autocomplete="off" aria-label="Search specials" enterkeyhint="search" />
          ${F.q ? '<button type="button" class="clear" id="clearq" aria-label="Clear search">×</button>' : ''}
        </form>
      </div>
    </section>
    ${banners()}
    <section class="intro">
      <div class="cravings" role="group" aria-label="What are you craving?">
        ${CRAVINGS.map(([id, label, art]) => `<button type="button" class="crave${F.cats.has(id) ? ' on' : ''}" data-crave="${id}" aria-pressed="${F.cats.has(id)}">${artByKey(art || id)}<span>${esc(label)}</span></button>`).join('')}
      </div>
      ${isHome ? spotlight(todayCount) : ''}
      <h2 class="vh">Quick answers</h2>
      <div class="chips presets">
        ${PRESETS[F.region].map((p) => `<button type="button" class="chip${F.preset === p.id ? ' on' : ''}" data-preset="${p.id}" aria-pressed="${F.preset === p.id}">${esc(p.label)}</button>`).join('')}
      </div>
    </section>

    <div class="controls">
      <div class="days" role="tablist" aria-label="Day">
        ${days.map((d, i) => `<button role="tab" type="button" data-when="${i === 0 ? 'today' : d.date}" aria-selected="${(i === 0 && F.when === 'today') || F.when === d.date}"><span>${d.label}</span><small>${fmtDate(d.date, { day: 'numeric' })}${DB.publicHolidays[d.date] ? ' ★' : ''}</small></button>`).join('')}
        <button role="tab" type="button" data-when="any" aria-selected="${F.when === 'any'}"><span>Any day</span><small>all week</small></button>
      </div>
      <div class="chips areas" aria-label="Neighbourhoods">
        <button type="button" class="chip${F.areas.size ? '' : ' on'}" data-area="">All of ${esc(regionName)}</button>
        ${areas.map((a) => `<button type="button" class="chip${F.areas.has(a.id) ? ' on' : ''}" data-area="${a.id}" title="${esc(a.name)}">${esc(a.short)}</button>`).join('')}
      </div>
      <div class="toolbar">
        <p class="count"><b>${results.length}</b> ${results.length === 1 ? 'special' : 'specials'}${F.near ? ` near ${esc(F.nearLabel)}` : ''}</p>
        <label class="sort">Sort <select id="sort">
          ${[['value', 'Best value'], ['price', 'Lowest price per person'], ['saving', 'Biggest saving'], ['ending', 'Ending soonest'], ['new', 'Newest'], ['distance', 'Nearest']].map(([v, l]) => `<option value="${v}"${F.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
        </select></label>
        <button type="button" class="btn-filter" id="openfilters" aria-label="Filters${activeFilterCount() ? ` (${activeFilterCount()} on)` : ''}">${ui.filter}<span>Filters</span>${activeFilterCount() ? `<b>${activeFilterCount()}</b>` : ''}</button>
      </div>
    </div>

    <div class="split">
      <section class="results" aria-live="polite">
        ${results.length ? groupedRows(results, date) : emptyState()}
      </section>
      <aside class="mapwrap" aria-label="Map of results"><div id="map" class="map"></div></aside>
    </div>
  </div>`;

  $('#searchform').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value; F.preset = null; renderDiscover(true); const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 180); });
  $('#clearq')?.addEventListener('click', () => { F.q = ''; renderDiscover(true); });
  app.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
  app.querySelectorAll('[data-crave]').forEach((b) => b.addEventListener('click', () => { const c = b.dataset.crave; F.preset = null; F.cats.has(c) ? F.cats.delete(c) : (F.cats.clear(), F.cats.add(c)); renderDiscover(true); const r = document.querySelector('.results'); if (r) { const y = r.getBoundingClientRect().top + scrollY - (document.querySelector('.controls')?.offsetHeight || 0) - 60; if (Math.abs(scrollY - y) > 40) scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }));
  wireBanners();
  app.querySelectorAll('[data-when]').forEach((b) => b.addEventListener('click', () => { F.when = b.dataset.when; if (F.preset === 'weekend' || F.preset === 'now') F.preset = null; F.onlyNow = false; renderDiscover(true); }));
  app.querySelectorAll('[data-area]').forEach((b) => b.addEventListener('click', () => { const a = b.dataset.area; if (!a) F.areas.clear(); else F.areas.has(a) ? F.areas.delete(a) : F.areas.add(a); renderDiscover(true); }));
  $('#sort').addEventListener('change', (e) => { if (e.target.value === 'distance' && !F.near) return locateMe(); F.sort = e.target.value; renderDiscover(true); });
  $('#openfilters').addEventListener('click', openFilters);
  wireRows(app);
  $('#reset')?.addEventListener('click', () => { F = { ...defaultFilters(), region: F.region }; rerender(); });
  if (soft) { window.scrollTo(0, scroll); const r = $('.results'); if (r) r.scrollTop = listScroll; }
  // Selected day stays visible on narrow screens.
  // Keep the selected day visible in its row without moving the page.
  const dayRow = app.querySelector('.days'); const daySel = dayRow?.querySelector('[aria-selected="true"]');
  if (dayRow && daySel && (daySel.offsetLeft + daySel.offsetWidth > dayRow.scrollLeft + dayRow.clientWidth || daySel.offsetLeft < dayRow.scrollLeft)) dayRow.scrollLeft = daySel.offsetLeft - 16;
  if (window.matchMedia('(min-width: 960px)').matches) drawMap(results.map((r) => r.sp), 'map');
  if (!soft) reveal(app.querySelectorAll('.spot, .results > .rows, .results > .group'));
}

const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
function reveal(els) {
  if (!io || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  els.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) return; el.classList.add('reveal'); io.observe(el); });
}


function spotlight(list) {
  const pick = list.filter((r) => ['now', 'ending', 'allday', 'later'].includes(r.live?.state) && r.sp.fresh.status !== 'check')
    .sort((a, b) => b.sp.value.score - a.sp.value.score);
  const seen = new Set(); const top = [];
  for (const r of pick) { if (seen.has(r.sp.venue)) continue; seen.add(r.sp.venue); top.push(r); if (top.length === 6) break; }
  if (!top.length) return '';
  return `<section class="spot" aria-labelledby="spot-h">
    <h2 class="group" id="spot-h">${now.minutes >= 16 * 60 ? 'Top picks tonight' : 'Top picks today'}</h2>
    <ol class="spot-rail">${top.map(({ sp, live }) => `<li class="spot-card k-${sp.kind}">
      <div class="spot-art">${artFor(sp)}<span class="live l-${live.state}">${esc(live.label)}</span></div>
      <div class="spot-body">
        <p class="spot-venue">${esc(sp.venueObj.name)} · ${esc(sp.venueObj.areaObj.short)}</p>
        <h3><a class="stretch" href="#/s/${sp.id}">${esc(sp.title)}</a></h3>
        <p class="spot-price"><b>${esc(sp.priceShow.main)}</b> <small>${esc(sp.priceShow.sub)}</small><span class="spot-score">${sp.value.score}</span></p>
      </div></li>`).join('')}</ol>
  </section>`;
}

// ── What's new + install banners ──────────────────────────────────
const lastVisit = (() => {
  const prev = store.get('lastVisit', null);
  const today = sastNow().date;
  if (prev !== today) { store.set('prevVisit', prev); store.set('lastVisit', today); }
  return store.get('prevVisit', null);
})();
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (currentView() === 'discover') renderDiscover(true); });

function whatsNew() {
  if (!lastVisit || store.get('newSeen', null) === now.date) return null;
  const launch = (DB.changelog || []).map((c) => c.date).sort()[0] || '0000';
  const fresh = DB.specials.filter((s) => s.added && s.added > lastVisit && s.added > launch && s.region === F.region).length;
  const ended = DB.archived.filter((a) => a.until && a.until >= lastVisit).length;
  if (!fresh && !ended) return null;
  return { fresh, ended, days: Math.max(1, daysBetween(lastVisit, now.date)) };
}

function banners() {
  const out = [];
  const wn = whatsNew();
  if (wn) out.push(`<div class="banner new" role="status"><span class="b-ico">✦</span><p><b>Since your last visit:</b> ${wn.fresh ? `${wn.fresh} new special${wn.fresh === 1 ? '' : 's'}` : ''}${wn.fresh && wn.ended ? ', ' : ''}${wn.ended ? `${wn.ended} ended` : ''}.</p>${wn.fresh ? `<button type="button" class="btn sm" data-bn="new" data-days="${wn.days}">Show me</button>` : ''}<button type="button" class="x" data-bn="close-new" aria-label="Dismiss">×</button></div>`);
  if (!isStandalone() && !store.get('installDismissed', false) && (isIOS() || installEvt)) {
    out.push(`<div class="banner install"><img src="/apple-touch-icon.png" alt="" width="40" height="40"/><p><b>Put Smaak on your home screen.</b> ${isIOS() && !installEvt ? `Tap <span class="ios-share" aria-label="Share">${ui.share}</span> then “Add to Home Screen”.` : 'One tap, opens like an app.'}</p>${installEvt ? '<button type="button" class="btn sm" data-bn="install">Install</button>' : ''}<button type="button" class="x" data-bn="close-install" aria-label="Dismiss">×</button></div>`);
  }
  return out.length ? `<div class="banners">${out.join('')}</div>` : '';
}

function wireBanners() {
  app.querySelectorAll('[data-bn]').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.bn;
    if (k === 'close-new') { store.set('newSeen', now.date); return renderDiscover(true); }
    if (k === 'close-install') { store.set('installDismissed', true); return renderDiscover(true); }
    if (k === 'install' && installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; return renderDiscover(true); }
    if (k === 'new') { store.set('newSeen', now.date); F = { ...defaultFilters(), region: F.region, preset: 'new', when: 'any', newWithin: +b.dataset.days, sort: 'new' }; return rerender(); }
  }));
}

// ── Live updates: notice new data while the app is open ───────────
let builtAt = null;
async function checkForUpdate() {
  try {
    const r = await fetch('/data.json', { cache: 'no-cache', method: 'GET' });
    if (!r.ok) return;
    const d = await r.json();
    if (builtAt && d.builtAt !== builtAt) showUpdateToast();
  } catch { /* offline */ }
}
function showUpdateToast() {
  if ($('#upd')) return;
  const el = document.createElement('div');
  el.id = 'upd'; el.className = 'update-toast'; el.setAttribute('role', 'status');
  el.innerHTML = '<span class="pulse" aria-hidden="true"></span><p><b>Fresh specials just landed.</b></p><button type="button" class="btn sm">Refresh</button>';
  el.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
}

function resultHeading(n, when, date) {
  const regionName = DB.regions.find((r) => r.id === F.region).name;
  const label = { now: 'On right now', under100: 'Under R100 a head', date: 'Date-night deals', hh: 'Happy hours', combo: 'Food and drink together', steak: 'Steak for less', wine: 'Wine-farm specials', weekend: 'Best value this weekend', ending: 'Ending in the next two weeks', new: 'Added this week', 'near-su': 'Near Stellenbosch University', 'near-uct': 'Near UCT' }[F.preset];
  if (label) return label;
  if (when === 'any') return `Specials in ${regionName}`;
  if (date === now.date) return `Today in ${regionName}`;
  return `${DAY_NAMES[dayOf(date)]} ${fmtDate(date)} in ${regionName}`;
}

function groupedRows(results, date) {
  if (date !== now.date || F.sort !== 'value') return `<ol class="rows">${results.map((r) => renderRow(r, { saved, now })).join('')}</ol>`;
  const groups = [
    ['On now', results.filter((r) => ['now', 'ending', 'allday'].includes(r.live?.state))],
    ['Later today', results.filter((r) => r.live?.state === 'later')],
    ['Finished for today', results.filter((r) => r.live?.state === 'ended')],
    ['Not running today', results.filter((r) => r.live?.state === 'holiday')],
  ].filter(([, l]) => l.length);
  return groups.map(([title, list], i) => `
    <h2 class="group">${title} <small>${list.length}</small></h2>
    ${title === 'Finished for today' || title === 'Not running today' ? `<details class="later"${i === 0 ? ' open' : ''}><summary>Show ${list.length}</summary><ol class="rows dim">${list.map((r) => renderRow(r, { saved, now })).join('')}</ol></details>` : `<ol class="rows">${list.map((r) => renderRow(r, { saved, now })).join('')}</ol>`}`).join('');
}

function emptyState() {
  return `<div class="empty"><h2>Nothing matches – yet.</h2><p>Try another day, widen the area, or loosen the budget. We only list specials we can source, so some evenings are quieter than others.</p><button type="button" class="btn" id="reset">Clear all filters</button></div>`;
}

function wireRows(root) {
  root.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.closest('[data-save]')) return;
    location.hash = `#/s/${el.dataset.open}`;
  }));
  root.querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); toggleSave(b.dataset.save, b); }));
}

function toggleSave(id, btn) {
  if (saved.has(id)) { saved.delete(id); toast('Removed from saved'); } else { saved.add(id); toast('Saved – find it under Saved'); }
  store.set('saved', [...saved]);
  document.querySelectorAll(`[data-save="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', String(saved.has(id))));
  if (currentView() === 'saved') renderSaved();
}

// ── Filters sheet ─────────────────────────────────────────────────
function openFilters() {
  const areas = DB.areas.filter((a) => a.region === F.region);
  sheet.innerHTML = `
  <div class="sheet-inner filters">
    <header class="sheet-head"><h2 id="sheet-title">Filters</h2><button type="button" class="icon" data-close aria-label="Close">${ui.close}</button></header>
    <div class="sheet-body">
      <fieldset><legend>What</legend><div class="chips wrap">
        ${[['food', 'Food'], ['drink', 'Drinks'], ['combo', 'Food + drink'], ['experience', 'Experiences']].map(([k, l]) => `<button type="button" class="chip${F.kinds.has(k) ? ' on' : ''}" data-kind="${k}">${l}</button>`).join('')}
      </div></fieldset>
      <fieldset><legend>Craving</legend><div class="chips wrap">
        ${CATEGORIES.map((c) => `<button type="button" class="chip${F.cats.has(c.id) ? ' on' : ''}" data-cat="${c.id}">${esc(c.label)}</button>`).join('')}
      </div></fieldset>
      <fieldset><legend>Budget per person <output id="ppout">${F.maxPP ? `up to R${F.maxPP}` : 'any'}</output></legend>
        <input type="range" id="pp" min="0" max="12" step="1" value="${ppToStep(F.maxPP)}" aria-label="Maximum per person" />
        <p class="hint">Only specials with a published price count here. “2-for-1” and “% off” deals without a listed price are left out.</p>
      </fieldset>
      <fieldset><legend>Neighbourhood</legend><div class="chips wrap">
        ${areas.map((a) => `<button type="button" class="chip${F.areas.has(a.id) ? ' on' : ''}" data-farea="${a.id}">${esc(a.name)}</button>`).join('')}
      </div></fieldset>
      <fieldset><legend>Who's going</legend><div class="chips wrap">
        ${[['students', 'Students'], ['pensioners', 'Pensioners'], ['kids', 'Kids & families']].map(([k, l]) => `<button type="button" class="chip${F.elig.has(k) ? ' on' : ''}" data-elig="${k}">${l}</button>`).join('')}
      </div>
      <label class="toggle"><input type="checkbox" id="hideapp" ${F.hideApp ? 'checked' : ''}/> Hide deals that need a loyalty app</label></fieldset>
      <fieldset><legend>How sure do you want to be?</legend>
        ${[['all', 'Show everything (clearly labelled)'], ['listed', 'Verified and recently listed only'], ['verified', 'Verified on the venue’s own site only']].map(([k, l]) => `<label class="radio"><input type="radio" name="minstatus" value="${k}" ${F.minStatus === k ? 'checked' : ''}/> ${l}</label>`).join('')}
      </fieldset>
      <fieldset><legend>Distance</legend>
        <button type="button" class="btn ghost" id="locate">${ui.locate} ${F.near && F.nearLabel === 'you' ? 'Using your location' : 'Sort by distance from me'}</button>
        ${F.near ? `<button type="button" class="btn ghost" id="unlocate">Stop using location</button>` : ''}
      </fieldset>
    </div>
    <footer class="sheet-foot"><button type="button" class="btn ghost" id="freset">Reset</button><button type="button" class="btn" data-close id="fapply">Show results</button></footer>
  </div>`;
  showSheet();
  const upd = () => { F.preset = null; const n = applyFilters(DB.specials, F, { now, holidays: DB.publicHolidays }).results.length; $('#fapply').textContent = `Show ${n} result${n === 1 ? '' : 's'}`; };
  const tog = (set, key) => (b) => b.addEventListener('click', () => { set.has(b.dataset[key]) ? set.delete(b.dataset[key]) : set.add(b.dataset[key]); b.classList.toggle('on'); upd(); });
  sheet.querySelectorAll('[data-kind]').forEach(tog(F.kinds, 'kind'));
  sheet.querySelectorAll('[data-cat]').forEach(tog(F.cats, 'cat'));
  sheet.querySelectorAll('[data-farea]').forEach(tog(F.areas, 'farea'));
  sheet.querySelectorAll('[data-elig]').forEach(tog(F.elig, 'elig'));
  $('#pp').addEventListener('input', (e) => { F.maxPP = stepToPP(Number(e.target.value)); $('#ppout').textContent = F.maxPP ? `up to R${F.maxPP}` : 'any'; upd(); });
  $('#hideapp').addEventListener('change', (e) => { F.hideApp = e.target.checked; upd(); });
  sheet.querySelectorAll('[name=minstatus]').forEach((r) => r.addEventListener('change', (e) => { F.minStatus = e.target.value; upd(); }));
  $('#locate').addEventListener('click', () => locateMe(true));
  $('#unlocate')?.addEventListener('click', () => { F.near = null; F.nearLabel = ''; F.nearKm = null; if (F.sort === 'distance') F.sort = 'value'; closeSheet(); rerender(); });
  $('#freset').addEventListener('click', () => { const r = F.region; F = { ...defaultFilters(), region: r }; closeSheet(); rerender(); });
  sheet.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { closeSheet(); rerender(); }));
  upd();
}

const PP_STEPS = [null, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000];
const ppToStep = (v) => Math.max(0, PP_STEPS.indexOf(v));
const stepToPP = (i) => PP_STEPS[i];

function locateMe(fromSheet = false) {
  if (!navigator.geolocation) return toast('Location isn’t available on this device');
  toast('Finding you…');
  navigator.geolocation.getCurrentPosition((pos) => {
    const here = [pos.coords.latitude, pos.coords.longitude];
    const regionCentre = DB.regions.find((r) => r.id === F.region).centre;
    if (haversineKm(here, regionCentre) > 60) toast(`You seem to be far from ${DB.regions.find((r) => r.id === F.region).name}; distances may be large`);
    F.near = here; F.nearLabel = 'you'; F.nearKm = null; F.sort = 'distance';
    if (fromSheet) closeSheet();
    rerender();
  }, () => toast('We couldn’t get your location'), { enableHighAccuracy: false, timeout: 8000 });
}

// ── Detail sheet ──────────────────────────────────────────────────
function openSpecial(id) {
  const sp = DB.specials.find((s) => s.id === id);
  if (!sp) {
    const old = DB.archived.find((a) => a.id === id);
    sheet.innerHTML = `<div class="sheet-inner"><header class="sheet-head"><h2 id="sheet-title">${old ? esc(old.title) : 'Special not found'}</h2><button type="button" class="icon" data-close aria-label="Close">${ui.close}</button></header><div class="sheet-body"><p>${old ? `This special ended on ${fmtDate(old.until, { day: 'numeric', month: 'long', year: 'numeric' })} and is no longer listed.` : 'This special is no longer in our listings. It may have ended or been removed after a check.'}</p><a class="btn" href="#/">See what’s on today</a></div></div>`;
    showSheet();
    sheet.querySelector('[data-close]').addEventListener('click', () => { location.hash = '#/'; });
    return;
  }
  const others = DB.specials.filter((s) => s.venue === sp.venue && s.id !== sp.id);
  sheet.innerHTML = renderDetail(sp, { now, holidays: DB.publicHolidays, saved, others, F });
  showSheet();
  document.title = `${sp.title} – ${sp.venueObj.name} | Smaak`;
  sheet.querySelector('[data-close]').addEventListener('click', () => history.length > 1 && document.referrer !== '' ? history.back() : (location.hash = '#/'));
  sheet.querySelector('[data-save]')?.addEventListener('click', (e) => toggleSave(sp.id, e.currentTarget));
  sheet.querySelector('[data-share]')?.addEventListener('click', () => share(sp));
  sheet.querySelector('[data-ics]')?.addEventListener('click', () => downloadIcs(sp));
  wireRows(sheet);
  sheet.querySelector('.sheet-inner')?.focus();
}

function showSheet() {
  sheet.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { sheet.classList.add('open'); scrim.classList.add('open'); });
  document.body.classList.add('locked');
}

function closeSheet(fromRoute = false) {
  sheet.classList.remove('open'); scrim.classList.remove('open');
  document.body.classList.remove('locked');
  document.title = 'Smaak — food & drink specials in Cape Town and Stellenbosch';
  setTimeout(() => { if (!sheet.classList.contains('open')) { sheet.hidden = true; scrim.hidden = true; } }, 220);
  if (!fromRoute && location.hash.startsWith('#/s/')) history.replaceState(null, '', '#/');
}

async function share(sp) {
  const url = `${location.origin}/#/s/${sp.id}`;
  const text = `${sp.title} at ${sp.venueObj.name}${sp.venueObj.branch ? ` (${sp.venueObj.branch})` : ''}`;
  if (navigator.share) { try { await navigator.share({ title: sp.title, text, url }); return; } catch { /* cancelled */ return; } }
  try { await navigator.clipboard.writeText(`${text} – ${url}`); toast('Link copied'); } catch { prompt('Copy this link', url); }
}

function downloadIcs(sp) {
  const date = sp._nextDate;
  if (!date) return toast('No upcoming date found');
  const ymd = date.replace(/-/g, '');
  const t = (hhmm, fb) => (hhmm || fb).replace(':', '') + '00';
  const start = t(sp.from, '12:00');
  const end = sp.to && sp.to !== '24:00' ? t(sp.to) : String(Math.min(Number(start.slice(0, 2)) + 2, 23)).padStart(2, '0') + start.slice(2);
  const loc = `${sp.venueObj.name}, ${sp.venueObj.addr}`.replace(/[,;]/g, (m) => '\\' + m);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smaak//Specials//EN', 'BEGIN:VEVENT', `UID:${sp.id}-${ymd}@smaak`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=Africa/Johannesburg:${ymd}T${start}`, `DTEND;TZID=Africa/Johannesburg:${ymd}T${end}`, `SUMMARY:${sp.title.replace(/[,;]/g, (m) => '\\' + m)}`, `LOCATION:${loc}`, `DESCRIPTION:${(sp.desc + ' Confirm with the venue before you go.').replace(/[,;]/g, (m) => '\\' + m)}`, `URL:${location.origin}/#/s/${sp.id}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `${sp.id}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ── Map view ──────────────────────────────────────────────────────
async function drawMap(list, elId, opts = {}) {
  try {
    mapMod = mapMod || (await import('./ui/map.js'));
    const region = DB.regions.find((r) => r.id === F.region);
    const focus = F.areas.size === 1 ? DB.areas.find((a) => F.areas.has(a.id)) : null;
    mapMod.draw(elId, list, { centre: focus?.centre || region.centre, zoom: focus ? 14 : region.zoom, near: F.near, onOpen: (id) => { location.hash = `#/s/${id}`; }, ...opts });
  } catch (e) {
    const el = document.getElementById(elId);
    if (el) el.innerHTML = '<p class="map-fail">The map couldn’t load. The list still works.</p>';
  }
}

function renderMapView() {
  app.dataset.view = 'map';
  const { results } = applyFilters(DB.specials, F, { now, holidays: DB.publicHolidays });
  const days = upcomingDays(now.date);
  app.innerHTML = `
  <div class="mapview">
    <h1 class="vh">Map of specials</h1>
    <div class="mapbar">
      <div class="days compact" role="tablist" aria-label="Day">
        ${days.slice(0, 4).map((d, i) => `<button role="tab" type="button" data-when="${i === 0 ? 'today' : d.date}" aria-selected="${(i === 0 && F.when === 'today') || F.when === d.date}">${d.label}</button>`).join('')}
        <button role="tab" type="button" data-when="any" aria-selected="${F.when === 'any'}">Any day</button>
      </div>
      <button type="button" class="btn-filter" id="openfilters" aria-label="Filters${activeFilterCount() ? ` (${activeFilterCount()} on)` : ''}">${ui.filter}<span>Filters</span>${activeFilterCount() ? `<b>${activeFilterCount()}</b>` : ''}</button>
    </div>
    ${F.q || F.preset ? `<button type="button" class="mapq" id="mapq">${esc(F.q ? `“${F.q}”` : PRESETS[F.region].find((p) => p.id === F.preset)?.label || '')} <span aria-hidden="true">×</span><span class="sr">Clear</span></button>` : ''}
    <div id="bigmap" class="map big"></div>
    <p class="maplegend"><span class="pin-key"></span> exact address &nbsp; <span class="pin-key approx"></span> approximate (neighbourhood) · ${results.length} specials</p>
  </div>`;
  app.querySelectorAll('[data-when]').forEach((b) => b.addEventListener('click', () => { F.when = b.dataset.when; F.onlyNow = false; renderMapView(); }));
  $('#openfilters').addEventListener('click', openFilters);
  $('#mapq')?.addEventListener('click', () => { const r = F.region; F = { ...defaultFilters(), region: r }; renderMapView(); });
  drawMap(results.map((r) => r.sp), 'bigmap', { big: true });
}

// ── Planner ───────────────────────────────────────────────────────
function renderPlan() {
  app.dataset.view = 'plan';
  const regionName = DB.regions.find((r) => r.id === F.region).name;
  const days = upcomingDays(now.date);
  const date = planState.when === 'today' ? now.date : planState.when === 'any' ? null : planState.when;
  const list = plan(DB.specials, { region: F.region, people: planState.people, budget: planState.budget, date, holidays: DB.publicHolidays, areas: F.areas, kind: planState.kind });
  app.innerHTML = `
  <div class="page plan">
    <p class="eyebrow">Planner · ${esc(regionName)}</p>
    <h1 class="headline">What can <span class="num">${planState.people}</span> ${planState.people === 1 ? 'person' : 'people'} get for <span class="num">R${planState.budget}</span>?</h1>
    <div class="planform">
      <div class="stepper"><span>People</span><button type="button" data-p="-1" aria-label="Fewer people">−</button><output>${planState.people}</output><button type="button" data-p="1" aria-label="More people">+</button></div>
      <label class="budget"><span>Total budget</span><span class="rand">R<input id="budget" type="number" inputmode="numeric" min="50" step="50" value="${planState.budget}" aria-label="Total budget in rand"/></span></label>
      <label><span>When</span><select id="pwhen"><option value="today"${planState.when === 'today' ? ' selected' : ''}>Today</option>${days.slice(1).map((d) => `<option value="${d.date}"${planState.when === d.date ? ' selected' : ''}>${d.label} ${fmtDate(d.date)}</option>`).join('')}<option value="any"${planState.when === 'any' ? ' selected' : ''}>Any day</option></select></label>
      <label><span>Type</span><select id="pkind"><option value="food"${planState.kind === 'food' ? ' selected' : ''}>Meals</option><option value="any"${planState.kind === 'any' ? ' selected' : ''}>Anything (incl. coffee & treats)</option><option value="experience"${planState.kind === 'experience' ? ' selected' : ''}>Experiences</option></select></label>
    </div>
    <p class="hint">We multiply bundles honestly: a “for two” deal for four people counts twice. Drinks-only deals, “from” prices and deals without a published price are left out, and the total excludes extra drinks and tips.</p>
    <h2 class="vh">Matching specials</h2>
    ${list.length ? `<ol class="rows plan-rows">${list.map((p) => renderRow({ sp: p.sp, live: null }, { saved, now, plan: p, people: planState.people })).join('')}</ol>` : `<div class="empty"><h2>Nothing fits that budget${date ? ' on that day' : ''}.</h2><p>Try a bigger budget, fewer people or “Any day”.</p></div>`}
  </div>`;
  app.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { planState.people = Math.max(1, Math.min(20, planState.people + Number(b.dataset.p))); renderPlan(); }));
  $('#budget').addEventListener('change', (e) => { planState.budget = Math.max(0, Number(e.target.value) || 0); renderPlan(); });
  $('#pwhen').addEventListener('change', (e) => { planState.when = e.target.value; renderPlan(); });
  $('#pkind').addEventListener('change', (e) => { planState.kind = e.target.value; renderPlan(); });
  wireRows(app);
}

// ── Saved ─────────────────────────────────────────────────────────
function renderSaved() {
  app.dataset.view = 'saved';
  const ids = [...saved];
  const active = ids.map((id) => DB.specials.find((s) => s.id === id)).filter(Boolean);
  const gone = ids.filter((id) => !DB.specials.some((s) => s.id === id));
  app.innerHTML = `
  <div class="page">
    <p class="eyebrow">Saved on this device</p>
    <h1 class="headline">Your shortlist</h1>
    ${active.length ? `<ol class="rows">${active.map((sp) => renderRow({ sp, live: null }, { saved, now, showRegion: true })).join('')}</ol>` : '<div class="empty"><h2>Nothing saved yet.</h2><p>Tap the heart on any special to keep it here. Saved specials stay on this device only – no account needed.</p><a class="btn" href="#/">Find something</a></div>'}
    ${gone.length ? `<p class="hint">${gone.length} saved special${gone.length > 1 ? 's have' : ' has'} ended or been removed since you saved ${gone.length > 1 ? 'them' : 'it'}. <button type="button" class="linkish" id="cleargone">Remove from list</button></p>` : ''}
  </div>`;
  wireRows(app);
  $('#cleargone')?.addEventListener('click', () => { gone.forEach((id) => saved.delete(id)); store.set('saved', [...saved]); renderSaved(); });
}

// ── Updates & freshness ───────────────────────────────────────────
function renderUpdates() {
  app.dataset.view = 'updates';
  const all = DB.specials;
  const count = (st, region) => all.filter((s) => s.fresh.status === st && (!region || s.region === region)).length;
  const ending = all.filter((s) => s.until && s.until >= now.date && daysBetween(now.date, s.until) <= 14).sort((a, b) => a.until.localeCompare(b.until));
  const recent = all.filter((s) => s.added && daysBetween(s.added, now.date) <= 7);
  const age = daysBetween(DB.dataDate, now.date);
  app.innerHTML = `
  <div class="page updates">
    <p class="eyebrow">Freshness</p>
    <h1 class="headline">Data last updated ${age === 0 ? 'today' : age === 1 ? 'yesterday' : `${age} days ago`}</h1>
    <p class="lede">Database release: ${fmtDate(DB.dataDate, { day: 'numeric', month: 'long', year: 'numeric' })}. Expired specials disappear automatically on their end date, even between updates.</p>
    <div class="fresh-cards">${DB.regions.map((r) => { const n = all.filter((x) => x.region === r.id).length; const parts = [['verified', count('verified', r.id)], ['listed', count('listed', r.id)], ['check', count('check', r.id)]]; return `<section class="fresh-card" aria-label="${esc(r.name)}">
      <div class="fc-head"><h2>${esc(r.name)}</h2><span>${n} active specials</span></div>
      <div class="stack" aria-hidden="true">${parts.filter(([, c]) => c).map(([k, c]) => `<i class="sk-${k}" style="flex:${c}"></i>`).join('')}</div>
      <ul class="legend">${parts.map(([k, c]) => `<li><i class="sk-${k}"></i>${esc(STATUS[k].short)} <b>${c}</b></li>`).join('')}</ul>
    </section>`; }).join('')}</div>
    <p class="hint"><a href="#/about">What these labels mean</a></p>

    <h2 class="group">Ending within two weeks <small>${ending.length}</small></h2>
    ${ending.length ? `<ol class="rows">${ending.map((sp) => renderRow({ sp, live: null }, { saved, now, showRegion: true })).join('')}</ol>` : '<p class="hint">Nothing ending soon.</p>'}

    <h2 class="group">Added in the last 7 days <small>${recent.length}</small></h2>
    <p class="hint">${recent.length} new specials across both regions. Browse them with the “New this week” shortcut on Discover.</p>

    <h2 class="group">Change log</h2>
    ${DB.changelog.length ? `<ol class="changelog">${[...DB.changelog].reverse().map((c) => `<li><time>${fmtDate(c.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time><div><b>${esc(c.summary)}</b>${c.items?.length ? `<ul>${c.items.slice(0, 30).map((i) => `<li>${esc(i)}</li>`).join('')}${c.items.length > 30 ? `<li>…and ${c.items.length - 30} more</li>` : ''}</ul>` : ''}</div></li>`).join('')}</ol>` : '<p class="hint">No changes recorded yet.</p>'}
    ${DB.archived.length ? `<h2 class="group">Recently ended <small>${DB.archived.length}</small></h2><ul class="ended">${DB.archived.slice(-20).reverse().map((a) => `<li>${esc(a.title)} <small>ended ${fmtDate(a.until)}</small></li>`).join('')}</ul>` : ''}
  </div>`;
  wireRows(app);
}

function renderAbout() {
  app.dataset.view = 'about';
  app.innerHTML = `
  <article class="page prose">
    <p class="eyebrow">How Smaak works</p>
    <h1 class="headline">Honest specials, ranked by real value.</h1>
    <p class="lede">Smaak lists food and drink specials across Greater Cape Town and Stellenbosch. Every listing links to where we found it and says how recently it was checked.</p>

    <h2>How sure are we?</h2>
    <dl class="statuses">
      ${Object.entries(STATUS).map(([k, s]) => `<div><dt>${statusChip(k)}</dt><dd>${esc(s.explain)}</dd></div>`).join('')}
    </dl>
    <p>Labels age on their own: a special verified today becomes “recently listed” after 30 days and “check before you go” after 60, unless it is checked again. When sources disagree, we show the venue’s own price and say so.</p>

    <h2>The value score</h2>
    <p>Each special gets a score out of 100 from three parts. You can see the breakdown on every special.</p>
    <ul>
      <li><b>Price (40%)</b> – what you actually pay per person. R40 scores about 100, R200 about 68, R1,000 about 37. A bundle for two is divided by two.</li>
      <li><b>Deal strength (35%)</b> – evidence of a real saving: a published discount, a 2-for-1 (worth 50% only if you buy two), or how much a fixed-price bundle includes. Free extras count, but we never pretend a free dessert makes a meal cost R0.</li>
      <li><b>Certainty (25%)</b> – how recently it was confirmed, minus hoops: loyalty apps, minimum spends, compulsory bookings, or unconfirmed branches.</li>
    </ul>
    <p>Specials with no published price can’t score on price, so they are capped below the top. “Under R100” means the published price per person, not the price after conditions you might miss.</p>

    <h2>Where the information comes from</h2>
    <p>Venue websites, menus and booking pages first; then specials directories and local food publications that date their listings. A national chain promotion is only listed for a branch when a source names that branch.</p>

    <h2>What we don’t do</h2>
    <ul>
      <li>No paid placement. Rankings come only from the score above.</li>
      <li>No invented prices, savings or dates. Unknowns are shown as unknown.</li>
      <li>No tracking. Saved specials stay in your browser.</li>
    </ul>

    <h2>Public holidays</h2>
    <p>Specials that exclude public holidays are automatically marked as not running on South African public holidays.</p>

    <h2>Map pins</h2>
    <p>Solid pins sit on the venue’s street address. Hollow pins are placed in the right neighbourhood but not on the exact spot.</p>

    <h2>Spotted something wrong?</h2>
    <p>Specials change fast. Always confirm with the venue before you go, especially for “check before you go” listings.</p>
    <p class="hint">Map data © OpenStreetMap contributors, tiles © CARTO.</p>
  </article>`;
}

function renderVenuePage(id) {
  app.dataset.view = 'venue';
  const v = DB.venueById[id];
  if (!v) { app.innerHTML = '<div class="empty"><h2>Venue not found.</h2><a class="btn" href="#/">Back to specials</a></div>'; return; }
  if (v.region !== F.region) { F.region = v.region; syncRegionButtons(); }
  const list = DB.specials.filter((s) => s.venue === id);
  app.innerHTML = renderVenue(v, list, { saved, now, holidays: DB.publicHolidays });
  wireRows(app);
  drawMap(list, 'venuemap', { zoom: 15, centre: v.geo, single: true });
}

// ── Utilities ─────────────────────────────────────────────────────
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}

export { money };
boot();
