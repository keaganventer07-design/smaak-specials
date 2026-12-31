import { daysLabel, timeLabel, fmtDate, daysBetween, appliesOn, WEEK_ORDER, DAY_SHORT, nextDate, dayOf, liveStatus, fmtTime } from '../lib/time.js';
import { STATUS, outlayLine } from '../lib/value.js';
import { ui } from './icons.js';
import { photos } from '../lib/photos.js';
import { specialPhotos } from '../lib/special-photos.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => (n == null ? '—' : `R${Number.isInteger(n) ? n.toLocaleString('en-ZA') : n.toFixed(2)}`);

/** What one person pays, as far as the published price allows. Null when unknown. */
export const costOf = (sp) => sp.pp ?? (sp.price != null && sp.unit !== 'per 100g' ? sp.price : null);
const costAttr = (sp) => { const c = costOf(sp); return c == null ? '' : String(c); };

// Stellenbosch town areas read better as "Stellenbosch" when both regions are on screen.
const REGION = { stellenbosch: 'Stellenbosch', 'cape-town': 'Cape Town', 'garden-route': 'Garden Route' };
const TOWN = new Set(['stb-cbd', 'stb-dorp', 'stb-uni', 'stb-boord', 'stb-techno']);
export function placeOf(sp, wide = false) {
  const v = sp.venueObj;
  if (wide && v.region === 'stellenbosch' && TOWN.has(v.area)) return 'Stellenbosch';
  return v.areaObj.short;
}
function areaText(sp) {
  const v = sp.venueObj;
  return `${v.areaObj.short}, ${REGION[v.region]}`;
}
// ── Photos, kept outside the data schema ──
// Every special shows its food or drink. Its own entry in special-photos.js wins (stand-ins of the same
// kind of dish carry `similar: true`; the detail sheet's credit says where each came from).
// A special added since then borrows a photo of the same kind of food or drink by tag, then the venue's photo,
// then a general food or drink photo, so no card is left without one.
const TAG_PHOTO = [['sushi', 'yatai-bento'], ['burger', 'dubliner-burgers'], ['pizza', 'java-wed-pizza'], ['steak', 'manna-sirloin'], ['mexican', 'chingadas-taco'], ['pasta', 'claycafe-date-wed'], ['seafood', 'gallo-platter'], ['grill', 'cognito-ribs'], ['breakfast', 'westcoast-breakfast'], ['sunday-lunch', 'littlestream-roast'], ['coffee', 'blackbox-earlybird'], ['dessert', 'dailycoffee-cake'], ['tapas', 'simply-greek-mezze'], ['cocktails', 'therapy-cocktails'], ['beer', 'shackleton-beers'], ['wine', 'stbkitchen-pizza-wine']];
const borrowed = (sp) => specialPhotos[(TAG_PHOTO.find(([t]) => sp.tags.includes(t)) || [])[1]];
const general = (sp) => specialPhotos[sp.kind === 'drink' ? 'hacienda-hh' : 'durbanvillehills-dinner'];
export const photoOf = (sp) => specialPhotos[sp.id] || borrowed(sp) || photos[sp.venue] || general(sp) || null;
const CAT_WORD = [['burger', 'Burgers'], ['pizza', 'Pizza'], ['sushi', 'Sushi'], ['steak', 'Steak'], ['grill', 'Grill'], ['seafood', 'Seafood'], ['pasta', 'Pasta'], ['mexican', 'Tacos'], ['breakfast', 'Breakfast'], ['brunch', 'Brunch'], ['sunday-lunch', 'Sunday lunch'], ['coffee', 'Coffee'], ['dessert', 'Dessert'], ['cocktails', 'Cocktails'], ['beer', 'Beer'], ['wine', 'Wine'], ['happy-hour', 'Happy hour'], ['tapas', 'Tapas'], ['buffet', 'Buffet'], ['lunch', 'Lunch'], ['dinner', 'Dinner']];
const catWord = (sp) => (CAT_WORD.find(([t]) => sp.tags.includes(t)) || [null, sp.kind === 'drink' ? 'Drinks' : 'Food'])[1];
/** The special’s photo. Should one ever be missing, a type block keeps the rhythm in a section where other cards have photos. */
function visual(sp, ctx = {}, cls = '') {
  const ph = photoOf(sp);
  if (ph) return `<figure class="ph${cls ? ` ${cls}` : ''}"><span class="ph-word" aria-hidden="true">${esc(catWord(sp))}.</span><img src="${esc(ph.src)}" alt="${esc(ph.alt || `At ${sp.venueObj.name}`)}" width="1200" height="900" loading="${ctx.eager ? 'eager' : 'lazy'}" decoding="async"></figure>`;
  if (ctx.visual) return `<div class="ph ph-type${cls ? ` ${cls}` : ''}" aria-hidden="true"><span>${esc(catWord(sp))}.</span></div>`;
  return '';
}

