// Neighbourhood groups. Every venue belongs to exactly one area.
// `centre` is used to frame the map when an area is selected.
export const regions = [
  { id: 'stellenbosch', name: 'Stellenbosch', centre: [-33.9360, 18.8610], zoom: 13 },
  { id: 'cape-town', name: 'Cape Town', centre: [-33.9550, 18.4700], zoom: 11 },
  { id: 'garden-route', name: 'Garden Route', centre: [-34.0100, 22.9200], zoom: 10 },
];

export const areas = [
  // ── Stellenbosch ────────────────────────────────────────────
  { id: 'stb-cbd', region: 'stellenbosch', name: 'CBD & Church Street', short: 'CBD', centre: [-33.9365, 18.8610] },
  { id: 'stb-dorp', region: 'stellenbosch', name: 'Dorp Street & surrounds', short: 'Dorp St', centre: [-33.9392, 18.8585] },
  { id: 'stb-uni', region: 'stellenbosch', name: 'University & student areas', short: 'Uni', centre: [-33.9330, 18.8655] },
  { id: 'stb-boord', region: 'stellenbosch', name: 'Die Boord & Paradyskloof', short: 'Die Boord', centre: [-33.9560, 18.8620] },
  { id: 'stb-techno', region: 'stellenbosch', name: 'Technopark & Jamestown', short: 'Technopark', centre: [-33.9670, 18.8420] },
  { id: 'stb-estates-east', region: 'stellenbosch', name: 'Banhoek, Helshoogte & Jonkershoek', short: 'Banhoek', centre: [-33.9250, 18.9200] },
  { id: 'stb-estates-north', region: 'stellenbosch', name: 'Koelenhof, Bottelary & Devon Valley', short: 'Koelenhof', centre: [-33.8950, 18.7900] },
  { id: 'stb-estates-south', region: 'stellenbosch', name: 'Annandale, Vlottenburg & R44 estates', short: 'R44 estates', centre: [-33.9900, 18.8100] },

  // ── Greater Cape Town ───────────────────────────────────────
  { id: 'ct-cbd', region: 'cape-town', name: 'CBD, Gardens & Kloof Street', short: 'City Bowl', centre: [-33.9240, 18.4160] },
  { id: 'ct-waterfront', region: 'cape-town', name: 'V&A Waterfront', short: 'Waterfront', centre: [-33.9050, 18.4200] },
  { id: 'ct-seapoint', region: 'cape-town', name: 'Sea Point, Green Point & Mouille Point', short: 'Sea Point', centre: [-33.9120, 18.3950] },
  { id: 'ct-campsbay', region: 'cape-town', name: 'Camps Bay & Clifton', short: 'Camps Bay', centre: [-33.9520, 18.3780] },
  { id: 'ct-woodstock', region: 'cape-town', name: 'Woodstock, Observatory & Salt River', short: 'Woodstock', centre: [-33.9300, 18.4550] },
  { id: 'ct-newlands', region: 'cape-town', name: 'Newlands, Claremont & Rondebosch', short: 'Claremont', centre: [-33.9750, 18.4650] },
  { id: 'ct-wynberg', region: 'cape-town', name: 'Kenilworth, Wynberg & Diep River', short: 'Wynberg', centre: [-34.0050, 18.4680] },
  { id: 'ct-constantia', region: 'cape-town', name: 'Constantia, Tokai & Bergvliet', short: 'Constantia', centre: [-34.0400, 18.4400] },
  { id: 'ct-houtbay', region: 'cape-town', name: 'Hout Bay', short: 'Hout Bay', centre: [-34.0450, 18.3600] },
  { id: 'ct-south', region: 'cape-town', name: 'Muizenberg, Kalk Bay & Fish Hoek', short: 'False Bay', centre: [-34.1300, 18.4400] },
  { id: 'ct-blouberg', region: 'cape-town', name: 'Blouberg, Table View, Big Bay & Milnerton', short: 'Blouberg', centre: [-33.8250, 18.4900] },
  { id: 'ct-north', region: 'cape-town', name: 'Durbanville, Bellville & Northern Suburbs', short: 'Northern Suburbs', centre: [-33.8650, 18.6200] },
  { id: 'ct-helderberg', region: 'cape-town', name: 'Somerset West, Strand & Gordon\'s Bay', short: 'Helderberg', centre: [-34.0900, 18.8500] },

  // ── Garden Route (Knysna and about 50 km around it, plus all of George; not Mossel Bay) ──
  { id: 'gr-knysna', region: 'garden-route', name: 'Knysna', short: 'Knysna', centre: [-34.0480, 23.0480], zoom: 13 },
  { id: 'gr-plett', region: 'garden-route', name: 'Plettenberg Bay', short: 'Plett', centre: [-34.0450, 23.3650], zoom: 13 },
  { id: 'gr-george', region: 'garden-route', name: 'George', short: 'George', centre: [-33.9650, 22.4600], zoom: 12 },
  { id: 'gr-sedgefield', region: 'garden-route', name: 'Sedgefield', short: 'Sedgefield', centre: [-34.0200, 22.8150], zoom: 13 },
  { id: 'gr-wilderness', region: 'garden-route', name: 'Wilderness & Hoekwil', short: 'Wilderness', centre: [-33.9850, 22.5950], zoom: 13 },
  { id: 'gr-keurbooms', region: 'garden-route', name: 'Keurbooms, the Crags & Nature’s Valley', short: 'Keurbooms', centre: [-33.9900, 23.4700], zoom: 12 },
];

// Landmarks used for "near …" quick searches (distance ranking).
export const landmarks = [
  { id: 'su', region: 'stellenbosch', name: 'Stellenbosch University (Rooiplein)', coords: [-33.9326, 18.8657] },
  { id: 'braak', region: 'stellenbosch', name: 'Die Braak', coords: [-33.9378, 18.8598] },
  { id: 'uct', region: 'cape-town', name: 'UCT Upper Campus', coords: [-33.9577, 18.4612] },
  { id: 'va', region: 'cape-town', name: 'V&A Waterfront', coords: [-33.9036, 18.4209] },
  { id: 'nmu-george', region: 'garden-route', name: 'Nelson Mandela University, George Campus', coords: [-33.9650, 22.5350] },
  { id: 'knysna-wf', region: 'garden-route', name: 'Knysna Waterfront', coords: [-34.0410, 23.0456] },
];

// South African public holidays. Many specials exclude them.
export const publicHolidays = {
  '2026-12-16': 'Day of Reconciliation',
  '2026-12-25': 'Christmas Day',
  '2026-12-26': 'Day of Goodwill',
  '2027-01-01': "New Year's Day",
  '2027-03-21': 'Human Rights Day',
  '2027-03-22': 'Public holiday (Human Rights Day observed)',
  '2027-03-26': 'Good Friday',
  '2027-03-29': 'Family Day',
  '2027-04-27': 'Freedom Day',
  '2027-05-01': "Workers' Day",
  '2027-06-16': 'Youth Day',
  '2027-08-09': "National Women's Day",
  '2027-09-24': 'Heritage Day',
  '2027-12-16': 'Day of Reconciliation',
  '2027-12-25': 'Christmas Day',
  '2027-12-26': 'Day of Goodwill',
  '2027-12-27': 'Public holiday (Day of Goodwill observed)',
};
