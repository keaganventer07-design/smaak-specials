import '@fontsource-variable/inter';
import './styles.css';
import { sastNow, sastFromMs, DAY_NAMES, daysBetween, fmtDate, fmtMin, addDays, dayOf } from './lib/time.js';
import { enrich, applyFilters, sortResults, CATEGORIES, upcomingDays, plan, haversineKm } from './lib/query.js';
import { renderRow, renderDetail, renderVenue, esc, statusChip, money, shareData, siteOrigin } from './ui/render.js';
import { weekPool, compose, renderBlocks, fits } from './ui/issue.js';
import { ui } from './ui/icons.js';
import { STATUS } from './lib/value.js';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const sheet = $('#sheet');
const scrim = $('#scrim');
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('smaak:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('smaak:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

let DB = null;
let now = sastNow();
const saved = new Set(store.get('saved', []));

// Where you're looking and what you can spend. Shared by every page.
const SCOPES = [['all', 'All'], ['cape-town', 'Cape Town'], ['stellenbosch', 'Stellenbosch'], ['garden-route', 'Garden Route']];
let scope = SCOPES.some(([id]) => id === store.get('scope', 'all')) ? store.get('scope', 'all') : 'all';
let subArea = '';
let budget = null; // rand per person; null means no limit
const BMIN = 20;
const BMAX = 200;

const defaultFilters = () => ({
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
});
let F = defaultFilters();
let mapMod = null;
let planState = { people: 4, budget: 500, when: 'today', kind: 'food' };
let builtAt = null;

// ── Boot ───────────────────────────────────────────────────────────
// A photo that fails to load leaves its type block behind (or, on a detail cover, nothing).
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.closest('.ph')) return;
  const fig = img.closest('.ph');
  if (fig.classList.contains('d-ph')) fig.remove(); else img.remove();
}, true);

async function boot() {
  app.innerHTML = '<div class="loading"><p class="brand">Smaak<span class="brand-dot">.</span></p><p>Loading this week’s specials</p></div>';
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
    app.innerHTML = '<div class="page empty"><h2>The specials didn’t load.</h2><p>Check your connection and <a href="">try again</a>.</p></div>';
    return;
  }
  wireChrome();
  route();
  window.addEventListener('hashchange', () => route(true));
  setInterval(checkForUpdate, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate(); });
  // Keep "on now" honest while the page stays open.
  setInterval(() => {
    const n = sastNow();
    if (n.minutes === now.minutes) return;
    const newDay = n.date !== now.date;
    now = n;
    if (!sheet.hidden) return;
    const v = currentView();
    if (v === 'index') renderIndex(true);
    else if (v === 'issue' && (newDay || n.minutes % 10 === 0)) newDay ? renderIssue(true) : renderFeed({ keep: true });
  }, 60000);
}

function currentView() {
  const h = location.hash.replace(/^#\/?/, '');
  return h.split('/')[0] || 'issue';
}

function wireChrome() {
  $('#top').insertAdjacentHTML('beforeend', `<button type="button" class="top-share" data-share-page aria-label="Share this page">${ui.share}<span>Share</span></button>`);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-share-page]')) return;
    e.preventDefault();
    shareLink(pageShareData());
  });
  scrim.addEventListener('click', () => (sheet.querySelector('.detail') ? closeDetail() : closeFilters()));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || sheet.hidden) return;
    sheet.querySelector('.detail') ? closeDetail() : closeFilters();
  });
}

// ── Routing ────────────────────────────────────────────────────────
let lastPage = '#/';
let sheetFromPage = false;

function route(soft = false) {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const view = parts[0] || 'issue';
  const navKey = view === 's' || view === 'v' ? (lastPage.replace(/^#\/?/, '').split('/')[0] || 'issue') : view;
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === navKey));
  if (view === 's' && parts[1]) {
    sheetFromPage = !!app.dataset.view && soft;
    if (!app.dataset.view) renderIssue();
    openSpecial(parts[1]);
    return;
  }
  if (!sheet.hidden) closeSheet();
  lastPage = location.hash || '#/';
  const same = app.dataset.view === (view === 'v' ? 'venue' : view);
  document.body.dataset.view = view;
  if (view === 'index') return renderIndex(soft && same);
  if (view === 'map') return renderMapView();
  if (view === 'plan') return renderPlan();
  if (view === 'saved') return renderSaved();
  if (view === 'updates') return renderUpdates();
  if (view === 'about') return renderAbout();
  if (view === 'v' && parts[1]) return renderVenuePage(parts[1]);
  document.body.dataset.view = 'issue';
  return renderIssue(soft && same);
}

function setPage(view, title) {
  app.dataset.view = view;
  document.title = title ? `${title} | Smaak` : 'Smaak — this week’s food specials in Cape Town, Stellenbosch and the Garden Route';
}

function keepScroll(soft, fn) {
  const y = soft ? window.scrollY : 0;
  fn();
  window.scrollTo(0, y);
}

// ── Shared pieces: area tabs and the budget slider ─────────────────
const regionName = (id) => DB.regions.find((r) => r.id === id)?.name || '';
const inRegion = (id) => (id === 'garden-route' ? 'the Garden Route' : regionName(id));
const areaName = (id) => DB.areas.find((a) => a.id === id)?.short || '';
function scopeText() {
  if (subArea) return ` in ${areaName(subArea)}`;
  return scope === 'all' ? '' : ` ${scope === 'garden-route' ? 'on' : 'in'} ${inRegion(scope)}`;
}

function areaBar() {
  const counts = {};
  for (const sp of DB.specials) counts[sp.area] = (counts[sp.area] || 0) + 1;
  const subs = scope === 'all' ? [] : DB.areas.filter((a) => a.region === scope && counts[a.id]);
  return `
  <div class="areabar"><div class="areabar-in">
    <div class="tabs" role="group" aria-label="Area">${SCOPES.map(([id, l]) => `<button type="button" data-scope="${id}" aria-pressed="${scope === id}">${l}</button>`).join('')}</div>
    <button type="button" class="bpill" data-jump${budget == null ? ' hidden' : ''} aria-label="Budget up to R${budget ?? ''} per person. Change it.">${budget == null ? '' : `<small>Max</small>R${budget}`}</button>
  </div></div>
  ${subs.length ? `<div class="subtabs-wrap"><div class="subtabs" role="group" aria-label="Neighbourhood">
    <button type="button" data-sub="" aria-pressed="${!subArea}">All of ${esc(inRegion(scope))}</button>
    ${subs.map((a) => `<button type="button" data-sub="${a.id}" aria-pressed="${subArea === a.id}" title="${esc(a.name)}">${esc(a.short)}</button>`).join('')}
  </div></div>` : ''}`;
}