const venueName = (sp) => `${sp.venueObj.name}${sp.venueObj.branch ? `, ${sp.venueObj.branch}` : ''}`;

/** Titles often repeat the price ("Date night for two: R305"). Next to a big price, drop the repeat. */
export function cleanTitle(t) {
  const out = t.replace(/\s*[:,–—-]\s*(?:from\s+|only\s+|just\s+)?R\s?\d[\d\s,.]*(?:\s*(?:pp|p\/p|per person|each|a head))?\s*$/i, '').trim();
  return out.length >= 4 ? out : t;
}

export function whenText(sp) {
  return `${daysLabel(sp)}${sp.from || sp.to ? `\u00A0· ${timeLabel(sp)}` : ''}`;
}

function liveHTML(live) {
  if (!live) return '';
  if (live.state === 'now' || live.state === 'ending') return `<b class="l-${live.state}"><span class="dot" aria-hidden="true"></span>${esc(live.label)}</b>`;
  if (live.state === 'allday') return '<b>All day today</b>';
  return esc(live.label);
}

/** "SEA POINT · ON NOW · UNTIL 21:00" style label line. Separators use a no-break space so a dot never starts a line. */
export function kickerHTML(sp, { live, wide, day, today } = {}) {
  const place = esc(placeOf(sp, wide));
  // Outside today's section, only "on now" is worth saying; otherwise give the days.
  if (live && (today || live.state === 'now' || live.state === 'ending')) return `${place}\u00A0· ${liveHTML(live)}`;
  if (day) return `${place}\u00A0· ${esc(day)}${sp.from || sp.to ? `\u00A0· ${esc(timeLabel(sp))}` : ''}`;
  return `${place}\u00A0· ${esc(whenText(sp))}`;
}

export function priceHTML(main) {
  const m = String(main);
  const from = /^From /.test(m) ? '<span class="from">from</span>' : '';
  const rest = m.replace(/^From /, '');
  const r = rest.match(/^R(\d[\d\s,.]*)$/);
  return from + (r ? `<span class="cur">R</span>${esc(r[1])}` : esc(rest));
}
const lenAttr = (main) => { const n = String(main).replace(/^From /, '').length; return n > 8 ? ' data-len="l"' : n > 6 && !/^R/.test(String(main).replace(/^From /, '')) ? ' data-len="m"' : ''; };
function priceBlock(sp, cls = '') {
  const ps = sp.priceShow;
  return `<p class="price${cls ? ` ${cls}` : ''}"${lenAttr(ps.main)}>${priceHTML(ps.main)}</p>${ps.sub ? `<p class="sub">${esc(ps.sub)}</p>` : ''}`;
}

export function statusChip(status) {
  return `<span class="status st-${status}" title="${esc(STATUS[status].explain)}">${esc(STATUS[status].short)}</span>`;
}

function flagsHTML(sp, now, max = 2, extra = '') {
  const f = [];
  if (sp.until && sp.until >= now.date && daysBetween(now.date, sp.until) <= 7) f.push(`Ends ${daysBetween(now.date, sp.until) === 0 ? 'today' : fmtDate(sp.until)}`);
  if (sp.validFrom && sp.validFrom > now.date) f.push(`From ${fmtDate(sp.validFrom)}`);
  if (sp.elig === 'loyalty') f.push('App only');
  if (sp.elig === 'students') f.push('Students only');
  if (sp.elig === 'pensioners') f.push('Pensioners');
  if (sp.branchUnconfirmed) f.push('Branch unconfirmed');
  if (sp.isNew) f.push('New');
  return `<p class="flags">${statusChip(sp.fresh.status)}${extra}${f.slice(0, max).map((x) => `<span class="flag">${esc(x)}</span>`).join('')}</p>`;
}

