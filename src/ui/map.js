import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { esc } from './render.js';

const maps = new Map();

function pinLabel(sp) {
  const m = sp.priceShow.main;
  if (m.length <= 7) return m;
  if (sp.deal?.type === 'bogo') return '2×1';
  return m.replace('From ', '').slice(0, 7);
}

export function draw(elId, list, { centre, zoom, near, onOpen, single, big }) {
  const el = document.getElementById(elId);
  if (!el) return;
  let entry = maps.get(elId);
  if (entry && entry.el !== el) { entry.map.remove(); maps.delete(elId); entry = null; }
  if (!entry) {
    const map = L.map(el, { zoomControl: false, attributionControl: true, scrollWheelZoom: big || !single, tap: true }).setView(centre, zoom);
    // OpenStreetMap's own tiles: free, no API key (CARTO now requires one on custom domains).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    if (!single) L.control.zoom({ position: 'bottomright' }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    entry = { map, layer, el };
    maps.set(elId, entry);
  }
  const { map, layer } = entry;
  layer.clearLayers();
  // Group specials at the same venue into one pin.
  const byVenue = new Map();
  for (const sp of list) {
    const k = sp.venueObj.id;
    if (!byVenue.has(k)) byVenue.set(k, []);
    byVenue.get(k).push(sp);
  }
  const bounds = [];
  for (const [, sps] of byVenue) {
    sps.sort((a, b) => b.value.score - a.value.score);
    const top = sps[0];
    const v = top.venueObj;
    const html = `<span class="pin k-${top.kind}${v.pin === 'area' ? ' approx' : ''}">${esc(pinLabel(top))}${sps.length > 1 ? `<i>+${sps.length - 1}</i>` : ''}</span>`;
    const icon = L.divIcon({ className: 'pinwrap', html, iconSize: null, iconAnchor: [0, 0] });
    const m = L.marker(v.geo, { icon, title: `${v.name}: ${top.title}`, keyboard: true, riseOnHover: true });
    const pop = `<div class="pop"><p class="pop-v">${esc(v.name)}${v.branch ? ` · ${esc(v.branch)}` : ''}</p>${sps.slice(0, 4).map((s) => `<button type="button" data-pop="${s.id}"><b>${esc(s.priceShow.main)}</b> ${esc(s.title)}</button>`).join('')}${sps.length > 4 ? `<p class="pop-more">+${sps.length - 4} more</p>` : ''}${v.pin === 'area' ? '<p class="pop-more">Pin is approximate</p>' : ''}</div>`;
    m.bindPopup(pop, { closeButton: false, offset: [0, -6], maxWidth: 260 });
    m.on('popupopen', (e) => {
      e.popup.getElement().querySelectorAll('[data-pop]').forEach((b) => b.addEventListener('click', () => onOpen(b.dataset.pop)));
    });
    m.addTo(layer);
    bounds.push(v.geo);
  }
  if (near) {
    L.circleMarker(near, { radius: 7, color: '#F4EFE6', weight: 3, fillColor: '#B83220', fillOpacity: 1 }).addTo(layer);
    bounds.push(near);
  }
  setTimeout(() => {
    map.invalidateSize();
    if (single) map.setView(centre, zoom);
    else if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    else if (bounds.length === 1) map.setView(bounds[0], 15);
    else map.setView(centre, zoom);
  }, 30);
}