function wireAreaBar(after, onPill) {
  app.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', () => {
    if (scope === b.dataset.scope) return;
    scope = b.dataset.scope; subArea = ''; store.set('scope', scope);
    after();
  }));
  app.querySelectorAll('[data-sub]').forEach((b) => b.addEventListener('click', () => {
    if (subArea === b.dataset.sub) return;
    subArea = b.dataset.sub;
    after();
  }));
  app.querySelector('[data-jump]')?.addEventListener('click', onPill);
  const sel = app.querySelector('.subtabs [aria-pressed="true"]');
  const row = sel?.parentElement;
  if (row && sel.offsetLeft + sel.offsetWidth > row.clientWidth) row.scrollLeft = sel.offsetLeft - 20;
}

function syncPill() {
  const p = app.querySelector('[data-jump]');
  if (!p) return;
  p.hidden = budget == null;
  p.innerHTML = budget == null ? '' : `<small>Max</small>R${budget}`;
  p.setAttribute('aria-label', `Budget up to R${budget ?? ''} per person. Change it.`);
}

const pOf = (v) => ((v - BMIN) / (BMAX - BMIN)).toFixed(4);
const budgetLabel = (v) => `<span class="cur">R</span>${v >= BMAX ? '200+' : v}`;
const budgetAria = (v) => (v >= BMAX ? 'R200 or more: no limit' : `Up to R${v} per person`);

function budgetHTML(id, compact = false) {
  const v = budget ?? BMAX;
  return `<div class="budget${compact ? ' compact' : ''}" style="--p:${pOf(v)}">
    <div class="budget-head">
      <label class="budget-q" for="${id}">What’s your budget?</label>
      <output class="budget-val" id="${id}-out" for="${id}">${budgetLabel(v)}</output>
    </div>
    <div class="budget-ctl">
      <input class="range" type="range" id="${id}" min="${BMIN}" max="${BMAX}" step="5" value="${v}" aria-valuetext="${budgetAria(v)}">
      <div class="scale" aria-hidden="true">${[20, 50, 100, 150].map((n) => `<span style="--p:${pOf(n)}">R${n}</span>`).join('')}<span>R200+</span></div>
    </div>
  </div>`;
}

function wireBudget(id, { onInput, onCommit }) {
  const input = document.getElementById(id);
  if (!input) return;
  const out = document.getElementById(`${id}-out`);
  const box = input.closest('.budget');
  const val = () => { const v = Number(input.value); return v >= BMAX ? null : v; };
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.innerHTML = budgetLabel(v);
    input.setAttribute('aria-valuetext', budgetAria(v));
    box.style.setProperty('--p', pOf(v));
    onInput?.(val());
  });
  input.addEventListener('change', () => onCommit?.(val()));
}

// ── The issue (home) ───────────────────────────────────────────────
let pool = [];

function renderIssue(soft = false) {
  setPage('issue');
  keepScroll(soft, () => {
    app.innerHTML = `
    <div class="issue-page">
      ${masthead()}
      ${banners()}
      ${areaBar()}
      <div class="budget-block">
        ${budgetHTML('budget')}
        <p class="budget-count" id="budget-count" aria-live="polite"></p>
        <p class="budget-note" id="budget-note"></p>
      </div>
      <div class="feed wrap" id="feed"></div>
      ${colophon()}
    </div>`;
    wireAreaBar(() => { renderIssue(true); toFeedTop(); }, () => { const r = $('#budget'); r.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'center' }); r.focus({ preventScroll: true }); });
    wireBanners();
    wireBudget('budget', {
      onInput: (b) => { budget = b; fadeOver(); syncCount(); syncPill(); },
      onCommit: (b) => { budget = b; syncPill(); renderFeed({ animate: true }); },
    });
    renderFeed();
  });
  if (!soft) reveal(app.querySelectorAll('.sec, .quote, .more, .colophon'));
}

function toFeedTop() {
  const bar = app.querySelector('.areabar');
  const top = bar ? bar.getBoundingClientRect().top + window.scrollY : 0;
  if (window.scrollY > top) window.scrollTo(0, top);
}

function renderFeed({ animate = false, keep = false } = {}) {
  const feed = $('#feed');
  if (!feed) return;
  pool = weekPool(DB, { scope, area: subArea, now });
  const { blocks } = compose(pool, { DB, budget, scope, area: subArea, now });
  const html = blocks[0]?.type === 'empty' ? emptyIssue() : renderBlocks(blocks, { saved, now, wide: scope === 'all' }) + moreLinks();
  const strips = keep ? [...feed.querySelectorAll('.strip')].map((s) => s.scrollLeft) : [];
  const apply = () => {
    feed.innerHTML = html;
    wireCards(feed);
    feed.querySelectorAll('[data-strip]').forEach((b) => b.addEventListener('click', () => {
      const s = b.closest('.sec').querySelector('.strip');
      s.scrollBy({ left: Number(b.dataset.strip) * s.clientWidth * 0.9, behavior: calm() ? 'auto' : 'smooth' });
    }));
    feed.querySelectorAll('.strip').forEach((s, i) => { if (strips[i]) s.scrollLeft = strips[i]; });
    $('#resetbudget')?.addEventListener('click', () => { budget = null; renderIssue(true); });
    $('#resetarea')?.addEventListener('click', () => { subArea = ''; renderIssue(true); });
  };
  syncCount();
  if (animate && !calm()) {
    feed.classList.add('swap');
    setTimeout(() => { apply(); requestAnimationFrame(() => feed.classList.remove('swap')); }, 180);
  } else apply();
}

function syncCount() {
  const n = pool.filter((x) => fits(x.sp, budget)).length;
  const c = $('#budget-count');
  if (c) c.innerHTML = budget == null ? `<b>${pool.length}</b> ${pool.length === 1 ? 'special' : 'specials'} this week${scopeText()}` : `<b>${n}</b> ${n === 1 ? 'special' : 'specials'} up to R${budget}${scopeText()}`;
  const note = $('#budget-note');
  if (note) {
    const unpriced = pool.filter((x) => x.cost == null).length;
    note.textContent = budget == null
      ? 'Prices are per person where the venue says how many a deal feeds.'
      : `Per person, from published prices.${unpriced ? ` ${unpriced} deal${unpriced === 1 ? '' : 's'} without a fixed price, like 2-for-1s, only show at R200+.` : ''}`;
  }
}

function fadeOver() {
  app.querySelectorAll('#feed [data-cost]').forEach((el) => {
    const c = el.dataset.cost;
    el.classList.toggle('over', budget != null && (c === '' || Number(c) > budget));
  });
}