// ── WhatsApp sharing ───────────────────────────────────────────
const SITE = 'https://smaak-specials.pages.dev';
// Shared links always use the main address, whichever address or preview the page was opened on.
export const siteOrigin = () => SITE;
// The facts a shared special carries: price, place, and when it runs.
function shareLines(sp) {
  const v = sp.venueObj;
  const ps = sp.priceShow;
  const time = sp.from || sp.to ? timeLabel(sp) : 'all day';
  const lines = [
    `${ps.main}${ps.sub ? ` – ${ps.sub}` : ''}`,
    `${v.name}${v.branch ? ` (${v.branch})` : ''}, ${areaText(sp)}`,
    `${daysLabel(sp)}, ${time}${sp.until ? `, until ${fmtDate(sp.until)}` : ''}`,
  ];
  if (sp.fresh.status === 'check') lines.push('Not confirmed recently. Check with the venue before you go.');
  if (sp.fresh.status === 'unconfirmed') lines.push('We couldn’t confirm this one. Ask the venue before you go.');
  return lines;
}
export const specialUrl = (sp) => `${siteOrigin()}/#/s/${sp.id}`;
export function waText(sp) {
  return [`*${cleanTitle(sp.title)}*`, ...shareLines(sp), specialUrl(sp)].join('\n');
}
export const waHref = (sp) => `https://wa.me/?text=${encodeURIComponent(waText(sp))}`;
// For the phone's own share sheet, which adds the link itself.
export function shareData(sp) {
  const title = cleanTitle(sp.title);
  return { title, text: [title, ...shareLines(sp)].join('\n'), url: specialUrl(sp) };
}

function actsHTML(sp, saved) {
  return `<div class="acts">
    <a class="act wa" href="${waHref(sp)}" target="_blank" rel="noopener" aria-label="Share ${esc(sp.title)} on WhatsApp">${ui.chat}<span>WhatsApp</span></a>
    <button type="button" class="act save" data-save="${sp.id}" aria-pressed="${saved.has(sp.id)}" aria-label="Save ${esc(sp.title)}">${ui.save}<span class="s-off">Save</span><span class="s-on">Saved</span></button>
  </div>`;
}
const titleLink = (sp, tag = 'h3', cls = 'c-title') => `<${tag} class="${cls}"><a class="stretch" href="#/s/${sp.id}">${esc(cleanTitle(sp.title))}</a></${tag}>`;
const cardAttrs = (sp) => `data-open="${sp.id}" data-cost="${costAttr(sp)}"`;

// ── Issue cards ────────────────────────────────────────────────
export function leadCard({ sp, live }, ctx) {
  const v = sp.venueObj;
  const ph = photoOf(sp);
  return `<article class="lead card grain on-ink${ph ? ' has-ph' : ''}" ${cardAttrs(sp)}>
    ${ph ? visual(sp, { eager: true }, 'lead-ph') : ''}
    <div class="lead-copy">
      <p class="kicker">${esc(ctx.label)}\u00A0· ${esc(placeOf(sp, ctx.wide))}</p>
      ${titleLink(sp, 'h2', 'lead-title')}
      <p class="lead-when">${live ? liveHTML(live) : esc(ctx.day ? `${ctx.day}${sp.from || sp.to ? `\u00A0· ${timeLabel(sp)}` : ''}` : whenText(sp))}</p>
    </div>
    <div class="lead-pricebox">${priceBlock(sp, 'lead-price')}</div>
    <div class="lead-more">
      <p class="lead-venue">${esc(v.name)}${v.branch ? ` <span>· ${esc(v.branch)}</span>` : ''}</p>
      <p class="lead-desc">${esc(sp.desc)}</p>
      ${flagsHTML(sp, ctx.now, 2, `<span class="score"><b>${sp.value.score}</b>value</span>`)}
    </div>
    <div class="acts lead-acts">
      <a class="btn primary wa" href="${waHref(sp)}" target="_blank" rel="noopener">${ui.chat}<span>Share on WhatsApp</span></a>
      <button type="button" class="btn light save" data-save="${sp.id}" aria-pressed="${ctx.saved.has(sp.id)}" aria-label="Save ${esc(sp.title)}">${ui.save}<span class="s-off">Save</span><span class="s-on">Saved</span></button>
    </div>
  </article>`;
}

