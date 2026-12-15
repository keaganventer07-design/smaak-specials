#!/usr/bin/env node
// Compares the current data against the last released snapshot and records
// what changed in data/changelog.json. Run after editing data, before committing:
//   npm run data && node scripts/release-notes.mjs "Optional summary"
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(resolve(root, 'public/data.json'), 'utf8'));
const snapPath = resolve(root, 'data/snapshot.json');
const clPath = resolve(root, 'data/changelog.json');
const prev = existsSync(snapPath) ? JSON.parse(readFileSync(snapPath, 'utf8')) : null;
const changelog = existsSync(clPath) ? JSON.parse(readFileSync(clPath, 'utf8')) : [];
const venues = Object.fromEntries(data.venues.map((v) => [v.id, v]));

const key = (s) => ({
  title: s.title, venue: s.venue, price: s.price ?? null, deal: s.deal ? JSON.stringify(s.deal) : null,
  days: s.days.join(','), from: s.from || null, to: s.to || null, until: s.until || null, validFrom: s.validFrom || null,
  checked: s.sources.map((x) => x.checked).filter(Boolean).sort().pop() || null,
});
const now = Object.fromEntries(data.specials.map((s) => [s.id, key(s)]));
const name = (k) => `${k.title} – ${venues[k.venue]?.name || k.venue}${venues[k.venue]?.branch ? ` (${venues[k.venue].branch})` : ''}`;

const items = [];
let added = 0; let removed = 0; let changed = 0; let rechecked = 0;
if (prev) {
  for (const [id, k] of Object.entries(now)) {
    const p = prev[id];
    if (!p) { items.push(`New: ${name(k)}`); added++; continue; }
    const diffs = [];
    if (p.price !== k.price) diffs.push(`price ${p.price == null ? '—' : 'R' + p.price} → ${k.price == null ? '—' : 'R' + k.price}`);
    if (p.deal !== k.deal) diffs.push('deal terms changed');
    if (p.days !== k.days) diffs.push(`days ${p.days} → ${k.days}`);
    if (p.from !== k.from || p.to !== k.to) diffs.push(`times ${p.from || ''}–${p.to || ''} → ${k.from || ''}–${k.to || ''}`);
    if (p.until !== k.until) diffs.push(`end date ${p.until || 'none'} → ${k.until || 'none'}`);
    if (p.title !== k.title && !diffs.length) diffs.push('description updated');
    if (diffs.length) { items.push(`Changed: ${name(k)} (${diffs.join('; ')})`); changed++; }
    else if (p.checked !== k.checked) rechecked++;
  }
  for (const [id, p] of Object.entries(prev)) {
    if (!now[id]) {
      const arch = data.archived.find((a) => a.id === id);
      items.push(`${arch ? 'Ended' : 'Removed'}: ${name(p)}${arch?.until ? ` (ended ${arch.until})` : ''}`);
      removed++;
    }
  }
}

const summary = process.argv[2] || (prev
  ? `${added} new, ${changed} changed, ${removed} ended or removed, ${rechecked} re-checked with no change`
  : `First release: ${data.specials.length} specials at ${data.venues.length} venues`);

if (prev && !items.length && !rechecked) {
  console.log('No changes since the last snapshot.');
} else {
  changelog.push({ date: data.dataDate, summary, items });
  writeFileSync(clPath, JSON.stringify(changelog, null, 2) + '\n');
  writeFileSync(snapPath, JSON.stringify(now, null, 1) + '\n');
  console.log(summary);
  for (const i of items.slice(0, 50)) console.log(' -', i);
}