function masthead() {
  const end = addDays(now.date, 6);
  const mA = fmtDate(now.date, { month: 'short' });
  const mB = fmtDate(end, { month: 'short' });
  const range = mA === mB ? `${+now.date.slice(8)}–${+end.slice(8)} ${mB}` : `${+now.date.slice(8)} ${mA} – ${+end.slice(8)} ${mB}`;
  const hols = Array.from({ length: 7 }, (_, i) => addDays(now.date, i)).filter((d) => DB.publicHolidays[d]);
  return `
  <header class="mast">
    <p class="mast-line kicker"><span>No. ${isoWeek(now.date)}</span><span>This week · ${range}</span></p>
    <div class="mast-row">
      <h1 class="mast-title">Smaak<span class="brand-dot">.</span></h1>
      <button type="button" class="mast-share" data-share-page aria-label="Share Smaak">${ui.share}<span>Share</span></button>
    </div>
    <p class="mast-dek">The week’s food and drink specials in Cape Town, Stellenbosch and the Garden Route, checked daily and ranked by value.</p>
    <p class="mast-foot kicker"><span>${esc(fmtDate(now.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><a href="#/updates">Updated ${esc(updatedText())}</a></p>
    ${hols.length ? `<p class="mast-note">${hols.map((d) => `<b>${d === now.date ? 'Today' : `${DAY_NAMES[dayOf(d)]} ${fmtDate(d, { day: 'numeric', month: 'long' })}`}</b> is ${esc(DB.publicHolidays[d])}`).join('. ')}. Specials that don’t run on public holidays are left out on ${hols.length > 1 ? 'those days' : 'that day'}.</p>` : ''}
  </header>`;
}

function isoWeek(date) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + 3);
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4, 12));
  return 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
}

function updatedText() {
  if (!builtAt) return fmtDate(DB.dataDate);
  const t = sastFromMs(Date.parse(builtAt));
  const d = daysBetween(t.date, now.date);
  return d === 0 ? `today, ${fmtMin(t.minutes)}` : d === 1 ? `yesterday, ${fmtMin(t.minutes)}` : fmtDate(t.date, { day: 'numeric', month: 'short' });
}

function moreLinks() {
  const all = DB.specials.filter((s) => scope === 'all' || s.region === scope).length;
  return `<nav class="more" aria-label="More from Smaak">
    <a href="#/index"><div><b>The index</b><span>All ${all} specials${scope === 'all' ? '' : ` ${scope === 'garden-route' ? 'on' : 'in'} ${esc(inRegion(scope))}`}, by day, with search and filters.</span></div>${ui.arrow}</a>
    <a href="#/plan"><div><b>Plan for a group</b><span>Say how many people and the total budget. We do the maths.</span></div>${ui.arrow}</a>
  </nav>`;
}

function emptyIssue() {
  if (budget != null) {
    return `<div class="empty-issue"><h2>Nothing up to R${budget} this week${esc(scopeText())}.</h2><p>Move the slider up, or switch to another area. We only list prices we can source.</p><button type="button" class="btn solid" id="resetbudget">Show every price</button></div>`;
  }
  return `<div class="empty-issue"><h2>Nothing listed${esc(scopeText())} this week.</h2><p>Some neighbourhoods are quiet. Try the whole region.</p>${subArea ? '<button type="button" class="btn solid" id="resetarea">Show the whole region</button>' : ''}</div>`;
}

function colophon() {
  return `<footer class="colophon"><div class="colophon-in">
    <div>
      <h2>How this issue is made</h2>
      <p>Every special links to where we found it and says when it was last checked. The list is refreshed every morning, and specials drop off on their end date. <a href="#/about">How it works</a> · <a href="#/updates">Updates</a></p>
    </div>
    <dl>${Object.entries(STATUS).map(([k, s]) => `<div><dt>${statusChip(k)}</dt><dd>${esc(s.explain)}</dd></div>`).join('')}</dl>
  </div></footer>`;
}

const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' }) : null;
function reveal(els) {
  if (!io || calm()) return;
  els.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) return; el.classList.add('reveal'); io.observe(el); });
}

// ── What's new and install notes ──────────────────────────────────
const lastVisit = (() => {
  const prev = store.get('lastVisit', null);
  const today = sastNow().date;
  if (prev !== today) { store.set('prevVisit', prev); store.set('lastVisit', today); }
  return store.get('prevVisit', null);
})();
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (currentView() === 'issue' && DB) renderIssue(true); });

function whatsNew() {
  if (!lastVisit || store.get('newSeen', null) === now.date) return null;
  const launch = (DB.changelog || []).map((c) => c.date).sort()[0] || '0000';
  const fresh = DB.specials.filter((s) => s.added && s.added > lastVisit && s.added > launch).length;
  const ended = DB.archived.filter((a) => a.until && a.until >= lastVisit).length;
  if (!fresh && !ended) return null;
  return { fresh, ended, days: Math.max(1, daysBetween(lastVisit, now.date)) };
}

function banners() {
  const out = [];
  const wn = whatsNew();
  if (wn) out.push(`<div class="banner" role="status"><p><b>Since your last visit:</b> ${wn.fresh ? `${wn.fresh} new special${wn.fresh === 1 ? '' : 's'}` : ''}${wn.fresh && wn.ended ? ', ' : ''}${wn.ended ? `${wn.ended} ended` : ''}.</p>${wn.fresh ? `<button type="button" class="btn sm" data-bn="new" data-days="${wn.days}">See them</button>` : ''}<button type="button" class="x" data-bn="close-new" aria-label="Dismiss">×</button></div>`);
  if (!isStandalone() && !store.get('installDismissed', false) && (isIOS() || installEvt)) {
    out.push(`<div class="banner install"><img src="/apple-touch-icon.png" alt="" width="36" height="36"/><p><b>Keep Smaak on your home screen.</b> ${isIOS() && !installEvt ? `Tap <span class="ios-share">${ui.share}<span class="vh">Share</span></span>, then Add to Home Screen.` : 'It opens like an app.'}</p>${installEvt ? '<button type="button" class="btn sm" data-bn="install">Install</button>' : ''}<button type="button" class="x" data-bn="close-install" aria-label="Dismiss">×</button></div>`);
  }
  return out.length ? `<div class="banners">${out.join('')}</div>` : '';
}

function wireBanners() {
  app.querySelectorAll('[data-bn]').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.bn;
    if (k === 'close-new') { store.set('newSeen', now.date); return renderIssue(true); }
    if (k === 'close-install') { store.set('installDismissed', true); return renderIssue(true); }
    if (k === 'install' && installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; return renderIssue(true); }
    if (k === 'new') { store.set('newSeen', now.date); F = { ...defaultFilters(), when: 'any', newWithin: +b.dataset.days, sort: 'new' }; location.hash = '#/index'; }
  }));
}

// ── Live updates: notice new data while the app is open ───────────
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
  el.innerHTML = '<p><b>New specials are in.</b></p><button type="button" class="btn sm">Refresh</button>';
  el.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
}

// ── Cards and saving ──────────────────────────────────────────────
function wireCards(root) {
  root.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    location.hash = `#/s/${el.dataset.open}`;
  }));
  root.querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleSave(b.dataset.save); }));
}