export function pairCard({ sp, live }, ctx, cls = 'pair') {
  return `<article class="card ${cls}${photoOf(sp) ? ' has-ph' : ''}" ${cardAttrs(sp)}>
    ${visual(sp, ctx)}
    <p class="kicker">${kickerHTML(sp, { live, wide: ctx.wide, day: ctx.day, today: ctx.today })}</p>
    ${priceBlock(sp)}
    ${titleLink(sp)}
    <p class="c-venue">${esc(venueName(sp))}</p>
    ${flagsHTML(sp, ctx.now, 1)}
    ${actsHTML(sp, ctx.saved)}
  </article>`;
}
export const tileCard = (x, ctx) => pairCard(x, ctx, 'tile');

export function featureCard({ sp, live }, ctx) {
  return `<article class="card feature grain on-ink${photoOf(sp) ? ' has-ph' : ''}" ${cardAttrs(sp)}>
    ${photoOf(sp) ? visual(sp, ctx) : ''}
    <p class="kicker">${kickerHTML(sp, { live, wide: ctx.wide })}</p>
    ${titleLink(sp)}
    <p class="c-venue">${esc(venueName(sp))}</p>
    ${priceBlock(sp)}
    ${flagsHTML(sp, ctx.now, 2)}
    ${actsHTML(sp, ctx.saved)}
  </article>`;
}

export function quoteCard({ sp }, ctx) {
  const ph = photoOf(sp);
  return `<article class="quote card grain${ph ? ' has-ph' : ''}" ${cardAttrs(sp)}>
    <p class="kicker">${esc(ctx.label)}\u00A0· ${esc(placeOf(sp, ctx.wide))}\u00A0· ${esc(whenText(sp))}</p>
    ${ph ? visual(sp, ctx, 'quote-ph') : ''}
    <p class="price quote-deal"${lenAttr(sp.priceShow.main)}>${priceHTML(sp.priceShow.main)}</p>
    <div class="quote-body">
      ${sp.priceShow.sub ? `<p class="sub">${esc(sp.priceShow.sub)}</p>` : ''}
      ${titleLink(sp, 'h3', 'quote-title')}
      <p class="quote-venue">${esc(venueName(sp))}</p>
      ${flagsHTML(sp, ctx.now, 2)}
    </div>
    ${actsHTML(sp, ctx.saved)}
  </article>`;
}

export function listItem({ sp, live, distance }, ctx, i) {
  const t = ctx.times;
  const n = t
    ? `<p class="li-n">${sp.from ? esc(fmtTime(sp.from)) : 'All day'}${sp.to ? `<small>to ${esc(fmtTime(sp.to))}</small>` : sp.from ? '<small>onwards</small>' : ''}</p>`
    : `<p class="li-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</p>`;
  const onNow = live && (live.state === 'now' || live.state === 'ending');
  const kick = t ? `${esc(placeOf(sp, ctx.wide))}\u00A0· ${onNow ? liveHTML(live) : esc(daysLabel(sp))}` : kickerHTML(sp, { live, wide: ctx.wide });
  return `<li class="li card" ${cardAttrs(sp)}>
    ${n}
    <div class="li-main">
      <p class="kicker">${kick}</p>
      ${titleLink(sp)}
      <p class="c-venue">${esc(venueName(sp))}${distance != null ? `\u00A0· ${distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}` : ''}</p>
      ${actsHTML(sp, ctx.saved)}
    </div>
    <div class="li-side">${priceBlock(sp)}</div>
  </li>`;
}

