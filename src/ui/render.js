import { daysLabel, timeLabel, fmtDate, daysBetween, appliesOn, WEEK_ORDER, DAY_SHORT, nextDate, dayOf, liveStatus } from '../lib/time.js';
import { STATUS, outlayLine } from '../lib/value.js';
import { ui } from './icons.js';
import { artFor } from './art.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => (n == null ? '—' : `R${Number.isInteger(n) ? n.toLocaleString('en-ZA') : n.toFixed(2)}`);

export function statusChip(status) {
  return `<span class="status st-${status}" title="${esc(STATUS[status].explain)}">${esc(STATUS[status].short)}</span>`;
}

function scoreDial(score) {
  const band = score >= 72 ? 'hi' : score >= 55 ? 'mid' : 'lo';
  return `<span class="score s-${band}" title="Value score ${score} out of 100"><span class="vh">Value score </span><b>${score}</b><i aria-hidden="true">value</i></span>`;
}

function liveTag(live) {
  if (!live) return '';
  return `<span class="live l-${live.state}">${esc(live.label)}</span>`;
}

/** One result in a list. */
export function renderRow({ sp, live, distance }, { saved, now, plan, people, showRegion }) {
  const v = sp.venueObj;
  const ending = sp.until && daysBetween(now.date, sp.until) <= 7 ? `<span class="flag">Ends ${daysBetween(now.date, sp.until) === 0 ? 'today' : fmtDate(sp.until)}</span>` : '';
  const isNew = sp.isNew ? '<span class="badge b-new">New</span>' : '';
  const starts = sp.validFrom && sp.validFrom > now.date ? `<span class="flag soon">From ${fmtDate(sp.validFrom)}</span>` : '';
  const price = plan
    ? `<span class="price-main">${money(plan.total)}</span><span class="price-sub">${plan.units > 1 ? `${plan.units} × ${money(sp.price)}` : sp.serves > 1 ? `1 × ${esc(sp.priceShow.main)}` : ''}${people ? ` · ${money(plan.perHead)} each` : ''}</span>`
    : `<span class="price-main">${esc(sp.priceShow.main)}</span><span class="price-sub">${esc(sp.priceShow.sub)}</span>`;
  const meta = [live ? liveTag(live) : `<span class="when">${esc(daysLabel(sp))}${sp.from || sp.to ? ` · ${esc(timeLabel(sp))}` : ''}</span>`, `<span>${esc(v.areaObj.short)}</span>`];
  if (distance != null) meta.push(`<span>${distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}</span>`);
  if (showRegion) meta.push(`<span>${v.region === 'stellenbosch' ? 'Stellenbosch' : 'Cape Town'}</span>`);
  const st = sp.fresh.status;
  const tags = [
    plan ? '' : scoreDial(sp.value.score),
    sp.isNew ? '<span class="badge b-new">New</span>' : '',
    st !== 'verified' ? statusChip(st) : '<span class="status st-verified">Verified</span>',
    sp.elig === 'loyalty' ? '<span class="badge b-cond">App only</span>' : '',
    ending, starts,
  ].filter(Boolean).join('');
  return `
  <li class="row k-${sp.kind}" data-open="${sp.id}">
    <span class="thumb">${artFor(sp)}</span>
    <div class="row-main">
      <p class="row-meta">${meta.join('<span class="sep">·</span>')}</p>
      <h3 class="row-title"><a class="stretch" href="#/s/${sp.id}">${esc(sp.title)}</a></h3>
      <p class="row-venue">${esc(v.name)}${v.branch ? ` <span>${esc(v.branch)}</span>` : ''}</p>
      <p class="row-tags">${tags}</p>
    </div>
    <div class="row-side">
      <div class="price">${price}</div>
      ${plan ? scoreDial(sp.value.score) : ''}
      <button type="button" class="save" data-save="${sp.id}" aria-pressed="${saved.has(sp.id)}" aria-label="Save ${esc(sp.title)}">${ui.heart}</button>
    </div>
  </li>`;
}