function toggleSave(id) {
  if (saved.has(id)) { saved.delete(id); toast('Removed from Saved'); } else { saved.add(id); toast('Saved. Find it under Saved.'); }
  store.set('saved', [...saved]);
  document.querySelectorAll(`[data-save="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', String(saved.has(id))));
  if (currentView() === 'saved') renderSaved();
}

// ── The index: every special, searchable ───────────────────────────
const CRAVE = ['burger', 'pizza', 'steak', 'sushi', 'seafood', 'breakfast', 'lunch', 'sunday-lunch', 'two-for-one', 'happy-hour', 'beer', 'cocktails', 'wine', 'family', 'date-night', 'dessert'];

function run(f = F) {
  const ctx = { now, holidays: DB.publicHolidays };
  const base = { ...f, maxPP: null, areas: subArea ? new Set([subArea]) : new Set() };
  const regions = scope === 'all' ? DB.regions.map((r) => r.id) : [scope];
  const parts = regions.map((r) => applyFilters(DB.specials, { ...base, region: r }, ctx));
  let results = parts.flatMap((p) => p.results);
  if (budget != null) results = results.filter((r) => fits(r.sp, budget));
  if (parts.length > 1) sortResults(results, f.sort, now);
  return { ...parts[0], results };
}

function activeFilterCount() {
  return F.cats.size + F.kinds.size + F.elig.size + (budget != null ? 1 : 0) + (F.hideApp ? 1 : 0) + (F.minStatus !== 'all' ? 1 : 0) + (F.near ? 1 : 0);
}

function renderIndex(soft = false) {
  setPage('index', 'The index');
  const { results, date } = run();
  const days = upcomingDays(now.date);
  const crave = CRAVE.map((id) => CATEGORIES.find((c) => c.id === id)).filter(Boolean);
  const listY = soft ? window.scrollY : 0;
  app.innerHTML = `
  <div class="index-page">
    <header class="page-head wrap">
      <p class="kicker">The index</p>
      <h1 class="page-title">Every special, by day</h1>
    </header>
    ${areaBar()}
    <div class="wrap index-controls">
      <form class="search" role="search" id="searchform">
        ${ui.search}<label class="vh" for="q">Search specials</label>
        <input id="q" type="search" placeholder="Try “pizza under R100”" value="${esc(F.q)}" autocomplete="off" enterkeyhint="search" />
        ${F.q ? '<button type="button" class="clear" id="clearq" aria-label="Clear search">×</button>' : ''}
      </form>
      <div class="textrow days" role="group" aria-label="Day">
        ${days.map((d, i) => { const v = i === 0 ? 'today' : d.date; return `<button type="button" data-when="${v}" aria-pressed="${F.when === v}">${d.label}<small>${fmtDate(d.date, { day: 'numeric', month: 'short' })}${DB.publicHolidays[d.date] ? ' · holiday' : ''}</small></button>`; }).join('')}
        <button type="button" data-when="any" aria-pressed="${F.when === 'any'}">Any day<small>all week</small></button>
      </div>
      <div class="textrow" role="group" aria-label="What you feel like">
        <button type="button" data-crave="" aria-pressed="${!F.cats.size && !F.onlyNow}">Everything</button>
        ${F.when === 'today' ? `<button type="button" data-now aria-pressed="${F.onlyNow}">On now</button>` : ''}
        ${crave.map((c) => `<button type="button" data-crave="${c.id}" aria-pressed="${F.cats.size === 1 && F.cats.has(c.id)}">${esc(c.label)}</button>`).join('')}
      </div>
      <div class="toolbar">
        <p class="count"><b>${results.length}</b> ${results.length === 1 ? 'special' : 'specials'}${budget != null ? ` up to R${budget}` : ''}${F.near ? ' near you' : ''}${F.newWithin != null ? ' added recently' : ''}
          ${budget != null ? '<button type="button" class="chip-x" id="clearbudget" aria-label="Remove the budget limit">Any price ×</button>' : ''}
          ${F.newWithin != null ? '<button type="button" class="chip-x" id="clearnew" aria-label="Show all specials">Show all ×</button>' : ''}</p>
        <label class="sort">Sort <select id="sort">
          ${[['value', 'Best value'], ['price', 'Lowest price'], ['saving', 'Biggest saving'], ['ending', 'Ending soonest'], ['new', 'Newest'], ['distance', 'Nearest']].map(([v, l]) => `<option value="${v}"${F.sort === v ? ' selected' : ''}>${l}</option>`).join('')}
        </select></label>
        <button type="button" class="btn-filter" id="openfilters" aria-label="Filters${activeFilterCount() ? `, ${activeFilterCount()} on` : ''}">${ui.filter}<span>Filters</span>${activeFilterCount() ? `<b>${activeFilterCount()}</b>` : ''}</button>
      </div>
    </div>
    <div class="wrap split">
      <section class="results" aria-label="Results">
        ${results.length ? groupedRows(results, date) : indexEmpty()}
      </section>
      <aside class="mapwrap" aria-label="Map of results"><div id="map" class="map"></div></aside>
    </div>
  </div>`;

  wireAreaBar(() => renderIndex(true), openFilters);
  $('#searchform').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
  let t;
  $('#q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { F.q = e.target.value; renderIndex(true); const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 200); });
  $('#clearq')?.addEventListener('click', () => { F.q = ''; renderIndex(true); });
  app.querySelectorAll('[data-when]').forEach((b) => b.addEventListener('click', () => { F.when = b.dataset.when; F.onlyNow = false; renderIndex(true); }));
  app.querySelectorAll('[data-crave]').forEach((b) => b.addEventListener('click', () => { const c = b.dataset.crave; F.onlyNow = false; F.cats.clear(); if (c) F.cats.add(c); renderIndex(true); }));
  $('[data-now]')?.addEventListener('click', () => { F.onlyNow = !F.onlyNow; F.cats.clear(); renderIndex(true); });
  $('#sort').addEventListener('change', (e) => { if (e.target.value === 'distance' && !F.near) return locateMe(); F.sort = e.target.value; renderIndex(true); });
  $('#openfilters').addEventListener('click', openFilters);
  $('#clearbudget')?.addEventListener('click', () => { budget = null; renderIndex(true); });
  $('#clearnew')?.addEventListener('click', () => { F.newWithin = null; F.when = 'today'; F.sort = 'value'; renderIndex(true); });
  $('#reset')?.addEventListener('click', () => { F = defaultFilters(); budget = null; subArea = ''; renderIndex(true); });
  wireCards(app);
  if (soft) window.scrollTo(0, listY);
  for (const row of app.querySelectorAll('.textrow')) {
    const sel = row.querySelector('[aria-pressed="true"]');
    if (sel && (sel.offsetLeft + sel.offsetWidth > row.scrollLeft + row.clientWidth || sel.offsetLeft < row.scrollLeft)) row.scrollLeft = sel.offsetLeft - 20;
  }
  if (window.matchMedia('(min-width: 1024px)').matches) drawMap(results.map((r) => r.sp), 'map');
}

function groupedRows(results, date) {
  const opts = { saved, now, wide: scope === 'all' };
  if (date !== now.date || F.sort !== 'value') return `<ol class="rows">${results.map((r) => renderRow(r, opts)).join('')}</ol>`;
  const groups = [
    ['On now', results.filter((r) => ['now', 'ending', 'allday'].includes(r.live?.state))],
    ['Later today', results.filter((r) => r.live?.state === 'later')],
    ['Finished for today', results.filter((r) => r.live?.state === 'ended')],
    ['Not running today', results.filter((r) => r.live?.state === 'holiday')],
  ].filter(([, l]) => l.length);
  return groups.map(([title, list], i) => {
    const quiet = title === 'Finished for today' || title === 'Not running today';
    const rows = `<ol class="rows${quiet ? ' dim' : ''}">${list.map((r) => renderRow(r, opts)).join('')}</ol>`;
    return `<h2 class="group">${title} <small>${list.length}</small></h2>${quiet ? `<details class="later"${i === 0 ? ' open' : ''}><summary>Show ${list.length}</summary>${rows}</details>` : rows}`;
  }).join('');
}

function indexEmpty() {
  return '<div class="empty"><h2>Nothing matches.</h2><p>Try another day, a wider area or a higher budget. We only list specials we can source, so some evenings are quieter than others.</p><button type="button" class="btn solid" id="reset">Clear everything</button></div>';
}

// ── Filters sheet ─────────────────────────────────────────────────
function openFilters() {
  sheet.innerHTML = `
  <div class="sheet-inner filters">
    <div class="sheet-head"><h2 id="sheet-title">Filters</h2><button type="button" class="icon" data-close aria-label="Close">${ui.close}</button></div>
    <div class="sheet-body">
      <fieldset><legend>Budget per person</legend>${budgetHTML('fbudget', true)}
        <p class="hint">Only specials with a published price count here. 2-for-1s and % off deals without a listed price are left out below R200+.</p></fieldset>
      <fieldset><legend>What</legend><div class="chips">
        ${[['food', 'Food'], ['drink', 'Drinks'], ['combo', 'Food and drink'], ['experience', 'Experiences']].map(([k, l]) => `<button type="button" class="chip" data-kind="${k}" aria-pressed="${F.kinds.has(k)}">${l}</button>`).join('')}
      </div></fieldset>
      <fieldset><legend>Craving</legend><div class="chips">
        ${CATEGORIES.map((c) => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${F.cats.has(c.id)}">${esc(c.label)}</button>`).join('')}
      </div></fieldset>
      <fieldset><legend>Who’s going</legend><div class="chips">
        ${[['students', 'Students'], ['pensioners', 'Pensioners'], ['kids', 'Kids and families']].map(([k, l]) => `<button type="button" class="chip" data-elig="${k}" aria-pressed="${F.elig.has(k)}">${l}</button>`).join('')}
      </div>
      <label class="toggle"><input type="checkbox" id="hideapp" ${F.hideApp ? 'checked' : ''}/> Hide deals that need a loyalty app</label></fieldset>
      <fieldset><legend>How sure do you want to be?</legend>
        ${[['all', 'Show everything, clearly labelled'], ['listed', 'Verified and recently listed only'], ['verified', 'Verified on the venue’s own site only']].map(([k, l]) => `<label class="radio"><input type="radio" name="minstatus" value="${k}" ${F.minStatus === k ? 'checked' : ''}/> ${l}</label>`).join('')}
      </fieldset>
      <fieldset><legend>Distance</legend>
        <div class="chips"><button type="button" class="btn sm" id="locate">${ui.locate} ${F.near ? 'Using your location' : 'Sort by distance from me'}</button>
        ${F.near ? '<button type="button" class="btn sm" id="unlocate">Stop using location</button>' : ''}</div>
      </fieldset>
    </div>
    <footer class="sheet-foot"><button type="button" class="btn" id="freset">Reset</button><button type="button" class="btn solid" data-close id="fapply">Show results</button></footer>
  </div>`;
  showSheet();
  const upd = () => { const n = run().results.length; $('#fapply').textContent = `Show ${n} result${n === 1 ? '' : 's'}`; };
  const tog = (set, key) => (b) => b.addEventListener('click', () => { const k = b.dataset[key]; set.has(k) ? set.delete(k) : set.add(k); b.setAttribute('aria-pressed', String(set.has(k))); upd(); });
  sheet.querySelectorAll('[data-kind]').forEach(tog(F.kinds, 'kind'));
  sheet.querySelectorAll('[data-cat]').forEach(tog(F.cats, 'cat'));
  sheet.querySelectorAll('[data-elig]').forEach(tog(F.elig, 'elig'));
  wireBudget('fbudget', { onInput: (b) => { budget = b; upd(); } });
  $('#hideapp').addEventListener('change', (e) => { F.hideApp = e.target.checked; upd(); });
  sheet.querySelectorAll('[name=minstatus]').forEach((r) => r.addEventListener('change', (e) => { F.minStatus = e.target.value; upd(); }));
  $('#locate').addEventListener('click', () => locateMe(true));
  $('#unlocate')?.addEventListener('click', () => { F.near = null; F.nearLabel = ''; F.nearKm = null; if (F.sort === 'distance') F.sort = 'value'; closeFilters(); });
  $('#freset').addEventListener('click', () => { F = defaultFilters(); budget = null; closeFilters(); });
  sheet.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeFilters));
  upd();
}

function closeFilters() {
  closeSheet();
  route(true);
}

function locateMe(fromSheet = false) {
  if (!navigator.geolocation) return toast('Location isn’t available on this device');
  toast('Finding you');
  navigator.geolocation.getCurrentPosition((pos) => {
    const here = [pos.coords.latitude, pos.coords.longitude];
    const near = DB.regions.filter((r) => scope === 'all' || r.id === scope);
    if (near.every((r) => haversineKm(here, r.centre) > 80)) toast(`You seem to be far from ${scope === 'all' ? 'the places we cover' : inRegion(scope)}. Distances will be large.`);
    F.near = here; F.nearLabel = 'you'; F.nearKm = null; F.sort = 'distance';
    if (fromSheet) closeSheet();
    route(true);
  }, () => toast('We couldn’t get your location'), { enableHighAccuracy: false, timeout: 8000 });
}

// ── Detail sheet ──────────────────────────────────────────────────
function openSpecial(id) {
  const sp = DB.specials.find((s) => s.id === id);
  if (!sp) {
    const old = DB.archived.find((a) => a.id === id);
    sheet.innerHTML = `<div class="sheet-inner"><div class="sheet-head"><h2 id="sheet-title">${old ? esc(old.title) : 'Special not found'}</h2><button type="button" class="icon" data-close aria-label="Close">${ui.close}</button></div><div class="sheet-body"><div class="empty"><p>${old ? `This special ended on ${fmtDate(old.until, { day: 'numeric', month: 'long', year: 'numeric' })} and is no longer listed.` : 'This special is no longer listed. It may have ended or been removed after a check.'}</p><a class="btn solid" href="#/">See this week’s specials</a></div></div></div>`;
    showSheet();
    sheet.querySelector('[data-close]').addEventListener('click', closeDetail);
    return;
  }
  const others = DB.specials.filter((s) => s.venue === sp.venue && s.id !== sp.id);
  sheet.innerHTML = renderDetail(sp, { now, holidays: DB.publicHolidays, saved, others });
  showSheet();
  document.title = `${sp.title} – ${sp.venueObj.name} | Smaak`;
  sheet.querySelector('[data-close]').addEventListener('click', closeDetail);
  sheet.querySelector('[data-share-special]')?.addEventListener('click', () => shareLink(shareData(sp)));
  sheet.querySelector('[data-ics]')?.addEventListener('click', () => downloadIcs(sp));
  wireCards(sheet);
  sheet.querySelector('.sheet-body').scrollTop = 0;
  sheet.querySelector('.sheet-inner')?.focus({ preventScroll: true });
}

function showSheet() {
  sheet.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { sheet.classList.add('open'); scrim.classList.add('open'); });
  document.body.classList.add('locked');
}

function closeSheet() {
  sheet.classList.remove('open'); scrim.classList.remove('open');
  document.body.classList.remove('locked');
  setTimeout(() => { if (!sheet.classList.contains('open')) { sheet.hidden = true; scrim.hidden = true; } }, 260);
}

function closeDetail() {
  if (!location.hash.startsWith('#/s/')) return closeSheet();
  if (sheetFromPage) { history.back(); return; }
  history.replaceState(null, '', lastPage);
  closeSheet();
  document.querySelectorAll('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === (lastPage.replace(/^#\/?/, '').split('/')[0] || 'issue')));
}

function downloadIcs(sp) {
  const date = sp._nextDate;
  if (!date) return toast('No upcoming date found');
  const ymd = date.replace(/-/g, '');
  const t = (hhmm, fb) => (hhmm || fb).replace(':', '') + '00';
  const start = t(sp.from, '12:00');
  const end = sp.to && sp.to !== '24:00' ? t(sp.to) : String(Math.min(Number(start.slice(0, 2)) + 2, 23)).padStart(2, '0') + start.slice(2);
  const escI = (s) => s.replace(/[,;]/g, (m) => '\\' + m);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smaak//Specials//EN', 'BEGIN:VEVENT', `UID:${sp.id}-${ymd}@smaak`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=Africa/Johannesburg:${ymd}T${start}`, `DTEND;TZID=Africa/Johannesburg:${ymd}T${end}`, `SUMMARY:${escI(sp.title)}`, `LOCATION:${escI(`${sp.venueObj.name}, ${sp.venueObj.addr}`)}`, `DESCRIPTION:${escI(sp.desc + ' Confirm with the venue before you go.')}`, `URL:${siteOrigin()}/#/s/${sp.id}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `${sp.id}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ── Map ───────────────────────────────────────────────────────────
async function drawMap(list, elId, opts = {}) {
  try {
    mapMod = mapMod || (await import('./ui/map.js'));
  } catch (e) {
    // A page opened before an update asks for the old map file, which the update removed.
    // Reload once to pick up the new version; if that doesn't help, say so below.
    let tried = true;
    try { tried = sessionStorage.getItem('smaak:map-reload') === '1'; if (!tried) sessionStorage.setItem('smaak:map-reload', '1'); } catch { /* private mode */ }
    if (!tried && navigator.onLine !== false) { location.reload(); return; }
  }
  try {
    if (!mapMod) throw new Error('map module unavailable');
    try { sessionStorage.removeItem('smaak:map-reload'); } catch { /* private mode */ }
    const region = DB.regions.find((r) => r.id === (scope === 'all' ? 'cape-town' : scope));
    const focus = subArea ? DB.areas.find((a) => a.id === subArea) : null;
    mapMod.draw(elId, list, { centre: focus?.centre || region.centre, zoom: focus ? focus.zoom || 14 : scope === 'all' ? 10 : region.zoom, near: F.near, onOpen: (id) => { location.hash = `#/s/${id}`; }, ...opts });
  } catch (e) {
    const el = document.getElementById(elId);
    if (el) el.innerHTML = '<p class="map-fail">The map couldn’t load. The list still works.</p>';
  }
}

function renderMapView() {
  setPage('map', 'Map');
  const { results } = run();
  const days = upcomingDays(now.date);
  app.innerHTML = `
  <div class="mapview">
    <header class="page-head wrap"><p class="kicker">The map</p><h1 class="page-title">Where it’s on</h1></header>
    ${areaBar()}
    <div class="wrap">
      <div class="mapbar">
        <div class="textrow" role="group" aria-label="Day">
          ${days.slice(0, 4).map((d, i) => { const v = i === 0 ? 'today' : d.date; return `<button type="button" data-when="${v}" aria-pressed="${F.when === v}">${d.label}</button>`; }).join('')}
          <button type="button" data-when="any" aria-pressed="${F.when === 'any'}">Any day</button>
        </div>
        <button type="button" class="btn-filter" id="openfilters" aria-label="Filters${activeFilterCount() ? `, ${activeFilterCount()} on` : ''}">${ui.filter}<span>Filters</span>${activeFilterCount() ? `<b>${activeFilterCount()}</b>` : ''}</button>
      </div>
      ${F.q || F.cats.size ? `<button type="button" class="mapq" id="mapq">${esc(F.q ? `“${F.q}”` : [...F.cats].map((c) => CATEGORIES.find((x) => x.id === c)?.label).join(', '))} <span aria-hidden="true">×</span><span class="vh">Clear</span></button>` : ''}
    </div>
    <div id="bigmap" class="map big"></div>
    <p class="maplegend wrap"><span class="pin-key"></span> exact address &nbsp; <span class="pin-key approx"></span> approximate (neighbourhood) · ${results.length} specials${budget != null ? ` up to R${budget}` : ''}</p>
  </div>`;
  wireAreaBar(renderMapView, openFilters);
  app.querySelectorAll('[data-when]').forEach((b) => b.addEventListener('click', () => { F.when = b.dataset.when; F.onlyNow = false; renderMapView(); }));
  $('#openfilters').addEventListener('click', openFilters);
  $('#mapq')?.addEventListener('click', () => { F.q = ''; F.cats.clear(); renderMapView(); });
  // Fit the map between the header and the tab bar so its controls and the legend stay on screen.
  const bm = $('#bigmap');
  const tabH = document.querySelector('.tabbar')?.offsetHeight || 0;
  const legH = app.querySelector('.maplegend')?.offsetHeight || 0;
  bm.style.height = `${Math.max(320, Math.round(innerHeight - (bm.getBoundingClientRect().top + scrollY) - tabH - legH))}px`;
  drawMap(results.map((r) => r.sp), 'bigmap', { big: true });
}

// ── Planner ───────────────────────────────────────────────────────
function renderPlan() {
  setPage('plan', 'Plan for a group');
  const days = upcomingDays(now.date);
  const date = planState.when === 'today' ? now.date : planState.when === 'any' ? null : planState.when;
  const regions = scope === 'all' ? DB.regions.map((r) => r.id) : [scope];
  const list = regions.flatMap((r) => plan(DB.specials, { region: r, people: planState.people, budget: planState.budget, date, holidays: DB.publicHolidays, areas: subArea ? new Set([subArea]) : null, kind: planState.kind }))
    .sort((a, b) => b.sp.value.score - a.sp.value.score || a.total - b.total);
  app.innerHTML = `
  <div class="plan-page">
    <header class="page-head wrap"><p class="kicker">Plan for a group</p>
      <h1 class="plan-q">What can <span class="n">${planState.people}</span> ${planState.people === 1 ? 'person' : 'people'} get for <span class="n">R${planState.budget}</span>?</h1>
    </header>
    ${areaBar()}
    <div class="wrap">
      <div class="planform">
        <div class="stepper"><span class="lbl" id="plbl">People</span><div class="ctl"><button type="button" data-p="-1" aria-label="Fewer people">−</button><output aria-labelledby="plbl">${planState.people}</output><button type="button" data-p="1" aria-label="More people">+</button></div></div>
        <label><span class="lbl">Total budget</span><span class="rand">R<input id="pbudget" type="number" inputmode="numeric" min="50" step="50" value="${planState.budget}" aria-label="Total budget in rand"/></span></label>
        <label><span class="lbl">When</span><select id="pwhen"><option value="today"${planState.when === 'today' ? ' selected' : ''}>Today</option>${days.slice(1).map((d) => `<option value="${d.date}"${planState.when === d.date ? ' selected' : ''}>${d.label} ${fmtDate(d.date)}</option>`).join('')}<option value="any"${planState.when === 'any' ? ' selected' : ''}>Any day</option></select></label>
        <label><span class="lbl">Type</span><select id="pkind"><option value="food"${planState.kind === 'food' ? ' selected' : ''}>Meals</option><option value="any"${planState.kind === 'any' ? ' selected' : ''}>Anything, including coffee and treats</option><option value="experience"${planState.kind === 'experience' ? ' selected' : ''}>Experiences</option></select></label>
      </div>
      <p class="hint">Bundles are multiplied honestly: a deal for two counts twice for four people. Drinks-only deals, “from” prices and deals without a published price are left out, and the total excludes extra drinks and tips.</p>
      <h2 class="group">Fits the budget <small>${list.length}</small></h2>
      ${list.length ? `<ol class="rows">${list.map((p) => renderRow({ sp: p.sp, live: null }, { saved, now, plan: p, people: planState.people, wide: scope === 'all' })).join('')}</ol>` : `<div class="empty"><h2>Nothing fits that budget${date ? ' on that day' : ''}.</h2><p>Try a bigger budget, fewer people or Any day.</p></div>`}
    </div>
  </div>`;
  wireAreaBar(renderPlan, () => {});
  app.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { planState.people = Math.max(1, Math.min(20, planState.people + Number(b.dataset.p))); keepScroll(true, renderPlan); }));
  $('#pbudget').addEventListener('change', (e) => { planState.budget = Math.max(0, Number(e.target.value) || 0); keepScroll(true, renderPlan); });
  $('#pwhen').addEventListener('change', (e) => { planState.when = e.target.value; keepScroll(true, renderPlan); });
  $('#pkind').addEventListener('change', (e) => { planState.kind = e.target.value; keepScroll(true, renderPlan); });
  wireCards(app);
}

// ── Saved ─────────────────────────────────────────────────────────
function renderSaved() {
  setPage('saved', 'Saved');
  const ids = [...saved];
  const active = ids.map((id) => DB.specials.find((s) => s.id === id)).filter(Boolean);
  const gone = ids.filter((id) => !DB.specials.some((s) => s.id === id));
  app.innerHTML = `
  <div class="page">
    <p class="kicker">Saved on this device</p>
    <h1 class="page-title">Your shortlist</h1>
    ${active.length ? `<ol class="rows">${active.map((sp) => renderRow({ sp, live: null }, { saved, now, wide: true })).join('')}</ol>` : '<div class="empty"><h2>Nothing saved yet.</h2><p>Tap Save on any special to keep it here. Saved specials stay on this device. No account needed.</p><a class="btn solid" href="#/">Read this week’s issue</a></div>'}
    ${gone.length ? `<p class="hint">${gone.length} saved special${gone.length > 1 ? 's have' : ' has'} ended or been removed since you saved ${gone.length > 1 ? 'them' : 'it'}. <button type="button" class="linkish" id="cleargone">Remove from the list</button></p>` : ''}
  </div>`;
  wireCards(app);
  $('#cleargone')?.addEventListener('click', () => { gone.forEach((id) => saved.delete(id)); store.set('saved', [...saved]); renderSaved(); });
}

// ── Updates & freshness ───────────────────────────────────────────
function renderUpdates() {
  setPage('updates', 'Updates');
  const all = DB.specials;
  const count = (st, region) => all.filter((s) => s.fresh.status === st && (!region || s.region === region)).length;
  const ending = all.filter((s) => s.until && s.until >= now.date && daysBetween(now.date, s.until) <= 14).sort((a, b) => a.until.localeCompare(b.until));
  const recent = all.filter((s) => s.added && daysBetween(s.added, now.date) <= 7);
  const age = daysBetween(DB.dataDate, now.date);
  app.innerHTML = `
  <div class="page updates">
    <p class="kicker">Updates</p>
    <h1 class="page-title">Last updated ${age === 0 ? 'today' : age === 1 ? 'yesterday' : `${age} days ago`}</h1>
    <p class="page-dek">Release of ${fmtDate(DB.dataDate, { day: 'numeric', month: 'long', year: 'numeric' })}. Specials drop off on their end date automatically, even between updates.</p>
    <div class="fresh-cards">${DB.regions.map((r) => {
      const n = all.filter((x) => x.region === r.id).length;
      const parts = Object.keys(STATUS).map((k) => [k, count(k, r.id)]).filter(([k, c]) => c || k !== 'unconfirmed');
      return `<section class="fresh-card" aria-label="${esc(r.name)}">
        <div class="fc-head"><h2>${esc(r.name)}</h2><span>${n} active specials</span></div>
        <div class="stack" aria-hidden="true">${parts.filter(([, c]) => c).map(([k, c]) => `<i class="sk-${k}" style="flex:${c}"></i>`).join('')}</div>
        <ul class="legend">${parts.map(([k, c]) => `<li><i class="sk-${k}"></i>${esc(STATUS[k].short)} <b>${c}</b></li>`).join('')}</ul>
      </section>`;
    }).join('')}</div>
    <p class="hint"><a href="#/about">What these labels mean</a></p>

    <h2 class="group">Ending within two weeks <small>${ending.length}</small></h2>
    ${ending.length ? `<ol class="rows">${ending.map((sp) => renderRow({ sp, live: null }, { saved, now, wide: true })).join('')}</ol>` : '<p class="hint">Nothing ending soon.</p>'}

    <h2 class="group">Added in the last 7 days <small>${recent.length}</small></h2>
    <p class="hint">${recent.length} new specials across all regions.</p>

    <h2 class="group">Change log</h2>
    ${DB.changelog.length ? `<ol class="changelog">${[...DB.changelog].reverse().map((c) => `<li><time>${fmtDate(c.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time><div><b>${esc(c.summary)}</b>${c.items?.length ? `<ul>${c.items.slice(0, 30).map((i) => `<li>${esc(i)}</li>`).join('')}${c.items.length > 30 ? `<li>and ${c.items.length - 30} more</li>` : ''}</ul>` : ''}</div></li>`).join('')}</ol>` : '<p class="hint">No changes recorded yet.</p>'}
    ${DB.archived.length ? `<h2 class="group">Recently ended <small>${DB.archived.length}</small></h2><ul class="ended">${DB.archived.slice(-20).reverse().map((a) => `<li>${esc(a.title)} <small>ended ${fmtDate(a.until)}</small></li>`).join('')}</ul>` : ''}
  </div>`;
  wireCards(app);
}

function renderAbout() {
  setPage('about', 'How it works');
  app.innerHTML = `
  <article class="page prose">
    <p class="kicker">How Smaak works</p>
    <h1 class="page-title">Honest specials, ranked by value.</h1>
    <p class="page-dek">Smaak lists food and drink specials across Greater Cape Town, Stellenbosch and the Garden Route. Every listing links to where we found it and says when it was last checked.</p>

    <h2>How sure are we?</h2>
    <dl class="statuses">
      ${Object.entries(STATUS).map(([k, s]) => `<div><dt>${statusChip(k)}</dt><dd>${esc(s.explain)}</dd></div>`).join('')}
    </dl>
    <p>Labels age on their own. A special verified today becomes Listed after 30 days and Check first after 60, unless it is checked again. When sources disagree, we show the venue’s own price and say so.</p>
    <p>Some deals we’ve seen but can’t confirm, mostly on the Garden Route, where small places post a special once and move on. We still list them, marked Unconfirmed. Open one to read where we found it and what might have changed. To hide them, choose Verified and recently listed only under Filters.</p>

    <h2>Prices and the budget slider</h2>
    <p>Prices are per person where the venue says how many a deal feeds. A deal for two at R200 counts as R100 each. When a venue doesn’t say, we use the full price, so nothing looks cheaper than it is.</p>
    <p>2-for-1s and percentage discounts have no fixed price. They show when the budget is set to R200+, and drop out below that.</p>

    <h2>The value score</h2>
    <p>Each special gets a score out of 100 from three parts. The breakdown is on every special.</p>
    <ul>
      <li><b>Price (40%):</b> what you pay per person. R40 scores about 100, R200 about 68, R1,000 about 37.</li>
      <li><b>Deal strength (35%):</b> evidence of a real saving. A published discount, a 2-for-1 (worth 50% only if you buy two), or how much a fixed-price bundle includes.</li>
      <li><b>Certainty (25%):</b> how recently it was confirmed, minus hoops such as loyalty apps, minimum spends, compulsory bookings or unconfirmed branches.</li>
    </ul>
    <p>Specials with no published price can’t score on price, so they stay below the top.</p>

    <h2>Where the information comes from</h2>
    <p>Venue websites, menus and booking pages first. Then specials directories and local food publications that date their listings. A national chain promotion is only listed for a branch when a source names that branch.</p>

    <h2>Photos</h2>
    <p>Every special has a photo of its food or drink. Where we can, it’s the venue’s own photo from its website or booking page. Otherwise it’s a real photo of the same kind of dish or drink, from another restaurant’s page or from Wikimedia Commons. Each photo is credited on the special with a link to where it came from. We don’t use illustrations.</p>

    <h2>What we don’t do</h2>
    <ul>
      <li>No paid placement. Rankings come only from the score above.</li>
      <li>No invented prices, savings or dates. Unknowns are shown as unknown.</li>
      <li>No tracking. Saved specials stay in your browser.</li>
    </ul>

    <h2>Public holidays</h2>
    <p>Specials that exclude public holidays are marked as off on South African public holidays.</p>

    <h2>Map pins</h2>
    <p>Solid pins sit on the venue’s street address. Dashed pins are in the right neighbourhood but not on the exact spot.</p>

    <h2>Spotted something wrong?</h2>
    <p>Specials change fast. Confirm with the venue before you go, especially for anything marked Check first or Unconfirmed.</p>
    <p class="hint">Map data © OpenStreetMap contributors.</p>
  </article>`;
}

function renderVenuePage(id) {
  setPage('venue');
  const v = DB.venueById[id];
  if (!v) { app.innerHTML = '<div class="page empty"><h2>Venue not found.</h2><a class="btn solid" href="#/">Back to this week</a></div>'; return; }
  document.title = `${v.name} | Smaak`;
  const list = DB.specials.filter((s) => s.venue === id);
  app.innerHTML = renderVenue(v, list, { saved, now, holidays: DB.publicHolidays });
  wireCards(app);
  drawMap(list, 'venuemap', { zoom: 15, centre: v.geo, single: true });
}

// ── Sharing ───────────────────────────────────────────────────────
// What the Share button in the header and masthead sends: a venue page, or the site itself.
function pageShareData() {
  const [view, id] = location.hash.replace(/^#\/?/, '').split('/');
  const v = view === 'v' && DB.venueById[id];
  if (v) return { title: `${v.name} on Smaak`, text: `Food and drink specials at ${v.name}.`, url: `${siteOrigin()}/#/v/${v.id}` };
  return { title: 'Smaak', text: 'This week’s food and drink specials in Cape Town, Stellenbosch and the Garden Route, checked daily and ranked by value.', url: `${siteOrigin()}/` };
}

// Opens the phone's share sheet. Where there isn't one, copies the link instead.
async function shareLink(data) {
  if (navigator.share) {
    try { await navigator.share(data); return; } catch (e) { if (e?.name === 'AbortError') return; }
  }
  toast((await copyText(data.url)) ? 'Link copied' : data.url);
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
  const ta = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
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