// ── Index rows ─────────────────────────────────────────────────
export function renderRow({ sp, live, distance }, { saved, now, plan, people, showRegion, wide, hideVenue }) {
  const v = sp.venueObj;
  const kick = [live ? liveHTML(live) : esc(whenText(sp)), esc(placeOf(sp, wide || showRegion))];
  if (showRegion && !wide) kick.push(REGION[v.region]);
  if (distance != null) kick.push(distance < 1 ? `${Math.round(distance * 1000)} m away` : `${distance.toFixed(1)} km away`);
  const price = plan
    ? `<p class="price"><span class="cur">R</span>${esc(money(plan.total).slice(1))}</p><p class="sub">${plan.units > 1 ? `${plan.units} × ${esc(money(sp.price))}` : sp.serves > 1 ? `1 × ${esc(sp.priceShow.main)}` : 'in total'}${people ? `\u00A0· ${esc(money(plan.perHead))} each` : ''}</p>`
    : priceBlock(sp);
  return `
  <li class="row card${photoOf(sp) ? ' has-ph' : ''}" ${cardAttrs(sp)}>
    ${photoOf(sp) ? visual(sp, {}, 'row-ph') : ''}
    <div class="row-main">
      <p class="kicker">${kick.join('\u00A0· ')}</p>
      ${titleLink(sp)}
      ${hideVenue ? '' : `<p class="c-venue">${esc(venueName(sp))}</p>`}
      ${flagsHTML(sp, now, 2, `<span class="score" title="Value score out of 100"><b>${sp.value.score}</b>value</span>`)}
      ${actsHTML(sp, saved)}
    </div>
    <div class="row-side">${price}</div>
  </li>`;
}

// ── Detail sheet ───────────────────────────────────────────────
function weekStrip(sp, now, holidays) {
  return `<ol class="week">${Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const a = appliesOn(sp, date, holidays);
    const cls = a.ok ? 'on' : a.reason === 'public-holiday' ? 'hol' : '';
    const what = a.ok ? 'on' : a.reason === 'public-holiday' ? `off for ${a.holiday}` : 'not on';
    return `<li class="${cls}${i === 0 ? ' today' : ''}"><span>${DAY_SHORT[dayOf(date)]}</span><b>${Number(date.slice(8))}</b><span class="vh">${what}</span></li>`;
  }).join('')}</ol>`;
}