function weekStrip(sp, now, holidays) {
  const start = now.date;
  return `<ol class="week">${Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const a = appliesOn(sp, date, holidays);
    const cls = a.ok ? 'on' : a.reason === 'public-holiday' ? 'hol' : '';
    return `<li class="${cls}${i === 0 ? ' today' : ''}" title="${a.ok ? 'Running' : a.reason === 'public-holiday' ? `Not on ${a.holiday}` : 'Not running'}"><span>${DAY_SHORT[dayOf(date)]}</span><b>${Number(date.slice(8))}</b></li>`;
  }).join('')}</ol>`;
}

function bar(label, val, note) {
  if (val == null) return `<div class="bar na"><span>${label}</span><i><em style="width:0"></em></i><b>n/a</b>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
  return `<div class="bar"><span>${label}</span><i><em style="width:${val}%"></em></i><b>${val}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

/** Full detail sheet. */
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

  const others7 = (others || []).slice(0, 6);
  return `
  <div class="sheet-inner detail k-${sp.kind}" tabindex="-1">
    <header class="sheet-head">
      <span class="thumb big">${artFor(sp)}</span>
      <div>
        <p class="eyebrow"><a href="#/v/${v.id}">${esc(v.name)}${v.branch ? ` · ${esc(v.branch)}` : ''}</a></p>
        <h2 id="sheet-title">${esc(sp.title)}</h2>
      </div>
      <button type="button" class="icon" data-close aria-label="Close">${ui.close}</button>
    </header>
    <div class="sheet-body">
      <p class="desc">${esc(sp.desc)}</p>
      ${live ? `<p class="livebar">${liveTag(live)}</p>` : today.reason === 'public-holiday' ? `<p class="livebar"><span class="live l-holiday">Not today – ${esc(today.holiday)}</span></p>` : ''}

      <section class="receipt" aria-label="What it costs">
        <h3>The maths</h3>
        <dl>${receipt.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
        <div class="valuebox">
          <div class="vb-score">${scoreDial(sp.value.score)}</div>
          <div class="vb-bars">
            ${bar('Price', sp.value.parts.price, pp == null ? 'No per-person price published' : null)}
            ${bar('Deal', sp.value.parts.deal, sp.value.dealWhy)}
            ${bar('Certainty', sp.value.parts.certainty, sp.value.frictions.map((x) => x.label).join(' · ') || null)}
          </div>
        </div>
        <p class="hint"><a href="#/about">How the score works</a></p>
      </section>

      <section class="when">
        <h3>When</h3>
        <p><b>${esc(daysLabel(sp))}</b> · ${esc(timeLabel(sp))}</p>
        ${weekStrip(sp, now, holidays)}
        <p class="small">${sp.validFrom ? `Starts ${fmtDate(sp.validFrom, { day: 'numeric', month: 'long', year: 'numeric' })}. ` : ''}${sp.until ? `Ends ${fmtDate(sp.until, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'No end date published – recurring until the venue changes it.'}${next && next !== now.date ? ` Next on ${fmtDate(next, { weekday: 'long', day: 'numeric', month: 'short' })}.` : ''}</p>
      </section>

      ${sp.conds?.length || sp.booking || sp.elig ? `<section><h3>Conditions</h3><ul class="conds">
        ${(sp.conds || []).map((c) => `<li>${esc(c)}</li>`).join('')}
        ${sp.booking === 'required' ? '<li>Booking required</li>' : sp.booking === 'recommended' ? '<li>Booking recommended</li>' : ''}
        ${sp.elig === 'loyalty' ? '<li>Requires the venue’s loyalty app or membership</li>' : sp.elig === 'pensioners' ? '<li>For pensioners</li>' : sp.elig === 'students' ? '<li>Students only – bring your card</li>' : ''}
      </ul></section>` : ''}

      ${sp.note ? `<p class="note">${ui.info}<span>${esc(sp.note)}</span></p>` : ''}

      <section class="where">
        <h3>Where</h3>
        <p><b>${esc(v.name)}</b>${v.branch ? `, ${esc(v.branch)}` : ''}<br>${esc(v.addr)}<br><span class="small">${esc(v.areaObj.name)} · ${v.pin === 'street' ? 'pin at street address' : 'pin is approximate'}</span></p>
        <p class="links"><a href="${dir}" target="_blank" rel="noopener">${ui.pin} Directions</a>${v.web ? `<a href="${esc(v.web)}" target="_blank" rel="noopener">${ui.ext} Website</a>` : ''}${v.phone ? `<a href="tel:${esc(v.phone)}">Call</a>` : ''}</p>
      </section>

      <section class="sources">
        <h3>Sources ${statusChip(f.status)}</h3>
        <p class="small">${esc(STATUS[f.status].explain)} ${f.checked ? `Most recent check: ${fmtDate(f.checked, { day: 'numeric', month: 'long', year: 'numeric' })} (${(() => { const d = daysBetween(f.checked, now.date); return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; })()}).` : 'Our source for this is undated.'}</p>
        <ul>${sp.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ${ui.ext}</a><small>${s.kind === 'official' ? 'Venue’s own' : s.kind === 'listing' ? 'Directory' : 'Publication'}${s.checked ? ` · ${fmtDate(s.checked, { day: 'numeric', month: 'short', year: 'numeric' })}` : ' · undated'}</small></li>`).join('')}</ul>
        <p class="small">Added to Smaak ${fmtDate(sp.added, { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
      </section>

      ${others7.length ? `<section><h3>More at ${esc(v.name)}</h3><ol class="rows mini">${others7.map((o) => renderRow({ sp: o, live: null }, { saved, now })).join('')}</ol></section>` : ''}
    </div>
    <footer class="sheet-foot actions">
      <button type="button" class="btn ghost" data-save="${sp.id}" aria-pressed="${saved.has(sp.id)}">${ui.heart}<span>Save</span></button>
      <button type="button" class="btn ghost" data-share>${ui.share}<span>Share</span></button>
      ${next ? `<button type="button" class="btn ghost" data-ics>${ui.cal}<span>Calendar</span></button>` : ''}
      <a class="btn" href="${dir}" target="_blank" rel="noopener">${ui.pin}<span>Directions</span></a>
    </footer>
  </div>`;
}

export function renderVenue(v, list, { saved, now, holidays }) {
  const byDay = WEEK_ORDER.map((d) => [d, list.filter((s) => s.days.includes('daily') || s.days.includes(d))]);
  const dir = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name}, ${v.addr}`)}`;
  return `
  <div class="page venue">
    <p class="eyebrow"><a href="#/">${v.region === 'stellenbosch' ? 'Stellenbosch' : 'Cape Town'}</a> · ${esc(v.areaObj.name)}</p>
    <h1 class="headline">${esc(v.name)}${v.branch ? ` <span class="branch">${esc(v.branch)}</span>` : ''}</h1>
    <p class="lede">${esc(v.kind)} · ${esc(v.addr)}</p>
    <p class="links"><a href="${dir}" target="_blank" rel="noopener">${ui.pin} Directions</a>${v.web ? `<a href="${esc(v.web)}" target="_blank" rel="noopener">${ui.ext} Website</a>` : ''}${v.phone ? `<a href="tel:${esc(v.phone)}">Call ${esc(v.phone)}</a>` : ''}</p>
    <div class="venue-grid">
      <div>
        <h2 class="group">Specials <small>${list.length}</small></h2>
        <ol class="rows">${list.map((sp) => renderRow({ sp, live: null }, { saved, now })).join('')}</ol>
        <h2 class="group">Week at a glance</h2>
        <table class="weektable"><tbody>${byDay.map(([d, l]) => `<tr><th scope="row">${DAY_SHORT[d]}</th><td>${l.length ? l.map((s) => `<a href="#/s/${s.id}">${esc(s.title)}</a>`).join('<br>') : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table>
      </div>
      <div id="venuemap" class="map venue-map"></div>
    </div>
  </div>`;
}