function bar(label, val, note) {
  return `<div class="bar"><span>${label}</span><i><em style="width:${val ?? 0}%"></em></i><b>${val ?? 'n/a'}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

export function renderDetail(sp, { now, holidays, saved, others }) {
  const v = sp.venueObj;
  const today = appliesOn(sp, now.date, holidays);
  const live = today.ok ? liveStatus(sp, now) : null;
  const next = nextDate(sp, now.date, holidays);
  sp._nextDate = next;
  const f = sp.fresh;
  const pp = sp.pp;
  const outlay = outlayLine(sp);
  const dir = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name}${v.branch ? ' ' + v.branch : ''}, ${v.addr}`)}`;
  let n = 0;
  const h = (title, extra = '') => `<h3><span class="n">${String(++n).padStart(2, '0')}</span>${title}${extra}</h3>`;

  const receipt = [
    ['You pay', sp.price != null ? `${sp.priceFrom ? 'from ' : ''}${money(sp.price)}${sp.unit && sp.unit !== 'for 2' ? ` ${esc(sp.unit)}` : ''}` : esc(outlay || 'see conditions')],
    sp.price != null && outlay ? ['Note', esc(outlay)] : null,
    ['Serves', sp.serves ? `${sp.serves} ${sp.serves === 1 ? 'person' : 'people'}` : sp.price != null ? 'not stated' : '—'],
    ['Per person', pp != null ? `${money(pp)}${sp.priceFrom ? ' +' : ''}` : 'can’t say'],
    ['Normal price', sp.was ? money(sp.was) : 'not published'],
    ['Saving', sp.was && sp.price ? `${money(sp.was - sp.price)} (${sp.savePct}%)` : sp.savePct ? `${sp.savePct}%${sp.deal?.type === 'bogo' ? ' when you buy two' : sp.deal?.type === 'second-half' ? ' across two' : ''}` : 'not quantified'],
    sp.includes?.length ? ['Includes', sp.includes.map(esc).join(', ')] : null,
    sp.minSpend ? ['Minimum spend', money(sp.minSpend)] : null,
  ].filter(Boolean);

  const liveLine = live
    ? `<p class="d-live">${liveHTML(live)}</p>`
    : today.reason === 'public-holiday' ? `<p class="d-live">Not today: ${esc(today.holiday)}</p>`
    : next ? `<p class="d-live">Next on ${esc(fmtDate(next, { weekday: 'long', day: 'numeric', month: 'short' }))}</p>` : '';
  const checkedAgo = f.checked ? (() => { const d = daysBetween(f.checked, now.date); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; })() : null;

  return `
  <div class="sheet-inner detail" tabindex="-1">
    <div class="d-top">
      <p class="d-run">${esc(v.name)}${v.branch ? `\u00A0· ${esc(v.branch)}` : ''}</p>
      <div class="d-top-acts">
        <button type="button" class="icon d-share" data-share-special aria-label="Share this special">${ui.share}</button>
        <button type="button" class="icon d-close" data-close aria-label="Close">${ui.close}</button>
      </div>
    </div>
    <div class="sheet-body">
      ${(() => { const ph = photoOf(sp); return ph ? `<figure class="ph d-ph"><img src="${esc(ph.src)}" alt="${esc(ph.alt || `At ${v.name}`)}" width="1200" height="900" decoding="async"><figcaption>Photo: ${ph.sourceUrl ? `<a href="${esc(ph.sourceUrl)}" target="_blank" rel="noopener">${esc(ph.credit || v.name)}</a>` : esc(ph.credit || v.name)}</figcaption></figure>` : ''; })()}
      <div class="d-cover grain on-ink">
        <p class="kicker">${esc(areaText(sp))}\u00A0· ${esc(whenText(sp))}</p>
        <h2 id="sheet-title">${esc(cleanTitle(sp.title))}</h2>
        ${priceBlock(sp, 'd-price')}
        ${liveLine}
        <p class="d-venue"><a href="#/v/${v.id}">${esc(venueName(sp))}</a></p>
      </div>
      <div class="d-body">
        <p class="d-desc">${esc(sp.desc)}</p>
        ${sp.tip ? `<aside class="tip" aria-label="Not confirmed"><h3>We couldn’t confirm this one</h3><p>${esc(sp.tip)}</p></aside>` : ''}
        ${sp.note ? `<p class="note">${ui.info}<span>${esc(sp.note)}</span></p>` : ''}

        <section class="d-sec receipt" aria-label="What it costs">
          ${h('The maths')}
          <dl>${receipt.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
          <div class="valuebox">
            <div class="vb-score"><b>${sp.value.score}</b><span>Value score</span></div>
            <div class="vb-bars">
              ${bar('Price', sp.value.parts.price, pp == null ? 'No per-person price published' : null)}
              ${bar('Deal', sp.value.parts.deal, sp.value.dealWhy)}
              ${bar('Certainty', sp.value.parts.certainty, sp.value.frictions.map((x) => x.label).join('\u00A0· ') || null)}
            </div>
          </div>
          <p class="hint"><a href="#/about">How the score works</a></p>
        </section>

        <section class="d-sec">
          ${h('When')}
          <p><b>${esc(daysLabel(sp))}</b>\u00A0· ${esc(timeLabel(sp))}</p>
          ${weekStrip(sp, now, holidays)}
          ${next ? `<button type="button" class="btn sm cal-link" data-ics>${ui.cal}<span>Add ${next === now.date ? 'today' : esc(fmtDate(next, { weekday: 'short', day: 'numeric', month: 'short' }))} to your calendar</span></button>` : ''}
          <p class="small">${sp.validFrom ? `Starts ${fmtDate(sp.validFrom, { day: 'numeric', month: 'long', year: 'numeric' })}. ` : ''}${sp.until ? `Ends ${fmtDate(sp.until, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'No end date published. It runs until the venue changes it.'}${next && next !== now.date ? ` Next on ${fmtDate(next, { weekday: 'long', day: 'numeric', month: 'short' })}.` : ''}</p>
        </section>

        ${sp.conds?.length || sp.booking || sp.elig ? `<section class="d-sec">${h('Conditions')}<ul class="conds">
          ${(sp.conds || []).map((c) => `<li>${esc(c)}</li>`).join('')}
          ${sp.booking === 'required' ? '<li>Booking required</li>' : sp.booking === 'recommended' ? '<li>Booking recommended</li>' : ''}
          ${sp.elig === 'loyalty' ? '<li>Needs the venue’s loyalty app or membership</li>' : sp.elig === 'pensioners' ? '<li>For pensioners</li>' : sp.elig === 'students' ? '<li>Students only. Bring your card.</li>' : ''}
        </ul></section>` : ''}

        <section class="d-sec">
          ${h('Where')}
          <p><b>${esc(v.name)}</b>${v.branch ? `, ${esc(v.branch)}` : ''}<br>${esc(v.addr)}</p>
          <p class="small">${esc(v.areaObj.name)}\u00A0· ${v.pin === 'street' ? 'map pin at the street address' : 'map pin is approximate'}</p>
          <p class="links"><a href="${dir}" target="_blank" rel="noopener">${ui.pin} Directions</a>${v.web ? `<a href="${esc(v.web)}" target="_blank" rel="noopener">${ui.ext} Website</a>` : ''}${v.phone ? `<a href="tel:${esc(v.phone)}">Call</a>` : ''}</p>
        </section>

        <section class="d-sec sources">
          ${h('Sources', statusChip(f.status))}
          <p class="small">${esc(STATUS[f.status].explain)} ${f.checked ? `${sp.tip ? 'Last seen' : 'Most recent check'}: ${fmtDate(f.checked, { day: 'numeric', month: 'long', year: 'numeric' })} (${checkedAgo}).` : 'Our source for this is undated.'}</p>
          <ul>${sp.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ${ui.ext}</a><small>${s.kind === 'official' ? 'Venue’s own' : s.kind === 'listing' ? 'Directory' : 'Publication'}${s.checked ? `\u00A0· ${fmtDate(s.checked, { day: 'numeric', month: 'short', year: 'numeric' })}` : '\u00A0· undated'}</small></li>`).join('')}</ul>
          <p class="small">Added to Smaak ${fmtDate(sp.added, { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
        </section>

        ${others?.length ? `<section class="d-sec">${h(`More at ${esc(v.name)}`)}<ol class="rows mini">${others.slice(0, 6).map((o) => renderRow({ sp: o, live: null }, { saved, now })).join('')}</ol></section>` : ''}
      </div>
    </div>
    <footer class="sheet-foot actions">
      <a class="btn primary wa" href="${waHref(sp)}" target="_blank" rel="noopener">${ui.chat}<span>Share on WhatsApp</span></a>
      <button type="button" class="btn save" data-save="${sp.id}" aria-pressed="${saved.has(sp.id)}">${ui.save}<span class="s-off">Save</span><span class="s-on">Saved</span></button>
      <a class="btn" href="${dir}" target="_blank" rel="noopener">${ui.pin}<span>Directions</span></a>
    </footer>
  </div>`;
}

// ── Venue page ─────────────────────────────────────────────────
export function renderVenue(v, list, { saved, now }) {
  const byDay = WEEK_ORDER.map((d) => [d, list.filter((s) => s.days.includes('daily') || s.days.includes(d))]);
  const dir = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name}, ${v.addr}`)}`;
  return `
  <div class="page venue">
    <p class="kicker"><a href="#/">${REGION[v.region]}</a>\u00A0· ${esc(v.areaObj.name)}</p>
    <h1 class="page-title">${esc(v.name)}</h1>
    <p class="venue-meta">${v.branch ? `${esc(v.branch)}\u00A0· ` : ''}${esc(v.kind)}<br>${esc(v.addr)}</p>
    <p class="links"><a href="${dir}" target="_blank" rel="noopener">${ui.pin} Directions</a>${v.web ? `<a href="${esc(v.web)}" target="_blank" rel="noopener">${ui.ext} Website</a>` : ''}${v.phone ? `<a href="tel:${esc(v.phone)}">Call ${esc(v.phone)}</a>` : ''}</p>
    <div class="venue-grid">
      <div>
        <h2 class="group">Specials <small>${list.length}</small></h2>
        <ol class="rows">${list.map((sp) => renderRow({ sp, live: null }, { saved, now, hideVenue: true })).join('')}</ol>
        <h2 class="group">The week</h2>
        <table class="weektable"><tbody>${byDay.map(([d, l]) => `<tr><th scope="row">${DAY_SHORT[d]}</th><td>${l.length ? l.map((s) => `<a href="#/s/${s.id}">${esc(cleanTitle(s.title))}</a>`).join('<br>') : '<span class="muted">Nothing listed</span>'}</td></tr>`).join('')}</tbody></table>
      </div>
      <div id="venuemap" class="map venue-map"></div>
    </div>
  </div>`;
}
